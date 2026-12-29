// Ease walking in and out. Speed follows a critically damped spring, so a step
// starts gently, gathers pace and levels off. Halfway to full pace takes about
// 0.14 s and nine tenths 0.32 s. Stopping is quicker, to stay precise.
const starting=12,stopping=20

// Speeds are relative to the view. Turning while walking takes effect at once
// instead of drifting sideways like a skater.
export function gait(){
 const speed={forward:0,right:0},gain={forward:0,right:0}
 let sin=0,cos=1
 function stop(){
   speed.forward=speed.right=gain.forward=gain.right=0
 }
 // Exact for a steady target, so the distance doesn't depend on frame rate.
 function ease(k,target,omega,dt){
   const decay=Math.exp(-omega*dt),error=speed[k]-target,c=gain[k]+omega*error
   speed[k]=target+(error+c*dt)*decay
   gain[k]=(gain[k]-omega*c*dt)*decay
   return target*dt+error*(1-decay)/omega+c*(1-decay*(1+omega*dt))/omega**2
 }
 // Metres to move along x (right) and z (aft) at zero yaw. Yaw is in radians.
 function step(forward,right,yaw,seconds){
   sin=Math.sin(yaw);cos=Math.cos(yaw)
   const resting=!forward&&!right,omega=resting?stopping:starting
   const f=ease('forward',forward,omega,seconds),r=ease('right',right,omega,seconds)
   // Come to a complete rest, so that a still view needn't be redrawn.
   if(resting&&Math.hypot(speed.forward,speed.right)<.01&&Math.hypot(gain.forward,gain.right)<.2)stop()
   return {x:f*sin+r*cos,z:r*sin-f*cos}
 }
 // Lose the speed that went into a wall. Otherwise it would carry the player
 // past the end of the wall, or keep pushing after the key is released.
 function bump(wanted,moved){
   const kept=k=>{
     const part=Math.abs(wanted[k])<1e-9?1:moved[k]/wanted[k]
     return part>.999?1:Math.max(0,part)
   }
   const x=kept('x'),z=kept('z')
   if(x===1&&z===1)return
   for(const v of [speed,gain]){
     const vx=(v.forward*sin+v.right*cos)*x,vz=(v.right*sin-v.forward*cos)*z
     v.forward=vx*sin-vz*cos
     v.right=vx*cos+vz*sin
   }
 }
 return {step,bump,stop}
}
