import settlements from '../settlements.js'
import {elevation} from '../elevation.js'
import {riverAt} from '../rivers.js'

// Two object towns. The church and one other building are modelled from
// photographs. Shared courts and houses are packed around them, nearest first.
// See data/plain.md. Runs in the simulation worker, so no rendering imports.
const overlaps=([l,r,f,b],[l2,r2,f2,b2],gap)=>l<r2+gap&&r>l2-gap&&f<b2+gap&&b>f2-gap
function boxOf({x,z,width,length,angle=0}){
  const c=Math.abs(Math.cos(angle)),s=Math.abs(Math.sin(angle))
  const w=(width*c+length*s)/2,d=(width*s+length*c)/2
  return [x-w,x+w,z-d,z+d]
}

// The church front faces -z across the piazza. Five houses stand in line with
// it on the given side, where people gather. blocks and houses set the size.
// shift moves the town a short way from its map point, in metres east and north.
export function compact(name,{angle=Math.PI/2,seed,church,other,shift=[0,0],side=1,square=30,
  blocks:courts=6,houses:cottages=14,trees=[],open=[],views={},style={}}){
  const site=settlements.find(([key])=>key===name)
  const east=site[1]+shift[0],north=site[2]+shift[1]
  const c=Math.cos(angle),s=Math.sin(angle)
  const height=(x,z)=>elevation(east+c*x+s*z,north+s*x-c*z)-198
  const dry=([l,r,f,b],margin)=>{
    for(let x=l;x<=r+5;x+=6)for(let z=f;z<=b+5;z+=6){
      const u=Math.min(x,r),v=Math.min(z,b)
      if((riverAt(east+c*u+s*v,north+s*u-c*v)?.distance??99)<margin)return false
    }
    return true
  }
  let k=seed
  const random=()=>((k=Math.imul(k,1664525)+1013904223>>>0)/4294967296)

  const nave=boxOf(church),annex=boxOf(other),front=nave[2]
  const pitch=15,start=side>0?nave[1]+7:nave[0]-7-5*pitch
  const row=[start,start+5*pitch,front,front+13]
  const piazza=[Math.min(nave[0],row[0])-4,Math.max(nave[1],row[1])+4,front-square,front]
  // Two lanes meet at the square and run out through the houses.
  const mid=front-square/2,lane=side>0?nave[0]-9:nave[1]+9,reach=170
  const streets=[[-reach,reach,mid-4,mid+4],[lane-4,lane+4,-reach,reach]]
  const kept=[nave,annex,row,piazza,...open]
  if(overlaps(nave,annex,3)||overlaps(row,annex,3)||overlaps(piazza,annex,0))
    throw Error(name+': the second object stands on the church, its square or the house row')
  for(const box of [nave,annex,row])if(!dry(box,4))throw Error(name+': a landmark or the house row stands in a river')

  const houses=Array.from({length:5},(_,i)=>({x:start+(i+.5)*pitch,z:front+6.5,
    width:pitch-.6,depth:13,levels:i%3===1?3:2,balconies:i%2?[1]:[]}))
  const centre=[(nave[0]+nave[1]+row[0]+row[1])/4,(front+nave[3])/2]
  const spots=[]
  for(let i=-30;i<=30;i++)for(let j=-30;j<=30;j++){
    const x=i*7+random()*5,z=j*7+random()*5
    spots.push([x,z,Math.hypot(x-centre[0],z-centre[1])+random()*22])
  }
  spots.sort((a,b)=>a[2]-b[2])
  const free=(box,gap)=>!kept.some(k=>overlaps(box,k,6))&&!streets.some(k=>overlaps(box,k,1))&&
    !blocks.some(k=>overlaps(box,k,gap))&&!houses.some(h=>overlaps(box,boxOf({...h,length:h.depth}),5))
  const blocks=[],shapes=[[52,50],[40,54],[48,42],[34,44],[26,40]]
  for(const [x,z] of spots){
    if(blocks.length>=courts)break
    const first=Math.floor(random()*3)
    for(const [w,d] of shapes.slice(first)){
      const box=[x-w/2,x+w/2,z-d/2,z+d/2]
      if(free(box,14)&&dry(box,12)){blocks.push(box);break}
    }
  }
  let left=cottages
  for(const [x,z] of spots){
    if(!left)break
    const width=11+random()*6,depth=11+random()*3,box=[x-width/2,x+width/2,z-depth/2,z+depth/2]
    if(!free(box,8)||!dry(box,9))continue
    houses.push({x,z,width,depth,levels:random()<.25?3:2,balconies:random()<.4?[1]:[]})
    left--
  }
  if(blocks.length<courts||left)throw Error(name+': no room for the shared houses')

  const pad=([l,r,f,b],m)=>[l-m,r+m,f-m,b+m]
  const footprint=[pad(nave,8),pad(annex,8),pad(row,4),piazza,...blocks.map(b=>pad(b,8)),
    ...houses.slice(5).map(h=>pad(boxOf({...h,length:h.depth}),4))]
  // Pave the lanes only as far as the built-up ground reaches.
  const built=footprint.slice()
  footprint.push([Math.min(...built.map(b=>b[0])),Math.max(...built.map(b=>b[1])),mid-5,mid+5],
    [lane-5,lane+5,Math.min(...built.map(b=>b[2])),Math.max(...built.map(b=>b[3]))])
  const look=(o,far,up)=>{
    const [l,r,f]=boxOf(o),a=o.angle??0,d=o.length/2+far
    const x=o.x-Math.sin(a)*d+(r-l)*.45,z=o.z-Math.cos(a)*d
    return [x,z,height(x,z)+up,o.x,o.z,height(o.x,o.z)+(o.aim??14),1.5]
  }
  // Aim at the middle of the built-up ground, which can lie off the map point.
  const level=height(...centre)+16,from=d=>[centre[0]+d*.3,centre[1]-d*.95]
  const walkers=[[start-40,mid,start+5*pitch+20,mid],[lane,front-square-30,lane,front+40]]
  return {name,east,north,angle,seed,footprint,blocks,houses,trees,church,other,
    objects:[church.name,other.name],
    // Frontage [left, right, z, house indices], then the open lanes.
    walks:[[[start,start+5*pitch,front-7.5,[0,1,2,3,4]]],walkers],
    views:{aerial:[...from(270),level+500,...centre,level,1.3],gondola:[...from(550),level+100,...centre,level,1.6],
      church:look(church,62,38),object:look(other,58,36),...views},
    style:{floors:[2,3],lotWidth:18,plaster:['#ecd3a4','#e2b98a','#d9a77c','#efe0c2','#cf9c74'],
      tiles:['#a4533a','#8f4a35','#b0613f','#9b5a41'],...style}}
}

// Wrap the models for build.js. Each is drawn around its own centre at
// entrance level, front towards -z, with foundations down to the given foot.
export function objectDetails(plans,models){
  return Object.fromEntries(plans.map(({name,church,other})=>[name,{landmarks(kit){
    const pair=models[name]
    for(const [spec,draw] of [[church,pair.church],[other,pair.other]]){
      const {x,z,width:w,length:l,angle=0}=spec
      const {min,max}=kit.plot(-w/2,w/2,-l/2,l/2,x,z,angle)
      draw(kit,min-max-1,spec)
      kit.finish(spec.name,x,max,z,angle)
    }
  }}]))
}
