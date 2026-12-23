import {elevation} from './elevation.js'
import {Assembly} from './assembly.js'
import {landmarks,noise,terrainHeight,waterLevel} from './terrain.js'
import {nearbyRail} from './railways.js'
import {inRiver} from './rivers.js'
import {townAt} from './towns/plans.js'

// Regional reconstruction, not surveyed cadastral boundaries. Keep natural
// woodland in gullies and between groups of cultivated parcels.
function farmDistrict(x,n,pad=0){
  return x>-21500-pad&&x<16500+pad&&n<-14200+pad&&n>-39500-pad
}
function cultivation(x,n,h,towns){
  if(!farmDistrict(x,n)||h>280)return 0
  const edge=Math.min(x+21500,16500-x,-14200-n,n+39500)
  const cover=noise(x/620,n/530)
  let amount=Math.min(1,edge/1900,(280-h)/85,(cover-.25)*4)
  if(amount<=0||townAt(x,n))return 0
  for(const t of towns){
    const d2=(x-t.east)**2+(n-t.north)**2
    if(d2<330**2)amount=Math.min(amount,(Math.sqrt(d2)-160)/150)
  }
  // Opposing rises indicate a hollow. Preserve a wooded corridor even
  // when a narrow stream is absent from the simplified water mask.
  const z=h+198
  const hollow=Math.max(Math.min(elevation(x-115,n),elevation(x+115,n)),
    Math.min(elevation(x,n-115),elevation(x,n+115)))-z
  return Math.max(0,Math.min(amount,(8-hollow)/6))
}

// The 1953 air photos show short runs of parallel holdings, with a new
// bearing on the other side of a road, wooded hollow or settlement.
const spacing=610
const clamp=t=>Math.max(0,Math.min(1,t))

// Cut a convex polygon along a lane. Adjacent farms use the same line.
function clip(poly,a,b,c){
  const out=[]
  let p=poly.at(-1)
  if(!p)return out
  let d=p[0]*a+p[1]*b-c
  for(const q of poly){
    const e=q[0]*a+q[1]*b-c
    if((d<0)!==(e<0)){
      const t=d/(d-e)
      out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])])
    }
    if(e<0)out.push(q)
    p=q
    d=e
  }
  return out
}

function centre(i,j){
  return [spacing*(i+.2+.6*noise(i*3,j*3)),spacing*(j+.2+.6*noise(i*3+1,j*3))]
}

function nearestTown(x,n){
  let closest,dist=900
  for(const town of landmarks){
    const dx=x-town.east,dn=n-town.north
    if(Math.abs(dx)>dist||Math.abs(dn)>dist)continue
    const r=Math.hypot(dx,dn)
    if(r<dist){closest=town;dist=r}
  }
  return closest
}

// The long edges run across the local fall line. At the village edge or
// beside a lake they turn tangent to the settlement or nearest bank.
export function fieldAngle(x,n,fallback){
  const town=nearestTown(x,n)
  if(town&&Math.hypot(x-town.east,n-town.north)<520)
    return Math.atan2(n-town.north,x-town.east)+Math.PI/2
  let bankX=0,bankN=0
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,c=Math.cos(a),s=Math.sin(a)
    if(waterLevel(x+320*c,n+320*s)!==null){bankX+=c;bankN+=s}
  }
  if(Math.hypot(bankX,bankN)>.5)return Math.atan2(bankN,bankX)+Math.PI/2
  const dx=elevation(x+155,n)-elevation(x-155,n)
  const dn=elevation(x,n+155)-elevation(x,n-155)
  return Math.hypot(dx,dn)>7?Math.atan2(dn,dx)+Math.PI/2:fallback
}

