import test from 'node:test'
import assert from 'node:assert/strict'
import {cabAltitude} from '../src/cab.js'
import {flightLog,heightScale,warmthScale} from '../src/recorders.js'
import {start,step} from '../src/simulation.js'

test('the recorders follow a flight and keep the last half hour',()=>{
 const log=flightLog(),s={...start(),flightId:1}
 for(let i=0;i<=60;i++){step(s,.1);s.time=i;log.add(s)}
 assert.deepEqual(log.rows.map(r=>Math.round(r.time)),[0,10,20,30,40,50,60])
 const last=log.rows.at(-1)
 assert.ok(last.height>0&&Math.abs(last.height-cabAltitude(s))<1e-6)
 assert.ok(last.air>-20&&last.air<40&&last.gas>-20&&last.gas<60)
 for(let time=60;time<=5000;time+=10)log.add({...s,time})
 const {rows}=log,span=rows.at(-1).time-rows[0].time
 assert.ok(span>=1800&&span<=1810,`${span}`)
})

test('a new flight or a step back in time starts fresh paper',()=>{
 const log=flightLog(),s={...start(),flightId:1}
 for(let time=0;time<100;time+=10)log.add({...s,time})
 assert.equal(log.rows.length,10)
 log.add({...s,time:20})
 assert.equal(log.rows.length,1)
 log.add({...s,time:30})
 log.add({...s,time:40,flightId:2})
 assert.equal(log.rows.length,1)
})

test('the paper is ruled to hold the whole trace',()=>{
 for(const height of [0,40,290,1533,2990,5000]){
   const {low,step,count}=heightScale([{height}])
   assert.ok(low<=height&&low+step*count>height,`${height}`)
 }
 for(const [air,gas] of [[15,17],[-12,3],[31,44]]){
   const {low,step,count}=warmthScale([{air,gas}])
   assert.ok(low<Math.min(air,gas)&&low+step*count>Math.max(air,gas))
 }
})
