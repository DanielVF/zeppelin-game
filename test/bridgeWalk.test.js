import {Vector3} from 'three'
import {bridgeEye} from '../src/gondola.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {bridgePosition,walkBridge,stationExits,closeUp,helmSeat,seatFov} from '../src/bridgeWalk.js'
import {recorders} from '../src/recorders.js'
import {head,sill,wallFront} from '../src/cabinShell.js'
import {helm} from '../src/bridgeWalk.js'
import {checkpoint,restore} from '../src/checkpoint.js'
import {start} from '../src/simulation.js'

test('walking follows the view around a full turn and normalizes diagonal speed',()=>{
 const view={...bridgePosition(0,0),yaw:540}
 walkBridge(view,new Set('wd'),1)
 assert.ok(view.bridgeX<0&&view.bridgeZ>0)
 assert.ok(Math.abs(Math.hypot(view.bridgeX,view.bridgeZ)-1.6)<1e-9)
 walkBridge(view,new Set('as'),1)
 assert.ok(Math.hypot(view.bridgeX,view.bridgeZ)<1e-9)
})

test('the captain can reach the glass and slide along it without crossing the walls',()=>{
 const view={...bridgePosition(0,0),yaw:0}
 walkBridge(view,new Set('w'),5)
 assert.equal(view.bridgeZ,-1.23)
 walkBridge(view,new Set('wd'),5)
 assert.deepEqual(view,{yaw:0,bridgeX:2.14,bridgeZ:-1.23})
 walkBridge(view,new Set('as'),6)
 assert.deepEqual(view,{yaw:0,bridgeX:-2.14,bridgeZ:4.34})
})

test('flight links preserve the captain’s position and aft view within the bridge',()=>{
 const view={station:1,external:false,zoom:1,yaw:-185,pitch:-80,bridgeX:2,bridgeZ:3}
 assert.deepEqual(restore(checkpoint(start(),view)).view,view)
 assert.equal(restore(checkpoint(start(),{...view,bridgeX:20})).view.bridgeX,2.14)
})

test('looking down leans close to the glass between posts only',()=>{
 const eye=(x,z,pitch=-80)=>bridgeEye(new Vector3(),{...bridgePosition(x,z),pitch})
 assert.equal(eye(0,-2,0).z,-1.23)
 assert.ok(Math.abs(eye(0,-2).z+1.33)<1e-9)
 assert.equal(eye(.86,-2).z,-1.23)
 for(const side of [-1,1]){
   assert.ok(Math.abs(eye(3*side,1).x-2.24*side)<1e-9)
   assert.equal(eye(3*side,2.65).x,2.14*side)
 }
})

test('the cabin aisle stays open and the three consoles stop a walking player',()=>{
 const forward=new Set('w')
 const view={...bridgePosition(0,3.45),yaw:0}
 walkBridge(view,forward,4)
 assert.equal(view.bridgeZ,-1.23)
 for(const [x,start,min,max] of [[-1.6,3,2.51,2.61],[.59,1,.08,.18],[1.6,3,2.69,2.79]]){
   const player={...bridgePosition(x,start),yaw:0}
   walkBridge(player,forward,4)
   assert.ok(player.bridgeZ>=min&&player.bridgeZ<=max)
 }
})

test('a saved position inside a relocated console can walk back into the aisle',()=>{
 const view={...bridgePosition(1.6,1.65),yaw:0}
 walkBridge(view,new Set('a'),1)
 assert.ok(Math.abs(view.bridgeX)<1e-9)
})

test('station exits leave room to step back into the aisle',()=>{
 for(const pose of Object.values(stationExits)){
   const view={...pose}
   walkBridge(view,new Set('s'),.4)
   assert.ok(Math.abs(Math.hypot(view.bridgeX-pose.bridgeX,view.bridgeZ-pose.bridgeZ)-.64)<1e-8)
 }
})

test('the helm looks out of the window, with six tenths of the wheel in the frame',()=>{
 const rad=Math.PI/180,edge=Math.atan(Math.tan(seatFov*rad/2)/1.48)/rad
 const slope=(y,z)=>Math.atan2(y,helm.z+helmSeat.back-z)/rad
 // The wheel hangs .195 m aft of the stand. Its rim is .2315 m from the hub.
 const across=y=>slope(y,helm.z+.195),rim=[-.735+.2315,-.735-.2315]
 const cut=rim[0]+.6*(rim[1]-rim[0])
 assert.ok(Math.abs(across(cut)-(helmSeat.pitch-edge))<.6)
 const [low,high]=[slope(sill,wallFront),slope(head,wallFront)]
 const seen=(Math.min(high,helmSeat.pitch+edge)-low)/(high-low)
 assert.ok(seen>.85,`${seen}`)
})

test('stepping up to a recorder faces it from inside the bridge',()=>{
 for(const recorder of recorders){
   const {bridgeX,bridgeZ,yaw,pitch}=closeUp(recorder),[x,y,z]=recorder.at
   assert.deepEqual(bridgePosition(bridgeX,bridgeZ),{bridgeX,bridgeZ})
   const dx=x-bridgeX,dz=z-bridgeZ,a=yaw*Math.PI/180
   assert.ok(Math.abs(Math.hypot(dx,dz)-.5)<1e-9)
   assert.ok(Math.sin(a)*dx-Math.cos(a)*dz>.499)
   assert.ok(pitch>30&&pitch<50)
 }
})
