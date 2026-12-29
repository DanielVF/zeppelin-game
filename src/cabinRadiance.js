import * as T from 'three'
import {bowFront,floorHeight,frontAt,frontGap,frontPlan,frontWalls,leave,sidePosts,vault,wallAft,wallFront,wallSide,sill,head,ribs} from './cabinShell.js'
import {elevator,engine,helm} from './bridgeWalk.js'
import {across,rows} from './cabinOutlook.js'
import {hullShades,standingEye} from './cab.js'

// Soft light in the cabin. The room never changes shape, so where each line
// of sight ends is worked out once. After that, new daylight only needs a
// sum over windows, cloth and floor. Distances are metres from the eye.
const midship=1.65,shelf=.34
const [,port,starboard]=frontPlan
// Boxes in steps along a slanting front wall, `depth` wide from the glass.
const slant=({from,to,along,out,origin},depth,y,tall)=>[1,3,5].map(k=>{
 const u=from+(to-from)*k/6,half=(to-from)/6,at=j=>origin[j]+u*along[j]-out[j]*depth/2
 return [at(0),y,at(1),half*along[0],tall,Math.max(depth/2*along[0],half*Math.abs(along[1]))]
})
// Middle and half size of everything big enough to stand in the light.
export const solids={
 altitude:[elevator.x-.05,-.53,elevator.z,.075,.5,.77],
 engines:[engine.x+.035,engine.y,engine.z,.055,.58,.92],
 helm:[helm.x,-.41,helm.z-.02,.38,.175,.045],
 frontShelf:[(port[0]+starboard[0])/2,sill-.006,bowFront+shelf/2,(starboard[0]-port[0])/2,.01,shelf/2],
 ...Object.fromEntries([0,2].flatMap(i=>slant(frontWalls[i],shelf,sill-.006,.01).map((box,k)=>['slantShelf'+i+k,box]))),
 portShelf:[-wallSide+shelf/2,sill-.006,midship,shelf/2,.01,2.95],
 starboardShelf:[wallSide-shelf/2,sill-.006,midship,shelf/2,.01,2.95]
}
const details=[
 // Lattice posts, consoles' legs and the wheel stand.
 ...frontPlan.map(([x,z])=>[x,-.4,z+.045,.05,1.26,.04]),
 ...[-1,1].flatMap(side=>sidePosts.map(z=>[side*(wallSide-.045),-.4,midship+z,.04,1.26,.05])),
 ...[-1,1].map(side=>[side*(wallSide-.05),.79,midship,.035,.037,2.95]),
 [(port[0]+starboard[0])/2,.79,bowFront+.05,(starboard[0]-port[0])/2,.037,.035],
 ...[0,2].flatMap(i=>slant(frontWalls[i],.085,.79,.037)),
 ...[-.61,.61].map(z=>[elevator.x-.14,-.9,elevator.z+z,.03,.75,.042]),
 ...[-.72,.72].map(z=>[engine.x+.09,-.65,engine.z+z,.025,1,.042]),
 ...[-1,1].map(side=>[helm.x+side*.19,-1.12,helm.z-.14,.05,.55,.03]),
 [helm.x,-.735,helm.z-.06,.16,.11,.02],[helm.x+.5,-.55,helm.z+.03,.09,.06,.09],
 // Binoculars, recorders, chart board and its tray, curtain.
 [-.47,-.57,bowFront+.18,.12,.055,.12],[-1.98,.36,-1.02,.09,.075,.08],[2,.36,-1.04,.09,.075,.08],
 [1.42,.12,wallAft-.045,.725,.535,.01],[1.42,-.45,wallAft-.09,.45,.01,.05],
 [-1.7,-.47,wallAft-.1,.4,1.13,.03]
]
const boxes=Object.values(solids),blocks=new Float64Array(boxes.flat())

