import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {bowFront,createShell,floorHeight,frontGap,frontPlan,sidePosts,vault} from '../src/cabinShell.js'
import {tripodEye} from '../src/bridgeWalk.js'

const room=new Group(),{crossing}=createShell(room)
room.updateMatrixWorld(true)

test('the skin clears the photographer’s view from every tripod position',()=>{
 for(let bridgeX=-1.8;bridgeX<=1.8;bridgeX+=.3)for(let bridgeZ=-.89;bridgeZ<=4.01;bridgeZ+=.35){
   for(let yaw=0;yaw<360;yaw+=10){
     const {x,y}=tripodEye({bridgeX,bridgeZ,yaw})
     assert.ok(vault(x)-.074-y>.02,`${bridgeX} ${bridgeZ} ${yaw}`)
   }
 }
})

test('nothing but the main posts crosses the horizon when the glass is cleared',()=>{
 const point=new Vector3(),stray=[]
 crossing.traverse(part=>part.isMesh&&part.layers.set(9))
 room.traverse(part=>{
   if(!part.isMesh||part.layers.mask===1<<9||part.isInstancedMesh)return
   const {position}=part.geometry.attributes
   for(let i=0;i<position.count;i++){
     point.fromBufferAttribute(position,i)
     if(Math.abs(point.y)>.3||point.z>4.4)continue
     // Window frames reach six centimetres out from each post, and the
     // slanting ones begin a little inside the corner.
     const front=Math.abs(frontGap(point.x,point.z))<.05
     const away=front?Math.min(...frontPlan.map(([x,z])=>Math.hypot(point.x-x,point.z-z))):
       Math.min(...[...sidePosts,-3,3].map(u=>Math.abs(u-point.z+1.65)))
     if(away>.095)stray.push(point.toArray())
   }
 })
 assert.deepEqual(stray,[])
})

test('the cloth and the floor reach into the bow, and nothing pokes out through the front',()=>{
 const point=new Vector3()
 let near=0
 room.traverse(part=>{
   if(!part.isMesh||part.isInstancedMesh)return
   const {position}=part.geometry.attributes
   for(let i=0;i<position.count;i++){
     point.fromBufferAttribute(position,i)
     const gap=frontGap(point.x,point.z)
     assert.ok(gap>-.03,`${part.material.name} ${point.toArray()}`)
     if(gap<.03&&Math.abs(point.y-floorHeight)<.01)near++
   }
 })
 assert.ok(near>4)
})

test('the cabin keeps its size and stands on the floor',()=>{
 const box=new Box3().setFromObject(room)
 assert.ok(Math.abs(box.min.y-floorHeight)<.02&&box.max.y<1.06)
 assert.ok(box.max.x<2.34&&box.min.x>-2.34)
 assert.ok(Math.abs(box.min.z-bowFront)<.05&&Math.abs(box.max.z-4.65)<.06)
})
