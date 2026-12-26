import {frontGondola,cabAltitude,cabBottomDown} from './cab.js'
import {engineState,advanceEngines} from './engines.js'
import {engineBound} from './flightControls.js'
import {freeFlight} from './sandbox.js'
import {raceDuration,raceStation} from './railways.js'
import {scenario,weatherAt,transmission,windAir} from './weather.js'
import {flightState,advance} from './flight.js'
import {windAt} from './wind.js'
import {terrainHeight,sights,havens,destination,departure,region} from './terrain.js'
import {clamp} from './math.js'
const rad=Math.PI/180
const wrap=x=>(x%360+360)%360
// Body axes are forward, starboard and down. Positive pitch raises the
// nose, positive roll lowers starboard, positive yaw turns clockwise.
function bodyAxes(s){
 const h=s.heading*rad,p=s.pitch*rad,r=s.roll*rad
 const sh=Math.sin(h),ch=Math.cos(h),sp=Math.sin(p),cp=Math.cos(p),sr=Math.sin(r),cr=Math.cos(r)
 const forward=[sh*cp,ch*cp,sp]
 const right=[ch*cr+sh*sp*sr,-sh*cr+ch*sp*sr,-cp*sr]
 const down=[-ch*sr+sh*sp*cr,sh*sr+ch*sp*cr,-cp*cr]
 return {forward,right,down}
}

export {frontGondola}
export function gondolaPosition(s){
 const {forward,down}=bodyAxes(s)
 const offset=i=>frontGondola.forward*forward[i]+frontGondola.down*down[i]
 return {east:s.east+offset(0),north:s.north+offset(1)}
}

export function hullWind(s,sample=windAt){
 const {forward,right,down}=bodyAxes(s)
 const air=s.worldTime==null?undefined:windAir(s)
 const solarGain=air?.beam?1.8*air.heat*air.beam(s.east,s.north,s.alt):0
 const length=75,width=11,height=11
 let east=0,north=0,up=0,pitch=0,roll=0,yaw=0
 for(const x of [-length,length])for(const y of [-width,width])for(const z of [-height,height]){
   const offset=i=>x*forward[i]+y*right[i]+z*down[i]
   const w=sample(s.east+offset(0),s.north+offset(1),s.alt+offset(2),s.time,s.mission,air)
   east+=w.east; north+=w.north; up+=w.up
   const project=a=>w.east*a[0]+w.north*a[1]+w.up*a[2]
   const f=project(forward),b=project(right),d=project(down)
   // Sum r × wind. Symmetry cancels uniform translation.
   roll+=y*d-z*b
   pitch+=z*f-x*d
   yaw+=x*b-y*f
 }
 // Divide by the second moment of the eight corners to fit the rigid
 // rotation of the flow (degrees/s). Flight controls damp this response.
 return {solarGain,wind:{east:east/8,north:north/8,up:up/8},
   roll:roll/(8*rad*(width**2+height**2)),
   pitch:pitch/(8*rad*(length**2+height**2)),
   yaw:yaw/(8*rad*(length**2+width**2))}
}

