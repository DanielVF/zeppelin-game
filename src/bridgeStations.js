import {parked,lensReach} from './plate.js'
import * as T from 'three'
import {createAltitude} from './altitude.js'
import {helm,engine,elevator} from './bridgeWalk.js'

export const enginePresets=[
 {id:'astern',label:'Back 25%',value:-25,color:'#71342a'},
 {id:'stop',label:'All stop',value:0,color:'#202522'},
 {id:'ahead',label:'Ahead 10%',value:10,color:'#205448'}
]

export function helmRotation(s){
 return -Math.PI*(s.freeHelm?s.rudder:s.rudderAngle/26)
}

export function enginePower(s,index){
 return index===-1?s.throttle.reduce((total,power)=>total+power,0)/s.throttle.length:s.throttle[index]
}

export function bridgeStations(room,eye){
 const brass=new T.MeshPhongMaterial({color:0xd9a453,specular:0xffde99,shininess:42})
 const dark=new T.MeshPhongMaterial({color:0x172522})
 const wood=new T.MeshPhongMaterial({color:0x78371b,specular:0x684633})
 const enamel=new T.MeshPhongMaterial({color:0x30504a})
 const targets=[],updates=[]
 function group(parent,x,y,z){
   const g=new T.Group()
   g.position.set(x,y,z);parent.add(g)
   return g
 }
 function station(id,x,y,z){
   const g=group(room,x,y,z)
   g.userData.station=id;targets.push(g)
   return g
 }
 function mesh(parent,shape,material,x,y,z){
   const m=new T.Mesh(shape,material)
   parent.add(m);m.position.set(x,y,z)
   return m
 }
 const box=(p,m,x,y,z,w,h,d)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z)
 const rim=(p,m,x,y,z,r,t)=>mesh(p,new T.TorusGeometry(r,t,10,64),m,x,y,z)
 function face(p,x,y,z,w,h,paint,Material=T.MeshBasicMaterial){
   const canvas=document.createElement('canvas')
   canvas.width=512;canvas.height=Math.round(512*h/w)
   const ctx=canvas.getContext('2d')
   const map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   mesh(p,new T.PlaneGeometry(w,h),new Material({map}),x,y,z)
   function draw(value){paint(ctx,canvas.height,value);map.needsUpdate=true}
   draw('')
   return draw
 }
 function label(p,x,y,z,w,title){
   face(p,x,y,z,w,w*.2,(c,h)=>{
     c.fillStyle='#17231f';c.fillRect(0,0,512,h)
     c.strokeStyle=c.fillStyle='#f7d492';c.lineWidth=6;c.strokeRect(4,4,504,h-8)
     c.textAlign='center';c.font='bold 56px Georgia';c.fillText(title,256,h*.69,475)
   })
 }
 function gauge(p,x,y,title,value,fraction,detail){
   rim(p,brass,x,y,.015,.106,.011)
   const draw=face(p,x,y,.016,.207,.207,(c,h,v)=>{
     const [reading,sub]=String(v).split('|')
     c.fillStyle='#14201f';c.fillRect(0,0,512,h)
     c.save();c.translate(256,256);c.rotate(-Math.PI*.75)
     for(let i=0;i<=30;i++){
       c.fillStyle=i%5?'#cbbf9e':'#ffe6aa'
       c.fillRect(-4,-243,8,i%5?21:38);c.rotate(Math.PI/20)
     }
     c.restore()
     c.fillStyle='#fbd999';c.textAlign='center';c.font='bold 52px sans-serif';c.fillText(title,256,170)
     c.fillStyle='#fff6dd';c.font='bold 105px monospace';c.fillText(reading,256,310,425)
     if(sub){
       c.fillStyle='#ffdc99';c.font='bold 64px sans-serif';c.fillText(sub,256,397,300)
     }
   })
   const arm=group(p,x,y,.02)
   box(arm,brass,0,.08,0,.009,.044,.005)
   let last
   updates.push(s=>{
     const v=detail?value(s)+'|'+detail(s):value(s)
     if(last!==v){draw(v);last=v}
     arm.rotation.z=(.5-T.MathUtils.clamp(fraction(s),0,1))*Math.PI*1.5
   })
 }
 const port=station(3,elevator.x,-.53,elevator.z)
 port.rotation.y=Math.PI/2;port.scale.setScalar(.001)
 updates.push(createAltitude(port))
 label(port,0,545,0,540,'ALTITUDE')
 box(port,wood,0,545,-30,565,130,50)
 function cabinet(p,width,centre,height){
   box(p,wood,0,centre,-.1,width,height,.18)
   box(p,brass,0,centre,-.012,width-.02,height-.02,.018)
   box(p,enamel,0,centre,-.005,width-.04,height-.04,.016)
   for(const side of [-1,1])for(const end of [-1,1])
     mesh(p,new T.SphereGeometry(.012),brass,side*(width/2-.05),centre+end*(height/2-.06),.005)
 }
 const h=station(2,helm.x,0,helm.z)
 cabinet(h,.86,-.56,.67)
 box(h,wood,0,-1.24,-.1,.69,.79,.26)
 box(h,enamel,0,-1.25,.032,.57,.55,.012)
 for(const side of [-1,1])box(h,brass,side*.3,-1.25,.034,.012,.59,.014)
 box(h,dark,0,-1.61,-.08,.78,.1,.4)
 for(const [id,x,width] of [['minus',-.274,.134],['centre',0,.38],['plus',.274,.134]]){
   const button=group(h,x,-.293,.012)
   button.userData.helm=id
   box(button,brass,0,0,0,width,.085,.022)
   const draw=face(button,0,0,.012,width-.01,.074,(c,height,v)=>{
     c.fillStyle='#14211e';c.fillRect(0,0,512,height)
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffe2a1'
     c.font='bold '+Math.round(height*.62)+'px sans-serif'
     c.fillText(v,256,height/2,482)
   })
   if(id==='centre'){
     let previous
     updates.push(s=>{
       const status=s.freeHelm?'CENTRE · MANUAL':'CENTRE · HOLD '+String(Math.round(s.target)%360).padStart(3,'0')+'°'
       if(status!==previous){draw(status);previous=status}
     })
   }else draw(id==='plus'?'+5°':'−5°')
 }
 gauge(h,-.26,-.46,'KM/H',s=>Math.round(s.speed*3.6),s=>s.speed*.03,s=>'SLIP '+s.slip.toFixed(1)+' m/s')
 gauge(h,0,-.46,'COURSE',s=>Math.round(s.heading)%360+'°',s=>s.heading/360,s=>'TURN '+s.rate.toFixed(1)+'°/s')
 gauge(h,.26,-.46,'RUDDER',s=>s.rudderAngle.toFixed(1)+'°',s=>.5+s.rudderAngle/52,s=>'HEEL '+s.roll.toFixed(1)+'°')
 const wheel=group(h,0,-.735,.195)
 wheel.userData.wheel=true
 rim(wheel,wood,0,0,0,.214,.023)
 rim(wheel,brass,0,0,.022,.214,.004)
 for(let i=0;i<4;i++)box(wheel,brass,0,0,0,.022,.422,.023).rotation.z=i*Math.PI/4
 box(wheel,brass,0,.214,0,.021,.05,.05)
 mesh(wheel,new T.CylinderGeometry(.051,.051,.28,32).rotateX(Math.PI/2),brass,0,0,-.08)
 mesh(wheel,new T.SphereGeometry(.039),dark,0,0,.056)
 box(wheel,new T.MeshPhongMaterial({color:0xfff1c9}),0,.214,.028,.018,.041,.007)
 updates.push(s=>wheel.rotation.z=helmRotation(s))
 const e=station(4,engine.x,0,engine.z)
 e.rotation.y=-Math.PI/2
 cabinet(e,1.84,0,1.16)
 for(const side of [-1,1]){
   box(e,wood,side*.72,-1.11,-.065,.11,1.1,.13)
   box(e,brass,side*.72,-.66,-.065,.12,.055,.14)
 }
 label(e,-.18,.492,.009,.52,'ENGINEERING')
 label(e,.703,.492,.009,.33,'ALL ENGINES')
 box(e,brass,.503,0,.01,.008,1.07,.009)
 const ivory=new T.MeshPhongMaterial({color:0xffedbc})
 // A/B are port, C/D starboard. The central lever spans both rows.
 const masterX=-.18
 function throttle(i,x,y,title){
   const master=i===-1
   const channel=group(e,x,y,.012)
   channel.userData.engine=i
   const outer=i<2?-1:1
   const centre=master?-.049:0
   const travel=master ? .297 : .143
   channel.userData.travel=travel
   box(channel,brass,0,centre,0,master ? .344 : .446,master ? .916 : .44,.012)
   box(channel,dark,0,centre,.006,master ? .332 : .434,master ? .904 : .428,.014)
   const dial=group(channel,master?0:outer*.091,master?.276:0,.015)
   dial.scale.setScalar(master?1.02:.94)
   gauge(dial,0,0,title,
     s=>Math.round(enginePower(s,i))+'%',s=>.5+enginePower(s,i)/200,
     s=>master?'ALL':Math.round(s.temp[i])+'°C')
   const track=group(channel,master?0:-outer*.12,master?-.17:0,.018)
   box(track,enamel,0,0,0,master ? .294 : .145,2*travel+.06,.014)
   box(track,dark,0,0,.009,.03,2*travel+.016,.009)
   for(const side of [-1,1])for(let j=-5;j<=5;j++){
     const width=master ? .046 : .026
     box(track,brass,side*(master ? .102 : .05),j*travel/5,.014,j?width*.65:width,j ? .005 : .012,.006)
   }
   const handle=group(track,0,0,.017)
   const length=master ? .222 : .118,r=master ? .042 : .029
   box(handle,brass,0,0,.034,.026,.026,.068)
   mesh(handle,new T.CylinderGeometry(r,r,length,32).rotateZ(Math.PI/2),master?ivory:i<2?wood:enamel,0,0,.068)
   for(const side of [-1,1])mesh(handle,new T.SphereGeometry(r*1.03),brass,side*length/2,0,.068)
   updates.push(s=>handle.position.y=enginePower(s,i)*travel/100)
 }
 throttle(0,masterX-.437,.18,'A · PORT')
 throttle(1,masterX-.437,-.285,'B · PORT')
 throttle(-1,masterX,0,'MASTER')
 throttle(2,masterX+.437,.18,'C · STBD')
 throttle(3,masterX+.437,-.285,'D · STBD')
 enginePresets.forEach(({label,color},i)=>{
   const button=group(e,.703,(1-i)*.256-.045,.018)
   button.userData.preset=enginePresets[i]
   box(button,brass,0,0,.009,.32,.143,.021)
   face(button,0,0,.021,.304,.125,(c,h)=>{
     c.fillStyle=color;c.fillRect(0,0,512,h)
     c.fillStyle='#fff2cc';c.textAlign='center';c.textBaseline='middle'
     c.font='bold 83px sans-serif';c.fillText(label.toUpperCase(),256,h/2,474)
   })
 })
 const door=station(5,0,-.5,4.45)
 door.rotation.y=Math.PI
 box(door,dark,0,0,0,1.33,2.4,.1)
 box(door,wood,0,0,.06,1.18,2.29,.08)
 for(const side of [-1,1]){
   box(door,brass,side*.615,0,.06,.022,2.36,.025)
   box(door,enamel,0,side*.61,.104,1,.89,.016)
 }
 rim(door,brass,0,.59,.13,.273,.034)
 mesh(door,new T.CircleGeometry(.26,48),dark,0,.59,.135)
 label(door,0,.026,.12,.91,'NAVIGATION')
 box(door,brass,.45,-.26,.16,.06,.24,.08)
 box(door,brass,.36,-.23,.22,.22,.04,.05)
 // Folding camera, with the lens pointing along local -Z.
 const tripod=station(7,0,0,0)
 const head=group(tripod,0,0,0)
 for(let i=0;i<3;i++){
   const leg=group(tripod,0,-.31,0)
   leg.rotation.y=i*Math.PI*2/3
   const pole=group(leg,0,0,.085)
   pole.rotation.x=-.24
   for(const x of [-.026,.026])box(pole,wood,x,-.66,0,.039,1.38,.04)
   for(const y of [-.17,-.89,-1.32])box(pole,brass,0,y,0,.105,.055,.057)
 }
 box(tripod,brass,0,-.29,0,.24,.08,.22)
 for(const x of [-.146,.146])box(head,brass,x,-.206,0,.034,.027,.65)
 box(head,wood,0,-.24,0,.47,.045,.67)
 for(let i=0;i<13;i++){
   const w=.30+i*.011
   box(head,dark,0,0,i*.032-.19,w,w*.77,.028)
   box(head,dark,0,0,i*.032-.174,w-.025,w*.77-.025,.013)
 }
 box(head,wood,0,0,-.219,.38,.37,.06)
 box(head,wood,0,0,.241,.54,.44,.08)
 box(head,enamel,0,0,.285,.45,.33,.015)
 face(head,0,0,.294,.428,.309,(c,h)=>{
   // The outside of the glass receives cabin lighting independently of
   // the optical preview under the cloth.
   const glass=c.createLinearGradient(0,0,94,h)
   glass.addColorStop(0,'#303737');glass.addColorStop(.45,'#242a29');glass.addColorStop(1,'#101514')
   c.fillStyle=glass;c.fillRect(0,0,512,h)
   c.strokeStyle='#838c8070';c.lineWidth=2
   c.strokeRect(32,26,448,h-52)
   c.beginPath();c.moveTo(236,h/2);c.lineTo(276,h/2)
   c.moveTo(256,h/2-20);c.lineTo(256,h/2+20);c.stroke()
 },T.MeshLambertMaterial)
 label(head,0,-.19,.286,.20,'MERIDIAN')
 for(const side of [-1,1]){
   box(head,brass,0,side*.193,.29,.47,.01,.015)
   mesh(head,new T.CylinderGeometry(.047,.047,.058,20).rotateZ(Math.PI/2),brass,side*.28,-.18,.18)
   for(const y of [-.174,.174])mesh(head,new T.SphereGeometry(.012,10,6),dark,side*.246,y,.293)
 }
 for(const x of [-.246,.246])box(head,brass,x,0,.284,.021,.39,.013)
 for(const [z,r,material] of [[-.29,.116,brass],[-.36,.127,dark],[-.371,.092,brass]]){
   mesh(head,new T.CylinderGeometry(r,r,.10,32).rotateX(Math.PI/2),material,0,0,z)
 }
 mesh(head,new T.CircleGeometry(.08,32).rotateY(Math.PI),dark,0,0,-lensReach-.003)
 const ray=new T.Raycaster()
 return {
   update(s,rig=parked){
     tripod.position.set(rig.bridgeX,0,rig.bridgeZ)
     tripod.rotation.y=-rig.yaw*Math.PI/180
     head.rotation.x=rig.pitch*Math.PI/180
     for(const update of updates)update(s)
   },
   pick(x,y){
     ray.setFromCamera({x,y},eye)
     const hit=ray.intersectObjects(targets,true)[0]
     if(!hit)return
     const data={}
     for(let obj=hit.object;obj!==room;obj=obj.parent)Object.assign(data,obj.userData)
     // Convert pointer movement to power using the projected lever travel.
     if(data.travel)data.fullTravel=eye.projectionMatrix.elements[5]*data.travel/(engine.distance-.115)
     return data
   }
 }
}
