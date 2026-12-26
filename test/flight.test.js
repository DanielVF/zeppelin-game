import {engineState} from '../src/engines.js'
import {cabBottomDown} from '../src/cab.js'
import {fly} from '../checks/pilot.js'
import {dock} from '../src/terrain.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {step,start,operate} from '../src/simulation.js'
function run(s,seconds){for(let i=0;i<seconds*30;i++)step(s,1/30)}
test('complete Morning Dispatch with a visual fix and powered descent',()=>{
 const s=start()
 operate(s,5,{type:'sight',value:0})
 assert.equal(s.fix,null)
 operate(s,5,{type:'sight',value:1})
 assert.ok(s.fix)
 assert.ok(Math.hypot(s.estimate[0]-s.east,s.estimate[1]-s.north)<50)
 const arrival=fly(1,0)
 assert.ok(arrival.fix)
 assert.equal(arrival.end,'Dispatch delivered')
})
test('straight flight at starting altitude runs into the hillside beyond Laglio',()=>{
 const s=start()
 run(s,670)
 assert.equal(s.end,'Ground contact')
 assert.ok(s.north< -9200)
})
test('controls are station scoped, finite and limited',()=>{
 const s=start()
 operate(s,2,{type:'power',index:-1,value:5})
 operate(s,4,{type:'power',index:-1,value:NaN})
 operate(s,4,{type:'power',index:2,value:120})
 assert.deepEqual(s.throttle,[70,70,100,70])
 operate(s,1,{type:'deliver',value:0})
 assert.equal(s.end,'')
})
test('pause freezes motion and consumption',()=>{
 const s=start();s.paused=true
 const prior=structuredClone(s)
 run(s,53)
 assert.deepEqual(s,prior)
})
test('terrain contact ends the sortie',()=>{
 const s=start();s.heading=s.target=270
 run(s,110)
 assert.equal(s.end,'Ground contact')
})
test('only the pier accepts ropes at 25 m, and backing too fast blocks recovery',()=>{
 const s={...start(),east:dock.east-200,north:dock.north,alt:25+cabBottomDown,height:25,speed:0,...engineState([0,0,0,0])}
 run(s,4)
 assert.equal(s.inZone,false)
 s.east=dock.east
 s.speed=-4
 run(s,4)
 assert.ok(s.inZone)
 assert.equal(s.stable,0)
 s.speed=0
 run(s,4)
 operate(s,1,{type:'deliver',value:0})
 run(s,1)
 assert.ok(s.mooring>0&&s.mooring<1)
 run(s,2.1)
 assert.equal(s.end,'Delivered without visual fix')
})
test('reverse brakes, backs up and coasts toward zero on all stop',()=>{
 const s=start()
 operate(s,4,{type:'power',index:-1,value:-25})
 run(s,10)
 assert.ok(s.speed>0&&s.speed<9)
 run(s,20)
 const n=s.estimate[1]
 run(s,5)
 assert.ok(s.estimate[1]>n&&s.speed<0)
 operate(s,4,{type:'power',index:-1,value:0})
 run(s,53)
 assert.ok(Math.abs(s.speed)<.1)
})
test('individual opposing engines consume fuel and produce yaw',()=>{
 const s={...start(),speed:0,...engineState([0,0,0,0])}
 operate(s,4,{type:'power',index:0,value:100})
 operate(s,4,{type:'power',index:2,value:-150})
 const calm=()=>({east:0,north:0,up:0})
 // Both props spin up from rest. Only the forward prop washes the tail.
 for(let i=0;i<45;i++)step(s,1/30,calm)
 assert.equal(s.throttle[2],-100)
 assert.ok(Math.abs(s.speed)<.001)
 // As the hull turns, some lateral velocity projects onto its new heading.
 for(let i=45;i<180;i++)step(s,1/30,calm)
 assert.ok(Math.abs(s.speed)<.01)
 assert.ok(s.fuel<1800&&s.rate>0&&s.temp[2]>75)
})

test('rope catch follows the front gondola across the west edge of the pier',()=>{
 const s={...start(),east:dock.east-dock.halfWidth-15,north:dock.north,
   heading:90,target:90,alt:25+cabBottomDown,height:25,speed:0,...engineState([0,0,0,0])}
 run(s,4)
 assert.ok(s.east<dock.east-dock.halfWidth)
 assert.ok(s.inZone && s.stable>=3)

 // Hull center inside, gondola pointing out over the water.
 s.east=dock.east-dock.halfWidth+15
 s.heading=s.target=270
 step(s,1/30)
 assert.equal(s.inZone,false)
 assert.equal(s.stable,0)
 operate(s,1,{type:'deliver',value:0})
 assert.equal(s.mooring,null)
})

test('captain speed hold adjusts thrust until Engineering takes over',()=>{
 const s=start()
 operate(s,2,{type:'speed',value:40})
 assert.equal(s.speedTarget,null)
 operate(s,1,{type:'speed',value:40})
 run(s,90)
 assert.ok(Math.abs(s.speed*3.6-40)<1)
 operate(s,4,{type:'power',index:-1,value:15})
 run(s,1)
 assert.equal(s.speedTarget,null)
 assert.deepEqual(s.throttle,[15,15,15,15])
})

test('speed and altitude orders preserve an ordered northward turn',()=>{
 const s=start()
 operate(s,1,{type:'order',value:360})
 operate(s,1,{type:'course',value:500})
 operate(s,1,{type:'speed',value:60})
 assert.equal(s.target,0)
 assert.equal(s.height,500)
 assert.equal(s.speedTarget,60)
})
