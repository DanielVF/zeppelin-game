import {elevation} from './elevation.js'
import {inRiver} from './rivers.js'

// East, north, rail height above the lake, optional stop. Separate the
// vertical profile from the survey grid so the line can cross ravines.
const lario=[
  [13780,-9960,23,'Lecco'],[13200,-9350,20],[12860,-8950,19],
  [12510,-8470,23],[12540,-8030,26],[12070,-7490,26],[11530,-6960,24],
  [11070,-6460,21],[10650,-5750,21],[9820,-5420,24],[9360,-5370,26],
  [9130,-5060,30,'Abbadia Lariana'],[8950,-4560,32],[8440,-3840,28],
  [8000,-3530,25],[7740,-3100,23,'Mandello del Lario'],[7480,-2260,23],
  [7350,-1680,26],[7450,-870,30],[7280,-200,32],[6670,520,29],
  [6610,1060,28],[6700,1580,30,'Lierna'],[6730,2120,34],[6660,2570,36],
  [6380,3150,36],[6170,3660,38],[6120,4230,38],[5880,4690,36],
  [5790,5260,35],[5780,5890,34],[5800,6500,36],[5500,7020,36],
  [5150,7540,34,'Varenna'],[5420,8120,36],[5400,8520,36],
  [5230,8960,36],[5440,9220,35],[5750,9480,32],[6310,10000,26],
  [6620,10480,20],[6760,10800,18,'Bellano'],[7050,11500,24],
  [7340,12000,30],[7410,12700,30],[7250,13350,26],[6930,13950,18],
  [6780,14600,15,'Dervio'],[7120,15050,20],[7310,15500,27],
  [7290,16020,30],[7510,16610,31],[7770,17000,33],[7950,17420,36,'Dorio'],
  [8000,17950,37],[7790,18400,35],[7510,18680,30],[7740,18900,27],
  [8120,18880,24],[8770,18500,22],[9600,18700,22],[10040,19450,25],[10300,20800,28],
  [11100,20880,22],[12150,21100,18,'Colico']
]
const ceresio=[
  [-30120,-14120,181,'Varese'],[-29700,-13200,181],[-29450,-12000,191],
  [-29000,-10500,212,'Induno Olona'],[-28000,-9600,190,'Arcisate'],
  [-27100,-9050,175],[-26200,-7880,154],[-25600,-6650,128],
  [-25100,-5750,104],[-24580,-4860,83,'Porto Ceresio']
]
const nord=[
  [-14240,-35500,20,'Saronno'],[-14500,-33200,42],[-14520,-30500,58],
  [-13870,-27400,96,'Lomazzo'],[-13800,-25200,119],[-13600,-23200,125],
  [-13100,-21500,118],[-12900,-19700,105],[-12300,-18000,82],
  [-11300,-16600,56],[-10800,-15900,34],[-10300,-15300,16,'Como']
]

function alignment(nodes){
  const points=[],stops=[],anchors=[]
  let length=0
  for(let i=0;i<nodes.length;i++){
    const a=nodes[i-1]??nodes[i],b=nodes[i],c=nodes[i+1]??b,d=nodes[i+2]??c
    const count=Math.max(1,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/10))
    for(let j=0;j<count;j++){
      const t=j/count
      const curve=k=>b[k]+.5*t*((c[k]-a[k])+t*((2*a[k]-5*b[k]+4*c[k]-d[k])+t*(3*(b[k]-c[k])+d[k]-a[k])))
      const x=curve(0),n=curve(1),h=b[2]+t*(c[2]-b[2])
      const last=points.at(-1)
      if(last)length+=Math.hypot(x-last.x,n-last.n)
      const p={x,n,h,s:length,ground:elevation(x,n)-198}
      points.push(p)
      if(!j){
        anchors.push(p)
        if(b[3])stops.push({...p,name:b[3]})
      }
    }
  }
  // Interpolate height by metres travelled, independent of spline speed.
  let index=1
  for(const p of points){
    while(p.s>anchors[index].s)index++
    const a=anchors[index-1],b=anchors[index]
    const start=a.s+(nodes[index-1][3]?(index===1?78:48):0)
    const end=b.s-(nodes[index][3]?(index===anchors.length-1?78:48):0)
    p.h=a.h+(b.h-a.h)*Math.max(0,Math.min(1,(p.s-start)/(end-start)))
  }
  stops[0].s=30
  stops.at(-1).s=length-30
  for(const p of stops)Object.assign(p,atDistance({points,length},p.s))
  return {points,stops,length}
}
export const railways=[lario,ceresio,nord].map(alignment)

