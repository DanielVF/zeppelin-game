import test from 'node:test'
import assert from 'node:assert/strict'
import {conditions} from '../src/conditions.js'
import {windVeil} from '../src/breeze.js'
import {scenario} from '../src/weather.js'
import {sampleMaps} from '../src/weatherGrid.js'
import {mountainCloud,passingMist,windCloudMaps} from '../src/windClouds.js'

const instant=Date.UTC(2026,6,15,9,35)
const state=weather=>({east:-6200,north:0,time:0,mission:0,worldTime:instant,weather})

test('the Breva haze advances from the Como reach past Argegno and up the northern arm',()=>{
 const low=conditions(instant-600000),middle=conditions(instant),upper=conditions(instant+82*60000)
 assert(windVeil(-5700,-4500,low)>.3)
 assert.equal(windVeil(-5800,-1200,low),0)
 assert(windVeil(-5800,-1200,middle)>.5)
 assert.equal(windVeil(-5700,-4500,middle),0)
 assert(windVeil(5700,15000,upper)>.5)
 assert.equal(windVeil(5700,15000,middle),0)
 assert.equal(windVeil(-5800,-1200,upper),0)
})

test('dry air and the clear preset leave no secondary clouds',()=>{
 assert.deepEqual(windCloudMaps(state(scenario('clear'))),[])
 assert.deepEqual(windCloudMaps(state({...scenario('deck'),dew:-10})),[])
})

test('fragments travel with local wind and cross a new noise cycle continuously',()=>{
 const f=(x,y,t)=>passingMist(x,y,6,-2,t,42)
 let advected=0,stationary=0
 for(let x=0;x<4000;x+=50){
  const initial=f(x,0,0)
  advected+=Math.abs(initial-f(x+30,-10,5))
  stationary+=Math.abs(initial-f(x,0,5))
  assert(Math.abs(f(x,0,99.999)-f(x,0,100.001))<.001)
 }
 assert(advected<stationary*.5)
})

test('a cap switches sides with the wind and thins after the crest',()=>{
 const slope=x=>1000-Math.abs(x)*.5
 const sample=(x,u)=>mountainCloud(x,0,slope(x),u,0,1,2100,500,.74,0,0,slope)
 assert(sample(-300,7).density>.6)
 assert(sample(-300,-7).density<sample(-300,7).density*.5)
 assert(sample(300,-7).density>.6)
 assert(sample(200,7).density<sample(-300,7).density)
 assert(!sample(700,7))
 const flat=()=>500
 const lens=mountainCloud(0,0,500,8,0,.9,2100,600,.6,.3,1200,flat)
 assert(lens.base>1200&&lens.top-lens.base<=130)
 assert(!mountainCloud(0,0,500,8,0,.9,2100,600,.6,-.3,1200,flat))
})

test('three authored layers coexist with haze, low fragments and caps on a replayable worker grid',()=>{
 const s=state(scenario('squall'))
 const fields=sampleMaps(s)
 assert.deepEqual(fields.map(f=>f.kind),['rain','deck','deck','breva','scud','orographic'])
 const generated=fields.slice(3)
 const copy=structuredClone(generated)
 const replay=windCloudMaps(s)
 for(let i=0;i<3;i++){
  assert.deepEqual(copy[i].data,replay[i].data)
  assert(generated[i].data.some((v,k)=>k%4===2&&v>0))
 }
 const {data}=generated[0].currents
 assert(data.some((v,k)=>k%4===0&&Math.abs(v-data[k+2])>15))
 assert.equal(s.weather.layers.length,3)
})

test('Tivano haze passes the upper lake, the fork and both southern arms in order',()=>{
 const clock=m=>Date.UTC(2026,6,15,2,m)
 const stations=[[5700,15000,45],[3740,5780,67],[6400,-2000,85],[-5800,-1200,93]]
 for(const [e,n,m] of stations){
  assert(windVeil(e,n,conditions(clock(m)),true)>.7)
  for(const offset of [-8,8])assert.equal(windVeil(e,n,conditions(clock(m+offset)),true),0)
 }
 const s={...state(scenario('deck')),worldTime:clock(93)}
 const wall=windCloudMaps(s).find(f=>f.kind==='tivano')
 assert(wall.data.some((v,k)=>k%4===2&&v>100))
 s.weather.haze=0
 assert(!windCloudMaps(s).some(f=>f.kind==='tivano'))
})

test('the Breva remains visible at cruising height and respects a low inversion',()=>{
 const s=state(null)
 const wall=windCloudMaps(s).find(f=>f.kind==='breva')
 assert(wall.data.some((v,k)=>k%4===2&&v>55&&wall.data[k-1]*wall.high/255>230))
 const low=windCloudMaps(state({...scenario('deck'),inversion:120}))
 assert.equal(low.find(f=>f.kind==='breva').high,120)
})
