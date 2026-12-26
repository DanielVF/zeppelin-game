import {cabAltitude} from './cab.js'
import {clamp} from './math.js'
import {elevator as bench} from './bridgeWalk.js'
import * as T from 'three'
import {cabin,look} from './cabinMaterials.js'
import {printed} from './cabinShader.js'
import {gather} from './cabinBatch.js'
import {lightCabin} from './cabinLight.js'
import {builder,sheet,vec} from './cabinParts.js'
import {floorHeight,sideWall} from './cabinShell.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const rad=Math.PI/180
// How each enamel and metal on the panel takes the light.
const finishes={'#8f9896':{metal:.85,rough:.36},'#a9b1b0':{metal:.85,rough:.4},'#bd9354':{metal:.92,rough:.3},'#141b19':{rough:.32},'#5c3a22':{rough:.3,wear:.45}}
const ivory='#fff1c9', black='#141b19', brass='#bd9354', steel='#8f9896', edge='#a9b1b0'
const rateLimit=2
const rateAngle=v=>clamp(v,-rateLimit,rateLimit)*45*rad/rateLimit
const valve=i=>78+i*34
const tank=i=>1095+i*139

// Coordinates on the engraved face, shared with the pointer targets.
export function panelSize(w,h){
 const scale=Math.max(.001,Math.min(w*.74/1500,(h-58)*.83/950))
 return {scale,y:(h-58)*.515}
}

export function altitudeControls(){
 const hit=(label,x,y,w,h,action)=>`<button title="${label}" aria-label="${label}" data-panel="${action}" style="left:${100*(x-w/2)/1500}%;top:${100*(y-h/2)/950}%;width:${100*w/1500}%;height:${100*h/950}%"></button>`
 return '<div class="face">'+
 Array.from({length:12},(_,i)=>hit('Gaszelle '+(i+1)+' · −1,2 kg',valve(i),624,34,260,i)).join('')+
 hit('Alle Gaszellen · −1,2 kg',266,829,220,143,'vent')+
 ['Heck','Mitte · gleichmäßig','Bug'].map((name,i)=>hit('Ballast · '+name+' · −20 kg',tank(i),656,115,267,['aft','evenDrop','fore'][i])).join('')+
 hit('Höhenruder ziehen · W / S',742,670,452,425,'wheel')+
 '</div><div class="levers"><span id="readings"></span><button id="captainMode" aria-pressed="false" title="Höhenbefehl des Kapitäns folgen"></button><button id="minus" title="Ab · S">−1°</button><b id="angle"></b><button id="plus" title="Auf · W">+1°</button><button id="neutral">0°</button><button data-panel="vent">Alle Zellen −1,2 kg</button><button data-panel="evenDrop">Beide −20 kg</button></div>'
}

export function wheelAngle(s){
 return s.freePitch?s.elevator*26:s.elevatorAngle
}

export function bindAltitude(controls,act,getState){
 const wheel=controls.querySelector('[data-panel="wheel"]')
 let origin
 function drag(e){
   const rect=wheel.getBoundingClientRect()
   const degrees=origin.angle+(origin.y-e.clientY)*425/rect.height*30/130
   act('elevator',clamp(degrees,-26,26)/26)
 }
 wheel.onpointerdown=e=>{
   if(e.button!==0||!e.isPrimary)return
   wheel.setPointerCapture(e.pointerId)
   const rect=wheel.getBoundingClientRect()
   // Grab the rim relative to its current setting, or point at the engraved scale.
   const scale=e.clientX>rect.left+rect.width*.75
   origin=scale?{y:rect.top+rect.height/2,angle:0}:{y:e.clientY,angle:wheelAngle(getState())}
   if(scale)drag(e)
 }
 wheel.onpointermove=e=>{if(wheel.hasPointerCapture(e.pointerId))drag(e)}
 wheel.onkeydown=e=>{
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){
     e.preventDefault()
     act('nudge',e.key==='ArrowUp'?1:-1)
   }
 }
 controls.querySelector('#captainMode').onclick=()=>act('free',getState().freePitch?0:1)
 controls.querySelector('#minus').onclick=()=>act('nudge',-1)
 controls.querySelector('#plus').onclick=()=>act('nudge',1)
 controls.querySelector('#neutral').onclick=()=>act('elevator',0)
 for(const button of controls.querySelectorAll('[data-panel]')){
   if(button===wheel)continue
   const action=button.dataset.panel
   button.onclick=()=>{
     if(action==='fore'||action==='aft')act('dump',action==='fore'?0:1)
     else if(action==='vent'||action==='evenDrop')act(action)
     else act('cell',Number(action))
   }
 }
}

