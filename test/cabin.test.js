import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {createShell,floorHeight,frontPosts,sidePosts,vault} from '../src/cabinShell.js'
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
     const front=Math.abs(point.z+1.35)<.05
     const along=front?point.x:point.z-1.65,posts=front?frontPosts:[...sidePosts,-3,3]
     // Window frames reach six centimetres out from each post.
     if(Math.min(...posts.map(u=>Math.abs(u-along)))>.08)stray.push(point.toArray())
   }
 })
 assert.deepEqual(stray,[])
})

test('the cabin keeps its size and stands on the floor',()=>{
 const box=new Box3().setFromObject(room)
 assert.ok(Math.abs(box.min.y-floorHeight)<.02&&box.max.y<1.06)
 assert.ok(box.max.x<2.34&&box.min.x>-2.34)
 assert.ok(Math.abs(box.min.z+1.36)<.03&&Math.abs(box.max.z-4.65)<.06)
})
