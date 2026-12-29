import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {captainMotion} from '../src/captainMotion.js'
import {bridgeEye,captainGaze} from '../src/gondola.js'
import {bowFront} from '../src/cabinPlan.js'

const view={station:1,bridgeX:0,bridgeZ:2,yaw:0,pitch:0,zoom:1}
const level={time:0,heading:0,pitch:0,roll:0,pitchRate:0,rollRate:0,yawRate:0,rate:0,
 speed:20,vz:0,slip:0,wind:{east:0,north:0},flightId:7}
const zero={x:0,y:0,z:0,pitch:0,roll:0,turn:0}
function advance(motion,state,dt=.1,changes={}){
 const next={...state,...changes,time:state.time+dt}
 motion.sample(state,next)
 return next
}

test('the captain shifts against acceleration, then settles at constant ground speed',()=>{
 const m=captainMotion()
 let s=advance(m,level,.1,{wind:{east:4,north:3},speed:17,slip:-4})
 assert.deepEqual(m.pose(view,1),zero)
 s=advance(m,s,.1,{speed:18,vz:.5,slip:-3})
 const first=m.pose(view,1)
 assert.ok(first.z>0&&first.y<0&&first.x<0)
 assert.ok(first.pitch>0&&first.roll<0)
 assert.equal(m.pose(view,.5).z,first.z/2)
 for(let i=0;i<32;i++)s=advance(m,s)
 for(const v of Object.values(m.pose(view,1)))assert.ok(Math.abs(v)<1e-5)
})

test('an angular impulse lifts the forward bridge even with no climb at the hull centre',()=>{
 const m=captainMotion()
 advance(m,{...level,heading:90},.1,{pitchRate:1})
 const {x,y,z}=m.pose(view,1)
 assert.ok(y<0&&z>0&&Math.abs(x)<1e-10)
})

test('the damped view lags turns and follows a bounded fraction of heel and pitch',()=>{
 function tilted(dt,n){
   const m=captainMotion()
   let s={...level,roll:16,pitch:8,rate:2}
   for(let i=0;i<n;i++)s=advance(m,s,dt)
   return m.pose(view,1)
 }
 const early=tilted(.1,1),later=tilted(.1,10),fast=tilted(.05,20)
 assert.ok(early.pitch>0&&early.pitch<later.pitch&&later.pitch<1.25)
 assert.ok(early.roll>0&&early.roll<later.roll&&later.roll<1.25)
 assert.ok(later.turn<0&&later.turn>-.65)
 for(const k in later)assert.ok(Math.abs(later[k]-fast[k])<1e-10)
})

test('looking to starboard turns a starboard bank into a downward nod',()=>{
 const camera=new PerspectiveCamera(),sway={...zero,roll:1}
 const direction=yaw=>{
   captainGaze(camera,null,90,{...view,yaw},sway)
   return camera.getWorldDirection(new Vector3())
 }
 assert.ok(direction(90).y<direction(0).y)
 assert.ok(direction(-90).y>direction(0).y)
 assert.ok(direction(0).x>.99)
})

test('pause freezes sway, a new flight or long gap clears it, and precision views stay steady',()=>{
 const m=captainMotion(),s=advance(m,level,.1,{pitch:4})
 const pose=m.pose(view,1)
 assert.ok(pose.pitch>0)
 advance(m,s,0,{paused:true})
 assert.deepEqual(m.pose(view,.5),pose)
 assert.equal(m.pose({...view,zoom:2},1).pitch,pose.pitch/2)
 for(const change of [{reading:0},{binoculars:true},{station:2},{station:7},{sky:true}]){
   assert.equal(m.pose({...view,...change},1),undefined)
 }
 advance(m,s,.1,{flightId:8})
 assert.deepEqual(m.pose(view,1),zero)
 advance(m,s)
 advance(m,s,1)
 assert.deepEqual(m.pose(view,1),zero)
})

test('an inertial shift cannot push a leaning eye through a window',()=>{
 const eye=bridgeEye(new Vector3(),{...view,pitch:-80,bridgeZ:bowFront+.12},{...zero,z:-.022})
 assert.ok(Math.abs(eye.z-bowFront-.02)<1e-9)
})