// Bend shared edges in world space so adjoining plots meet, including
// across streamed tile seams. Leave space around the built-up core.
function bend(x,n){
  const town=nearestTown(x,n)
  let e=x+38*(noise(x/260,n/260)-.5),y=n+42*(noise(x/310+17,n/310)-.5)
  if(town){
    const dx=x-town.east,dn=n-town.north,r=Math.hypot(dx,dn)
    const push=.56*clamp(1-r/570)
    e+=dx*push
    y+=dn*push
  }
  return [e,y]
}
function outline(poly){
  const path=[]
  let [x,y]=poly.at(-1)
  for(const [u,v] of poly){
    const steps=Math.ceil(Math.hypot(u-x,v-y)/48)
    for(let i=0;i<steps;i++)path.push(bend(x+(u-x)*i/steps,y+(v-y)*i/steps))
    x=u;y=v
  }
  return path
}

const crops=['#334a15','#435b19','#556323','#69712d','#73752d','#53671d','#948040','#ae913e','#735332','#614529']
function holdings(i,j){
  const [x,n]=centre(i,j)
  let k=1
  const random=()=>noise(i*31+k++,j*53+7)
  const r=spacing*1.3
  let land=[[x-r,n-r],[x+r,n-r],[x+r,n+r],[x-r,n+r]]
  // Bisectors between jittered centres form irregular outer boundaries.
  for(let a=i-2;a<=i+2;a++)for(let b=j-2;b<=j+2;b++){
    if(i===a&&j===b)continue
    const [u,v]=centre(a,b)
    land=clip(land,u-x,v-n,(u*u+v*v-x*x-n*n)/2)
  }
  const angle=fieldAngle(x,n,random()*Math.PI)
  const c=Math.cos(angle),s=Math.sin(angle)
  const offsets=land.map(([e,y])=>-s*e+c*y)
  const plots=[],rows=[]
  let start=Math.min(...offsets),end=Math.max(...offsets)
  const scale=.65+random()*.8
  while(start<end){
    let next=start+scale*(43+random()*94)
    if(next>end-40)next=end+1
    const strip=clip(clip(land,s,-c,-start),-s,c,next)
    const cross=.42*(random()-.5)
    const a=c-s*cross,b=s+c*cross
    const lengths=strip.map(([e,y])=>a*e+b*y)
    let left=Math.min(...lengths)-1
    const right=Math.max(...lengths)
    while(left<right){
      let stop=left+120+random()*240
      if(stop>right-90)stop=right+1
      const parcel=clip(clip(strip,a,b,stop),-a,-b,-left)
      if(parcel.length>=3)plots.push({path:outline(parcel),color:crops[Math.floor(random()*crops.length)]})
      left=stop
    }
    // Trees occupy selected stretches of actual parcel boundaries.
    if(random()<.48){
      const edge=strip.filter(([e,y])=>Math.abs(-s*e+c*y-start)<.01)
      if(edge.length===2){
        const [[u,v],[w,z]]=edge,len=Math.hypot(w-u,z-v)
        const step=11+random()*8
        const yard=len>240&&random()<.12?len*(.3+random()*.4):-100
        if(yard>0)rows.push([...bend(u+(w-u)*yard/len,v+(z-v)*yard/len),angle])
        for(let d=12;d<len-10;d+=step){
          if(Math.abs(d-yard)<34||random()<.15)continue
          const [e,y]=bend(u+(w-u)*d/len,v+(z-v)*d/len)
          rows.push([e+random()*3-1.5,y+random()*3-1.5])
        }
      }
    }
    start=next
  }
  // Break up some of the long joins with little stands of trees. Each
  // shared edge belongs to the cell on just one side of it.
  for(let m=0;m<land.length;m++){
    const [u,v]=land[m],[w,z]=land[(m+1)%land.length]
    const len=Math.hypot(w-u,z-v)
    if(w<u||len<150||random()>.42)continue
    const start=random()*.45*len
    for(let d=start;d<Math.min(len-15,start+160);d+=9+random()*7){
      const [e,y]=bend(u+(w-u)*d/len,v+(z-v)*d/len)
      if(!rows.some(([a,b,angle])=>angle!==undefined&&Math.hypot(e-a,y-b)<36))
        rows.push([e+random()*7-3.5,y+random()*7-3.5])
    }
  }
  return {plots,rows}
}

