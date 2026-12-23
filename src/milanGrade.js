// Construction grades for reviewed Milan work, applied after the raw DEM.
// Each pad is an exact plane, so 50 m terrain triangles and large flat
// polygons share one surface. The raw sample stays available in elevation().
import grades from '../data/milan/grades.json' with {type:'json'}

const {full,blend}=grades
const pads=grades.pads.map(p=>{
  const e=p.hull.map(a=>a[0]),n=p.hull.map(a=>a[1]),r=full+blend
  return {...p,box:[Math.min(...e)-r,Math.max(...e)+r,Math.min(...n)-r,Math.max(...n)+r]}
})
const west=Math.min(...pads.map(p=>p.box[0])),east=Math.max(...pads.map(p=>p.box[1]))
const south=Math.min(...pads.map(p=>p.box[2])),north=Math.max(...pads.map(p=>p.box[3]))
const plane=(p,x,n)=>p.asl-198+(x-p.origin[0])*p.slope[0]+(n-p.origin[1])*p.slope[1]

function distance(hull,x,n){
  let inside=true,best=Infinity,side=0
  for(let i=1;i<hull.length;i++){
    const [a,b]=hull[i-1],[c,d]=hull[i],u=c-a,v=d-b
    const cross=u*(n-b)-v*(x-a)
    if(cross&&side&&Math.sign(cross)!==side)inside=false
    if(cross)side||=Math.sign(cross)
    const t=Math.max(0,Math.min(1,((x-a)*u+(n-b)*v)/(u*u+v*v)))
    best=Math.min(best,Math.hypot(x-a-u*t,n-b-v*t))
  }
  return inside?0:best
}

export function milanGround(x,n,height){
  if(x<west||x>east||n<south||n>north)return height
  for(const p of pads){
    const [a,b,c,d]=p.box
    if(x<a||x>b||n<c||n>d)continue
    const t=Math.max(0,1-Math.max(0,distance(p.hull,x,n)-full)/blend)
    if(t>0)return height+(plane(p,x,n)-height)*t*t*(3-2*t)
  }
  return height
}
