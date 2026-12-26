import {propPower} from './engines.js'
import {parked,lensReach} from './plate.js'
import * as T from 'three'
import {createAltitude} from './altitude.js'
import {chartBoard} from './chartBoard.js'
import {cabin} from './cabinMaterials.js'
import {gooseneck} from './cabinFittings.js'
import {builder,roundedRect,sheet,vec} from './cabinParts.js'
import {floorHeight} from './cabinShell.js'
import {printed} from './cabinShader.js'
import {pickLayer} from './cabinBatch.js'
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
 return index===-1?s.propSpeed.reduce((sum,n)=>sum+propPower(n),0)/s.propSpeed.length:propPower(s.propSpeed[index])
}

export function engineOrder(s,index){
 return index===-1?s.throttle.reduce((total,power)=>total+power,0)/s.throttle.length:s.throttle[index]
}

function compassCard(){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=512
 const c=canvas.getContext('2d')
 c.translate(256,256)
 c.fillStyle='#efe6cb';c.beginPath();c.arc(0,0,256,0,7);c.fill()
 c.fillStyle=c.strokeStyle='#1c2020'
 c.textAlign='center';c.textBaseline='middle'
 for(let i=0;i<72;i++){
   c.save();c.rotate(i*Math.PI/36)
   c.fillRect(-2,-248,4,i%2?14:i%6?22:34)
   if(i%6===0){
     c.font='600 '+(i%18?44:66)+'px "Barlow Condensed",sans-serif'
     c.fillText(i%18?i*5:'NESW'[i/18],0,-182)
   }
   c.restore()
 }
 for(let i=0;i<16;i++){
   c.save();c.rotate(i*Math.PI/8)
   const r=i%4?i%2?52:92:142
   c.beginPath();c.moveTo(0,-r);c.lineTo(15,-22);c.lineTo(0,0);c.fill()
   c.lineWidth=2.5;c.beginPath();c.moveTo(0,-r);c.lineTo(-15,-22);c.lineTo(0,0);c.closePath();c.stroke()
   c.restore()
 }
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

const {aluminium,nickel,steel,paint,black,brass,wood,ivory,red,green,cover}=cabin
const lettering='"Barlow Condensed","Arial Narrow",sans-serif'

// `fittings` are targets for the pointer that need nothing else from here.
export function bridgeStations(room,eye,wallChart,fittings=[]){
 // `movers` turn or slide by themselves. The flag marks those whose shadow matters.
 const targets=[...fittings],updates=[],movers=[]
 const moves=(part,casts=false)=>(movers.push([part,casts]),part)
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
 const rim=(p,m,x,y,z,r,t)=>mesh(p,new T.TorusGeometry(r,t,t<.004?6:10,56),m,x,y,z)
 const drum=(p,m,x,y,z,r,depth,end=r)=>mesh(p,new T.CylinderGeometry(r,end,depth,r<.02?14:48).rotateX(Math.PI/2),m,x,y,z)
 function face(p,x,y,z,w,h,paint,shape=new T.PlaneGeometry(w,h),light){
   const canvas=document.createElement('canvas')
   canvas.width=512;canvas.height=Math.round(512*h/w)
   const ctx=canvas.getContext('2d')
   const map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
   mesh(p,shape,printed('dial',map,light),x,y,z)
   function draw(value){paint(ctx,canvas.height,value);map.needsUpdate=true}
   draw('')
   return draw
 }
 // Engraved black enamel, held by a small screw at each end.
 function label(p,x,y,z,w,title){
   face(p,x,y,z,w,w*.17,(c,h)=>{
     c.fillStyle='#161a1a';c.fillRect(0,0,512,h)
     c.fillStyle='#ece3c9';c.textAlign='center';c.textBaseline='middle'
     c.font='600 58px '+lettering;c.letterSpacing='9px';c.fillText(title,260,h*.54,408);c.letterSpacing='0px'
     c.fillStyle='#8d9496'
     for(const at of [22,490]){c.beginPath();c.arc(at,h/2,9,0,7);c.fill()}
   })
 }
 // A round instrument in its own drawn metal case.
 function gauge(p,x,y,title,value,fraction,detail){
   drum(p,black,x,y,.001,.118,.022,.121)
   rim(p,black,x,y,.015,.109,.0095)
   rim(p,nickel,x,y,.021,.1035,.0026)
   const draw=face(p,x,y,.0165,.207,.207,(c,h,v)=>{
     const [reading,sub]=String(v).split('|')
     c.fillStyle='#121616';c.fillRect(0,0,512,h)
     c.save();c.translate(256,256);c.rotate(-Math.PI*.75)
     for(let i=0;i<=30;i++){
       c.fillStyle=i%5?'#b9b5a5':'#f2ead2'
       c.fillRect(i%5?-2.5:-4,-243,i%5?5:8,i%5?21:38);c.rotate(Math.PI/20)
     }
     c.restore()
     c.textAlign='center'
     c.fillStyle='#d8cfb6';c.font='600 54px '+lettering;c.fillText(title,256,170)
     c.fillStyle='#fff8e2';c.font='600 128px '+lettering;c.fillText(reading,256,315,300)
     if(sub){
       c.fillStyle='#d8cfb6';c.font='600 62px '+lettering;c.fillText(sub,256,397,270)
     }
   },new T.CircleGeometry(.1035,56),[.62,1,0])
   const arm=moves(group(p,x,y,.021))
   box(arm,cabin.needle,0,.08,0,.0075,.044,.003)
   mesh(p,new T.CircleGeometry(.103,48),cover,x,y,.0245)
   let last
   updates.push(s=>{
     const v=detail?value(s)+'|'+detail(s):value(s)
     if(last!==v){draw(v);last=v}
     arm.rotation.z=(.5-T.MathUtils.clamp(fraction(s),0,1))*Math.PI*1.5
   })
 }
 // Sheet panel stiffened by a folded edge, with rivets all the way round.
 function panel(p,width,height){
   const frame=builder(),z=.004,front=vec(0,0,1)
   frame.box(paint,0,0,-.008,width-.02,height-.02,.02)
   for(const side of [-1,1]){
     frame.box(aluminium,side*(width/2-.014),0,z,.028,height,.012)
     frame.box(aluminium,0,side*(height/2-.014),z,width,.028,.012)
     frame.box(aluminium,side*(width/2-.002),0,-.03,.004,height,.08)
     frame.box(aluminium,0,side*(height/2-.002),-.03,width,.004,.08)
     for(let i=0,count=Math.round(width/.075);i<=count;i++)
       frame.rivet(vec((i/count-.5)*(width-.03),side*(height/2-.014),z+.006),front,aluminium)
     for(let i=1,count=Math.round(height/.075);i<count;i++)
       frame.rivet(vec(side*(width/2-.014),(i/count-.5)*(height-.03),z+.006),front,aluminium)
   }
   // The bare framework shows from behind and from either end.
   for(const y of [-.36,.36])frame.girder(aluminium,vec(-width/2+.02,y*height,-.03),vec(width/2-.02,y*height,-.03),vec(0,0,-1),{width:.07,depth:.055,pitch:.1,tri:true})
   return frame
 }

 const port=station(3,elevator.x,-.53,elevator.z)
 port.rotation.y=Math.PI/2;port.scale.setScalar(.001)
 updates.push(createAltitude(port,moves))
 label(port,0,538,-6,430,'ALTITUDE')
 box(port,black,0,538,-14,444,86,14)
 for(const side of [-1,1])box(port,aluminium,side*180,520,-26,26,110,10)

 // The wheel turns on a light braced stand. Its chains run down the stand and
 // under the floor cover to the starboard post.
 const h=station(2,helm.x,0,helm.z)
 const stand=builder(),aft=vec(0,0,1)
 for(const side of [-1,1]){
   stand.girder(aluminium,vec(side*.245,floorHeight+.01,-.17),vec(side*.13,-.55,-.115),aft,{width:.05,depth:.045,pitch:.075,tri:true,chord:.013,strip:.008})
   stand.rod(aluminium,vec(side*.13,-.56,-.09),vec(side*.13,-.235,-.02),.0095)
   stand.rod(aluminium,vec(side*.245,floorHeight+.015,-.15),vec(side*.29,floorHeight+.015,.1),.011)
   stand.rod(aluminium,vec(side*.29,floorHeight+.02,.1),vec(side*.17,-1.1,-.12),.008)
   stand.box(aluminium,side*.27,floorHeight+.004,-.03,.1,.008,.34)
   for(const z of [-.17,-.03,.11])stand.rivet(vec(side*.27,floorHeight+.008,z),vec(0,1,0),nickel,.007)
   stand.rod(steel,vec(side*.22,-1.52,-.14),vec(-side*.15,-.9,-.115),.0018)
   stand.chain(steel,vec(side*.047,-.74,-.1),vec(side*.047,floorHeight+.02,-.1),aft)
 }
 for(const [y,x] of [[-.88,.165],[-1.27,.2]])stand.bar(aluminium,vec(-x,y,-.115),vec(x,y,-.115),.026,.012,aft)
 // Drilled bearing plate behind the wheel.
 const plate=roundedRect(new T.Shape(),-.17,-.85,.34,.23,.04)
 stand.add(aluminium,sheet(plate,[-.125,.125].flatMap(x=>[-.795,-.735,-.675].map(y=>new T.Path().absarc(x,y,.019,0,Math.PI*2))),.004,14).translate(0,0,-.062))
 stand.add(steel,new T.CylinderGeometry(.052,.052,.007,24).rotateX(Math.PI/2).translate(0,-.735,-.1))
 stand.add(aluminium,new T.CylinderGeometry(.036,.046,.05,28).rotateX(Math.PI/2).translate(0,-.735,-.04))
 // A cross tube carries the three dials, and a drilled strip the buttons.
 stand.rod(aluminium,vec(-.36,-.46,-.046),vec(.36,-.46,-.046),.0095)
 for(const x of [-.26,0,.26]){
   stand.add(black,new T.CylinderGeometry(.119,.1,.055,40).rotateX(-Math.PI/2).translate(x,-.46,-.031))
   for(const angle of [.5,2.64,3.64,5.78])stand.rivet(vec(x+.109*Math.cos(angle),-.46+.109*Math.sin(angle),.021),aft,nickel,.0045)
 }
 const strip=roundedRect(new T.Shape(),-.385,-.345,.77,.104,.02)
 stand.add(aluminium,sheet(strip,[-.364,.364].flatMap(x=>[-.32,-.293,-.266].map(y=>new T.Path().absarc(x,y,.0085,0,Math.PI*2))),.004,10).translate(0,0,-.006))
 // A long hood shades one lamp over the dials.
 for(const x of [-.2,.2])stand.pipe(aluminium,[vec(x,-.262,-.004),vec(x,-.215,.012),vec(x,-.189,.05),vec(x,-.184,.1)],.0045,14)
 stand.add(black,new T.CylinderGeometry(.017,.017,.6,18,1,true,-Math.PI/2,Math.PI).rotateZ(Math.PI/2).rotateX(-Math.PI/2).translate(0,-.202,.1))
 for(const x of [-.3,.3])stand.add(black,new T.CylinderGeometry(.017,.017,.002,18).rotateZ(Math.PI/2).translate(x,-.202,.1))
 // The steering compass lies flat in gimbals, in a forked bracket to the
 // right of the wheel. A hooded lamp lights the lubber line and no more.
 const [cx,cy,cz]=[.5,-.545,.03],floating=vec(0,1,0)
 stand.pipe(aluminium,[vec(.14,-.62,-.11),vec(.3,-.7,-.09),vec(.42,-.735,-.03),vec(cx,-.735,cz)],.012,24)
 stand.pipe(aluminium,[-1,-.92,-.6,0,.6,.92,1].map((u,i)=>vec(cx+u*.128,cy+[0,-.09,-.165,-.19,-.165,-.09,0][i],cz)),.007,36)
 for(const side of [-1,1])stand.add(brass,new T.CylinderGeometry(.009,.009,.012,14).rotateZ(Math.PI/2).translate(cx+side*.128,cy,cz))
 stand.add(brass,new T.TorusGeometry(.115,.0055,10,56).rotateX(Math.PI/2).translate(cx,cy,cz))
 stand.rivet(vec(cx,-.729,cz),floating,nickel,.009)
 stand.add(black,new T.CylinderGeometry(.012,.016,.03,16).rotateX(.7).translate(cx,cy+.058,cz-.092))
 stand.pipe(brass,[vec(cx,cy,cz-.118),vec(cx,cy+.04,cz-.122),vec(cx,cy+.066,cz-.1)],.0035,10)
 stand.finish(h)
 // The bowl hangs from its rim and stays level while the ship pitches.
 const gimbal=moves(group(h,cx,cy,cz))
 gimbal.rotation.order='ZXY'
 updates.push(s=>gimbal.rotation.set(-s.pitch*Math.PI/180,0,s.roll*Math.PI/180))
 const compass=group(gimbal,0,0,0)
 compass.rotation.x=-Math.PI/2
 mesh(compass,new T.SphereGeometry(.098,36,14,0,Math.PI*2,Math.PI/2,Math.PI/2).rotateX(Math.PI/2),black,0,0,0)
 rim(compass,black,0,0,0,.098,.007)
 for(const side of [-1,1])mesh(compass,new T.CylinderGeometry(.005,.005,.022,12),brass,0,side*.106,0)
 const card=group(compass,0,0,-.012)
 mesh(card,new T.CircleGeometry(.084,56),printed('card',compassCard(),[.52,.98,0]),0,0,0)
 box(compass,red,0,.078,-.006,.0028,.03,.004)
 mesh(compass,new T.CircleGeometry(.095,48),cover,0,0,.004)
 updates.push(s=>card.rotation.z=s.heading*Math.PI/180)
 for(const [id,x,width] of [['minus',-.274,.134],['centre',0,.38],['plus',.274,.134]]){
   const button=group(h,x,-.293,.006)
   button.userData.helm=id
   box(button,nickel,0,0,0,width,.085,.012)
   box(button,black,0,0,.005,width-.007,.078,.012)
   const draw=face(button,0,0,.012,width-.012,.073,(c,height,v)=>{
     c.fillStyle='#151919';c.fillRect(0,0,512,height)
     c.textAlign='center';c.textBaseline='middle';c.fillStyle='#f2ead2'
     c.font='600 '+Math.round(height*.74)+'px '+lettering
     c.fillText(v,256,height*.54,482)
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
 const wheel=moves(group(h,0,-.735,.195),true)
 wheel.userData.wheel=true
 // A flat drilled rim with turned wood between the spokes for the hands.
 const spokes=8,turning=builder()
 const ring=new T.Shape().absarc(0,0,.229,0,Math.PI*2)
 const holes=[new T.Path().absarc(0,0,.197,0,Math.PI*2)]
 for(let i=0;i<spokes*5;i++){
   const angle=(i+.5)*Math.PI*2/(spokes*5)
   holes.push(new T.Path().absarc(.213*Math.cos(angle),.213*Math.sin(angle),.0068,0,Math.PI*2))
 }
 turning.add(aluminium,sheet(ring,holes,.006,48).translate(0,0,-.003))
 for(let i=0;i<spokes;i++){
   const angle=i*Math.PI/4+Math.PI/2,direction=vec(Math.cos(angle),Math.sin(angle),0)
   turning.bar(aluminium,direction.clone().multiplyScalar(.03),direction.clone().multiplyScalar(.214),.017,.007,aft)
   turning.rivet(direction.clone().multiplyScalar(.204).setZ(.0035),aft,nickel,.0045)
   turning.rivet(direction.clone().multiplyScalar(.222).setZ(.0035),aft,nickel,.0045)
   const from=angle+.17,span=Math.PI/4-.34
   turning.add(wood,new T.TorusGeometry(.213,.0185,14,16,span).rotateZ(from))
   for(const end of [from,from+span])
     turning.add(nickel,new T.CylinderGeometry(.0205,.0205,.007,20).translate(.213,0,0).rotateZ(end))
 }
 turning.add(aluminium,new T.CylinderGeometry(.043,.047,.026,32).rotateX(Math.PI/2))
 turning.add(steel,new T.CylinderGeometry(.021,.021,.3,24).rotateX(Math.PI/2).translate(0,0,-.13))
 turning.add(nickel,new T.CylinderGeometry(.017,.02,.02,6).rotateX(Math.PI/2).translate(0,0,.02))
 // The king spoke shows when the rudder is amidships.
 turning.box(ivory,0,.214,.0145,.02,.044,.022)
 turning.finish(wheel)
 updates.push(s=>wheel.rotation.z=helmRotation(s))

 const e=station(4,engine.x,engine.y,engine.z)
 e.rotation.y=-Math.PI/2
 const desk=panel(e,1.84,1.16)
 for(const side of [-1,1]){
   const foot=floorHeight-engine.y
   desk.girder(aluminium,vec(side*.72,foot,-.075),vec(side*.72,.5,-.075),aft,{width:.085,depth:.045,pitch:.09,cross:true})
   desk.girder(aluminium,vec(side*.72,-.44,-.08),vec(side*.72,foot+.05,-.5),vec(0,1,1),{width:.05,depth:.04,pitch:.09,tri:true})
   desk.box(aluminium,side*.72,foot+.004,-.05,.16,.008,.16)
   for(const dx of [-.06,.06])for(const dz of [-.11,.01])desk.rivet(vec(side*.72+dx,foot+.008,dz),vec(0,1,0),nickel,.007)
 }
 // Telegraph wires leave over small pulleys and lead aft overhead.
 const rise=.9-engine.y
 for(let i=0;i<4;i++)for(const side of [-1,1]){
   const x=-.18+(i-1.5)*.2+side*.018
   desk.rod(steel,vec(x,.56,-.05),vec(x,rise,-.05),.0014)
   if(side>0)desk.add(nickel,new T.TorusGeometry(.018,.004,8,20).translate(x-.018,rise,-.05))
 }
 desk.box(aluminium,-.27,rise+.03,-.05,1.36,.03,.03)
 for(const x of [-.46,.46])gooseneck(desk,[vec(x,.56,-.02),vec(x,.68,-.01),vec(x,.755,.08),vec(x,.745,.2),vec(x,.72,.25)],vec(0,-.907,-.42))
 desk.finish(e)
 label(e,-.18,.5,.006,.44,'ENGINEERING')
 label(e,.703,.5,.006,.32,'ALL ENGINES')
 box(e,aluminium,.503,0,.006,.012,1.09,.01)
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
   const width=master ? .344 : .446,height=master ? .916 : .44
   box(channel,aluminium,0,centre,-.002,width,height,.012)
   box(channel,black,0,centre,.003,width-.014,height-.014,.014)
   for(const sx of [-1,1])for(const sy of [-1,1])
     drum(channel,nickel,sx*(width/2-.021),centre+sy*(height/2-.021),.011,.0065,.004)
   const dial=group(channel,master?0:outer*.091,master?.276:0,.012)
   dial.scale.setScalar(master?1.02:.94)
   gauge(dial,0,0,title,
     s=>Math.round(enginePower(s,i))+'%',s=>.5+enginePower(s,i)/200,
     s=>master?'ALL':Math.round(s.temp[i])+'°C')
   const track=group(channel,master?0:-outer*.12,master?-.17:0,.018)
   box(track,paint,0,0,-.002,master ? .294 : .145,2*travel+.06,.014)
   box(track,black,0,0,.006,.026,2*travel+.03,.009)
   for(const side of [-1,1])box(track,nickel,side*.0155,0,.0075,.004,2*travel+.034,.008)
   for(const side of [-1,1])for(let j=-5;j<=5;j++){
     const mark=master ? .046 : .026
     box(track,black,side*(master ? .102 : .05),j*travel/5,.0055,j?mark*.65:mark,j ? .004 : .01,.002)
   }
   const handle=moves(group(track,0,0,.017),true)
   const length=master ? .222 : .118,r=master ? .036 : .026
   box(handle,nickel,0,0,.034,.02,.03,.068)
   mesh(handle,new T.CapsuleGeometry(r,length-r,8,28).rotateZ(Math.PI/2),master?ivory:i<2?red:green,0,0,.068)
   for(const side of [-1,1])mesh(handle,new T.CylinderGeometry(r*1.06,r*1.06,.009,28).rotateZ(Math.PI/2),nickel,side*(master ? .035 : .024),0,.068)
   updates.push(s=>handle.position.y=engineOrder(s,i)*travel/100)
 }
 throttle(0,masterX-.437,.18,'A · PORT')
 throttle(1,masterX-.437,-.285,'B · PORT')
 throttle(-1,masterX,0,'MASTER')
 throttle(2,masterX+.437,.18,'C · STBD')
 throttle(3,masterX+.437,-.285,'D · STBD')
 enginePresets.forEach(({label,color},i)=>{
   const button=group(e,.703,(1-i)*.256-.045,.012)
   button.userData.preset=enginePresets[i]
   box(button,aluminium,0,0,-.002,.33,.153,.012)
   box(button,nickel,0,0,.009,.312,.135,.02)
   face(button,0,0,.0195,.302,.125,(c,h)=>{
     c.fillStyle=color;c.fillRect(0,0,512,h)
     c.strokeStyle='#f2ead255';c.lineWidth=5;c.strokeRect(12,12,488,h-24)
     c.fillStyle='#f7efd8';c.textAlign='center';c.textBaseline='middle'
     c.font='600 100px '+lettering;c.letterSpacing='5px';c.fillText(label.toUpperCase(),258,h*.53,440);c.letterSpacing='0px'
   })
 })

 const door=station(5,0,-.45,4.5)
 door.rotation.y=Math.PI
 const leaf=builder(),low=floorHeight+.45+.02,doorTop=1.17
 leaf.add(aluminium,sheet(roundedRect(new T.Shape(),-.53,low,1.06,doorTop-low,.05),[
   new T.Path().absarc(0,.62,.24,0,Math.PI*2),
   roundedRect(new T.Path(),-.42,low+.12,.84,.62,.07)],.012,40))
 leaf.box(cabin.fabric,0,low+.43,-.004,.86,.64,.004)
 // The round window is blacked out, to keep the chart room's light aft.
 leaf.add(cabin.blackout,new T.CircleGeometry(.245,48).translate(0,.62,.002))
 for(const x of [-.14,.14])leaf.box(aluminium,x,low+.43,.004,.016,.62,.012)
 for(let i=0;i<18;i++){
   const angle=i*Math.PI/9
   leaf.rivet(vec(.262*Math.cos(angle),.62+.262*Math.sin(angle),.024),aft,nickel,.006)
 }
 for(let i=0;i<=14;i++)for(const side of [-1,1])leaf.rivet(vec(side*.507,low+.06+i*(doorTop-low-.12)/14,.012),aft,aluminium)
 for(const y of [low+.25,.95]){
   leaf.box(aluminium,-.5,y,.018,.13,.036,.008)
   leaf.rod(nickel,vec(-.552,y-.035,.014),vec(-.552,y+.035,.014),.009)
 }
 leaf.add(nickel,new T.TorusGeometry(.25,.014,12,56).translate(0,.62,.014))
 // Lever handle on a small plate.
 leaf.box(nickel,.455,-.12,.016,.044,.17,.007)
 leaf.rod(nickel,vec(.455,-.09,.018),vec(.455,-.09,.06),.008)
 leaf.pipe(nickel,[vec(.455,-.09,.058),vec(.4,-.09,.064),vec(.335,-.096,.058)],.0085,16)
 leaf.finish(door)
 label(door,0,.17,.0135,.78,'NAVIGATION')
 const board=station(5,1.42,.12,4.56)
 board.rotation.y=Math.PI
 const pinned=chartBoard(board,wallChart)

 // Folding camera, with the lens pointing along local -Z.
 const tripod=moves(station(7,0,0,0),true)
 const head=moves(group(tripod,0,0,0),true)
 for(let i=0;i<3;i++){
   const leg=group(tripod,0,-.31,0)
   leg.rotation.y=i*Math.PI*2/3
   const pole=group(leg,0,0,.085)
   pole.rotation.x=-.24
   for(const x of [-.026,.026])box(pole,cabin.leg,x,-.66,0,.039,1.38,.04)
   for(const y of [-.17,-.89,-1.32])box(pole,brass,0,y,0,.105,.055,.057)
 }
 box(tripod,brass,0,-.29,0,.24,.08,.22)
 for(const x of [-.146,.146])box(head,brass,x,-.206,0,.034,.027,.65)
 box(head,wood,0,-.24,0,.47,.045,.67)
 for(let i=0;i<13;i++){
   const w=.30+i*.011
   box(head,black,0,0,i*.032-.19,w,w*.77,.028)
   box(head,black,0,0,i*.032-.174,w-.025,w*.77-.025,.013)
 }
 box(head,wood,0,0,-.219,.38,.37,.06)
 box(head,wood,0,0,.241,.54,.44,.08)
 box(head,black,0,0,.285,.45,.33,.015)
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
 },undefined,[.12,1,.6])
 label(head,0,-.19,.286,.20,'MERIDIAN')
 for(const side of [-1,1]){
   box(head,brass,0,side*.193,.29,.47,.01,.015)
   mesh(head,new T.CylinderGeometry(.047,.047,.058,20).rotateZ(Math.PI/2),brass,side*.28,-.18,.18)
   for(const y of [-.174,.174])mesh(head,new T.SphereGeometry(.012,10,6),black,side*.246,y,.293)
 }
 for(const x of [-.246,.246])box(head,brass,x,0,.284,.021,.39,.013)
 for(const [z,r,material] of [[-.29,.116,brass],[-.36,.127,black],[-.371,.092,brass]]){
   mesh(head,new T.CylinderGeometry(r,r,.10,32).rotateX(Math.PI/2),material,0,0,z)
 }
 mesh(head,new T.CircleGeometry(.08,32).rotateY(Math.PI),black,0,0,-lensReach-.003)
 const ray=new T.Raycaster()
 ray.layers.set(pickLayer)
 return {
   targets,movers,
   update(s,rig=parked){
     tripod.position.set(rig.bridgeX,0,rig.bridgeZ)
     tripod.rotation.y=-rig.yaw*Math.PI/180
     head.rotation.x=rig.pitch*Math.PI/180
     for(const update of updates)update(s)
     return pinned(s)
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
