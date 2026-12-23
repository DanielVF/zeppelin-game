import squall from './weatherScenes/squall.js'
import alpine from './weatherScenes/alpine.js'
import golden from './weatherScenes/golden.js'
// All positions and heights use the flight chart's metre grid. Weather time
// counts seconds since departure, independent of the host's wall clock.
import {noise,terrainHeight,waterLevel,region} from './terrain.js'
import {conditions} from './conditions.js'
import {windAt} from './wind.js'

const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
export const kinds=['deck','fog','ridge','cumulus','rain']
export const environment={
 seed:[1,99999,1,42],haze:[0,2,.05,1],temperature:[-10,35,1,15],dew:[-20,30,1,12],
 lake:[2,28,1,12],wetness:[0,1,.05,.6],stability:[0,1,.05,.5],solar:[0,1,.05,1],
 inversion:[30,4000,10,2400]
}
export const parameters={
 base:[-200,4500,5,320],top:[10,5000,5,550],coverage:[0,1,.01,.84],visibility:[40,5000,10,180],
 scale:[120,5000,20,1200],softness:[10,600,10,130],variation:[0,500,5,45],detail:[0,1,.05,.65],
 wind:[0,2,.05,1],east:[region.west,region.east,50,0],north:[region.south,region.north,50,0],radius:[0,40000,50,0],
 growth:[0,2,.05,1],decay:[0,2,.05,1],rain:[0,1,.05,0]
}
const defaults=ranges=>Object.fromEntries(Object.entries(ranges).map(([k,r])=>[k,r[3]]))
export const layer=(settings={})=>({...defaults(parameters),kind:'deck',keys:[],...settings})
export const presets={
 clear:['Clear air',[]],
 golden,alpine,squall,
 spring:['Spring cumulus',[
  {kind:'cumulus',base:1050,top:1860,variation:140,coverage:.46,scale:1300,visibility:140}],
  {haze:.45,temperature:19,dew:13,lake:14,stability:.12,inversion:2200}],
 deck:['Broken ceiling',[{coverage:.64}]],
 white:['Above the White Sea',[
  {base:520,top:1200,coverage:1,variation:125,scale:1800},
  {base:2650,top:2950,coverage:.46,visibility:670,scale:2400}]],
 shore:['Disappearing shoreline',[
  {east:3350,north:4650,radius:7300,keys:[{at:360,coverage:.98,base:160},{at:840,coverage:.53,base:380}]}]],
 lakefog:['Lake-wide fog',[
  {kind:'fog',base:0,top:105,variation:18,scale:320,softness:50,east:-6965,north:-192,coverage:1,visibility:100}],
  {temperature:5,dew:4,lake:12,wetness:.94,inversion:180}],
 autumn:['Autumn departure',[
  {kind:'fog',base:0,top:45,variation:18,scale:320,softness:50,east:-6965,north:-192,radius:2300,coverage:.95,
   keys:[{at:600,base:30,top:95,coverage:.72},{at:1800,base:75,top:145,coverage:.22}]},
  {kind:'fog',base:0,top:90,variation:25,scale:450,east:-6340,north:-5100,radius:3100,coverage:.74}],
  {temperature:5,dew:4,lake:12,wetness:.94,inversion:180}],
 summer:['Summer over the Grigne',[
  {kind:'ridge',base:760,top:1280,variation:110,scale:840,east:10200,north:800,radius:8500},
  {kind:'cumulus',base:1480,top:2450,variation:200,coverage:.71,scale:1400}],
  {temperature:24,dew:19,lake:20,stability:.24,inversion:2700}],
 shower:['Passing shower',[
  {kind:'rain',base:0,top:830,variation:0,visibility:1250,rain:.84,scale:1500,east:-5700,north:-2900,radius:4800,coverage:.85,
   keys:[{at:480,rain:1,north:-6000},{at:900,rain:0,north:-10000}]},
  {base:830,top:1610,coverage:.93,variation:160,scale:2100,visibility:130}],
  {haze:1.35,wetness:1}]
}
export function scenario(id='clear'){
 const [,layers,air]=presets[id]
 return {...defaults(environment),...air,layers:structuredClone(layers.map(layer))}
}
function valid(obj,ranges,partial=false){
 return obj&&Object.entries(ranges).every(([k,[a,b]])=>partial&&!Object.hasOwn(obj,k)||
   Number.isFinite(obj[k])&&obj[k]>=a&&obj[k]<=b)
}
export function validWeather(w){
 if(!valid(w,environment)||!Array.isArray(w.layers)||w.layers.length>3||JSON.stringify(w).length>3200)return false
 if(Object.keys(w).some(k=>!Object.hasOwn(environment,k)&&k!=='layers'))return false
 return w.layers.every(l=>{
  if(!valid(l,parameters)||!kinds.includes(l.kind)||!Array.isArray(l.keys)||l.keys.length>6||
     Object.keys(l).some(k=>!Object.hasOwn(parameters,k)&&!['kind','keys'].includes(k)))return false
  let last=0,p=l
  if(p.top-p.base<10)return false
  for(const key of l.keys){
   if(!valid(key,parameters,true)||!Number.isFinite(key.at)||key.at<=last||key.at>86400||
      Object.keys(key).some(k=>k!=='at'&&!Object.hasOwn(parameters,k)))return false
   p={...p,...key}
   if(p.top-p.base<10)return false
   last=key.at
  }
  return true
 })
}

