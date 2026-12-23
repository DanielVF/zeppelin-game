import encoded from './rivers-data.js'
import {bounds} from './milan.js'

// Rivers, streams and canals share one distance field. The terrain mesh, the
// painted water, the woods and the chart all read the same banks.
// Narrow reaches are stored as centrelines with a half width. Rivers over
// about 25 m also keep their mapped banks, including islands and side arms.
const smooth=t=>{
  t=Math.min(1,Math.max(0,t))
  return t*t*(3-2*t)
}
export const reach=64

function unpack(){
  const data=atob(encoded)
  let i=0
  const uint=()=>{
    let v=0,shift=1,b
    do{
      b=data.charCodeAt(i++)
      v+=(b&127)*shift
      shift*=128
    }while(b&128)
    return v
  }
  const int=()=>{
    const v=uint()
    return v%2?-(v+1)/2:v/2
  }
  const lines=[],banks=[]
  for(const list of [lines,banks]){
    for(let k=uint();k;k--){
      let x=0,n=0,level=0,half=0
      const canal=uint()===1,points=[]
      for(let j=uint();j;j--){
        x+=int()
        n+=int()
        level+=int()
        // Centrelines carry a half width. Bank vertices carry the downstream
        // direction along the ring instead: one with it, zero against.
        const extra=list===lines?half+=int():uint()
        points.push({x,n,level:level/10,half:extra/10,along:extra?1:-1,speed:uint()/15})
      }
      list.push({canal,points})
    }
  }
  if(i!==data.length)throw Error('Invalid river data')
  return {lines,banks}
}
export const {lines,banks}=unpack()

// Two indices: 500 m buckets filled at load, then 50 m lists on demand.
const bucket=500,cell=50,pad=reach
const buckets=new Map(),near=new Map()
const key=(i,j)=>i*8192+j
for(const [list,bank] of [[lines,false],[banks,true]])for(const {canal,points} of list){
  for(let k=1;k<points.length;k++){
    const a=points[k-1],b=points[k],dx=b.x-a.x,dn=b.n-a.n,length=Math.hypot(dx,dn)
    if(!length)continue
    const r=pad+(bank?0:Math.max(a.half,b.half))
    const s={a,b,dx,dn,length,r,bank,canal}
    for(let i=Math.floor((Math.min(a.x,b.x)-r)/bucket);i<=Math.floor((Math.max(a.x,b.x)+r)/bucket);i++)
      for(let j=Math.floor((Math.min(a.n,b.n)-r)/bucket);j<=Math.floor((Math.max(a.n,b.n)+r)/bucket);j++){
        const id=key(i,j)
        if(!buckets.has(id))buckets.set(id,[])
        buckets.get(id).push(s)
      }
  }
}

function separation(s,x,n){
  const u=x-s.a.x,v=n-s.a.n
  const t=Math.min(1,Math.max(0,(u*s.dx+v*s.dn)/(s.length*s.length)))
  return Math.hypot(u-s.dx*t,v-s.dn*t)
}
// Keep a bounded FIFO of river cells. Restarting a Map iterator for every
// eviction repeatedly walks deleted slots during long terrain sweeps.
const order=new Int32Array(60000)
let cursor=0
function segments(i,j){
  const id=key(i,j)
  let list=near.get(id)
  if(list!==undefined)return list
  const all=buckets.get(key(Math.floor(i*cell/bucket),Math.floor(j*cell/bucket)))
  if(!all)return null
  list=all.filter(s=>separation(s,(i+.5)*cell,(j+.5)*cell)<s.r+cell*.7072)
  if(!list.length)list=null
  if(near.size===order.length)near.delete(order[cursor])
  order[cursor]=id
  cursor=(cursor+1)%order.length
  near.set(id,list)
  return list
}

function nearest(list,x,n,hit){
  let line=Infinity,edge=Infinity,off=0,sa,sb,ta=0,tb=0
  for(const s of list){
    const u=x-s.a.x,v=n-s.a.n
    const t=Math.min(1,Math.max(0,(u*s.dx+v*s.dn)/(s.length*s.length)))
    const p=u-s.dx*t,q=v-s.dn*t,d=Math.sqrt(p*p+q*q)
    if(s.bank){
      // Water lies left of each edge. At a shared corner the edge facing the
      // point most squarely decides the side.
      const cross=(s.dx*v-s.dn*u)/s.length
      if(d<edge-1e-6||d<edge+1e-6&&Math.abs(cross)>Math.abs(off)){edge=d;off=cross;sb=s;tb=t}
    }else{
      const e=d-s.a.half-(s.b.half-s.a.half)*t
      if(e<line){line=e;sa=s;ta=t}
    }
  }
  if(off>0)edge=-edge
  const s=sb&&(!sa||edge<line)?sb:sa,t=s===sb?tb:ta
  hit.distance=s===sb?edge:line
  if(hit.distance>reach)return
  hit.level=s.a.level+(s.b.level-s.a.level)*t
  hit.speed=s.a.speed+(s.b.speed-s.a.speed)*t
  hit.canal=s.canal
  const sign=s.bank?s.a.along:1
  hit.east=sign*s.dx/s.length
  hit.north=sign*s.dn/s.length
  return hit
}

