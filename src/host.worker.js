import {createFlightControls} from './flightControls.js'
import {validPreset} from './sandbox.js'
import {validWeather} from './weather.js'
import {validTime} from './conditions.js'
import {start,step,operate,hullWind} from './simulation'
function newFlight(mission=0,route,spawn){
 const flight=start(mission,route,spawn)
 flight.speedTarget??=Math.round(flight.speed*3.6)
 return flight
}
const controls=createFlightControls()
let sequence=0,s=newFlight(),crew={},generation=0
function release(p){
 if(!p)return
 p.station=0;p.gen=++generation
}
function claim(p,k){
 if(!Number.isInteger(k)||k<1||k>6||p.station===k)return
 release(p);p.station=k
}
function syncClock(){
 s.worldTime=s.worldStart===null?Date.now():s.worldStart+Math.round(s.time*1000)
}
function replaceFlight(flight){
 s=flight
 controls.reset(s)
 for(const a of Object.values(crew))a.gen=++generation
}
function restart(mission,route){
 const anchor=s.worldStart===null?null:s.worldTime
 const weather=s.weather
 const keepConditions=mission!==3&&s.mission!==3
 replaceFlight(newFlight(mission,route,s.spawn))
 if(keepConditions){
   s.weather=weather
   s.worldStart=anchor
 }
}
function publish(){syncClock();postMessage({...s,crew,bindings:controls.bindings,tick:++sequence,generation})}
onmessage=({data:{id,c}})=>{
 let p=crew[id]
 if(c.type==='join'&&!p&&Object.keys(crew).length<6){
   p=crew[id]={id,name:String(c.name).slice(0,20),station:0,gen:0}
   if(id==='host'){
     if(c.saved)s=c.saved.flight
     claim(p,c.saved?.view.station??1)
   }
 }
 if(!p)return
 if(c.type==='leave'){controls.leave(s,id);release(p);delete crew[id]}
 else if(['bind','unbind','stick'].includes(c.type)){
   controls.command(s,p,c,performance.now())
   if(c.type==='stick')return // Publish at the normal snapshot rate.
 }
 else if(c.type==='claim')claim(p,c.value)
 else if(c.type==='release')release(p)
 else if(c.type==='pause'&&id==='host')s.paused=!s.paused
 else if(c.type==='weather'&&id==='host'&&validWeather(c.value)){
   s.weather=c.value
   s.sightIssue=''
 }
 else if(c.type==='clock'&&id==='host'&&(c.value===null||validTime(c.value))){
   s.worldStart=c.value===null?null:c.value-Math.round(s.time*1000)
   syncClock()
   s.wind=hullWind(s).wind
 }
 else if(c.type==='sandbox'&&id==='host'&&validPreset(c.value)){
   replaceFlight(newFlight(0,0,c.value.start))
   s.weather=c.value.weather
   s.worldStart=c.value.clock
 }
 else if(c.type==='restart'&&id==='host')restart(s.mission,s.route)
 else if(c.type==='mission'&&id==='host'&&[1,2,3].includes(c.value)&&[0,1].includes(c.route)){
   restart(c.value,c.route)
 }
 else if(p.station&&p.gen===c.gen){
   const previous=s.order
   operate(s,p.station,c,controls.bindings)
   if(s.order!==previous&&s.order?.station===2){
     // Invalidate wheel input still in transit when the captain takes over.
     for(const a of Object.values(crew))if(a.station===2)a.gen=++generation
   }
 }
 publish()
}
let last=performance.now(),acc=0,tick=0
setInterval(()=>{
 const now=performance.now(),dt=(now-last)/1000;last=now
 controls.expire(s,now)
 if(dt>1){s.paused=true;acc=0}
 else acc+=dt
 for(let n=0;n<5&&acc>=1/30;n++){
   syncClock()
   step(s,1/30);acc-=1/30
   if(++tick%3===0)publish()
 }
},12)
