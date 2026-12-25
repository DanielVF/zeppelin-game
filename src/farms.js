import {elevation} from './elevation.js'
import {Assembly} from './assembly.js'
import {landmarks,noise,terrainHeight,waterLevel} from './terrain.js'
import {nearbyRail} from './railways.js'
import {inRiver} from './rivers.js'
import {townAt,twoObjectTowns} from './towns/plans.js'
import {inMilan} from './milan.js'
import {lowland,inLowland,irrigated,landUse} from './landuse.js'

// Regional reconstruction, not surveyed cadastral boundaries. Keep natural
// woodland in gullies and between groups of cultivated parcels.
function farmDistrict(x,n,pad=0){
  return x>-21500-pad&&x<16500+pad&&n<-14200+pad&&n>-39500-pad
}
function upland(x,n,h,towns){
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

// South of the hills the land use survey decides. Fields run right up to
// the compact towns, whose footprints already keep their streets clear.
const compact=new Set(twoObjectTowns)
function cultivation(x,n,h,towns){
  const hills=upland(x,n,h,towns)
  if(!inLowland(n))return hills
  let amount=lowland(x,n)
  if(amount<=hills||townAt(x,n)||inMilan(x,n))return hills
  for(const t of towns){
    const d=Math.hypot(x-t.east,n-t.north)
    amount=Math.min(amount,compact.has(t.name)?(d-60)/60:(d-160)/150)
  }
  return Math.max(hills,amount)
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

// Every point of every border asks for its town, so list the candidates
// for each square kilometre once.
const vicinity=new Map()
function nearestTown(x,n){
  let closest,dist=900
  const i=Math.floor(x/1000),j=Math.floor(n/1000),key=i*1000+j
  let list=vicinity.get(key)
  if(!list)vicinity.set(key,list=landmarks.filter(t=>
    Math.abs(t.east-i*1000-500)<=1400&&Math.abs(t.north-j*1000-500)<=1400))
  for(const town of list){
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

// Early summer in sRGB: wheat ripe or just cut, maize still low, first hay
// down. The ground shader draws the rows of each kind along its field.
export const kinds={plain:0,wheat:1,sheaves:2,maize:3,hay:4,plough:5,vines:6,rice:7,watermeadow:8}
const sort=(kind,...colors)=>colors.map(color=>({kind:kinds[kind],color}))
const wheat=sort('wheat','#b99a50','#c2a359','#ad9149'),cut=sort('sheaves','#c0a96e')
const maize=sort('maize','#4c6b2b','#587632','#436127')
const clover=sort('plain','#5d8036','#6b8a3b'),hay=sort('hay','#84953f','#768f3e')
const soil=sort('plough','#7d6440','#8b7049'),vines=sort('vines','#64793a')
const dry=[...maize,...wheat,...cut,...clover,...hay,...soil]
const hills=[...dry,...vines,...vines]
const watered=[...maize,...wheat.slice(0,2),...cut,...clover,soil[0]]
const rice=sort('rice','#7a9474','#849d63','#728f80'),wet=sort('watermeadow','#52803a','#5e8940')
const grass=[...clover,...hay]
const any=(list,t)=>list[Math.floor(t*list.length)]
// One draw decides the crop, so that hill farms keep their sequence.
function crop(x,n,t){
  if(!inLowland(n)||lowland(x,n)<.5)return any(hills,t)
  const use=landUse(x,n),water=irrigated(x,n)
  // Water meadows were densest below Milan, on the Vettabbia and the canals.
  const share=[
    [rice,use==='r'?.6:0],
    [wet,use==='w'?.9:.2*water*clamp(1.6-Math.hypot(x+1500,n+60000)/14000)],
    [grass,use==='m'?.8:.06+.32*water]
  ]
  for(const [list,part] of share){
    if(t<part)return any(list,t/part)
    t=(t-part)/(1-part)
  }
  return any(water>.5?watered:dry,t)
}
const shade=(hex,by)=>'rgb('+[1,3,5].map(k=>Math.round(by*parseInt(hex.slice(k,k+2),16))).join()+')'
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
  // On the plain, ditches and lanes hold one bearing over several farms.
  const low=inLowland(n)&&lowland(x,n)>.5,water=low?irrigated(x,n):0
  const turn=random()
  const angle=fieldAngle(x,n,low?.9*(noise(x/4300,n/4300)-.5)+(turn<.5?0:Math.PI/2):turn*Math.PI)
  const c=Math.cos(angle),s=Math.sin(angle)
  const offsets=land.map(([e,y])=>-s*e+c*y)
  const plots=[],rows=[],lanes=[]
  // The air photos show many holdings cut into narrow strips of different
  // crops. Take these draws apart from the ones that place the trees.
  let draws=0
  const lot=()=>noise(i*7919+draws++,j*6151+3)
  function sow(parcel,from,to,t){
    const wide=Math.min(to,end)-from,split=lot()<(low?.45-.33*water:.5)
    const count=split?Math.max(1,Math.round(wide/(15+lot()*13))):1
    for(let m=0;m<count;m++){
      const near=from+wide*m/count,far=from+wide*(m+1)/count
      const piece=count===1?parcel:clip(clip(parcel,s,-c,-near),-s,c,far)
      if(piece.length<3)continue
      const [u,v]=piece.reduce(([a,b],[c,d])=>[a+c/piece.length,b+d/piece.length],[0,0])
      const {kind,color}=crop(u,v,m?lot():t)
      // Rows follow the bent field edge.
      const [e,y]=bend(u-20*c,v-20*s),[w,z]=bend(u+20*c,v+20*s)
      plots.push({path:outline(piece),kind,color:shade(color,.93+.14*lot()),angle:Math.atan2(z-y,w-e)})
    }
  }
  let start=Math.min(...offsets),end=Math.max(...offsets)
  const scale=(.65+random()*.8)*(1+.35*water)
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
      if(parcel.length>=3){
        sow(parcel,start,next,random())
      }
      left=stop
    }
    // Trees occupy selected stretches of actual parcel boundaries.
    if(random()<(low?.62:.48)){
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
    if(w<u)continue
    if(len<150||random()>.42){
      // Cart lanes run between farms where no trees stand.
      if(len<150||lot()<.7){
        const steps=Math.ceil(len/48)
        lanes.push(Array.from({length:steps+1},(_,k)=>bend(u+(w-u)*k/steps,v+(z-v)*k/steps)))
      }
      continue
    }
    const start=random()*.45*len
    for(let d=start;d<Math.min(len-15,start+160);d+=9+random()*7){
      const [e,y]=bend(u+(w-u)*d/len,v+(z-v)*d/len)
      if(!rows.some(([a,b,angle])=>angle!==undefined&&Math.hypot(e-a,y-b)<36))
        rows.push([e+random()*7-3.5,y+random()*7-3.5])
    }
  }
  return {plots,rows,lanes,poplars:water>.5}
}

export function finish(steps){
  let step
  do step=steps.next()
  while(!step.done)
  return step.value
}

// Neighbouring tiles share the same source polygons and tree placements.
const cache=new Map()
export function farmTile(x,n){
  const towns=landmarks.filter(t=>Math.abs(t.east-x)<1350&&Math.abs(t.north-n)<1350)
  const active=farmDistrict(x,n,1000)||inLowland(n-1000)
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
    each(({rows,poplars})=>{
      for(const [e,y,angle] of rows){
        if(e<x-1000||e>=x+1000||y<n-1000||y>=n+1000)continue
        const h=terrainHeight(e,y),court=angle!==undefined
        if(cover(e,y,h)<.58||waterLevel(e,y)!==null||nearbyRail(e,y,court?50:16)||inRiver(e,y,court?50:7))continue
        if(court){
          if([-25,0,25].every(dx=>[-25,0,25].every(dy=>
            Math.abs(terrainHeight(e+dx,y+dy)-h)<1.8&&waterLevel(e+dx,y+dy)===null&&
            !townAt(e+dx,y+dy))))build(e,y,h,angle)
        }else if(Math.abs(terrainHeight(e,y+15)-h)<3)plant(e,y,h,poplars&&noise(e/210+9,y/210)<.7)
      }
    })
  }
  const inside=path=>path.some(([e,y])=>Math.abs(e-x)<1050&&Math.abs(y-n)<1050)
  // Painting and sowing pause after each group of plots, so that the
  // renderer can spread them over several frames.
  function* painting(ctx){
    const land=[]
    each(holding=>land.push(holding))
    const scale=ctx.canvas.width/2000
    ctx.setTransform(scale,0,0,scale,(1000-x)*scale,(1000-n)*scale)
    ctx.fillStyle='#5f7a35'
    ctx.fillRect(x-1000,n-1000,2000,2000)
    ctx.lineJoin='bevel'
    ctx.lineCap='round'
    for(const {plots} of land){
      for(const {path,color} of plots){
        if(!inside(path))continue
        ctx.beginPath()
        for(const [e,y] of path)ctx.lineTo(e,y)
        ctx.closePath()
        ctx.fillStyle=color
        ctx.fill()
      }
      yield
    }
    // Crops thin out towards a grass balk between neighbouring plots.
    // Coarse maps cannot show the softer outer bands.
    const balk=[[5.5,'rgba(112,128,62,.28)'],[3.4,'rgba(108,124,60,.4)'],[1.6,'rgba(98,115,54,.75)']]
    for(const [width,color] of scale<.4?[[2.8,'rgba(103,119,57,.75)']]:balk){
      ctx.lineWidth=width
      ctx.strokeStyle=color
      for(const {plots} of land){
        for(const {path} of plots){
          if(!inside(path))continue
          ctx.beginPath()
          for(const [e,y] of path)ctx.lineTo(e,y)
          ctx.closePath()
          ctx.stroke()
        }
        yield
      }
    }
    for(const [width,color] of [[11,'rgba(92,117,53,.4)'],[7.5,'#5c7535'],[4.4,'rgba(150,140,92,.6)'],[3,'#b7a37c']]){
      ctx.lineWidth=width
      ctx.strokeStyle=color
      for(const {lanes} of land){
        for(const path of lanes){
          if(!inside(path))continue
          ctx.beginPath()
          for(const [e,y] of path)ctx.lineTo(e,y)
          ctx.stroke()
        }
      }
      yield
    }
  }
  // Row bearing (0 to 255 over half a turn) and crop kind (steps of 20) for
  // each texel, south to north. Canvas edges would blend these codes. The
  // margin is the distance to the nearest plot edge or verge, up to 8 m.
  function* sowing(size){
    const land=[]
    each(holding=>land.push(holding))
    const data=new Uint8Array(size*size*2),scale=size/2000
    const crossings=Array.from({length:size},()=>[])
    const margin=new Uint8Array(size*size).fill(255)
    function edge([a,b],[e,y],verge){
      const reach=8+verge,du=e-a,dv=y-b,len=Math.hypot(du,dv)
      if(!len)return
      const col=e=>(e-x+1000)*scale-.5,row=y=>(y-n+1000)*scale-.5
      const left=Math.max(0,Math.ceil(col(Math.min(a,e)-reach))),right=Math.min(size-1,col(Math.max(a,e)+reach))
      const last=Math.min(size-1,row(Math.max(b,y)+reach))
      for(let j=Math.max(0,Math.ceil(row(Math.min(b,y)-reach)));j<=last;j++){
        const v=(j+.5)/scale+n-1000-b
        // Only visit the band beside the line.
        let from=left,to=right
        if(Math.abs(dv)>1e-6){
          const mid=a+du*v/dv,half=reach*len/Math.abs(dv)
          from=Math.max(from,Math.ceil(col(mid-half)));to=Math.min(to,col(mid+half))
        }
        for(let i=from;i<=to;i++){
          const u=(i+.5)/scale+x-1000-a
          const t=Math.max(0,Math.min(1,(u*du+v*dv)/(len*len)))
          const away=Math.max(0,Math.sqrt((u-t*du)**2+(v-t*dv)**2)-verge)*255/8
          if(away<margin[j*size+i])margin[j*size+i]=away
        }
      }
    }
    function fill(path,bearing,kind){
      let low=size,high=-1
      let [a,b]=path.at(-1)
      a=(a-x+1000)*scale-.5;b=(b-n+1000)*scale-.5
      for(const [e,y] of path){
        const u=(e-x+1000)*scale-.5,v=(y-n+1000)*scale-.5
        const from=Math.max(0,Math.ceil(Math.min(b,v))),to=Math.min(size,Math.ceil(Math.max(b,v)))
        for(let row=from;row<to;row++)crossings[row].push(a+(u-a)*(row-b)/(v-b))
        if(from<to){low=Math.min(low,from);high=Math.max(high,to-1)}
        a=u;b=v
      }
      for(let row=low;row<=high;row++){
        const list=crossings[row].sort((a,b)=>a-b)
        for(let k=0;k<list.length;k+=2){
          const stop=Math.min(size,Math.ceil(list[k+1]))
          for(let col=Math.max(0,Math.ceil(list[k]));col<stop;col++){
            const at=2*(row*size+col)
            data[at]=bearing
            data[at+1]=kind*20
          }
        }
        list.length=0
      }
    }
    for(const {plots} of land){
      for(const {path,angle,kind} of plots)if(inside(path)){
        fill(path,Math.round((angle/Math.PI%1+1)%1*255),kind)
        path.forEach((p,k)=>edge(path.at(k-1),p,0))
      }
      yield
    }
    for(const {lanes} of land){
      for(const path of lanes)if(inside(path))for(let k=1;k<path.length;k++){
        const [a,b]=path[k-1],[e,y]=path[k],r=3.4/Math.hypot(e-a,y-b),u=(y-b)*r,v=(a-e)*r
        fill([[a+u,b+v],[e+u,y+v],[e-u,y-v],[a-u,b-v]],0,kinds.plain)
        edge(path[k-1],path[k],3.4)
      }
    }
    return {data,margin}
  }
  return {cover,scatter,painting,sowing,paint:ctx=>finish(painting(ctx)),sow:size=>finish(sowing(size))}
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
