import {inMilan} from './milan.js'
import {detailRadius,detailStep,nessoBank} from './nesso.js'
import {nearbyRail,railTile} from './railways.js'
import {waterLevel,terrainHeight,noise} from './terrain.js'
import {quayAt,townAt} from './towns/plans.js'
import {riverAt} from './rivers.js'

// Longest edge allowed around a river, from the bank outwards. Undefined
// where the regional mesh is enough. Depends on the midpoint and length only,
// so neighbouring triangles and tiles split the same edges.
function riverStep(x,n,length){
  const r=riverAt(x,n)
  if(!r)return
  // Half the length guarantees that an edge splits whenever its halves would.
  const d=Math.abs(r.distance)-length*.5
  // The Navigli are only 12 m wide between vertical quays.
  if(d<9&&r.canal&&inMilan(x,n))return 4.5
  return d<9?13:d<26?26:undefined
}

// Signed distance to the bank in metres, positive inland. Include enough
// neighbours for both the 150 m shallows and the smoothing kernel so adjacent
// tiles produce identical contours without sharing any mutable state.
const pad=8, stride=81+2*pad
function bankField(west,south){
  const levels=[],d=new Float32Array(stride*stride)
  let wet=false
  for(let j=-pad;j<=80+pad;j++)for(let i=-pad;i<=80+pad;i++){
    const x=west+25*i,n=south+25*j
    const q=quayAt(x,n)
    // Run the surface under the apron, behind the vertical masonry.
    const level=q && (q.z<q.q.front+20||q.x<q.q.left+15||q.x>q.q.right-15)?0:waterLevel(x,n)
    levels.push(level)
    if(level!==null)wet=true
  }
  if(!wet)return
  d.fill(150)
  // Two passes of the chamfer distance transform. Start half a sample
  // away from the boundary on either side of each change in the water mask.
  for(const dir of [1,-1]){
    for(let j=1;j<stride-1;j++)for(let i=1;i<stride-1;i++){
      const k=dir===1?j*stride+i:d.length-1-j*stride-i
      const a=k-dir,b=k-dir*stride
      d[k]=Math.min(d[k],levels[k]!==levels[a]?12.5:d[a]+25,
        levels[k]!==levels[b]?12.5:d[b]+25,d[b-dir]+35.355,d[b+dir]+35.355)
    }
  }
  for(let k=0;k<d.length;k++)if(levels[k]!==null)d[k]*=-1
  return (i,j)=>{
    const k=(j+pad)*stride+i+pad
    const distance=(4*d[k]+2*(d[k-1]+d[k+1]+d[k-stride]+d[k+stride])+
      d[k-stride-1]+d[k-stride+1]+d[k+stride-1]+d[k+stride+1])/16
    // Smoothing must not flip an isolated sample or collapse an edge.
    return {distance:levels[k]===null?Math.max(4,distance):Math.min(-4,distance),level:levels[k]}
  }
}

