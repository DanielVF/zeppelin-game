import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,operate} from '../src/simulation.js'
import {checkpoint,restore} from '../src/checkpoint.js'

const view={station:5,external:false,yaw:12,pitch:3,zoom:1}
test('flight link resumes the same simulation without network metadata',()=>{
  const s=start()
  operate(s,1,{type:'order',value:89})
  operate(s,5,{type:'waypoint',value:350,north:500})
  for(let i=0;i<90;i++)step(s,1/30)
  s.paused=true
  const hash=checkpoint({...s,crew:{host:{}},tick:32,generation:4},view)
  assert.match(hash,/^#flight=[A-Za-z0-9_-]+$/)
  const saved=restore(hash)
  assert.deepEqual(saved,{flight:s,view})
  s.paused=saved.flight.paused=false
  step(s,1/30)
  step(saved.flight,1/30)
  assert.deepEqual(saved.flight,s)
})
test('invalid links are ignored and transient controls are released',()=>{
  assert.equal(restore('#flight=%%%'),null)
  for(const bad of [{time:1e9},{gas:[]},{plot:[{i:999}]},{end:'unknown'}])
    assert.equal(restore(checkpoint({...start(),...bad},view)),null)
  assert.deepEqual(restore(checkpoint({...start(),rudder:1,elevator:-1},view)).flight,start())
})

test('Windward Shore saves preserve route, wind estimate and diversion',()=>{
 const s={...start(2,1),drift:[-.6,3.5],divert:true,corrected:true,hot:true}
 assert.deepEqual(restore(checkpoint(s,view)),{flight:s,view})
 assert.equal(restore(checkpoint({...s,route:9},view)),null)
})
test('coordinates from the previous map cannot restore over new terrain',()=>{
 const s={...start(),end:'Dispatch delivered',mooring:1}
 const payload=JSON.parse(atob(checkpoint(s,view).slice(8).replaceAll('-','+').replaceAll('_','/')))
 payload.version=1
 assert.equal(restore('#flight='+btoa(JSON.stringify(payload))),null)
})

test('old saves retain the vented fraction when migrating to physical cells',()=>{
 const payload=JSON.parse(atob(checkpoint(start(),view).slice(8).replaceAll('-','+').replaceAll('_','/')))
 payload.version=2
 payload.flight.gas.fill(135)
 delete payload.flight.gasTemp
 const {flight}=restore('#flight='+btoa(JSON.stringify(payload)))
 assert.equal(flight.gas[0],start().gas[0]*135/150)
 step(flight,1/30)
 assert.ok(Number.isFinite(flight.staticLift))
})

test('the manual wheel setting survives a reload from Navigation',()=>{
 const s=start()
 operate(s,3,{type:'elevator',value:-.375})
 assert.deepEqual(restore(checkpoint(s,view)).flight,s)
})

test('manual rudder setting survives a reload away from the helm',()=>{
 const s=start()
 operate(s,2,{type:'rudder',value:-.5})
 assert.deepEqual(restore(checkpoint(s,view)).flight,s)
})
