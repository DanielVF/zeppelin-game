import test from 'node:test'
import assert from 'node:assert/strict'
import {lakeFlow} from '../src/breeze.js'
import {conditions} from '../src/conditions.js'
import {scenario,weatherAt} from '../src/weather.js'
import {waterLevel} from '../src/terrain.js'
import {windAt} from '../src/wind.js'

const july=(hour,minute=0)=>conditions(Date.UTC(2026,6,15,hour-2,minute))
const channel=[[-5500,-700],[-5840,-1900],[-5850,-2900],[-5890,-3900]]
const shore=[[-6540,-700],[-6540,-1900],[-6440,-2900],[-6490,-3900]]
const mean=xs=>xs.reduce((sum,x)=>sum+x,0)/xs.length

test('open water and the west shore offer opposite advantages when the breeze reverses',()=>{
 for(const point of [...channel,...shore])assert.equal(waterLevel(...point),0)
 for(const height of [2,200]){
   const north=(line,hour)=>mean(line.map(p=>windAt(...p,height,0,1,july(hour)).north))
   const afternoon=north(channel,15)-north(shore,15)
   const morning=north(channel,7)-north(shore,7)
   assert.ok(afternoon>2.2)
   assert.ok(morning< -1.6)
   assert.ok(Math.abs(north(channel,23)-north(shore,23))<.6)
 }
})

test('the afternoon front reaches the Como branch before the upper basin',()=>{
 const como=hour=>lakeFlow(-5840,-1900,100,0,1,july(hour)).v
 const upper=hour=>lakeFlow(3900,10100,100,0,1,july(hour)).v
 assert.ok(como(12)>3)
 assert.ok(Math.abs(upper(12))<1)
 assert.ok(upper(13)>3)
})

test('a low inversion confines the channel and exposes the upper flow',()=>{
 const at=(height,profile)=>lakeFlow(6350,-1900,height,0,1,{...july(15),profile})
 const cool={...scenario(),inversion:260,stability:.85}
 const mixed={...scenario(),inversion:2200,stability:.15}
 assert.ok(at(80,cool).v>2)
 assert.ok(at(600,mixed).v>at(600,cool).v+2)
 assert.ok(at(600,cool).u>at(600,mixed).u+3)
})

test('outflow and downdraft follow the resolved rain curtain',()=>{
 const weather=scenario('shower')
 const air=july(15)
 const flow=(east,north,height,time,wet=true)=>{
   const layers=wet?weatherAt({weather,time,mission:1,worldTime:air.second*1000}):[]
   return lakeFlow(east,north,height,time,1,{...air,profile:weather,layers})
 }
 const dry=flow(-3300,-2900,70,0,false)
 const outflow=flow(-3300,-2900,70,0)
 assert.ok(outflow.u>dry.u+2)
 assert.ok(flow(-8100,-2900,70,0).u<flow(-8100,-2900,70,0,false).u-2)
 assert.ok(flow(-5700,-2900,280,0).w< -1.7)
 assert.ok(flow(-5700,-6000,280,480).w< -2)
 assert.equal(flow(-5700,-10000,280,900).w,0)
})