function texture(w,h,paint){
 const canvas=document.createElement('canvas')
 canvas.width=w*2;canvas.height=h*2
 const c=canvas.getContext('2d')
 c.scale(2,2)
 c.textAlign='center';c.textBaseline='middle'
 paint(c)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 return map
}

function engraving(c){
 function label(s,x,y,size=23,color=ivory,font='sans-serif'){
   c.fillStyle=color;c.font='bold '+size+'px '+font;c.fillText(s,x,y)
 }
 function plate(x,y,w,h,color,border='#b7b6a0',r=6){
   c.beginPath();c.roundRect(x,y,w,h,r)
   c.fillStyle=color;c.fill();c.strokeStyle=border;c.lineWidth=3;c.stroke()
 }
 function line(x,y,u,v,width=3,color=ivory){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 const enamel=c.createLinearGradient(0,0,0,950)
 enamel.addColorStop(0,'#939d90');enamel.addColorStop(1,'#515e56')
 c.fillStyle=enamel;c.fillRect(0,0,1500,950)
 plate(486,23,528,54,black,'#ded1a9',2)
 label('H Ö H E N S T E U E R S T A N D',750,52,27,ivory,'serif')
 for(const x of [188,1312]){
   const speed=x>750
   const shade=c.createRadialGradient(x,225,20,x,225,130)
   shade.addColorStop(0,'#25312c');shade.addColorStop(1,'#0b100e')
   plate(x-130,95,260,260,shade,black,130)
   for(let i=0;i<=40;i++){
     const a=(i-20)*6.75*rad
     const at=r=>[x+r*Math.sin(a),225-r*Math.cos(a)]
     line(...at(106),...at(i%5?97:88),i%5?2:4)
     if(i%10===0)label(String(i*(speed?3:.1)),...at(74),21)
   }
   label(speed?'FAHRTMESSER':'HÖHENMESSER',x,177,15)
   if(speed)label('km/h',x,298,21)
 }
 plate(345,97,315,256,'#1d2723','#414b44')
 label('VARIOMETER',456,125,21)
 for(let i=-rateLimit*10;i<=rateLimit*10;i++){
   const v=i/10,a=rateAngle(v),at=r=>[455+r*Math.cos(a),225-r*Math.sin(a)]
   const whole=i%10===0,half=i%5===0
   line(...at(143),...at(whole?123:half?128:135),whole?4:half?3:2)
   if(whole)label(v>0?'+'+v:String(v),...at(160),21)
 }
 label('STEIGEN',414,176,19);label('SINKEN',414,278,19);label('m/s',482,326)
 plate(690,97,458,256,'#303b35','#414b44')
 label('N E I G U N G S M E S S E R',919,126,20)
 for(const [width,color] of [[42,black],[29,'#c9ceba'],[9,'#f5f0da']]){
   c.beginPath();c.arc(919,-110,386,Math.PI/2-.52,Math.PI/2+.52)
   c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 for(let i=-5;i<=5;i++){
   const at=r=>[919+r*Math.sin(i*.1),-110+r*Math.cos(i*.1)]
   line(...at(359),...at(391),2,i%5?'#747d6d':black)
   if(i%5===0)label(['−15°','0°','+15°'][i/5+1],...at(317),22)
 }
 label('HECK',760,326);label('BUG',1082,326)
 for(const [x,w,name] of [[42,446,'VENTILSCHALTTAFEL'],[505,488,'HÖHENRUDER'],[1012,446,'BALLASTSCHALTTAFEL']]){
   plate(x,387,w,520,x===505?'#26332f':'#49574f','#28322e',2)
   plate(x+24,406,w-48,53,black,'#bebba5',2)
   c.letterSpacing='3px';label(name,x+w/2,434,23);c.letterSpacing='0px'
 }
 for(let i=0;i<12;i++){
   const x=valve(i)
   plate(x-16,508,32,84,'#c4c7ae',black)
   label(i+1,x,550,18,black)
   plate(x-6,652,12,83,black,'#859181')
 }
 label('ALLE ZELLEN',266,878,22)
 plate(861,482,104,386,black)
 label('AUF',913,506);label('AB',913,842)
 for(let i=-5;i<=5;i++){
   const y=670-26*i
   line(879,y,i%5?897:915,y)
   if(i%5===0)label(Math.abs(i*6),939,y,20)
 }
 for(let i=0;i<3;i++){
   const x=tank(i)
   label(['HECK','BEIDE','BUG'][i],x,487,20)
   plate(x-31,512,62,173,black)
   for(let j=0;j<5;j++)line(x+33,526+j*35,x+46,526+j*35,2)
   plate(x-6,700,12,82,black,'#526052')
 }
 plate(1064,804,340,89,black)
 label('GESAMTBALLAST',1234,826,18)
}

// A separate near-field pass keeps small mechanical parts out of the lake
// reflection and independent of the landscape camera's depth range.
export function createAltitude(mount,moves){
 const room=new T.Scene(),eye=new T.PerspectiveCamera(45,1,5,6000)
 const panel=new T.Group()
 room.add(panel)
 const materials=new Map(),movers=[]
 moves??=(part,casts=false)=>(movers.push([part,casts]),part)
 function mesh(parent,geometry,color,x,y,z){
   if(!materials.has(color))materials.set(color,typeof color==='string'?look('panel',color,{rough:.45,wear:.15,...finishes[color]}):
     printed('panel face',color,[.66,1.12,.7]))
   const m=new T.Mesh(geometry,materials.get(color))
   parent.add(m);m.position.set(x,-y,z)
   return m
 }
 const cube=new T.BoxGeometry(),[disc,small]=[64,18].map(n=>new T.CylinderGeometry(1,1,1,n).rotateX(Math.PI/2))
 function box(p,x,y,z,w,h,d,color,r=0){
   const m=mesh(p,r?new RoundedBoxGeometry(w,h,d,2,r):cube,color,x,y,z)
   if(!r)m.scale.set(w,h,d)
   return m
 }
 function round(p,x,y,z,r,d,color){
   const m=mesh(p,r<20?small:disc,color,x,y,z)
   m.scale.set(r,r,d)
   return m
 }
 function ring(p,x,y,z,r,t,color,arc=Math.PI*2){
   return mesh(p,new T.TorusGeometry(r,t,t<5?6:12,72,arc),color,x,y,z)
 }
 function pivot(x,y,z){
   const g=new T.Group();panel.add(g);g.position.set(x,-y,z);return g
 }
 function screw(x,y,z){
   round(panel,x,y,z,8,7,steel)
   box(panel,x,y,z+4,12,2,1,black).rotation.z=Math.sin(x+y)*2
 }
 // Seen alone, the panel stands in front of the same port wall as on the
 // bridge. The wall is built in metres, the panel in millimetres.
 const wall=new T.Group()
 if(!mount){
   const frame=builder(),bars=builder()
   const inside=new T.Matrix4().makeRotationY(-Math.PI/2).setPosition(1.65,.53,1.64)
   frame.within(inside,()=>bars.within(inside,()=>sideWall(frame,bars,-1)))
   frame.finish(wall);bars.finish(wall)
   wall.scale.setScalar(1000)
   room.add(wall)
 }
 const legs=builder(),stand=new T.Group(),foot=floorHeight+.53
 for(const x of [-.61,.61]){
   legs.girder(cabin.aluminium,vec(x,foot,-.135),vec(x,.42,-.135),vec(0,0,1),{width:.084,depth:.06,pitch:.095,cross:true})
   legs.box(cabin.aluminium,x,foot+.004,-.105,.15,.008,.15)
 }
 stand.position.set(750,-475,0);stand.scale.setScalar(1000)
 panel.add(legs.finish(stand))
 box(panel,750,475,-70,1540,990,112,'#4a5250',22)
 box(panel,750,475,-26,1534,984,44,edge,12)
 box(panel,750,475,-19,1512,962,32,'#2b302e',9)
 mesh(panel,new T.PlaneGeometry(1500,950),texture(1500,950,engraving),750,475,0)
 for(const x of [19,1481])for(let y=24;y<950;y+=82)screw(x,y,4)
 for(const x of [56,474,520,978,1026,1444])for(const y of [401,892])screw(x,y,4)
 const needles=new T.Group()
 room.add(needles)
 function needle(x,y,length){
   const arm=moves(new T.Group())
   needles.add(arm)
   arm.position.set(x,-y,0)
   box(arm,0,-length*.34,0,6,length*1.28,4,ivory,2)
   round(arm,0,0,4,11,10,brass)
   round(arm,0,0,10,5,3,black)
   return arm
 }
 for(const x of [188,1312]){
   ring(panel,x,225,6,127,13,black)
   ring(panel,x,225,17,114,4,edge)
   ring(panel,x,225,12,136,3,steel)
   for(const dx of [-89,89])for(const dy of [-89,89])screw(x+dx,225+dy,20)
 }
 const altitude=needle(188,225,101),speed=needle(1312,225,101),rate=needle(455,225,113)
 box(rate,0,-119,0,2.5,18,2,ivory)
 const bubble=moves(pivot(919,-110,7))
 box(bubble,0,386,0,56,22,14,'#69804a',7)
 const valves=[]
 for(let i=0;i<12;i++){
   const x=valve(i)
   round(panel,x,624,6,11,9,edge)
   round(panel,x,624,12,8,7,'#7f2715')
   valves.push(moves(box(panel,x,716,17,28,37,32,black,6)))
 }
 function wheel(x,y,r,thickness){
   const g=pivot(x,y,37)
   for(let i=0;i<4;i++)box(g,0,0,0,r*2,thickness,thickness,steel,3).rotation.z=i*Math.PI/4
   ring(g,0,0,0,r,thickness,steel)
   round(g,0,0,0,r*.16,36,edge)
   round(g,0,0,20,r*.10,18,black)
   return g
 }
 wheel(277,798,46,6)
 const elevator=moves(pivot(628,670,37),true)
 // The drilled rim runs on behind the housing, so its ends stay hidden.
 const reach=118*rad,rim=new T.Shape().absarc(0,0,203,-reach,reach).absarc(0,0,173,reach,-reach,true)
 for(let i=-12;i<=12;i++)rim.holes.push(new T.Path().absarc(188*Math.cos(i*9*rad),188*Math.sin(i*9*rad),6,0,Math.PI*2))
 mesh(elevator,sheet(rim,[],10,40),steel,0,0,-5)
 for(let i=-2;i<=2;i++){
   const spoke=new T.Group()
   elevator.add(spoke);spoke.rotation.z=i*30*rad
   box(spoke,94,0,0,188,14,14,steel,4)
 }
 round(elevator,0,0,0,33,33,edge)
 round(elevator,0,0,18,24,22,black)
 for(const angle of [-.72,.09])ring(elevator,0,0,0,188,20,'#5c3a22',.63).rotation.z=angle
 // A contrasting grip marks the centre spoke as the wheel turns.
 round(elevator,188,0,17,17,21,brass)
 round(elevator,188,0,31,12,8,ivory)
 box(panel,575,669,71,98,404,32,'#657269',6)
 box(panel,618,669,93,22,410,20,steel,4)
 for(let i=0;i<10;i++)round(panel,563,492+i*39,91,15,9,black)
 const pointer=moves(mesh(panel,new T.ConeGeometry(16,36,4).rotateZ(-Math.PI/2),ivory,878,670,10))
 const bars=[]
 for(let i=0;i<3;i++){
   bars.push(moves(box(panel,tank(i),600,4,41,1,6,'#bbd3ad')))
   box(panel,tank(i),748,23,82,28,45,'#20251e',9)
   box(panel,tank(i),748,46,65,4,3,edge)
 }
 function counter(x,y,w,h){
   const map=texture(w,h,()=>{})
   mesh(panel,new T.PlaneGeometry(w,h),map,x,y,3)
   const c=map.image.getContext('2d')
   let last
   return value=>{
     if(last===value)return
     last=value
     c.fillStyle=black;c.fillRect(0,0,w,h)
     c.fillStyle=ivory;c.font='bold '+Math.floor(h*.82)+'px monospace'
     c.fillText(value,w/2,h/2)
     map.needsUpdate=true
   }
 }
 const total=counter(1234,862,285,38),metres=counter(188,268,78,25),units=counter(188,306,106,22)
 // Warm task lamps stay on independently of the outside light.
 for(const x of [310,1190]){
   box(panel,x,6,48,266,32,106,'#253029',11)
   box(panel,x,24,72,231,8,44,ivory,3).material=cabin.tube
 }
 function update(s){
   const height=cabAltitude(s)
   const factor=height>400?1000:100
   units('×'+factor+' m')
   altitude.rotation.z=(135-270*clamp(height/(4*factor),-1,1))*rad
   speed.rotation.z=(135-270*Math.min(Math.abs(s.speed)*3.6/120,1))*rad
   rate.rotation.z=rateAngle(s.vz)-90*rad
   bubble.rotation.z=clamp(s.pitch,-15,15)/30
   elevator.rotation.z=wheelAngle(s)*rad
   pointer.position.y=-670+s.elevatorAngle*130/30
   const [fore,aft]=s.ballast
   const levels=[aft,(aft+fore)/2,fore]
   levels.forEach((kg,i)=>{
     bars[i].scale.y=Math.max(.01,kg/1100*149)
     bars[i].position.y=-673+bars[i].scale.y/2
   })
   valves.forEach((v,i)=>v.position.y=-716+Math.max(0,1-s.gas[i]/135)*57)
   total(String(fore+aft).split('').join(' ')+' kg')
   const reading=Math.round(height)
   metres(reading<0?String(reading):String(reading).padStart(4,'0'))
 }
 if(mount){
   panel.position.set(-750,475,0)
   needles.position.set(-750,475,14)
   mount.add(panel,needles)
   return update
 }
 const batch=gather(room,{frames:[wall,panel],movers})
 // From the panel, standing alone, to its place on the bridge.
 const site=new T.Matrix4().makeRotationY(Math.PI/2).scale(vec(.001,.001,.001)).setPosition(bench.x,-.53,bench.z)
 const toRoom=new T.Matrix4()
 return (renderer,s,w,h,outdoors)=>{
   const {scale,y}=panelSize(w,h)
   eye.aspect=w/h;eye.fov=2*Math.atan(h/(4000*scale))/rad;eye.updateProjectionMatrix()
   eye.position.z=2000
   const lift=(h/2-y)/scale
   panel.position.set(-750,475+lift,0)
   // Project the raised needles onto the engraved coordinates from the eye.
   const depth=14,shrink=(eye.position.z-depth)/eye.position.z
   needles.position.copy(panel.position).multiplyScalar(shrink)
   needles.position.z=depth
   needles.scale.setScalar(shrink)
   wall.position.y=lift
   update(s)
   room.updateMatrixWorld()
   toRoom.makeTranslation(0,-lift,0).premultiply(site)
   const unfinished=lightCabin(renderer,{...outdoors,state:s},{scene:room,eye:eye.position,toRoom,moved:batch.follow()})
   renderer.autoClear=false
   renderer.clearDepth()
   renderer.render(room,eye)
   renderer.autoClear=true
   return unfinished
 }
}
