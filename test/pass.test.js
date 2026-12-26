import {engineState} from '../src/engines.js'
import {flightState} from '../src/flight.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {cabAltitude,cabBottomDown} from '../src/cab.js'
import {start,step,operate} from '../src/simulation.js'
import {conditions} from '../src/conditions.js'
import {scenario} from '../src/weather.js'
import {destination,waterLevel} from '../src/terrain.js'
import {minimumAltitude} from '../src/sandbox.js'
import {checkpoint,restore} from '../src/checkpoint.js'

test('Through the Pass uses the original sandbox spawn on a winter afternoon',()=>{
 const s=start(4)
 assert.deepEqual([s.east,s.north,cabAltitude(s),s.heading,s.speed*3.6],[-12043,25870,1533,125,76])
 assert.ok(cabAltitude(s)>=minimumAltitude(s))
 const air=conditions(s.worldStart)
 assert.equal(air.season,0)
 assert.equal(air.clock,'15:00:00')
 assert.deepEqual(s.weather,scenario('golden'))
})

test('landing at Varenna requires a steady approach and survives reload',()=>{
 const s=start(4),pier=destination(s)
 assert.equal(pier.name,'Varenna')
 for(const x of [-pier.halfWidth,pier.halfWidth])for(const y of [-pier.halfLength,pier.halfLength])
   assert.equal(waterLevel(pier.east+x,pier.north+y),0)
 assert.equal(waterLevel(pier.east+pier.reach,pier.north),null)
 operate(s,1,{type:'deliver',value:0})
 assert.equal(s.mooring,null)
 const time=1500
 Object.assign(s,flightState(30+cabBottomDown,pier.east,pier.north-34,time),{
   time,worldTime:s.worldStart+time*1000,north:pier.north-34,east:pier.east,heading:0,target:0,
   alt:30+cabBottomDown,height:30,...engineState([0,0,0,0]),speed:0,speedTarget:0})
 for(let j=0;j<120;j++)step(s,1/30)
 operate(s,1,{type:'deliver',value:0})
 for(let j=0;j<100;j++)step(s,1/30)
 assert.equal(s.end,'Landed at Varenna')
 const view={station:1,external:true,zoom:1,yaw:0,pitch:0}
 const saved=restore(checkpoint(s,view))
 assert.equal(saved.flight.mission,4)
 assert.equal(saved.flight.end,s.end)
 assert.equal(saved.flight.mooring,1)
})