export function interpolate(layer,t){
 let p={...layer,at:0}
 for(const key of layer.keys){
  if(t<key.at){
   const f=smooth((t-p.at)/(key.at-p.at))
   for(const k in key)if(k!=='at')p[k]+=(key[k]-p[k])*f
   break
  }
  p={...p,...key}
 }
 return p
}

// All clocked wind consumers share the same resolved layer geometry.
// Weather steering itself samples only the unperturbed departure field,
// so a moving rain shaft cannot feed back into its own position.
export function windAir(s){
 const sky=conditions(s.worldTime)
 if(!s.weather)return sky
 const layers=weatherAt(s)
 const beam=(e,n,h)=>sunlight(layers,sky,e,n,h)*s.weather.solar
 return {...sky,profile:s.weather,layers,beam}
}

export function weatherAt(s){
 const w=s.weather
 if(!w?.layers.length)return []
 const air=conditions(s.worldTime??Date.UTC(2026,5,15,7))
 const start=s.worldStart??(s.worldTime==null?Date.UTC(2026,5,15,7):s.worldTime-Math.round(s.time*1000))
 const steering={...conditions(start),profile:w}
 return w.layers.map((raw,i)=>{
  const l=interpolate(raw,s.time)
  // Use a stable steering current. Integrating a fresh gust times the
  // elapsed flight time would make whole banks jump in a long flight.
  const wind=windAt(raw.east,raw.north,(raw.base+raw.top)/2,0,s.mission,steering)
  const windEast=wind.east*l.wind,windNorth=wind.north*l.wind
  return {...l,air,w,time:s.time,windEast,windNorth,seed:w.seed+17*i,
    low:Math.max(Math.min(0,l.base),l.base-.3*l.variation),high:l.top+l.variation}
 }).sort((a,b)=>a.low-b.low)
}

