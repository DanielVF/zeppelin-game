// Visible condensation is diagnostic. It never feeds back into the wind or
// consumes one of the three weather-editor layers.
import {markClearance} from './clearance.js'
import {windVeil} from './breeze.js'
import {terrainHeight,noise} from './terrain.js'
import {windAt} from './wind.js'
import {windAir} from './weather.js'
import {clamp,smooth} from './math.js'

const {min,max,round,hypot,floor}=Math
const mix=(a,b,f)=>a+(b-a)*f
const cell=150,size=160,span=cell*size
const step=cell*8
const byte=x=>round(clamp(x)*255)

// Both scales use the same ground-anchored lattice. A camera pan must not
// change the current carrying a cloud at a given point.
function currents(east,north,s,air,base){
 const width=span/step+1
 const data=new Uint8Array(width*width*4),nodes=[]
 for(let j=0;j<width;j++)for(let i=0;i<width;i++){
  const e=east+i*step-span/2,n=north+j*step-span/2
  const h=terrainHeight(e,n)
  const lower={},upper={}
  const low=windAt(e,n,max(h+75,base),s.time,s.mission,air,lower)
  const high=windAt(e,n,max(h+170,base+700,1100),s.time,s.mission,air,upper)
  const k=nodes.length
  nodes.push([low.east,low.north,high.east,high.north,low.up,upper.wave??0,upper.crest??h,lower.rotor??0])
  for(let c=0;c<4;c++)data[k*4+c]=byte(.5+nodes[k][c]/40)
 }
 return {map:{data,size:width,east,north,span:width*step},sample(e,n,c){
   const x=(e-east+span/2)/step,y=(n-north+span/2)/step
   const a=floor(x),b=floor(y),k=b*width+a
   return mix(mix(nodes[k][c],nodes[k+1][c],x-a),
              mix(nodes[k+width][c],nodes[k+width+1][c],x-a),y-b)
 }}
}

// Fade between two short wind trajectories. Multiplying instantaneous
// gust speed by the full flight time would teleport clouds after a turn.
export function passingMist(e,n,u,v,t,seed){
 const phase=t/100-floor(t/100)
 const field=(age,key)=>{
   const x=(e-u*age)/365+key,y=(n-v*age)/365-key
   return .68*noise(x,y)+.32*noise(2.7*x,2.7*y+age*.009)
 }
 const epoch=floor(t/100)
 return mix(field(phase*100,seed+epoch*13),field((phase-1)*100,seed+(epoch+1)*13),smooth(phase))
}

export function mountainCloud(e,n,ground,u,v,moisture,lid,level,billow,wave=0,peak=0,terrain=terrainHeight){
 const speed=hypot(u,v)
 if(speed<.5||ground>lid||!moisture)return
 // Moist air cools on the approach to the crest. Look back along the flow
 // for the feeder slope, then evaporate it on the descending side.
 const x=u/speed,y=v/speed
 const below=terrain(e-750*x,n-750*y)
 const crest=terrain(e-260*x,n-260*y)
 const rise=max(ground,crest)-below,drop=crest-ground
 const lift=smooth((rise-22)/195)*smooth((speed-1)/4)
 const spill=1-smooth((drop-32)/175)
 const wet=smooth((max(ground,crest)+170-level)/350)
 const cap=wet*lift*spill
 // A standing wave condenses into a shallow lens above the lee. The
 // lens stays on the lifting phase while the interior drifts through it.
 const lens=smooth((wave-.025)/.24)*smooth((peak-level+140)/240)
 if(lens>cap&&peak>ground+80){
   const center=max(level+60,peak+110),depth=65*Math.sqrt(lens)
   if(center+depth<lid)return {base:center-depth,top:center+depth,density:.7*moisture*lens}
 }
 if(!cap)return
 const base=max(level,ground+12,crest-20)+42*(billow-.5)
 const top=min(lid,base+35+(100+155*billow)*cap)
 if(top-base<14)return
 return {base,top,density:moisture*cap*smooth((billow-.18)/.49)}
}

