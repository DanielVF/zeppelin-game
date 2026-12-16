import test from 'node:test'
import assert from 'node:assert/strict'
import {tracks,terrainHeight,havens,destination} from '../src/terrain.js'
import {start,operate,step} from '../src/simulation.js'
import {checkpoint,restore} from '../src/checkpoint.js'

test('charted low routes stay over water and flank the saddle',()=>{
 for(const path of tracks){
  for(let i=1;i<path.length;i++){
   const [a,b]=path[i-1],[x,y]=path[i]
   for(let n=b;n<y;n+=10){
     const e=a+(x-a)*(n-b)/(y-b)
     assert.equal(terrainHeight(e,n),0,'Track crosses dry land at '+e+', '+n)
   }
  }
 }
 assert.equal(terrainHeight(250,8420),1182)
 assert.equal(terrainHeight(-520,6950),437)
 for(let x=-2000;x<=1000;x+=10)assert.ok(terrainHeight(x,6950)<450)
})

test('each refuge can be selected, saved and reached with cargo intact',()=>{
 const view={station:1,external:true,zoom:1,yaw:0,pitch:0}
 for(const [i,pier] of havens.entries()){
  const s=start(2)
  operate(s,1,{type:'divert',value:i})
  assert.deepEqual(destination(restore(checkpoint(s,view)).flight),pier)
  Object.assign(s,{north:pier.north-34,east:pier.east,heading:0,target:0,
    alt:30,height:30,throttle:[0,0,0,0],speed:0})
  for(let j=0;j<120;j++)step(s,1/30)
  operate(s,1,{type:'deliver',value:0})
  for(let j=0;j<100;j++)step(s,1/30)
  assert.equal(s.end,'Diverted safely with cargo',pier.name)
  assert.equal(s.cargo,60)
 }
})
