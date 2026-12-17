import {validWeather} from './weather.js'
import {validTime} from './conditions.js'
import {start,step,operate,hullWind} from './simulation'
function newFlight(mission,route){
 const flight=start(mission,route)
 flight.speedTarget=Math.round(flight.speed*3.6)
 return flight
}
let sequence=0,s=newFlight(),crew={},generation=0
let steering
function release(p){
 if(!p)return
 if(steering===p){s.rudder=0;steering=null}
 p.station=0;p.gen=++generation
}
function claim(p,k){
 if(!Number.isInteger(k)||k<1||k>6||p.station===k)return
 release(p);p.station=k
}
function syncClock(){
 s.worldTime=s.worldStart===null?Date.now():s.worldStart+Math.round(s.time*1000)
}
function restart(mission,route){
 const anchor=s.worldStart===null?null:s.worldTime
 const weather=s.weather
 const keepConditions=mission!==3&&s.mission!==3
 s=newFlight(mission,route)
 if(keepConditions){
   s.weather=weather
   s.worldStart=anchor
 }
}
function publish(){syncClock();postMessage({...s,crew,tick:++sequence,generation})}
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
 if(c.type==='leave'){release(p);delete crew[id]}
 else if(c.type==='claim')claim(p,c.value)
 else if(c.type==='release')release(p)
 else if(c.type==='pause'&&id==='host'){s.paused=!s.paused;s.rudder=0}
 else if(c.type==='weather'&&id==='host'&&validWeather(c.value)){
   s.weather=c.value
   s.sightIssue=''
 }
 else if(c.type==='clock'&&id==='host'&&(c.value===null||validTime(c.value))){
   s.worldStart=c.value===null?null:c.value-Math.round(s.time*1000)
   syncClock()
   s.wind=hullWind(s).wind
 }
 else if(c.type==='restart'&&id==='host'){restart(s.mission,s.route);for(let a of Object.values(crew))a.gen=++generation}
 else if(c.type==='mission'&&id==='host'&&[1,2,3].includes(c.value)&&[0,1].includes(c.route)){
   restart(c.value,c.route)
   for(const a of Object.values(crew))a.gen=++generation
 }
 else if(p.station&&p.gen===c.gen){
   if(c.type==='rudder'&&!c.value&&steering!==p)return
   operate(s,p.station,c)
   if(c.type==='rudder'&&p.station===2&&Number.isFinite(c.value)){
     steering=c.value?p:null
     p.last=performance.now()
   }
 }
 if(s.pendingHeading!=null&&!Object.values(crew).some(a=>a.station===2)){
   operate(s,2,{type:'accept',value:0})
 }
 publish()
}
let last=performance.now(),acc=0,tick=0
setInterval(()=>{
 const now=performance.now(),dt=(now-last)/1000;last=now
 if(dt>1){s.paused=true;acc=0}
 else acc+=dt
 if(steering&&now-steering.last>300){s.rudder=0;steering=null}
 for(let n=0;n<5&&acc>=1/30;n++){
   syncClock()
   step(s,1/30);acc-=1/30
   if(++tick%3===0)publish()
 }
},12)
