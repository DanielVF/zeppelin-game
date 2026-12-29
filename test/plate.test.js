import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {walkBridge,tripodEye} from '../src/bridgeWalk.js'
import {lensFov,lensPosition,initialRig,exposure,focusDistance,blurScale,tiltSlope,orthoWeights,restoreRig,canRoll,travel} from '../src/plate.js'
import {bowFront,frontGap,sidePosts} from '../src/cabinShell.js'
import {checkpoint,restore} from '../src/checkpoint.js'
import {start} from '../src/simulation.js'

test('tripod stops short of the walls and helm, leaving an aisle to the aft windows',()=>{
 const r={...initialRig,station:7,bridgeX:-.95,bridgeZ:3.12,yaw:0}
 const move=(key,dt)=>walkBridge(r,new Set(key),dt)
 move('w',6)
 assert.ok(r.bridgeZ>=bowFront+.459&&r.bridgeZ<bowFront+.55)
 // There is room to roll past ahead of the helm, but not into it.
 assert.ok(!canRoll(.59,-.31)&&!canRoll(.59,-.95)&&canRoll(.59,-1.2))
 move('s',9)
 assert.ok(r.bridgeZ>3.9&&r.bridgeZ<=4.01)
 move('d',5)
 assert.ok(r.bridgeX>1.7&&r.bridgeX<=1.8)
})
test('the camera waits at the back on the port side, looking out between two posts',()=>{
 const lens=lensPosition(initialRig)
 assert.equal(initialRig.yaw,-90)
 assert.ok(initialRig.bridgeZ>2.95&&canRoll(initialRig.bridgeX,initialRig.bridgeZ))
 assert.ok(lens.x> -2.26&&lens.x< -2)
 // The whole of a wide plate clears the uprights.
 const spread=(2.26+lens.x)*Math.tan(lensFov({lens:120})*Math.PI/360)*18/13
 for(const post of sidePosts)assert.ok(Math.abs(lens.z-1.65-post)>spread+.05)
})
test('links saved with the camera in its former place bring it to the new one',()=>{
 const before={bridgeX:-.95,bridgeZ:3.12,yaw:0,pitch:-7}
 assert.deepEqual(restoreRig({...initialRig,...before,iris:4}),{...initialRig,iris:4})
 assert.equal(restoreRig({...initialRig,...before,yaw:3}).bridgeX,-.95)
})
test('the parked tripod blocks the captain on foot',()=>{
 const player={bridgeX:initialRig.bridgeX,bridgeZ:4.02,yaw:0}
 walkBridge(player,new Set('w'),3,initialRig)
 assert.ok(player.bridgeZ>initialRig.bridgeZ+.55)
})
test('stops and shutter ratios affect exposure independently of rack focus',()=>{
 assert.equal(exposure(initialRig),1)
 assert.equal(exposure({...initialRig,iris:4}),.25)
 assert.equal(exposure({...initialRig,shutter:4,focus:100}),2)
 assert.equal(focusDistance({...initialRig,focus:0}),Infinity)
 assert.equal(focusDistance({...initialRig,focus:100}),2)
})
test('depth of field follows a real lens on a 13 × 18 cm plate',()=>{
 // Blur disc diameter on the plate in millimetres.
 const disc=(rig,z)=>2*130*blurScale(rig)*Math.abs(1/z-1/focusDistance(rig))
 const distant={...initialRig,focus:0}
 // 200 mm at f/8 has a 25 mm pupil: 25 × 200 / 50000 = 0.1 mm at 50 m.
 assert.ok(Math.abs(disc(distant,50)-.1)<.001)
 assert.ok(Math.abs(disc({...distant,iris:4},50)-.05)<.001)
 assert.ok(Math.abs(disc({...distant,lens:300},50)-.225)<.001)
 // The default focus holds distant scenery within 0.1 mm.
 for(const z of [40,300,40000])assert.ok(disc(initialRig,z)<.1)
 // A close subject at full aperture still throws the lake out of focus.
 assert.ok(disc({...initialRig,focus:100,iris:0},1000)>4)
 assert.equal(tiltSlope(initialRig),0)
 // The hinge lies f / sin θ from the lens, about 2.3 m at 5 degrees.
 assert.ok(Math.abs(1/tiltSlope({...initialRig,tilt:5})-2.295)<.001)
})
test('chart 85 preserves neutral luminance while suppressing red',()=>{
 const [r,g,b]=orthoWeights(readFileSync(new URL('../docs/camera/air-service.csv',import.meta.url),'utf8'))
 assert.ok(r<.1&&g>.25&&b>.25)
 assert.ok(Math.abs(r+g+b-1)<1e-7)
})
test('flight links restore the rig and never reopen a transient print',()=>{
 const rig={...initialRig,lens:120,tilt:8,shift:-24,rise:31,focus:65,iris:4,shutter:2}
 const view={station:7,external:false,yaw:0,pitch:0,zoom:1,rig}
 assert.deepEqual(restore(checkpoint(start(),{...view,exposing:true})).view,view)
 assert.deepEqual(restoreRig({bridgeX:.59,bridgeZ:-.31,focus:NaN}),initialRig)
})

test('the front element can reach within four centimetres of each window wall',()=>{
 for(const yaw of [-90,0,90]){
   const rig={...initialRig,station:7,bridgeX:-.95,bridgeZ:3.24,pitch:0,yaw}
   walkBridge(rig,new Set('w'),8)
   const lens=lensPosition(rig)
   const gap=yaw?2.26-Math.abs(lens.x):frontGap(lens.x,lens.z)
   assert.ok(Math.abs(gap-.04)<1e-6)
   for(let pitch=-80;pitch<=80;pitch+=10){
     const {x,z}=lensPosition({...rig,pitch})
     assert.ok(Math.abs(x)<2.26&&frontGap(x,z)>0)
   }
 }
})

test('the positioning view stays inside the bridge and above the tripod',()=>{
 for(const bridgeX of [-1.8,0,1.8])for(const bridgeZ of [travel.front(bridgeX),1.5,4.01]){
   for(let yaw=0;yaw<360;yaw+=15){
     const eye=tripodEye({bridgeX,bridgeZ,yaw})
     assert.ok(Math.abs(eye.x)<2.26&&frontGap(eye.x,eye.z)>0&&eye.z<4.45)
     assert.ok(eye.y>.4&&eye.y<1&&eye.pitch<0)
   }
 }
})

test('lens selection changes framing and retains the original standard view',()=>{
 const fov=lens=>lensFov({...initialRig,lens})
 assert.ok(Math.abs(fov(200)-36)<1e-9)
 assert.ok(fov(120)>56&&fov(300)<25)
 assert.equal(restoreRig({lens:0}).lens,200)
 assert.equal(restoreRig({lens:300}).lens,300)
 assert.equal(exposure({...initialRig,lens:120}),exposure(initialRig))
})