// How far the nearest surface lies, so corners and undersides can darken.
export const near={cells:[60,36,87],low:[-2.34,-1.72,bowFront-.09],high:[2.34,1.12,4.72],reach:.4}
const {sqrt,abs,min,max,floor}=Math
export function nearness(){
 const {cells:[w,h,d],low,high,reach}=near,out=new Uint8Array(w*h*d),field=new Float32Array(w*h*d)
 const axis=[w,h,d].map((n,a)=>Float32Array.from({length:n},(_,i)=>low[a]+(i+.5)*(high[a]-low[a])/n))
 const [xs,ys,zs]=axis,roof=xs.map(vault)
 for(let k=0,n=0;k<d;k++){
   const z=zs[k],ahead=xs.map(x=>max(0,frontGap(x,z))),back=wallAft-z
   let rib=9
   for(const r of ribs)rib=min(rib,abs(z-r)-.012)
   rib=max(0,rib)
   for(let j=0;j<h;j++){
     const y=ys[j],glazed=max(0,min(y-sill,head-y))**2,fixed=min(y-floorHeight,back)
     for(let i=0;i<w;i++,n++){
       const side=max(0,wallSide-abs(xs[i])),over=roof[i]-y,below=max(0,over-.074)
       field[n]=max(0,min(fixed,sqrt(ahead[i]**2+glazed),over,sqrt(side*side+glazed),.02+sqrt(rib*rib+below*below)))
     }
   }
 }
 const range=(a,from,to)=>{
   let i=0,j=axis[a].length-1
   while(axis[a][i]<from)i++
   while(axis[a][j]>to)j--
   return [i,j]
 }
 for(const [x,y,z,a,b,c] of [...boxes,...details]){
   const [i0,i1]=range(0,x-a-reach,x+a+reach),[j0,j1]=range(1,y-b-reach,y+b+reach),[k0,k1]=range(2,z-c-reach,z+c+reach)
   for(let k=k0;k<=k1;k++)for(let j=j0;j<=j1;j++){
     const v=max(0,abs(ys[j]-y)-b),u=max(0,abs(zs[k]-z)-c),flat=v*v+u*u
     if(flat>reach*reach)continue
     for(let i=i0,n=(k*h+j)*w+i0;i<=i1;i++,n++){
       const s=max(0,abs(xs[i]-x)-a),gap=s*s+flat
       if(gap<field[n]*field[n])field[n]=sqrt(gap)
     }
   }
 }
 for(let n=0;n<out.length;n++)out[n]=min(255,field[n]/reach*255+.5)
 return out
}

// Evenly spread directions, shared by every probe and every wall.
export const rays=Array.from({length:160},(_,i)=>{
 const y=1-(2*i+1)/160,r=Math.sqrt(1-y*y),a=i*Math.PI*(3-Math.sqrt(5))
 return [r*Math.cos(a),y,r*Math.sin(a)]
})
// Patches of wall and floor that pass light on. `out` is the face that sees
// the sky, and `passes` how much of it the cloth lets through.
const cream=[.52,.46,.35]
export const cloth={passes:[.63,.49,.28],reflects:[.5,.45,.34]}
const patches=[]
const patch=(x,y,z,normal,out,passes,reflects)=>patches.push({at:[x,y,z],normal,out,passes,reflects})-1
const board=[.07,.072,.078],metal=[.3,.31,.32]
const floors=[0,1,2].map(i=>[0,1,2,3].map(j=>patch(-1.5+1.5*i,floorHeight+.01,-.6+1.49*j,[0,1,0],-1,0,board)))
const sides=[-1,1].map(s=>[0,1,2].map(j=>patch(s*2.24,-1.14,-.31+1.96*j,[-s,0,0],s<0?0:1,1,cloth.reflects)))
const prow=frontWalls.map(({from,to,along,out,origin})=>{
 const u=(from+to)/2,at=j=>origin[j]+u*along[j]-.02*out[j]
 return patch(at(0),-1.14,at(1),[-out[0],0,-out[1]],2,1,cloth.reflects)
})
const roofs=[-1.95,-1,0,1,1.95].map(x=>[0,1].map(j=>patch(x,vault(x)-.03,.1+2.98*j,Math.abs(x)>1.9?[-Math.sign(x)*.45,-.89,0]:[0,-1,0],4,1,cloth.reflects)))
const stern=patch(0,-.3,wallAft-.02,[0,0,-1],3,1,cream.map(v=>v*.7))
const things=[-1,1].map(s=>patch(s*1.5,-.4,midship,[-s,0,0],-1,0,metal))
export {patches}

// Follow a line of sight to a window, a patch or a console. Returns the
// patch, or -1 for daylight. Runs a quarter of a million times on entry.
const top=vault(0)
export function cast(x,y,z,u,v,w){
 const {reach:flat,wall}=leave(x,z,u,w),height=y+v*flat
 let far=flat,end=-1
 if(height>head+.03){
   far=min(flat,(top-y)/v)
   end=roofs[max(0,min(4,floor(x+u*far+2.5)))][z+w*far>1.6?1:0]
 }else if(height<floorHeight){
   far=(floorHeight-y)/v
   end=floors[max(0,min(2,floor((x+u*far)/1.5+1.5)))][max(0,min(3,floor((z+w*far-wallFront)/1.49)))]
 }else if(wall===5)end=stern
 else if(height<sill)end=wall<2?sides[wall][max(0,min(2,floor((z+w*far-wallFront)/1.98)))]:prow[wall-2]
 for(let i=0;i<blocks.length;i+=6){
   const a=blocks[i]-x,b=blocks[i+1]-y,c=blocks[i+2]-z,p=blocks[i+3],q=blocks[i+4],r=blocks[i+5]
   if(abs(a)<p&&abs(b)<q&&abs(c)<r)continue
   const mx=a/u,my=b/v,mz=c/w,ex=abs(p/u),ey=abs(q/v),ez=abs(r/w)
   const enter=max(mx-ex,my-ey,mz-ez)
   if(enter<min(mx+ex,my+ey,mz+ez)&&enter>.02&&enter<far){far=enter;end=things[blocks[i]>0?1:0]}
 }
 return end
}

