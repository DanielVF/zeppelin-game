import test from 'node:test'
import assert from 'node:assert/strict'
import {engineState,advanceEngines} from '../src/engines.js'
import {engineOrder,enginePower} from '../src/bridgeStations.js'
import {checkpoint,restore} from '../src/checkpoint.js'
import {start,operate,step} from '../src/simulation.js'

const engines=power=>({...start(),...engineState(Array(4).fill(power))})
const set=(s,value,index=-1)=>operate(s,4,{type:'power',index,value})
function run(s,ticks){
 for(let i=0;i<ticks;i++)advanceEngines(s,1/30)
 return enginePower(s,0)
}

test('levers move immediately, then thrust builds with shaft speed after one second',()=>{
 const s=engines(0)
 set(s,100,0)
 assert.equal(engineOrder(s,0),100)
 assert.equal(engineOrder(s,-1),25)
 assert.equal(run(s,30),0)
 assert.equal(s.fuel,1800)
 const first=run(s,1)
 assert.ok(first>0&&first<1)
 const halfway=run(s,29)
 assert.ok(halfway>40&&halfway<55)
 assert.equal(enginePower(s,-1),halfway/4)
 assert.ok(run(s,60)>95)
 assert.equal(run(s,150),100)
 assert.deepEqual(s.propSpeed,[1,0,0,0])
})

test('a moving lever does not postpone response and cancelling a pending order leaves no change',()=>{
 const s=engines(100)
 for(let i=1;i<=30;i++){
   set(s,100-i)
   assert.equal(run(s,1),100)
 }
 assert.ok(run(s,1)<100)
 const steady=engines(100)
 set(steady,20)
 run(steady,15)
 set(steady,100)
 assert.equal(run(steady,45),100)
})

test('manual takeover gets a full second even with a pending speed-hold correction',()=>{
 const s=start()
 operate(s,1,{type:'speed',value:100})
 for(let i=0;i<24;i++)step(s,1/30)
 const prior=enginePower(s,0)
 set(s,0)
 assert.equal(run(s,30),prior)
 assert.ok(run(s,1)<prior)
})

test('all stop coasts under drag alone, just like an unpowered shaft',()=>{
 const s=engines(100),empty=engines(100)
 set(s,0)
 assert.equal(run(s,30),100)
 const fuel=s.fuel
 empty.fuel=0
 set(empty,-100)
 assert.ok(run(s,90)>0)
 run(empty,90)
 assert.deepEqual(s.propSpeed,empty.propSpeed)
 assert.equal(s.fuel,fuel)
 assert.equal(run(s,150),0)
})

test('only reversing shafts brake immediately, stop for the gear change and spin up astern',()=>{
 const s=engines(100)
 set(s,-100,0)
 set(s,0,1)
 assert.ok(run(s,1)<100)
 assert.equal(enginePower(s,1),100)
 assert.equal(run(s,65),0)
 assert.ok(enginePower(s,1)>0)
 assert.equal(run(s,15),0)
 assert.ok(run(s,10)<0)
 assert.ok(run(s,120)<-99)
 set(s,100,0)
 assert.ok(run(s,1)>-99)
 assert.equal(run(s,65),0)
 assert.ok(run(s,30)>0)
})

test('cancelling a reversal releases the brake and never applies the old order',()=>{
 const s=engines(100)
 set(s,-100)
 run(s,30)
 set(s,0)
 assert.ok(run(s,45)>0)
 assert.equal(run(s,180),0)
})

test('flight links resume pending orders and gear changes, including older flights',()=>{
 const view={station:4,external:false,yaw:0,pitch:0,zoom:1}
 const s=engines(100)
 set(s,-100,0)
 for(let i=0;i<65;i++)step(s,1/30)
 assert.ok(s.gearWait[0]>0)
 set(s,50,1)
 for(let i=0;i<10;i++)step(s,1/30)
 const saved=restore(checkpoint(s,view)).flight
 for(let i=0;i<60;i++){
   step(s,1/30)
   step(saved,1/30)
 }
 assert.deepEqual(saved,s)
 const legacy=start()
 for(const k of ['propSpeed','engineLag','drive','gearWait'])delete legacy[k]
 assert.deepEqual(restore(checkpoint(legacy,view)).flight,start())
})
