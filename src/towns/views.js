import {population} from './population.js'
import {railways,previewTime} from '../railways.js'
import {waterLevel,terrainHeight} from '../terrain.js'
import {plans,worldPoint} from './plans.js'

// Pick a sightline with open water between the camera and the village.
// Inland settlements get a raised approach instead of a fictitious lake.
export function townViews(site){
  const {east,north}=site
  const target=[east,terrainHeight(east,north)+16,-north]
  const views={}
  let best=0,dx=0,dn=1
  for(let i=0;i<48;i++){
    const a=Math.PI*i/24,x=Math.cos(a),n=Math.sin(a)
    let score=0
    for(let d=550;d>=50;d-=25){
      if(waterLevel(east+x*d,north+n*d)===null)break
      score++
    }
    if(score>best){best=score;dx=x;dn=n}
  }
  function view(distance,height,zoom){
    const x=east+dx*distance,n=north+dn*distance
    return {east:x,north:n,alt:Math.max(terrainHeight(x,n)+height,target[1]+height-16),target,zoom}
  }
  if(best){
    const eye=view(550,6,1.8)
    eye.alt=waterLevel(eye.east,eye.north)+6
    views.water=eye
  }
  views.gondola=view(550,100,1.6)
  views.aerial=view(270,500,1.3)
  const plan=plans.get(site.name)
  for(const [key,[x,z,y,tx,tz,ty,zoom]] of Object.entries(plan?.views??{})){
    const point=worldPoint(plan,tx,tz)
    views[key]={...worldPoint(plan,x,z),alt:y,target:[point.east,ty,-point.north],zoom}
  }
  const residents=population.get(site.name)
  if(residents){
    const {plan,crowd,centre}=residents
    function overlook({x,y,z},setback,height){
      const eye=worldPoint(plan,x,z-setback),point=worldPoint(plan,x,z)
      const alt=Math.max(y+height,terrainHeight(eye.east,eye.north)+25)
      return {...eye,alt,target:[point.east,y+2,-point.north],zoom:1.45}
    }
    views.crowd??=overlook(centre,64,52)
    const walk=crowd.streets?.find(route=>route.count>0)
    if(walk)views.streets??=overlook(walk.point((walk.start+walk.end)/2,.5),18,69)
  }
  railways.forEach(line=>{
    const index=line.stops.findIndex(stop=>stop.name===site.name)
    if(index<0)return
    const p=line.stops[index]
    const c=Math.cos(p.angle),s=Math.sin(p.angle)
    const time=previewTime(line,index)
    const eye={east:p.x+39*c-34*s,north:p.n+39*s+34*c}
    const alt=Math.max(p.h+14,terrainHeight(eye.east,eye.north)+6)
    const view={...eye,alt,target:[p.x,p.h+3,-p.n],time,zoom:1.1}
    if(site.name==='Varenna'){
      views.viaduct={east:5130,north:7960,alt:46,target:[5330,30,-7950],time:time+62,zoom:1.45}
    }
    views.rail=view
    views.night={...view,worldTime:Date.UTC(2026,5,29,22)}
  })
  return views
}
