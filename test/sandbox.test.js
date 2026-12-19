import test from 'node:test'
import assert from 'node:assert/strict'
import {freeFlight,validPreset,minimumAltitude} from '../src/sandbox.js'
import {start,step,operate} from '../src/simulation.js'
import {checkpoint,restore} from '../src/checkpoint.js'
import {scenario} from '../src/weather.js'
import {conditions,preset} from '../src/conditions.js'
import {dock,landmarks} from '../src/terrain.js'

const setup={start:freeFlight,clock:null,weather:scenario('spring')}
test('sandbox presets only describe starting settings',()=>{
 assert.ok(validPreset(setup))
 for(const extra of [{mission:1},{objectives:[]},{weather:{}},{clock:0.25}])
   assert.equal(validPreset({...setup,...extra}),false)
 for(const extra of [{mission:3},{east:40001},{north:34901},{alt:10},{heading:360},{speed:-1},{alt:NaN}]){
   assert.equal(validPreset({...setup,start:{...freeFlight,...extra}}),false)
 }
 const town=landmarks.find(p=>minimumAltitude({...freeFlight,east:p.east,north:p.north})>100)
 const start={...freeFlight,east:town.east,north:town.north}
 start.alt=minimumAltitude(start)
 assert.ok(validPreset({...setup,start}))
 assert.equal(validPreset({...setup,start:{...start,alt:start.alt-1}}),false)
})
test('a free flight cannot deliver even at the pier',()=>{
 const s=start(0,0,{...freeFlight,east:dock.east,north:dock.north,alt:30,speed:0})
 step(s,1/30)
 assert.equal(s.stable,0)
 s.stable=4
 operate(s,1,{type:'deliver',value:0})
 assert.equal(s.mooring,null)
 assert.equal(s.end,'')
})
test('free flight checkpoints retain the jump settings and reject objective state',()=>{
 const view={station:1,external:false,yaw:0,pitch:0,zoom:1}
 const s=start(0,0,{...freeFlight,heading:82,speed:45})
 step(s,1/30)
 assert.deepEqual(restore(checkpoint(s,view)).flight,s)
 for(const bad of [{spawn:null},{mooring:0},{end:'Dispatch delivered'}])
   assert.equal(restore(checkpoint({...s,...bad},view)),null)
})
test('custom time uses Italian local time in winter and summer',()=>{
 for(const day of ['2026-01-15','2026-07-15']){
   const t=preset(Date.UTC(2026,0,1),'','17:43',day)
   assert.equal(conditions(t).clock,'17:43:00')
 }
})
