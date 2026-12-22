// Run with node checks/wind-audit.mjs. Fixed Rome dates, clear sky, no UI.
import {cabAltitude} from '../src/cab.js'
import {start,step,hullWind} from '../src/simulation.js'
import {tracks,terrainHeight,waterLevel} from '../src/terrain.js'
import {conditions} from '../src/conditions.js'
import {windAt} from '../src/wind.js'

const july=hour=>Date.UTC(2026,6,15,hour-2)
const round=x=>Number(x.toFixed(3))
const kmh=x=>round(x*3.6)
const p95=xs=>xs.sort((a,b)=>a-b)[Math.floor(.95*xs.length)]
function survey(label,points,clock,mission){
 const speed=[],up=[],cross=[],yaw=[]
 for(const [east,north,alt,heading,time] of points){
  const a=heading*Math.PI/180
  const w=hullWind({east,north,alt,heading,roll:0,pitch:0,time,mission,worldTime:clock+time*1000})
  speed.push(Math.hypot(w.wind.east,w.wind.north))
  up.push(Math.abs(w.wind.up))
  cross.push(Math.abs(w.wind.east*Math.cos(a)-w.wind.north*Math.sin(a)))
  yaw.push(Math.abs(w.yaw))
 }
 return {label,n:up.length,meanKmh:kmh(speed.reduce((a,b)=>a+b)/speed.length),
   cross95Kmh:kmh(p95(cross)),up95Kmh:kmh(p95(up)),maxUpAbsKmh:kmh(Math.max(...up)),flowYaw95DegSec:round(p95(yaw))}
}
// Probe level hulls along chart lines at nominal 75.6 km/h, without simulating turns.
function* track(path,alt){
 let distance=0
 for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],dx=path[i][0]-x,dy=path[i][1]-y,len=Math.hypot(dx,dy)
  for(let d=0;d<len;d+=21)yield [x+dx*d/len,y+dy*d/len,alt,Math.atan2(dx,dy)*180/Math.PI,(distance+d)/21]
  distance+=len
 }
}
// Same altitude above the local surface, over steep land. Diagnostic only.
function* slopes(){
 for(let x=-11000;x<=8000;x+=200)for(let y=-14000;y<=6000;y+=200){
  const h=terrainHeight(x,y)
  if(waterLevel(x,y)!=null||h<50||h>800)continue
  if(Math.hypot(terrainHeight(x+100,y)-terrainHeight(x-100,y),terrainHeight(x,y+100)-terrainHeight(x,y-100))>80)
   yield [x,y,h+200,171,0]
 }
}
const rows=[]
for(const hour of [7,11,15,22]){
 rows.push(survey('Como '+hour,track(tracks[0],200),july(hour),1))
 rows.push(survey('Slopes '+hour,slopes(),july(hour),0))
}
for(const alt of [180,600])rows.push(survey('Mandello '+alt+'m 15',track(tracks[1],alt),july(15),2))
console.table(rows)

// Controlled hands-off departure at the host tick rate.
function departure(clock,sample=windAt){
 const s=start(0)
 let altitude=0,heading=0,elevator=0
 for(let i=0;i<90*30;i++){
  s.worldTime=clock+Math.round(s.time*1000)
  step(s,1/30,sample)
  if(s.end)throw Error(s.end)
  altitude=Math.max(altitude,Math.abs(cabAltitude(s)-s.height))
  heading=Math.max(heading,Math.abs(s.heading-s.target))
  elevator=Math.max(elevator,Math.abs(s.elevatorAngle))
 }
 return {east:s.east,north:s.north,altitude,heading,elevator}
}
const calm=departure(july(15),()=>({east:0,north:0,up:0}))
console.table([july(7),july(11),july(15),july(22),Date.UTC(2026,0,15,14)].map(clock=>{
 const {east,north,altitude,heading,elevator}=departure(clock)
 return {Rome:conditions(clock).clock,month:new Date(clock).getUTCMonth()+1,
   deltaE:round(east-calm.east),deltaN:round(north-calm.north),
   peakAltError:round(altitude),peakHeadingError:round(heading),peakElevator:round(elevator)}
}))
console.log('Still air',calm)

// Can moving sideways buy a better ride? Compare parallel tracks over water
// on the first straight reach. Ground speed assumes ideal crab at 75.6 km/h.
const lanes=[]
for(const hour of [7,15])for(const offset of [-300,0,300]){
 const path=tracks[0].slice(0,2).map(([x,y])=>[x+offset,y])
 let total=0,count=0
 for(const [east,north,alt,heading,time] of track(path,200)){
  if(waterLevel(east,north)!==0)throw Error('Lane leaves water at '+east+' '+north)
  const {wind:w}=hullWind({east,north,alt,heading,roll:0,pitch:0,time,mission:1,worldTime:july(hour)+time*1000})
  const a=heading*Math.PI/180
  const along=w.east*Math.sin(a)+w.north*Math.cos(a)
  const across=w.east*Math.cos(a)-w.north*Math.sin(a)
  total+=along+Math.sqrt(21**2-across**2)
  count++
 }
 lanes.push({hour,offset,meanProgressKmh:kmh(total/count)})
}
console.table(lanes)