// Light on every probe as an average and a direction, in three stacked
// blocks of the volume for red, green and blue.
export const volume=[12,8,16]
// Probes outside the slanting windows move back to just inside them.
const probe=(i,j,k)=>{
 const x=-wallSide+(i+.5)*2*wallSide/volume[0]
 return [x,floorHeight+(j+.5)*(vault(0)-.02-floorHeight)/volume[1],max(frontAt(x,.05),bowFront+(k+.5)*(wallAft-bowFront)/volume[2])]
}
const none=255

export function createRadiance(){
 const [w,h,d]=volume,count=w*h*d
 const texels=new Uint16Array(count*3*4)
 const ends=new Uint8Array(count*rays.length)
 for(let k=0,n=0;k<d;k++)for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const at=probe(i,j,k)
   for(const ray of rays){const end=cast(at[0],at[1],at[2],ray[0],ray[1],ray[2]);ends[n++]=end<0?none:end}
 }
 // What each patch faces, and how squarely.
 const views=patches.map(({at,normal})=>rays.flatMap((ray,i)=>{
   const facing=ray[0]*normal[0]+ray[1]*normal[1]+ray[2]*normal[2]
   return facing>0?[[cast(...at,...ray),i,facing*4/rays.length]]:[]
 }))
 const bright=new Float32Array((none+1)*3),half=T.DataUtils.toHalfFloat
 const outside=new Float32Array(rays.length*3)
 // Balance light between patches. `shining` lists what the sun and lamps
 // put on each one, and `skies` the light on the five outer faces.
 function balance(daylight,skies,shining){
   outside.set(daylight)
   const next=patches.map(()=>[0,0,0])
   for(let bounce=0;bounce<4;bounce++){
     patches.forEach(({out,passes,reflects},i)=>{
       for(let c=0;c<3;c++){
         let sum=shining[i][c]
         for(const [end,ray,weight] of views[i])sum+=weight*(end<0?outside[ray*3+c]:bright[end*3+c])
         next[i][c]=sum*reflects[c]+(out<0?0:passes*skies[out][c]*cloth.passes[c])
       }
     })
     next.forEach((v,i)=>bright.set(v,i*3))
   }
   return next
 }
 function gather(from,to){
   for(let n=from*w*h;n<to*w*h;n++){
     for(let c=0;c<3;c++){
       let sum=0,x=0,y=0,z=0
       for(let r=0,at=n*rays.length;r<rays.length;r++,at++){
         const end=ends[at],v=end===none?outside[r*3+c]:bright[end*3+c],ray=rays[r]
         sum+=v;x+=v*ray[0];y+=v*ray[1];z+=v*ray[2]
       }
       const at=(c*count+n)*4,k=1/rays.length
       texels[at]=half(sum*k);texels[at+1]=half(x*3*k);texels[at+2]=half(y*3*k);texels[at+3]=half(z*3*k)
     }
   }
 }
 return {texels,depth:d,balance,gather}
}

// The hull hangs over the car, so steep lines of sight end on its belly.
// The middle of each ellipsoid from the standing eye, and its half axes.
export const hulls=hullShades.map(([z,long])=>({at:[0,-standingEye[1],z-standingEye[2]],axes:[11,11,long]}))
export function underHull(x,y,z,edge=.05,from=[0,0,0]){
 return max(...hulls.map(({at,axes})=>{
   const a=from.map((v,i)=>(v-at[i])/axes[i]),b=[x/axes[0],y/axes[1],z/axes[2]]
   const bb=b[0]**2+b[1]**2+b[2]**2,k=-(a[0]*b[0]+a[1]*b[1]+a[2]*b[2])/bb
   if(k<=0)return 0
   const gap=Math.hypot(...a.map((v,i)=>v+b[i]*k))
   return 1-T.MathUtils.smoothstep(gap,1-edge,1+edge)
 }))
}
// Read the panorama along a direction in world axes.
export function lookOut(data,x,y,z,out){
 const i=Math.min(across-1,Math.floor((Math.atan2(x,-z)/(2*Math.PI)+.5)*across))
 const j=Math.min(rows-1,Math.floor((Math.asin(Math.max(-1,Math.min(1,y)))/Math.PI+.5)*rows))
 const at=(j*across+i)*3
 out[0]=data[at];out[1]=data[at+1];out[2]=data[at+2]
 return out
}