// One vertical column, shared between CPU sight lines and GPU field maps.
export function column(l,e,n){
 const {scale,seed,variation,time:t,windEast:u,windNorth:v}=l
 const region=l.radius? smooth((l.radius-Math.hypot(e-l.east,n-l.north))/Math.max(l.softness,l.radius*.3)):1
 if(!region||!l.coverage)return null
 const x=(e-u*t)/scale+seed*37,y=(n-v*t)/scale+seed*11
 const broad=noise(x,y),roll=noise(2.7*x+t/320,2.7*y),fine=noise(x*6,y*6-t/190)
 const mass=.6*broad+.27*roll+.13*fine
 const edge=Math.min(.25,l.softness/scale+.045)
 const cover=smooth(.5+(mass-1-edge+(1+2*edge)*l.coverage)/(2*edge))
 let density=region*clamp(cover*l.growth*Math.exp(.6*(1-l.decay)))
 let base=Math.min(l.top-5,Math.max(l.low,l.base+variation*.3*(roll*2-1)))
 let top=l.top+variation*(mass*1.2+roll*.5+fine*.3-1)
 top=Math.max(base+5,top)
 // Wet, sheltered hollows retain a pool. The supply end stays tied to
 // the outlet as crosswind breaks the free edge into narrow streamers.
 if(l.kind==='fog'){
  const {w,air}=l
  const ground=terrainHeight(e,n)
  if(ground>=l.high)return null
  const water=waterLevel(e,n)!==null
  const speed=Math.hypot(u,v)
  const along=(x*u+y*v)/Math.max(.01,speed)
  const across=(y*u-x*v)/Math.max(.01,speed)
  const steam=water?clamp((w.lake-w.temperature)/10):0
  const cooled=water?clamp((w.dew-w.lake)/5):0
  const moist=smooth(1-(w.temperature-w.dew)/9)
  const tendril=noise(along*.95+t/110,across*4.2+roll*.7)
  const curls=noise(x*8+roll,y*9-t/42)
  let sun=air.heat*w.solar
  // Compare with the local skyline, keeping shaded inlets cool.
  for(const d of [350,1000,2500,5000]){
   if(terrainHeight(e+air.east*d,n-air.south*d)>air.elevation*d+ground){sun=0;break}
  }
  const supply=moist*(.32+.58*w.wetness+.34*cooled+.23*steam)*l.growth
  const loss=l.decay*(sun*(water?.36:.83)+.13*speed*(1-w.stability))
  const pool=clamp(supply-loss)
  const filaments=.36*tendril+.16*curls+.48*mass
  density=region*pool*smooth((filaments+.75*l.coverage+.19*pool-1.15)/.24)
  const lift=sun*l.decay*(water?.08:.38)
  base=l.base+lift*(l.top-l.base)
  top=Math.min(l.high,w.inversion,l.base+(l.top-l.base)*(.32+.65*pool)+variation*(filaments*2-1+steam*(curls-.45)))
  if(top<base+3)return null
 }
 if(l.kind==='rain'){
  // Continuous shafts below the parent deck. The footprint can move
  // independently using centre keyframes, or end aloft as virga.
  const bands=noise(x*3+roll*.4,y*3)
  density*=l.rain*(.42+.58*bands)
  if(l.base>0)base=Math.min(top-5,base+(1-bands)*(top-base)*.45*(1-l.rain))
 }
 if(l.kind==='ridge'||l.kind==='cumulus'){
  // Sample the windward shoulder under the source, allowing the column
  // to travel downwind during ascent. Only the fine structure advects freely.
  const {w,air}=l
  const cap=l.kind==='ridge'
  const age=cap?65:180
  const a=e-u*age,b=n-v*age
  const ground=terrainHeight(a,b)
  const dx=(terrainHeight(a+240,b)-terrainHeight(a-240,b))/480
  const dy=(terrainHeight(a,b+240)-terrainHeight(a,b-240))/480
  const spread=Math.max(0,w.temperature-w.dew)
  const moisture=smooth(1-spread/14)
  if(cap){
   const lift=(u*dx+v*dy)/Math.hypot(1,dx,dy)
   const shoulder=smooth((ground-l.base+550)/700)
   const supply=shoulder*moisture*smooth((lift+.28)/.78)
   density*=clamp(2.3*supply*l.growth)
   top=base+(top-base)*(.25+.75*supply)
  }else{
   const sun=clamp((air.elevation-air.east*dx+air.south*dy)/Math.hypot(1,dx,dy))
   const cycle=.5+.5*Math.sin(t/125+noise(a/1800,b/1800)*12)
   const heat=air.heat*w.solar*(.5+.7*sun)
   // Strongly unstable air can also form fair-weather cumulus over the plains.
   const plains=Math.max(0,.5-w.stability)
   const source=Math.max(plains,smooth((ground-90)/640))*heat*(1-.7*w.stability)
   const buoyancy=clamp(source*moisture*(1.6+cycle)*l.growth)
   base=Math.max(base,Math.min(l.top,ground*.65+125*spread))
   const dome=smooth((mass+.68*l.coverage-.73)/.47)
   density*=smooth(buoyancy*2.8)*dome
   top=Math.min(w.inversion,base+(top-base)*dome*(.28+.72*buoyancy))
  }
  if(top-base<6||density<.001)return null
 }
 return {base,top,density}
}

export function transmission(fields,from,to,terrain=false){
 const [e,n,h]=from,dx=to[0]-e,dy=to[1]-n,dz=to[2]-h
 const length=Math.hypot(dx,dy,dz),steps=Math.ceil(length/18)
 let depth=0
 for(let i=0;i<steps;i++){
  const f=(i+.5)/steps,x=e+dx*f,y=n+dy*f,z=h+dz*f
  if(terrain&&terrainHeight(x,y)>z)return 0
  for(const l of fields){
   if(z<l.low||z>l.high)continue
   const c=column(l,x,y)
   if(!c)continue
   const edge=Math.min(z-c.base,c.top-z)/(c.top-c.base)
   depth+=3*c.density*smooth(edge*10)*length/(l.visibility*steps)
  }
  if(depth>12)return 0
 }
 return Math.exp(-depth)
}

// Approximate beam attenuation at the middle of each intersected layer.
// This stays cheap enough to sample at every active thermal source.
export function sunlight(fields,air,e,n,h){
 if(air.elevation<=0)return 0
 let depth=0
 for(const l of fields){
  if(l.high<=h)continue
  const d=((Math.max(h,l.low)+l.high)/2-h)/air.elevation
  const c=column(l,e+air.east*d,n-air.south*d)
  if(c)depth+=3*Math.max(0,c.top-Math.max(h,c.base))*c.density/(l.visibility*air.elevation)
 }
 return Math.exp(-depth)
}
