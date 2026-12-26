import {engineState} from '../src/engines.js'
import {cabBottomDown} from '../src/cab.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,landmarks,region,dock,waterLevel,terrainHeight,home,havens,destination} from '../src/terrain.js'
import {start,operate,step} from '../src/simulation.js'
import {checkpoint,restore} from '../src/checkpoint.js'

test('both routes stay over Lake Como, from Argegno to their own pier',()=>{
 assert.equal(region.east-region.west,80000)
 assert.equal(region.north-region.south,100000)
 for(const [index,path] of tracks.entries()){
  const state=start(index+1),port=destination(state)
  assert.deepEqual([state.east,state.north],home)
  assert.deepEqual(path[0],home)
  assert.equal(port.name,['Como','Mandello del Lario'][index])
  assert.deepEqual(path.at(-1),[port.east,port.north])
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[x,y]=path[i]
   const count=Math.ceil(Math.hypot(x-a,y-b)/10)
   for(let j=0;j<=count;j++){
    const t=j/count
    assert.equal(waterLevel(a+t*(x-a),b+t*(y-b)),0)
   }
  }
 }
 assert.ok(terrainHeight(2250,1050)>400)
})

test('each refuge can be selected, saved and reached with cargo intact',()=>{
 const view={station:1,external:true,zoom:1,yaw:0,pitch:0}
 for(const [i,pier] of havens.entries()){
  const s=start(2)
  operate(s,1,{type:'divert',value:i})
  assert.deepEqual(destination(restore(checkpoint(s,view)).flight),pier)
  Object.assign(s,{north:pier.north-34,east:pier.east,heading:0,target:0,
    alt:30+cabBottomDown,height:30,...engineState([0,0,0,0]),speed:0})
  for(let j=0;j<120;j++)step(s,1/30)
  operate(s,1,{type:'deliver',value:0})
  for(let j=0;j<100;j++)step(s,1/30)
  assert.equal(s.end,'Diverted safely with cargo',pier.name)
  assert.equal(s.cargo,60)
 }
})

test('settlements stay on land inside the screenshot region',()=>{
 for(const name of ['Argegno','Como','Mandello del Lario','Monza','Bellinzona']){
  assert.ok(landmarks.some(site=>site.name===name),name)
 }
 for(const {name,east,north,population} of landmarks){
  assert.equal(waterLevel(east,north),null,name)
  assert.ok(east>=region.west&&east<=region.east&&north>=region.south&&north<=region.north,name)
  assert.ok(population>0,name)
 }
})

test('Como ferry landings meet dry quays with open water out to the mission pier',()=>{
 for(const [east,north,height] of [
  [-11102,-14436,7],[-10897,-14594,6],[-10776,-14594,6],[-10582,-14502,8]
 ]){
  assert.equal(waterLevel(east,north),null)
  assert.equal(terrainHeight(east,north),height)
  for(let i=1;i<=100;i++){
   const t=i/100
   assert.equal(waterLevel(east+t*(dock.east-east),north+t*(dock.north-north)),0)
  }
 }
})