// Lake Como is on summer time (UTC+2) for the first three flights and on winter time (UTC+1) for the pass.
export const missionPlans={
 1:{target:171,height:200,worldStart:Date.UTC(2026,6,15,9),sky:'clear'},
 2:{target:62,height:180,worldStart:Date.UTC(2026,9,15,13),sky:'squall'},
 3:{target:13,height:400,worldStart:Date.UTC(2026,4,15,13),sky:'shower'},
 4:{target:125,height:1533,speed:76,worldStart:Date.UTC(2026,0,15,14),sky:'golden'}
}
const cruisePower=u=>1.15*u*(1430+11*u)/696
export function start(mission=1,_legacyRoute=0,spawn=freeFlight) {
 const free=mission===0
 const [east,north]=free?[spawn.east,spawn.north]:departure(mission)
 const plan=free?{target:spawn.heading,height:spawn.alt,speed:spawn.speed}:missionPlans[mission]
 const initialPower=plan.speed==null?70:clamp(cruisePower(plan.speed/3.6),0,100)
 const alt=(mission===3?raceStation.h+90:plan.height)+cabBottomDown
 return {mission,route:0,...(free?{spawn}:{}),weather:free?null:scenario(plan.sky),
   worldStart:plan.worldStart??null,divert:false,cargo:mission===2?60:0,drift:null,corrected:false,hot:false,
   east,north,alt,heading:plan.target,pitch:0,roll:0,time:0,speed:plan.speed==null?21:plan.speed/3.6,vz:0,rate:0,
   speedTarget:plan.speed??null,speedTrim:0,target:plan.target,height:plan.height,...engineState(Array(4).fill(initialPower)),temp:[75,75,75,75],fuel:1800,
   ballast:[1100,1100],...flightState(alt,east,north),rudder:0,elevator:0,
   plot:[],waypoint:null,fix:null,estimate:[east,north],order:null,paused:false,end:'',stable:0,mooring:null}
}
export function step(s,dt,sample=windAt) {
 if(s.end||s.paused)return
 if(s.mooring!==null){
   advanceEngines(s,dt)
   s.mooring=Math.min(1,s.mooring+dt/3)
   if(s.mooring===1 && s.mission===2){
     s.end=s.divert?'Diverted safely with cargo':s.corrected?'Machine parts delivered':'Delivered without drift correction'
     if(!s.divert)s.cargo=0
   }else if(s.mooring===1&&s.mission===3){
     s.end=s.time<raceDuration?'You beat the train':'The train arrived first'
   }else if(s.mooring===1&&s.mission===4){
     s.end='Landed at Varenna'
   }else if(s.mooring===1)s.end=s.fix?'Dispatch delivered':'Delivered without visual fix'
   return
 }
 s.time+=dt
 // Match nominal hull drag, then trim for air density, pitch and tail drag.
 if(s.speedTarget!=null&&s.fuel>0){
   const u=s.speedTarget/3.6,error=u-s.speed
   const power=cruisePower(u)+11*error+s.speedTrim
   if(Math.abs(power)<100||power*error<0)s.speedTrim=clamp(s.speedTrim+.55*error*dt,-30,30)
   s.throttle.fill(clamp(power,-100,100))
 }
 const engines=advanceEngines(s,dt)
 advance(s,dt,bodyAxes(s),hullWind(s,sample),engines)
 for(let l=-70;l<=70;l+=10){
   if(s.alt+l*Math.sin(s.pitch*rad)<12+terrainHeight(s.east+l*Math.sin(s.heading*rad),s.north+l*Math.cos(s.heading*rad)))s.end='Ground contact'
 }
 if(s.east<region.west||s.east>region.east||s.north>region.north||s.north<region.south)s.end='Outside the flight region'
 if(s.mission===0)return
 const dock=destination(s),gondola=gondolaPosition(s)
 s.inZone=Math.abs(gondola.east-dock.east)<=dock.halfWidth&&Math.abs(gondola.north-dock.north)<=dock.halfLength
 const altitude=cabAltitude(s)
 s.stable=s.inZone&&altitude>=15&&altitude<=45&&s.groundSpeed<2.22&&Math.abs(s.vz)<.5?s.stable+dt:0
}
export function operate(s,k,c,bindings={}) {
 const v=c.value
 if(s.end||s.paused||s.mooring!==null||!Number.isFinite(v))return
 const oldTarget=s.target,oldHeight=s.height
 if(k===1){
   if(c.type==='divert'&&s.mission===2&&Number.isInteger(v)&&havens[v]){
     s.haven=v
     s.divert=!s.divert
     s.inZone=false;s.stable=0;s.waypoint=null;s.proposal=null
   }
   if(c.type==='deliver'&&s.mission!==0&&s.stable>=3){s.mooring=0;s.speed=s.slip=s.groundSpeed=s.vz=0;s.throttle.fill(0)}
   if(c.type==='speed'&&!engineBound(bindings,-1)){
     s.engineLag.fill(0)
     s.speedTarget=clamp(v,0,120)
     s.speedTrim=0
   }
   if(c.type==='order'||c.type==='course'){
     const station=c.type==='order'?2:3
     if(bindings[station===2?'rudder':'elevator'])return
     const order={station,value:station===2?wrap(v):clamp(v,20,3000),accepted:true}
     s.order=order
     if(station===2){
       s.target=order.value
       s.freeHelm=false
       s.rudder=0
     }
     if(station===3){
       s.height=order.value
       s.freePitch=false
       s.elevator=0
     }
   }
 }
 if((k===2&&!bindings.rudder)||(k===3&&!bindings.elevator)){
   const helm=k===2,control=helm?'rudder':'elevator',free=helm?'freeHelm':'freePitch'
   const current=s[free]?s[control]:s[control+'Angle']/26
   if(helm&&c.type==='target')s.target=wrap(v)
   if(c.type==='free'||(helm&&c.type==='target')){
     s[free]=c.type==='free'&&!!v
     s[control]=s[free]?current:0
   }
   if(c.type===control||c.type==='nudge'){
     s[control]=clamp(c.type==='nudge'?current+v/26:v,-1,1)
     s[free]=true
   }
 }
 if(k===3){
   if(c.type==='dump'&&(v===0||v===1))s.ballast[v]=Math.max(0,s.ballast[v]-20)
   if(c.type==='evenDrop'&&s.ballast.every(kg=>kg>=10))s.ballast=s.ballast.map(kg=>kg-10)
   if(c.type==='cell'&&Number.isInteger(v)&&v>=0&&v<12)s.gas[v]=Math.max(0,s.gas[v]-1.2)
   if(c.type==='vent')s.gas=s.gas.map(m=>Math.max(0,m-.1))
 }
 if(s.drift&&(oldTarget!==s.target||oldHeight!==s.height))s.corrected=true
 if(k===4&&c.type==='power'&&Number.isInteger(c.index)&&c.index>=-1&&c.index<4&&!engineBound(bindings,c.index)){
   // A manual order starts its own reaction time, independent of speed hold.
   if(s.speedTarget!=null)s.engineLag.fill(0)
   delete s.suspendedSpeed
   s.speedTarget=null
   s.throttle=s.throttle.map((p,i)=>c.index===i||c.index===-1?clamp(v,-100,100):p)
 }
 if(k===5){
   if(c.type==='waypoint'&&Number.isFinite(c.north))s.waypoint=[clamp(v,region.west,region.east),clamp(c.north,region.south,region.north)]
   if(c.type==='share'&&s.waypoint)s.proposal=wrap(Math.round(Math.atan2(s.waypoint[0]-s.estimate[0],s.waypoint[1]-s.estimate[1])/rad))
   if(c.type==='clear'){s.plot=[];s.waypoint=null;s.proposal=null}
   if(c.type==='sight'&&Number.isInteger(v)&&sights[v]){
     const l=sights[v],x=l.east-s.east,y=l.north-s.north
     s.sightIssue=''
     if(Math.hypot(x,y)>4500){s.sightIssue='Outside sighting range';return}
     const from=[s.east,s.north,s.alt-13],to=[l.east,l.north,terrainHeight(l.east,l.north)+25]
     if(!transmission([],from,to,true)){s.sightIssue='Hidden by terrain';return}
     if(transmission(weatherAt(s),from,to)<.05){s.sightIssue='Obscured by weather';return}
     const a={i:v,b:wrap(Math.round(Math.atan2(x,y)/rad+Math.sin(s.time)*.45)),time:s.time}
     const b=s.plot.at(-1)
     s.plot=[...s.plot.slice(-3),a]
     if(!b||s.time-b.time>30||b.i===v)return
     const prev=sights[b.i],t=a.b*rad,u=b.b*rad,d=Math.sin(t-u)
     if(Math.abs(d)<.25)return
     const r=((prev.east-l.east)*Math.cos(u)-(prev.north-l.north)*Math.sin(u))/d
     const point=[l.east+r*Math.sin(t),l.north+r*Math.cos(t)]
     if(s.mission===2&&s.fix){
       const dt=s.time-s.fix.at
       if(dt>=30)s.drift=point.map((x,i)=>(x-s.estimate[i])/dt)
       else if(!s.drift)return
     }
     s.estimate=point
     s.fix={at:s.time,worldTime:s.worldTime,point:[...s.estimate]}
   }
 }
}
