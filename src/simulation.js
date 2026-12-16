import {windAt} from './wind.js'
import {terrainHeight,sights,havens,destination,departure,region} from './terrain.js'
const rad=Math.PI/180
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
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

export const frontGondola={forward:34,down:14,length:18}
export function gondolaPosition(s){
 const {forward,down}=bodyAxes(s)
 const offset=i=>frontGondola.forward*forward[i]+frontGondola.down*down[i]
 return {east:s.east+offset(0),north:s.north+offset(1)}
}

export function hullWind(s,sample=windAt){
 const {forward,right,down}=bodyAxes(s)
 const length=75,width=11,height=11
 let east=0,north=0,up=0,pitch=0,roll=0,yaw=0
 for(const x of [-length,length])for(const y of [-width,width])for(const z of [-height,height]){
   const offset=i=>x*forward[i]+y*right[i]+z*down[i]
   const w=sample(s.east+offset(0),s.north+offset(1),s.alt+offset(2),s.time,s.mission)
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
 return {wind:{east:east/8,north:north/8,up:up/8},
   roll:roll/(8*rad*(width**2+height**2)),
   pitch:pitch/(8*rad*(length**2+height**2)),
   yaw:yaw/(8*rad*(length**2+width**2))}
}

export const routes=[
 {name:'Lake passage',height:180,target:356},
 {name:'Upper crossing',height:600,target:2}
]
export function start(mission=1,route=0) {
 const north=departure({mission})
 const plan=mission===2?routes[route]:{target:0,height:200}
 return {mission,route,divert:false,cargo:mission===2?60:0,drift:null,corrected:false,hot:false,
   east:0,north,alt:plan.height,heading:plan.target,pitch:0,roll:0,time:0,speed:21,vz:0,rate:0,
   target:plan.target,height:plan.height,throttle:[70,70,70,70],temp:[75,75,75,75],fuel:1800,
   ballast:[1100,1100],gas:Array(12).fill(150),rudder:0,elevator:0,
   plot:[],waypoint:null,fix:null,estimate:[0,north],order:null,paused:false,end:'',stable:0,mooring:null}
}
export function step(s,dt) {
 if(s.end||s.paused)return
 if(s.mooring!==null){
   s.mooring=Math.min(1,s.mooring+dt/3)
   if(s.mooring===1 && s.mission===2){
     s.end=s.divert?'Diverted safely with cargo':s.corrected?'Machine parts delivered':'Delivered without drift correction'
     if(!s.divert)s.cargo=0
   }else if(s.mooring===1)s.end=s.fix?'Dispatch delivered':'Delivered without visual fix'
   return
 }
 s.time+=dt
 const engines=s.fuel>0?s.throttle:[0,0,0,0]
 // Astern is geared for manoeuvring. Opposing engines still burn fuel.
 const thrust=engines.reduce((a,b)=>a+b,0)/400
 const load=engines.reduce((a,b)=>a+Math.abs(b),0)/400
 const cruise=thrust<0?-8*Math.sqrt(-thrust):25.1*Math.sqrt(thrust)
 s.speed+=(cruise-s.speed)*dt/13
 s.fuel=Math.max(0,s.fuel-load*.046*dt)
 s.temp=s.temp.map((t,i)=>t+(25+Math.abs(engines[i])*.72-t)*dt/25)
 if(s.temp.some(t=>t>90))s.hot=true
 const air=hullWind(s)
 const wind=s.wind=air.wind
 const turn=clamp(((s.target-s.heading+540)%360-180)*.15,-2,2)
 const asym=(engines[0]+engines[1]-engines[2]-engines[3])*.002
 s.rate+=((s.rudder?2*s.rudder*s.speed:turn*Math.abs(s.speed))/21+asym+air.yaw-s.rate)*dt/3
 s.heading=wrap(s.heading+s.rate*dt)
 if(s.rudder)s.target=wrap(s.heading+s.rate*3)
 s.roll+=(s.rate*2+2*air.roll-s.roll)*dt/2
 const lift=wind.up+(2200-s.cargo-s.ballast[0]-s.ballast[1]+1800-s.fuel+(s.gas.reduce((a,b)=>a+b)-1800)*13)*.006
 const trim=(s.ballast[1]-s.ballast[0])*.03
 const climb=clamp((s.height-s.alt)*.09,-3,3)
 s.pitch+=((s.elevator?9*s.elevator:clamp((climb-lift)*3,-9,9))+trim+3*air.pitch-s.pitch)*dt/3
 s.vz+=(Math.abs(s.speed)*Math.sin(s.pitch*rad)+lift-s.vz)*dt/3
 s.alt+=s.vz*dt
 if(s.elevator)s.height=clamp(s.alt+5*s.vz,20,3000)
 const dx=Math.sin(s.heading*rad)*s.speed*dt,dn=Math.cos(s.heading*rad)*s.speed*dt
 s.estimate[0]+=dx;s.estimate[1]+=dn
 s.east+=dx+wind.east*dt;s.north+=dn+wind.north*dt
 s.groundSpeed=Math.hypot(dx/dt+wind.east,dn/dt+wind.north)
 for(let l=-70;l<=70;l+=10){
   if(s.alt+l*Math.sin(s.pitch*rad)<12+terrainHeight(s.east+l*Math.sin(s.heading*rad),s.north+l*Math.cos(s.heading*rad)))s.end='Ground contact'
 }
 if(s.east<region.west||s.east>region.east||s.north>region.north||s.north<region.south)s.end='Outside the flight region'
 const dock=destination(s),gondola=gondolaPosition(s)
 s.inZone=Math.abs(gondola.east-dock.east)<=dock.halfWidth&&Math.abs(gondola.north-dock.north)<=dock.halfLength
 s.stable=s.inZone&&s.alt>=15&&s.alt<=45&&s.groundSpeed<2.22&&Math.abs(s.vz)<.5?s.stable+dt:0
}
export function operate(s,k,c) {
 const v=c.value
 if(s.end||s.paused||s.mooring!==null||!Number.isFinite(v))return
 const oldTarget=s.target,oldHeight=s.height
 if(k===1){
   if(c.type==='divert'&&s.mission===2&&Number.isInteger(v)&&havens[v]){
     s.haven=v
     s.divert=!s.divert
     s.inZone=false;s.stable=0;s.waypoint=null;s.proposal=null
   }
   if(c.type==='deliver'&&s.stable>=3){s.mooring=0;s.speed=s.groundSpeed=s.vz=0;s.throttle.fill(0)}
   if(c.type==='order'||c.type==='course'){
     const station=c.type==='order'?2:3
     s.order={station,value:station===2?wrap(v):clamp(v,20,3000),accepted:false}
   }
 }
 if(s.order?.station===k&&c.type==='accept'){
   s.order.accepted=true
   s[k===2?'target':'height']=s.order.value
 }
 if(k===2){
   if(c.type==='target')s.target=wrap(v)
   if(c.type==='rudder')s.rudder=clamp(v,-1,1)
 }
 if(k===3){
   if(c.type==='height')s.height=clamp(v,20,3000)
   if(c.type==='elevator')s.elevator=clamp(v,-1,1)
   if(c.type==='dump'&&(v===0||v===1))s.ballast[v]=Math.max(0,s.ballast[v]-20)
   if(c.type==='vent')s.gas=s.gas.map(m=>Math.max(0,m-.1))
 }
 if(s.drift&&(oldTarget!==s.target||oldHeight!==s.height))s.corrected=true
 if(k===4&&c.type==='power')s.throttle=s.throttle.map((p,i)=>c.index===i||c.index===-1?clamp(v,-100,100):p)
 if(k===5){
   if(c.type==='waypoint'&&Number.isFinite(c.north))s.waypoint=[clamp(v,region.west,region.east),clamp(c.north,region.south,region.north)]
   if(c.type==='share'&&s.waypoint)s.proposal=wrap(Math.round(Math.atan2(s.waypoint[0]-s.estimate[0],s.waypoint[1]-s.estimate[1])/rad))
   if(c.type==='clear'){s.plot=[];s.waypoint=null;s.proposal=null}
   if(c.type==='sight'&&Number.isInteger(v)&&sights[v]){
     const l=sights[v],x=l.east-s.east,y=l.north-s.north
     if(Math.hypot(x,y)>4500)return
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
     s.fix={at:s.time,point:[...s.estimate]}
   }
 }
}