// Neighbouring tiles share the same source polygons and tree placements.
const cache=new Map()
export function farmTile(x,n){
  const towns=landmarks.filter(t=>Math.abs(t.east-x)<1350&&Math.abs(t.north-n)<1350)
  const active=farmDistrict(x,n,1000)
  const cover=(e,y,h)=>active?cultivation(e,y,h,towns):0
  function each(visit){
    if(!active)return
    for(let i=Math.floor((x-2000)/spacing);i<=Math.floor((x+2000)/spacing);i++)
      for(let j=Math.floor((n-2000)/spacing);j<=Math.floor((n+2000)/spacing);j++){
        const key=i*1000+j
        if(!cache.has(key)){
          if(cache.size>=512)cache.delete(cache.keys().next().value)
          cache.set(key,holdings(i,j))
        }
        visit(cache.get(key))
      }
  }
  function scatter(plant,build){
    each(({rows})=>{
      for(const [e,y,angle] of rows){
        if(e<x-1000||e>=x+1000||y<n-1000||y>=n+1000)continue
        const h=terrainHeight(e,y),court=angle!==undefined
        if(cover(e,y,h)<.58||waterLevel(e,y)!==null||nearbyRail(e,y,court?50:16)||inRiver(e,y,court?50:7))continue
        if(court){
          if([-25,0,25].every(dx=>[-25,0,25].every(dy=>
            Math.abs(terrainHeight(e+dx,y+dy)-h)<1.8&&waterLevel(e+dx,y+dy)===null&&
            !townAt(e+dx,y+dy))))build(e,y,h,angle)
        }else if(Math.abs(terrainHeight(e,y+15)-h)<3)plant(e,y,h)
      }
    })
  }
  function paint(ctx){
    const scale=ctx.canvas.width/2000
    ctx.setTransform(scale,0,0,scale,(1000-x)*scale,(1000-n)*scale)
    ctx.fillStyle='#354619'
    ctx.fillRect(x-1000,n-1000,2000,2000)
    ctx.lineWidth=1.9
    ctx.lineJoin='round'
    ctx.strokeStyle='#283615'
    each(({plots})=>{
      for(const {path,color} of plots){
        if(!path.some(([e,y])=>Math.abs(e-x)<1050&&Math.abs(y-n)<1050))continue
        ctx.beginPath()
        for(const [e,y] of path)ctx.lineTo(e,y)
        ctx.closePath()
        ctx.fillStyle=color
        ctx.fill()
        ctx.stroke()
      }
    })
  }
  return {cover,scatter,paint}
}

// Two wings of a cascina opening south onto a yard. The covered gallery
// connects the upstairs rooms above the barn doors.
export function cascina(){
  const b=new Assembly()
  const plaster='#dfc69f',tile='#a65030',wood='#583d30'
  b.box(plaster,0,2.5,-9,38,11,10)
  b.box('#cba77f',14,2,7,10,10,22)
  for(const s of [-1,1]){
    b.face(tile,[-20,8,-9+s*6],[20,8,-9+s*6],[20,11,-9],[-20,11,-9])
    b.face('#94452a',[14+s*6,7,-5],[14+s*6,7,19],[14,10,19],[14,10,-5])
    b.face(plaster,[s*19,8,-14],[s*19,8,-4],[s*19,11,-9])
  }
  b.face(plaster,[9,7,18],[19,7,18],[14,10,18])
  b.box(wood,-5,4,-3,28,.35,2)
  for(let i=-17;i<=7;i+=4){
    b.box(wood,i,5.55,-3.9,1.4,2.9,.3)
    b.box('#48382b',i,1,-3.9,2.8,4,.3)
    b.box('#b6986a',i,3,-2.1,.34,10,.34)
  }
  for(let z=0;z<18;z+=6)b.box(wood,9,1,z, .4,6,4.6)
  for(const i of [-14,5])b.box(plaster,i,10,-10,1,4,1)
  return b.mesh().geometry
}
