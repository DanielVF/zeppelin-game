import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,operate} from '../src/simulation.js'
import {destination,dock,terrainHeight} from '../src/terrain.js'
import {railways,service,trainTime,raceDuration} from '../src/railways.js'
import {conditions} from '../src/conditions.js'
import {scenario} from '../src/weather.js'
import {checkpoint,restore} from '../src/checkpoint.js'

test('the train leaves Lomazzo two minutes before the airship and finishes at Como',()=>{
 const s=start(3),line=railways[2],first=line.stops[1],last=line.stops.at(-1)
 const position=t=>service(line,trainTime(2,t,s.mission)).s
 assert.equal(first.name,'Lomazzo')
 assert.ok(Math.hypot(s.east-first.x,s.north-first.n)<200)
 assert.ok(s.alt>terrainHeight(s.east,s.north)+12)
 assert.equal(destination(s),dock)
 assert.equal(position(-120),first.s)
 assert.ok(position(-119)>first.s)
 assert.ok(Math.abs(position(0)-first.s-1404)<.01)
 assert.ok(position(raceDuration-1)<last.s)
 assert.equal(position(raceDuration),last.s)
})

test('missions set their own season, local departure time and weather',()=>{
 for(const [id,season,clock,sky] of [[1,2,'11:00','clear'],[2,3,'15:00','squall'],[3,1,'15:00','shower']]){
   const s=start(id)
   const air=conditions(s.worldStart)
   assert.equal(air.season,season)
   assert.equal(air.clock.slice(0,5),clock)
   assert.deepEqual(s.weather,scenario(sky))
 }
})

test('lowering ropes locks the race result and the save preserves it',()=>{
 for(const delta of [-1,1]){
   const s=start(3)
   s.time=raceDuration+delta
   operate(s,1,{type:'deliver',value:0})
   assert.equal(s.mooring,null)
   s.stable=3
   operate(s,1,{type:'deliver',value:0})
   for(let i=0;i<100;i++)step(s,1/30)
   assert.equal(s.end,delta<0?'You beat the train':'The train arrived first')
   const view={station:1,external:true,yaw:0,pitch:0,zoom:1}
   assert.deepEqual(restore(checkpoint(s,view)).flight,s)
 }
})
