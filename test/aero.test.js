import {engineState} from '../src/engines.js'
import {cabAltitude} from '../src/cab.js'
import {atmosphere} from "../src/flight.js"
import test from 'node:test'
import assert from 'node:assert/strict'
import {start,step,operate} from '../src/simulation.js'

const wind=(east=0,up=0)=>()=>({east,north:0,up})
const still=wind()
const ship=()=>({...start(),heading:0,target:0,...engineState([0,0,0,0])})
function run(s,ticks,air=still){
 for(let i=0;i<ticks;i++)step(s,1/30,air)
 return s
}

test('angle of attack includes vertical wind and climb, with corresponding lift',()=>{
 const rising=run(ship(),1,wind(0,3))
 const sinking=run(ship(),1,wind(0,-3))
 assert.ok(Math.abs(rising.attack-Math.atan2(3,21)*180/Math.PI)<1e-9)
 assert.equal(rising.attack,-sinking.attack)
 assert.ok(rising.vz>0&&sinking.vz<0)
 assert.equal(run({...ship(),vz:3},1,wind(0,3)).attack,0)
})

test('a gust changes slip immediately, ground motion gradually, and swings the free helm',()=>{
 const s=run({...ship(),freeHelm:true},1)
 const east=s.east
 run(s,1,wind(5))
 assert.ok(s.slip< -4 && s.east-east<.02)
 run(s,60,wind(5))
 assert.ok(s.east>east+1 && s.rate<0 && s.roll>0)
 assert.equal(s.rudderAngle,0)
})

test('hinges slew with no control force in still air until propwash reaches them',()=>{
 const rest=()=>({...ship(),speed:0,rudder:1,elevator:1})
 const idle=run(rest(),15)
 assert.ok(idle.rudderAngle>10&&idle.rudderAngle<15)
 assert.equal(idle.rate,0)
 assert.ok(Math.abs(idle.pitchRate)<1e-12)
 const powered=run({...rest(),...engineState([90,90,90,90])},15)
 const neutral=run({...rest(),...engineState([90,90,90,90]),elevator:0,rudder:0},15)
 assert.ok(powered.rate>neutral.rate && powered.pitchRate>neutral.pitchRate)
})

test('fore and aft gas losses have equal lift cost and opposite moments',()=>{
 function change(type,value){
   const s={...ship(),speed:0}
   operate(s,3,{type,value})
   return run(s,1)
 }
 const bow=change('cell',0),stern=change('cell',11)
 assert.equal(bow.staticLift,stern.staticLift)
 assert.ok(bow.staticLift< -15 && bow.pitchRate<0 && stern.pitchRate>0)
 assert.equal(bow.gas[1],stern.gas[1])
 assert.ok(change('dump',0).pitchRate>0 && change('dump',1).pitchRate<0)
})

test('pressure relief permanently loses hydrogen at the volume limit',()=>{
 const s=ship(),initial=s.gas[0]
 s.alt=1600
 run(s,1)
 assert.ok(s.gasVolume[0]<=22000/12+1e-9 && s.gas[0]<initial)
 const remaining=s.gas[0]
 s.alt=200
 run(s,1)
 assert.equal(s.gas[0],remaining)
 assert.ok(s.staticLift<0)
})

test('air density follows height and changing local temperature and pressure',()=>{
 const lake=atmosphere(0,0,0,0),high=atmosphere(0,0,2000,0),later=atmosphere(0,0,0,3600)
 assert.ok(high.density<lake.density && high.pressure<lake.pressure)
 assert.notEqual(lake.temperature,later.temperature)
 assert.notEqual(lake.pressure,later.pressure)
 assert.notEqual(lake.density,later.density)
})

test('balanced releases change vertical momentum without a trim command',()=>{
 function drift(type){
   const s={...ship(),speed:0,freePitch:true}
   operate(s,3,{type,value:0})
   run(s,1)
   assert.ok(Math.abs(s.vz)<.001)
   return run(s,1799)
 }
 const light=drift('evenDrop'),heavy=drift('vent')
 assert.ok(cabAltitude(light)>207 && cabAltitude(heavy)<195)
 assert.deepEqual(light.ballast,[1090,1090])
 assert.ok(Math.abs(light.pitch)<.1 && Math.abs(heavy.pitch)<.1)
})

test('the wheel holds fractional deflection and neutral until an altitude order',()=>{
 const s=ship()
 operate(s,3,{type:'elevator',value:7.5/26})
 run(s,60)
 assert.ok(Math.abs(s.elevatorAngle-7.5)<1e-9)
 operate(s,1,{type:'order',value:120})
 run(s,30)
 assert.ok(Math.abs(s.elevatorAngle-7.5)<1e-9)
 operate(s,3,{type:'elevator',value:0})
 run(s,45)
 assert.equal(s.elevatorAngle,0)
 assert.equal(s.freePitch,true)
 operate(s,1,{type:'course',value:350})
 assert.equal(s.freePitch,false)
 assert.equal(s.height,350)
 assert.equal(s.order.accepted,true)
 run(s,5)
 assert.ok(s.elevatorAngle>0)
 operate(s,3,{type:'free',value:1})
 const angle=s.elevatorAngle
 run(s,30)
 assert.ok(Math.abs(s.elevatorAngle-angle)<1e-9)
 operate(s,3,{type:'free',value:0})
 assert.equal(s.height,350)
 assert.equal(s.elevator,0)
})

test('panel releases target one cell or tank, or distribute one increment evenly',()=>{
 const s=ship(),gas=s.gas[0]
 operate(s,3,{type:'cell',value:11})
 assert.deepEqual(s.gas,[...Array(11).fill(gas),gas-1.2])
 operate(s,3,{type:'vent',value:0})
 assert.deepEqual(s.gas,[...Array(11).fill(gas-.1),gas-1.2-.1])
 operate(s,3,{type:'dump',value:1})
 assert.deepEqual(s.ballast,[1100,1080])
 operate(s,3,{type:'evenDrop',value:0})
 assert.deepEqual(s.ballast,[1090,1070])
})

test('manual rudder holds its setting until the captain orders a heading',()=>{
 const s=ship()
 operate(s,2,{type:'rudder',value:7.5/26})
 operate(s,1,{type:'course',value:450})
 operate(s,1,{type:'speed',value:60})
 run(s,60)
 assert.equal(s.freeHelm,true)
 assert.ok(Math.abs(s.rudderAngle-7.5)<1e-9)
 assert.equal(s.target,0)
 operate(s,2,{type:'nudge',value:-1})
 run(s,30)
 assert.ok(Math.abs(s.rudderAngle-6.5)<1e-9)
 operate(s,2,{type:'rudder',value:0})
 run(s,60)
 assert.equal(s.freeHelm,true)
 assert.equal(s.rudderAngle,0)
 operate(s,2,{type:'nudge',value:-1})
 operate(s,1,{type:'order',value:90})
 assert.equal(s.freeHelm,false)
 assert.equal(s.rudder,0)
 assert.equal(s.target,90)
 assert.equal(s.order.accepted,true)
 run(s,30)
 assert.ok(s.rudderAngle>0)
})
