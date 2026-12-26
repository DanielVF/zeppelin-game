import {onshore,restoreShore} from './onshore.js'
import {createFlightControls} from './flightControls.js'
import {validPreset} from './sandbox.js'
import {validWeather} from './weather.js'
import {chartTable} from './chartInk.js'
import {validTime} from './conditions.js'
import {missionPlans,start,step,operate,hullWind} from './simulation'
function newFlight(mission=0,spawn){
 const flight=start(mission,0,spawn)
 flight.speedTarget??=Math.round(flight.speed*3.6)
 return flight
}
const controls=createFlightControls(),table=chartTable()
let flightId=0,sequence=0,s=newFlight(),crew={},generation=0
function release(p){
 if(!p)return
 p.station=0;p.gen=++generation
}
function claim(p,k){
 if(!Number.isInteger(k)||k<1||k>onshore||p.station===k)return
 release(p);p.station=k
}
function syncClock(){
 s.worldTime=s.worldStart===null?Date.now():s.worldStart+Math.round(s.time*1000)
}
function replaceFlight(flight){
 s=flight
 flightId++
 controls.reset(s)
 table.turn()
 for(const a of Object.values(crew)){delete a.shore;a.gen=++generation}
}
function restart(mission){
 const anchor=s.worldStart===null?null:s.worldTime
 const weather=s.weather
 replaceFlight(newFlight(mission,s.spawn))
 if(mission===0){
   s.weather=weather
   s.worldStart=anchor
 }
}
let inked
function publish(){
 syncClock()
 const ink=table.marks
 postMessage({...s,flightId,crew,bindings:controls.bindings,chartView:table.view,tick:++sequence,generation,...(ink!==inked&&{ink})})
 inked=ink
}
onmessage=({data:{id,c}})=>{
 let p=crew[id]
 if(c.type==='join'&&!p&&Object.keys(crew).length<6){
   p=crew[id]={id,name:String(c.name).slice(0,20),station:0,gen:0}
   if(id==='host'){
     if(c.saved)s=c.saved.flight
     else if(c.firstFlight)s=newFlight(1)
     claim(p,c.saved?.view.station??1)
   }
 }
 if(!p)return
 if(c.type==='leave'){controls.leave(s,id);release(p);delete crew[id]}
 else if(['bind','unbind','stick'].includes(c.type)){
   controls.command(s,p,c,performance.now())
   if(c.type==='stick')return // Publish at the normal snapshot rate.
 }
 else if(c.type==='shore'){
   if(c.flightId===flightId)p.shore=restoreShore(c.value)
   return
 }
 else if(['chartView','ink','erase'].includes(c.type)){
   if(p.station===5&&(c.type!=='chartView'||c.flightId===flightId))table.command(c)
   return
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
   replaceFlight(newFlight(0,c.value.start))
   s.weather=c.value.weather
   s.worldStart=c.value.clock
 }
 else if(c.type==='restart'&&id==='host')restart(s.mission)
 else if(c.type==='mission'&&id==='host'&&Number.isInteger(c.value)&&Object.hasOwn(missionPlans,c.value)){
   restart(c.value)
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
