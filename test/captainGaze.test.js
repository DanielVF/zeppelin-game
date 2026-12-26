import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {captainGaze,helmGaze} from '../src/gondola.js'
import {closeUp,helmSeat} from '../src/bridgeWalk.js'
import {recorders} from '../src/recorders.js'

const rad=Math.PI/180,heading=130
function look(pitch,roll,view){
 const ship=new T.Group(),camera=new T.PerspectiveCamera()
 ship.rotation.set(pitch*rad,-heading*rad,-roll*rad,'YXZ')
 captainGaze(camera,ship,heading,view)
 return {ship,camera,ahead:new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion),right:new T.Vector3(1,0,0).applyQuaternion(camera.quaternion)}
}

test('the captain stays upright while the ship tilts',()=>{
 for(const yaw of [0,70,-90,180]){
   const view={yaw,pitch:-5},level=look(0,0,view),tilted=look(12,-8,view)
   assert.ok(level.camera.quaternion.angleTo(tilted.camera.quaternion)<1e-6)
   assert.ok(Math.abs(tilted.right.y)<1e-9)
 }
})

test('the helmsman sits upright, facing the bow',()=>{
 const camera=new T.PerspectiveCamera()
 helmGaze(camera,heading)
 const ahead=new T.Vector3(0,0,-1).applyQuaternion(camera.quaternion),right=new T.Vector3(1,0,0).applyQuaternion(camera.quaternion)
 assert.ok(Math.abs(right.y)<1e-9)
 assert.ok(Math.abs(Math.asin(ahead.y)/rad-helmSeat.pitch)<1e-6)
 assert.ok(Math.abs(Math.atan2(ahead.x,-ahead.z)/rad-heading)<1e-6)
})

test('a recorder being read stays in view, and the captain upright',()=>{
 recorders.forEach((recorder,reading)=>{
   const pose=closeUp(recorder),{ship,ahead,right}=look(12,-8,{...pose,reading})
   const target=new T.Vector3(...recorder.at).sub(new T.Vector3(pose.bridgeX,0,pose.bridgeZ)).normalize().applyQuaternion(ship.quaternion)
   assert.ok(ahead.angleTo(target)<.01)
   assert.ok(Math.abs(right.y)<1e-9)
 })
})

test('the gimbals level the steering compass at any attitude',()=>{
 // The same angles and order as the compass in bridgeStations.js.
 for(const [pitch,roll] of [[12,0],[0,9],[-10,14]]){
   const {ship}=look(pitch,roll,{yaw:0,pitch:0})
   const gimbal=new T.Quaternion().setFromEuler(new T.Euler(-pitch*rad,0,roll*rad,'ZXY'))
   const up=new T.Vector3(0,1,0).applyQuaternion(gimbal).applyQuaternion(ship.quaternion)
   assert.ok(up.y>1-1e-9)
 }
})
