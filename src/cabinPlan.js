// The control car in plan, in metres from the standing eye with the bow
// towards -Z. The middle windows of the front stand forward of the corners,
// and the ones beside them slant back to meet the sides.
export const frontPosts=[-2.26,-1.19,.86,2.26],sidePosts=[-1.55,1,2.5]
export const wallFront=-1.35,wallSide=2.26,wallAft=4.6,bowFront=wallFront-.7
export const frontPlan=frontPosts.map((x,i)=>[x,i===1||i===2?bowFront:wallFront])

// The three front walls, port to starboard. U runs along each from its port
// post, starting at that post's x, so that U is x along the middle one. `out`
// points outdoors, and points on the wall lie `reach` along it.
export const frontWalls=[1,2,3].map(i=>{
 const [x,z]=frontPlan[i-1],[a,b]=[frontPlan[i][0]-x,frontPlan[i][1]-z],length=Math.hypot(a,b)
 const along=[a/length,b/length],out=[along[1],-along[0]]
 return {from:x,to:x+length,along,out,reach:x*out[0]+z*out[1],origin:[x-x*along[0],z-x*along[1]]}
})
// The posts between them. `miter` is how far to cut back each side of a joint
// for every metre into the room.
export const frontCorners=frontPlan.map((at,i)=>{
 const a=frontWalls[i-1]?.along??[0,-1],b=frontWalls[i]?.along??[0,1]
 const x=a[0]+b[0],z=a[1]+b[1],length=Math.hypot(x,z)
 return {at,along:[x/length,z/length],miter:Math.abs(a[0]*b[1]-a[1]*b[0])/(1+a[0]*b[0]+a[1]*b[1])}
})

// Distance to the nearest front wall from inside.
export const frontGap=(x,z)=>Math.min(...frontWalls.map(({out,reach})=>reach-x*out[0]-z*out[1]))
// The furthest forward one can be at this x with that much room to spare.
export const frontAt=(x,gap=0)=>Math.max(...frontWalls.map(({out,reach})=>(reach-gap-x*out[0])/out[1]))

// Follow a line of sight across the plan to the wall it leaves by: 0 for port,
// 1 for starboard, 2 to 4 for the front and 5 for the bulkhead. The result is
// overwritten by the next call.
const exit={reach:0,wall:0}
export function leave(x,z,u,w){
 exit.reach=((u>0?wallSide:-wallSide)-x)/(u||-1e-9)
 exit.wall=u>0?1:0
 const aft=(wallAft-z)/w
 if(w>0&&aft<exit.reach){exit.reach=aft;exit.wall=5}
 for(let i=0;i<3;i++){
   const {out,reach}=frontWalls[i],rate=u*out[0]+w*out[1]
   if(rate<=0)continue
   const t=(reach-x*out[0]-z*out[1])/rate
   if(t<exit.reach){exit.reach=t;exit.wall=2+i}
 }
 return exit
}

// The same for the shaders: metres along d to the front, or a long way.
export const frontGLSL=`
 const vec3 frontWall[3]=vec3[](${frontWalls.map(({out,reach})=>`vec3(${[...out,reach].map(v=>v.toFixed(6)).join()})`).join()});
 float toFront(vec2 p,vec2 d){
   float t=1e4;
   for(int i=0;i<3;i++){
     float rate=dot(d,frontWall[i].xy);
     if(rate>1e-5)t=min(t,max(0.,frontWall[i].z-dot(p,frontWall[i].xy))/rate);
   }
   return t;
 }`