// Signed distance to the bank in metres, negative in the water. The result
// is reused by the next call.
const shared={}
export function riverAt(x,n){
  const list=segments(Math.floor(x/cell),Math.floor(n/cell))
  return list?nearest(list,x,n,shared):undefined
}
export const inRiver=(x,n,margin=0)=>(riverAt(x,n)?.distance??Infinity)<margin

// Cut a bed into the survey. The bank climbs back to the surrounding ground
// more gently where the cut is deep.
export function riverGround(x,n,ground){
  const r=riverAt(x,n)
  if(!r)return ground
  const {distance:d,level}=r
  if(d<=0)return level
  const rise=ground-level
  const width=Math.min(reach-4,Math.max(12,Math.abs(rise)*1.7))
  // City canals run close under level streets. Never raise the paving there.
  const city=r.canal&&x>bounds.west&&x<bounds.east&&n>bounds.south&&n<bounds.north
  const foot=level+Math.min(r.canal?1.2:.7,d*.3,city?Math.max(0,rise):Infinity)
  return foot+(ground-foot)*smooth((d-2)/width)
}

// Distance, current and coverage for one 2 km tile. The texel lattice is
// shared in world space with a margin, so neighbouring tiles blend exactly.
export const texel=5,texels=404
export function riverRaster(x,n){
  const west=x-1000-2*texel,south=n-1000-2*texel,span=texels*texel,range=45
  const found=new Set()
  for(let i=Math.floor(west/bucket);i*bucket<west+span;i++)
    for(let j=Math.floor(south/bucket);j*bucket<south+span;j++)
      for(const s of buckets.get(key(i,j))??[])found.add(s)
  if(!found.size)return
  // Stamp each segment into its own box. Banks and centrelines compete
  // separately because only the nearest bank knows which side is wet.
  const size=texels*texels
  const line=new Float32Array(size).fill(range),edge=new Float32Array(size).fill(range),side=new Float32Array(size)
  const lineOf=new Int32Array(size),edgeOf=new Int32Array(size),list=[null]
  for(const s of found){
    const {a,b,dx,dn,length,bank}=s,id=list.push(s)-1
    const grow=b.half-a.half,l2=length*length,r=range+(bank?0:Math.max(a.half,b.half))
    const c0=Math.max(0,Math.ceil((Math.min(a.x,b.x)-r-west)/texel-.5)),c1=Math.min(texels-1,Math.floor((Math.max(a.x,b.x)+r-west)/texel-.5))
    const r0=Math.max(0,Math.ceil((Math.min(a.n,b.n)-r-south)/texel-.5)),r1=Math.min(texels-1,Math.floor((Math.max(a.n,b.n)+r-south)/texel-.5))
    for(let row=r0;row<=r1;row++)for(let col=c0;col<=c1;col++){
      const u=west+(col+.5)*texel-a.x,v=south+(row+.5)*texel-a.n,k=row*texels+col
      const t=Math.min(1,Math.max(0,(u*dx+v*dn)/l2))
      const p=u-dx*t,q=v-dn*t,d=Math.sqrt(p*p+q*q)
      if(bank){
        const cross=(dx*v-dn*u)/length
        if(d<edge[k]-1e-4||d<edge[k]+1e-4&&Math.abs(cross)>Math.abs(side[k])){edge[k]=d;side[k]=cross;edgeOf[k]=id}
      }else if(d-a.half-grow*t<line[k]){
        line[k]=d-a.half-grow*t
        lineOf[k]=id
      }
    }
  }
  const data=new Uint8Array(size*4)
  for(let k=0;k<size;k++){
    const e=edgeOf[k]&&side[k]>0?-edge[k]:edge[k],banked=edgeOf[k]&&e<line[k]
    const d=banked?e:line[k],s=list[banked?edgeOf[k]:lineOf[k]],i=4*k
    data[i]=255
    data[i+1]=data[i+2]=128
    if(!s)continue
    // Current length separates still canals from fast mountain water.
    const v=127*(s.canal?.16:.3+.35*(s.a.speed+s.b.speed))*(banked?s.a.along:1)/s.length
    data[i]=Math.max(0,Math.min(255,Math.round((d+32)*4)))
    data[i+1]=Math.round(128+v*s.dx)
    data[i+2]=Math.round(128+v*s.dn)
    data[i+3]=Math.round(255*Math.max(0,Math.min(1,.5-d/texel)))
  }
  return data
}