export function windCloudMaps(state){
 const w=state.weather
 // Explicit clear skies remain a useful calm control. Ordinary free flight
 // has no profile, so use a repeatable daily moisture estimate there.
 if(w&&!w.layers.length)return []
 const air=windAir({...state,worldTime:state.worldTime??Date.UTC(2026,5,15,7)})
 const day=air.second/86400,seed=w?.seed??42
 const spread=w?max(0,w.temperature-w.dew):2+10*noise(day*.8,seed)
 const moisture=smooth((10-spread)/8)
 if(!moisture)return []
 const lid=min(2700,w?.inversion??2400)
 const base=max(115,spread*115)
 const scudBase=max(95,base*.69)
 const damp=moisture*(w?.wetness??.55)
 const morning=air.hour>=4.25&&air.hour<6.5&&air.tivano>0
 const front=(morning||air.hour>10&&air.hour<14.5&&air.breva>0)&&(w?.haze??1)>0
 const scud=lid>scudBase+55&&damp>.14
 const caps=lid>max(490,base+80)
 if(!front&&!scud&&!caps)return []
 const east=round(state.east/step)*step,north=round(state.north/step)*step
 const flow=(scud||caps)&&currents(east,north,state,air,scudBase+60)
 const layers=[]
 function layer(kind,low,high,visibility,detail){
   const data=new Uint8Array(size*size*4)
   const l={kind,low,high,visibility,detail,data,east,north,span,size,
     air:{second:air.second,occupancy:air.occupancy,darkness:air.darkness},
     windEast:0,windNorth:0,generated:true}
   layers.push(l)
   return (p,b,t,density)=>{
     const range=high-low
     data[p]=byte((b-low)/range)
     data[p+1]=byte((t-low)/range)
     data[p+2]=byte(density)
   }
 }
 const veil=front&&layer(morning?'tivano':'breva',0,min(lid,400),4200,.16)
 const wisps=scud&&layer('scud',max(0,scudBase-110),min(lid,scudBase+470),780,1)
 const ridge=caps&&layer('orographic',max(0,base-40),lid,560,.76)
 const time=state.time
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const e=east+(i+.5-size/2)*cell,n=north+(j+.5-size/2)*cell,p=4*(i+j*size)
   const ground=terrainHeight(e,n)
   if(veil&&ground<360){
     const direction=morning?-1:1
     const shape=noise(e/690+seed,(n-direction*air.second*4)/710)
     const strength=windVeil(e,n,air,morning)
     const height=(morning?145:245)+(morning?110:150)*shape
     veil(p,0,min(lid,height),strength*Math.sqrt(moisture)*(w?.haze??1)*(.72+.28*shape))
   }
   if(wisps&&ground<scudBase+340){
     const u=flow.sample(e,n,0),v=flow.sample(e,n,1),up=flow.sample(e,n,4)
     const tuft=passingMist(e,n,u,v,time,seed)
     const rotor=smooth(flow.sample(e,n,7)/.45)
     const drainage=smooth((air.drainage-.1)/.55)*smooth((damp-.54)/.36)
     const baseHeight=max(ground+27,scudBase+100*(tuft-.5)+48*up)
     const b=mix(baseHeight,ground+4,drainage)
     const top=min(lid,b+28+90*tuft+rotor*48)
     const active=smooth((hypot(u,v)-.4)/3.4)*smooth((tuft-.59+.06*up+.15*rotor)/.21)
     if(top>b+8)wisps(p,b,top,damp*active*smooth((scudBase+340-ground)/170))
   }
   if(ridge&&ground<lid){
     const u=flow.sample(e,n,2),v=flow.sample(e,n,3)
     const tuft=passingMist(e,n,u,v,time,seed+93)
     const c=mountainCloud(e,n,ground,u,v,moisture,lid,base,tuft,flow.sample(e,n,5),flow.sample(e,n,6))
     if(c)ridge(p,c.base,c.top,c.density)
     else ridge(p,max(base,ground),max(base,ground),0)
   }
 }
 const active=layers.filter(l=>l.data.some((value,i)=>i%4===2&&value>0))
 for(const l of active)markClearance(l.data,l.size)
 if(active.length&&flow)active[0].currents=flow.map
 return active
}