// Keep the original mountain over sustained deep cuts. Stop approaches
// stay open, even where the coarse DEM overstates the height of the town.
const cells=new Map(),tiles=new Set()
const key=(x,n)=>Math.floor(x/100)*10000+Math.floor(n/100)
const clamp=t=>Math.max(0,Math.min(1,t))
for(const line of railways){
  const {points,stops}=line
  let start
  for(let i=0;i<points.length;i++){
    const p=points[i]
    p.station=stops.some(stop=>Math.abs(p.s-stop.s)<70)
    p.bridge=inRiver(p.x,p.n,3)
    if(p.ground-p.h>22&&!p.station){
      start??=i
    }else if(start!==undefined){
      if(p.s-points[start].s>110){
        for(let j=start;j<i;j++)points[j].tunnel=true
      }
      start=undefined
    }
    if(!i)continue
    const a=points[i-1]
    const dx=p.x-a.x,dn=p.n-a.n
    const seg={a,b:p,dx,dn,len2:dx*dx+dn*dn}
    for(let x=Math.floor((a.x-65)/100);x<=Math.floor((a.x+65)/100);x++)
      for(let n=Math.floor((a.n-65)/100);n<=Math.floor((a.n+65)/100);n++){
        tiles.add(Math.floor(x/20)*1000+Math.floor(n/20))
        const k=x*10000+n
        if(!cells.has(k))cells.set(k,[])
        cells.get(k).push(seg)
      }
  }
}

export function railTile(west,south){
  return tiles.has(Math.floor(west/2000)*1000+Math.floor(south/2000))
}

export function nearbyRail(x,n,radius){
  const list=cells.get(key(x,n))
  if(!list)return
  let best=radius*radius,hit
  for(const {a,b,dx,dn,len2} of list){
    if(a.tunnel&&b.tunnel)continue
    const u=x-a.x,v=n-a.n,t=clamp((u*dx+v*dn)/len2)
    const d2=(u-dx*t)**2+(v-dn*t)**2
    if(d2<best){
      best=d2
      hit={distance:Math.sqrt(d2),height:a.h+t*(b.h-a.h),station:a.station||b.station}
    }
  }
  return hit
}

export function railTerrain(x,n,ground){
  const hit=nearbyRail(x,n,36)
  if(!hit)return ground
  const delta=hit.height-.65-ground
  // Fill only the station forecourt. Leave hollows beneath the track
  // for battered stone walls and open arches.
  // A river keeps its bed through a station.
  if(delta>0&&(!hit.station||inRiver(x,n,10)))return ground
  const width=hit.station?19:5
  return ground+delta*clamp(1-(hit.distance-width)/14)
}

export function atDistance({points,length},s){
  s=Math.max(0,Math.min(length,s))
  let l=0,r=points.length-1
  while(r-l>1){
    const mid=(l+r)>>1
    if(points[mid].s<s)l=mid
    else r=mid
  }
  const a=points[l],b=points[r],t=(s-a.s)/(b.s-a.s)
  return {x:a.x+t*(b.x-a.x),n:a.n+t*(b.n-a.n),h:a.h+t*(b.h-a.h),
    angle:Math.atan2(b.n-a.n,b.x-a.x),tunnel:a.tunnel&&b.tunnel}
}

// One reversible mixed train per line. Braking and acceleration are
// symmetric, so the same distance clock also works on the return trip.
export const offsets=[867,360,700]
const speed=13,ramp=24,dwell=32
const arrival=({stops},i)=>(stops[i].s-stops[0].s)/speed+i*(ramp+dwell)
// Start the flight two minutes after the train leaves Lomazzo.
const nordLine=railways[2]
export const raceStation=nordLine.stops[1]
const raceOffset=arrival(nordLine,nordLine.stops.indexOf(raceStation))+dwell+120
export const raceDuration=arrival(nordLine,nordLine.stops.length-1)-raceOffset
export const trainTime=(i,time,mission)=>time+(mission===3&&railways[i]===nordLine?raceOffset:offsets[i])
export function previewTime(line,index){
  const half=arrival(line,line.stops.length-1)
  return 2*half+arrival(line,index)+dwell/2-offsets[railways.indexOf(line)]
}
export function service(line,time){
  const {stops}=line
  const half=arrival(line,stops.length-1)
  let t=time%(2*half)
  const direction=t<half?1:-1
  if(direction<0)t-=half
  const distance=i=>stops[i].s
  for(let i=direction>0?0:stops.length-1;stops[i+direction];i+=direction){
    const s=distance(i),end=distance(i+direction)
    const duration=Math.abs(end-s)/speed+ramp
    t-=dwell
    if(t<=0)return {s,direction}
    if(t<duration){
      const coast=Math.min(t,duration-t)
      const travel=speed*(coast<ramp?coast**2/(2*ramp):coast-ramp/2)
      return {s:t<duration/2?s+direction*travel:end-direction*travel,direction}
    }
    t-=duration
  }
  return {s:direction>0?stops.at(-1).s:stops[0].s,direction}
}
