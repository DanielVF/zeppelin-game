import {Euler,Vector3} from 'three'
import {standingEye} from './cab.js'

const rad=Math.PI/180
const eye=new Vector3(...standingEye),up=new Vector3(0,1,0)

// Ground velocity at a fixed spot on the forward bridge, including the
// lever arm from the hull centre. Walking and looking never enter the signal.
function bridgeVelocity(s){
 const h=s.heading*rad
 const velocity=new Vector3(s.pitchRate,-s.yawRate,-s.rollRate).multiplyScalar(rad)
   .cross(eye).applyEuler(new Euler(s.pitch*rad,-h,-s.roll*rad,'YXZ'))
 velocity.x+=s.wind.east+Math.sin(h)*s.speed+Math.cos(h)*s.slip
 velocity.y+=s.vz
 velocity.z-=s.wind.north+Math.cos(h)*s.speed-Math.sin(h)*s.slip
 return velocity
}

const neutral={x:0,y:0,z:0,pitch:0,roll:0,turn:0}
const limit=(value,max)=>max*Math.tanh(value/max)

// Run on flight snapshots, then interpolate alongside the ship. This keeps
// the response local to the viewer and independent of GPU speed and pauses.
export function captainMotion(){
 let from=neutral,to=neutral
 const velocity={...neutral}
 function sample(prev,s){
   const dt=s.time-prev.time
   if(prev===s||s.flightId!==prev.flightId||!prev.wind||!s.wind||dt<0||dt>.5){
     from=to=neutral
     Object.assign(velocity,neutral)
     return
   }
   from=to
   if(!dt)return
   // Resolve acceleration along the level ship heading (right, up, aft).
   const a=bridgeVelocity(s).sub(bridgeVelocity(prev)).multiplyScalar(1/dt)
     .applyAxisAngle(up,s.heading*rad)
   const target={
     x:limit(-.038*a.x,.022),y:limit(-.028*a.y,.015),z:limit(-.038*a.z,.022),
     pitch:limit(.17*s.pitch-.55*a.z,1.25),
     roll:limit(.17*s.roll-.55*a.x,1.25),
     turn:limit(-.18*s.rate,.65)
   }
   // Exact critically damped spring step for a constant target. Angles
   // settle more slowly than the initial weight shift underfoot.
   to={}
   for(const k in target){
     const omega=k==='x'||k==='y'||k==='z'?9:5
     const decay=Math.exp(-omega*dt),error=from[k]-target[k]
     const c=velocity[k]+omega*error
     to[k]=target[k]+(error+c*dt)*decay
     velocity[k]=(velocity[k]-omega*c*dt)*decay
   }
 }
 function pose(view,t){
   if(view.station!==1||view.sky||view.binoculars||view.reading!=null)return
   const motion={},zoom=Math.max(1,view.zoom??1)
   for(const k in to)motion[k]=(from[k]+t*(to[k]-from[k]))/zoom
   return motion
 }
 return {sample,pose}
}