export function landscapeTile(west,south){
  const field=bankField(west,south)
  const land=[],bank=[],street=[],indices=[],water=[],depth=[]
  const points=[]
  function vertex(x,h,z,d,s){
    land.push(x,h,z)
    bank.push(d)
    street.push(s)
    return bank.length-1
  }
  function point(i,j){
    const key=j*81+i
    if(points[key])return points[key]
    const x=west+25*i,z=-south-25*j
    const sample=field?.(i,j)
    const level=sample?.level??null
    const h=level??terrainHeight(x,-z)
    const town=townAt(x,-z)
    const s=town&&h<(town.streetHeight??Infinity)?1:0
    const d=nessoBank(x,-z)??sample?.distance??150
    const p={x,z,h,s,d,k:level===null?vertex(x,h,z,d,s):-1}
    points[key]=p
    return p
  }
  function lake(p,h){
    water.push(p.x,h,p.z)
    depth.push(-p.d)
  }
  function cut(a,b,h){
    const t=a.d/(a.d-b.d)
    const x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t
    return {x,z,d:0,k:vertex(x,h,z,0,a.s+(b.s-a.s)*t)}
  }
  // Bisect dry edges near the track, down to ~3 m on the shelf.
  // Decide from shared endpoints so neighbouring tiles agree.
  const tracks=railTile(west,south)
  const midpoints=new Map()
  function refine(a,b,c){
    if(!tracks)return indices.push(a.k,b.k,c.k)
    const edges=[[a,b,c],[b,c,a],[c,a,b]]
    let longest=0,split
    for(const edge of edges){
      const [u,v]=edge
      if(!u.d||!v.d)continue
      const len=Math.hypot(u.x-v.x,u.z-v.z)
      if(len<=4||len<=longest)continue
      const x=(u.x+v.x)/2,z=(u.z+v.z)/2
      if(!nearbyRail(x,-z,Math.min(50,16+len*.7)))continue
      longest=len
      split=edge
    }
    if(!split)return indices.push(a.k,b.k,c.k)
    const [u,v,w]=split,x=(u.x+v.x)/2,z=(u.z+v.z)/2
    const d=(u.d+v.d)/2,s=(u.s+v.s)/2
    const key=Math.min(u.k,v.k)*1000000+Math.max(u.k,v.k)
    let mid=midpoints.get(key)
    if(!mid){
      mid={x,z,d,s,k:vertex(x,terrainHeight(x,-z),z,d,s)}
      midpoints.set(key,mid)
    }
    refine(u,mid,w)
    refine(mid,v,w)
  }
  // Split before clipping against the water so a narrow inlet can run
  // through the coarse shoreline. Each shared edge makes the same decision.
  const detailed=detailRadius(west+1000,south+1000)<1400
  const samples=new Map()
  function triangle(a,b,c){
    let longest=0,split
    if(Math.abs((b.x-a.x)*(c.z-a.z)-(c.x-a.x)*(b.z-a.z))<2)return clip(a,b,c)
    for(const [u,v,w] of [[a,b,c],[b,c,a],[c,a,b]]){
      const x=(u.x+v.x)/2,z=(u.z+v.z)/2
      const len=Math.hypot(u.x-v.x,u.z-v.z)
      if(len<=longest)continue
      const r=detailed?detailRadius(x,-z):Infinity
      // Open water needs no channel. Only its shore can meet a river. Leave
      // an edge whole if its midpoint already lies exactly on that shore.
      const step=r<330?detailStep(x,-z,r):u.k<0&&v.k<0||Math.abs(u.d+v.d)<1e-6?0:riverStep(x,-z,len)
      if(!step||len<=step)continue
      longest=len
      split={u,v,w,x,z}
    }
    if(!split)return clip(a,b,c)
    const {u,v,w,x,z}=split,key=x+','+z
    let mid=samples.get(key)
    if(!mid){
      const d=nessoBank(x,-z)??(u.d+v.d)/2
      const h=d<=0?(u.k<0?u.h:v.k<0?v.h:0):terrainHeight(x,-z)
      const town=townAt(x,-z),s=town&&h<(town.streetHeight??Infinity)?1:0
      mid={x,z,d,h,s,k:d<=0?-1:vertex(x,h,z,d,s)}
      samples.set(key,mid)
    }
    triangle(u,mid,w)
    triangle(mid,v,w)
  }
  // Rotate mixed triangles to put the isolated corner first. The bank
  // vertices are shared geometrically by land and lake, even on steep slopes.
  function clip(a,b,c){
    const dry=a.k>=0
    if(dry===(b.k>=0)&&dry===(c.k>=0)){
      if(dry)refine(a,b,c)
      else {lake(a,a.h);lake(b,a.h);lake(c,a.h)}
      return
    }
    if((b.k>=0)!==(c.k>=0))return clip(b,c,a)
    const h=dry?b.h:a.h
    const u=cut(a,b,h),v=cut(a,c,h)
    if(dry){
      indices.push(a.k,u.k,v.k)
      lake(u,h);lake(b,h);lake(c,h)
      lake(u,h);lake(c,h);lake(v,h)
    }else{
      lake(a,h);lake(u,h);lake(v,h)
      refine(u,b,c)
      indices.push(u.k,c.k,v.k)
    }
  }
  // Refine only the coastal strip. Shared edge midpoints depend solely
  // on their two endpoints to avoid cracks at changes of resolution.
  function side(a,b,i,j,center){
    if(Math.min(Math.abs(a.d),Math.abs(b.d))<65){
      const mid=point(i,j)
      triangle(a,mid,center)
      triangle(mid,b,center)
    }else triangle(a,b,center)
  }
  for(let j=0;j<80;j+=2)for(let i=0;i<80;i+=2){
    const a=point(i,j),b=point(i+2,j),c=point(i+2,j+2),d=point(i,j+2)
    if(Math.min(Math.abs(a.d),Math.abs(b.d),Math.abs(c.d),Math.abs(d.d))<65){
      const center=point(i+1,j+1)
      side(a,b,i+1,j,center)
      side(b,c,i+2,j+1,center)
      side(c,d,i+1,j+2,center)
      side(d,a,i,j+1,center)
    }else{
      triangle(a,b,c)
      triangle(c,d,a)
    }
  }
  // Break steep natural banks into shelves without moving the surveyed
  // waterline. Split by endpoint data only, including along tile borders.
  if(field){
    const splits=new Map()
    function edge(a,b){
      if(bank[a]+bank[b]>150||street[a]||street[b])return 0
      const rise=Math.abs(land[3*a+1]-land[3*b+1])
      if(rise<6)return 0
      const span=Math.hypot(land[3*a]-land[3*b],land[3*a+2]-land[3*b+2])
      if(span<6||rise<span*.62)return 0
      const x=(land[3*a]+land[3*b])/2,z=(land[3*a+2]+land[3*b+2])/2
      if(detailRadius(x,-z)<335||townAt(x,-z)||nearbyRail(x,-z,40))return 0
      return rise
    }
    function split(a,b,c){
      const ab=edge(a,b),bc=edge(b,c),ca=edge(c,a)
      if(!ab&&!bc&&!ca)return indices.push(a,b,c)
      if(bc>ab&&bc>=ca)return split(b,c,a)
      if(ca>ab&&ca>bc)return split(c,a,b)
      const key=Math.min(a,b)*1000000+Math.max(a,b)
      let mid=splits.get(key)
      if(mid===undefined){
        const x=(land[3*a]+land[3*b])/2,z=(land[3*a+2]+land[3*b+2])/2
        const h=(land[3*a+1]+land[3*b+1])/2,d=(bank[a]+bank[b])/2
        const tooth=noise(x/13,z/13)*2-1
        const lift=.24*Math.max(0,1-d/20)+.22*tooth
        mid=vertex(x,h+Math.min(11,ab)*Math.min(.39,lift),z,d,0)
        splits.set(key,mid)
      }
      split(a,mid,c)
      split(mid,b,c)
    }
    const coarse=indices.splice(0)
    for(let i=0;i<coarse.length;i+=3)split(coarse[i],coarse[i+1],coarse[i+2])
  }
  return {land,bank,street,indices,water,depth}
}
