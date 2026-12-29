import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {landfall,onshore,walker,restoreShore} from '../src/onshore.js'
import {shoreCaptains,walkingSurface} from '../src/shoreScene.js'
import {Assembly} from '../src/assembly.js'
import {start} from '../src/simulation.js'
import {waterLevel} from '../src/terrain.js'
import {checkpoint,restore} from '../src/checkpoint.js'

const ship=start()
const shore=landfall(ship)
test('landfall finds a dry bank facing back toward the ship and survives station changes in saved flights',()=>{
 assert.notEqual(waterLevel(ship.east,ship.north),null)
 assert.equal(waterLevel(shore.east,shore.north),null)
 assert.ok(Math.abs(shore.yaw-Math.atan2(ship.east-shore.east,ship.north-shore.north)*180/Math.PI)<.001)
 for(const station of [onshore,1,6]){
   const view={station,shore,external:station===6,yaw:0,pitch:0,zoom:1}
   assert.deepEqual(restore(checkpoint(ship,view)).view.shore,shore)
 }
 assert.equal(restoreShore({...shore,east:NaN}),undefined)
 assert.equal(restoreShore({...shore,east:ship.east,north:ship.north}),undefined)
})

test('each landing near a stationary ship is somewhere new',()=>{
 const visited=[]
 for(let i=0;i<12;i++){
   const p=landfall(ship,undefined,visited)
   assert.equal(waterLevel(p.east,p.north),null)
   assert.ok(visited.every(q=>Math.hypot(p.east-q.east,p.north-q.north)>=25))
   visited.push(p)
 }
})

test('trees do not block walking but buildings do',()=>{
 const ground=new T.Mesh(new T.PlaneGeometry(40,40).rotateX(-Math.PI/2))
 ground.position.set(shore.east,7,-shore.north)
 ground.updateMatrixWorld()
 const b=new Assembly()
 b.box('#fff',10,5,0,4,10,4)
 const start=b.p.length
 b.box('#0f0',3,5,0,4,10,4)
 b.treeFrom(start,3,0,0,10,1)
 const town=b.mesh()
 town.position.copy(ground.position)
 town.updateMatrixWorld()
 const sample=walkingSurface(()=>ground,[town])
 assert.equal(sample(shore.east+3,shore.north),7)
 assert.equal(sample(shore.east+3,shore.north,true),undefined)
 assert.equal(sample(shore.east+10,shore.north),undefined)
})

test('walk is relative to gaze, keeps diagonal speed and brakes when released',()=>{
 function travel(keys,yaw=0,glass=false){
   const app=walker(),p={...shore,yaw}
   const distance=()=>Math.hypot(p.east-shore.east,p.north-shore.north)
   for(let i=0;i<60;i++)app.move(p,new Set(keys),1/60,()=>shore.height,glass)
   const d=distance()
   for(let i=0;i<60;i++)app.move(p,new Set(),1/60,()=>shore.height)
   // Braking takes the same short time from any speed.
   assert.ok(distance()-d<(keys.includes('shift')?1.3:.2))
   return {p,d}
 }
 const {p,d}=travel(['w'],90)
 assert.ok(p.east>shore.east+1.5&&p.north===shore.north)
 assert.ok(Math.abs(d-travel(['w','d']).d)<.001)
 const run=travel(['w','shift']).d
 assert.ok(Math.abs(run-d*12.9/1.85)<.001)
 assert.ok(Math.abs(run-travel(['w','d','shift']).d)<.001)
 assert.ok(Math.abs(travel(['w','shift'],0,true).d-d*.85/1.85)<.001)
})

test('the eye glides over level ground, and a wall absorbs the speed that ran into it',()=>{
 const app=walker(),p={...shore,yaw:0}
 const ground=(x,n)=>n>shore.north+1?null:shore.height
 for(let i=0;i<90;i++){
   assert.equal(app.move(p,new Set(['w']),1/60,ground),undefined)
   assert.equal(p.height,shore.height)
 }
 // With the wall gone and the key released, nothing is left to coast on.
 const {north}=p
 for(let i=0;i<30;i++)app.move(p,new Set(),1/60,()=>shore.height)
 assert.ok(north>shore.north+.7&&p.north-north<.02)
})

test('a steep step stops forward movement but allows sliding along it',()=>{
 const app=walker(),p={...shore,yaw:0}
 for(let i=0;i<20;i++)app.move(p,new Set(['w','d']),.05,(x,n)=>shore.height+(n>shore.north+.5?3:0))
 assert.ok(p.north<=shore.north+.5&&p.east>shore.east+1)
})

test('a long running frame cannot skip a narrow obstacle',()=>{
 const app=walker(),p={...shore,yaw:0}
 for(let i=0;i<6;i++)app.move(p,new Set(['w','shift']),.15,(x,n)=>n>shore.north+2&&n<shore.north+2.3?null:shore.height)
 assert.ok(p.north>shore.north+1.5&&p.north<=shore.north+2)
})

test('feet follow the ground mesh and the captain disappears on boarding',()=>{
 const scene=new T.Scene()
 const plane=new T.Mesh(new T.PlaneGeometry(20,20).rotateX(-Math.PI/2))
 plane.position.set(shore.east,7,-shore.north)
 plane.updateMatrixWorld()
 const sample=walkingSurface(()=>plane,[])
 const height=sample(shore.east,shore.north)
 assert.equal(height,7)
 const show=shoreCaptains(scene)
 show([{...shore,height}])
 assert.deepEqual(scene.children[0].position.toArray(),[shore.east,7,-shore.north])
 show([])
 assert.equal(scene.children[0].visible,false)
})
