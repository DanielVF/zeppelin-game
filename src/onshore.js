import {region,waterLevel,terrainHeight} from './terrain.js'
import {inRiver} from './rivers.js'
import {clamp} from './plate.js'

// Keep station 7 for the bridge tripod in older flight links.
export const onshore=8
const rad=Math.PI/180
const landingGap=25
function dry(x,n){
 return x>=region.west&&x<=region.east&&n>=region.south&&n<=region.north&&
   waterLevel(x,n)===null&&!inRiver(x,n,.4)
}

export function restoreShore(p){
 if(!p||![p.east,p.north,p.yaw,p.pitch,p.height].every(Number.isFinite)||
    Math.abs(p.height)>5000||!dry(p.east,p.north))return
 return {east:p.east,north:p.north,height:p.height,yaw:p.yaw%360,pitch:clamp(p.pitch,-88,88)}
}

export function landfall(ship,surface=terrainHeight,visited=[]){
 // Search outwards from the ship. Prefer space to walk and a gentle grade.
 // Keep clear of earlier landings so that each trip starts somewhere new.
 const x=clamp(ship.east,region.west,region.east),n=clamp(ship.north,region.south,region.north)
 for(let r=0;r<6000;r+=r<80?8:r<500?20:35){
   const count=r?48:1
   for(let i=0;i<count;i++){
     const a=ship.heading*rad+i*2*Math.PI/count
     const east=x+r*Math.sin(a),north=n+r*Math.cos(a)
     if(!dry(east,north)||!dry(east-5,north)||!dry(east+5,north)||!dry(east,north-5)||!dry(east,north+5))continue
     if(visited.some(p=>Math.hypot(east-p.east,north-p.north)<landingGap))continue
     const height=surface(east,north,true)
     if(height==null)continue
     const yaw=r?Math.atan2(x-east,n-north)/rad:ship.heading
     const pitch=r?clamp(Math.atan2(ship.alt-height,r)/rad-7,-10,22):-4
     return {east,north,height,yaw,pitch}
   }
 }
}

export function walker(){
 let vx=0,vn=0,phase=0
 const stick={right:0,forward:0}
 function stop(){
   vx=vn=phase=stick.right=stick.forward=0
 }
 function move(p,keys,seconds,surface=terrainHeight,glass=false){
   const axis=(a,b)=>Number(keys.has(a))-Number(keys.has(b))
   const turn=seconds*(glass?40:96)
   p.yaw=(p.yaw+turn*axis('arrowright','arrowleft'))%360
   p.pitch=clamp(p.pitch+turn*axis('arrowup','arrowdown'),-88,88)
   const forward=axis('w','s')+stick.forward,right=axis('d','a')+stick.right
   const moving=forward!==0||right!==0
   const running=moving&&!glass&&keys.has('shift')
   const pace=glass ? .85 : running?4.3:1.85
   const speed=pace/Math.max(1,Math.hypot(forward,right))
   const sin=Math.sin(p.yaw*rad),cos=Math.cos(p.yaw*rad)
   const response=1-Math.exp(-seconds*(moving?13:20))
   vx+=(speed*(forward*sin+right*cos)-vx)*response
   vn+=(speed*(forward*cos-right*sin)-vn)*response
   // Triple running distance without speeding up head bob or extending braking.
   const stride=running?3:1
   const distance=Math.hypot(vx,vn)*seconds*stride
   if(distance<.0001)return 0
   const count=Math.ceil(distance/.22)
   function step(dx,dn){
     const x=p.east+dx,n=p.north+dn
     if(!dry(x,n))return false
     const height=surface(x,n)
     if(height==null||Math.abs(height-p.height)>.24+Math.hypot(dx,dn)*.8)return false
     p.east=x;p.north=n;p.height=height
     phase+=Math.hypot(dx,dn)*Math.PI/(.82*stride)
     return true
   }
   const dx=vx*seconds*stride/count,dn=vn*seconds*stride/count
   const before=phase
   for(let i=0;i<count;i++){
     if(!step(dx,dn)){
       if(dx)step(dx,0)
       if(dn)step(0,dn)
     }
   }
   return glass||phase===before?0:.018*Math.sin(phase*2)*Math.min(1,Math.hypot(vx,vn)/1.85)
 }
 return {move,stop,stick}
}
