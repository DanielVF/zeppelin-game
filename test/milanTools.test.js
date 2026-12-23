import test from 'node:test'
import assert from 'node:assert/strict'
import {parseView,autoRange} from '../scripts/milan-shots.mjs'
import {roofQuality,pitch,kindOf} from '../scripts/milan-roofs.mjs'
import {createStream,loadRange} from '../src/milan/stream.js'

test('capture views take metres and reject the logarithm, bad angles and unknown names',()=>{
  const presets={heart:{}}
  assert.deepEqual(parseView('heart',presets),{name:'heart',view:'heart'})
  assert.deepEqual(parseView('roof=-2200,-52600,75,35.4,-20',presets),{name:'roof',east:-2200,north:-52600,height:75,angle:35,heading:340})
  assert.throws(()=>parseView('-2200,-52600,5.1,35,20',presets),/metres/)
  assert.throws(()=>parseView('-2200,-52600,12,35,20',presets),/21/)
  assert.equal(parseView('-2200,-52600,12,35,20',presets,10).height,12)
  assert.throws(()=>parseView('-2200,-52600,5.1,35,20',presets,10),/metres/)
  for(const v of ['-2200,-52600,75,5,20','hart','1,2,3','0,99999,75,35,0','toString'])assert.throws(()=>parseView(v,presets),undefined,v)
  assert.equal(autoRange({height:75,angle:35}),900)
  assert.ok(autoRange({height:5750,angle:90})>12000&&autoRange({height:9000,angle:20})<=loadRange)
})
test('roof quality tells pitched, flat and folded area apart',()=>{
  // Two slopes of a 10 m deep house, 20 m long, with a 2.1 m ridge, in decimetres.
  const house=[[[0,0,0,200,0,0,200,50,21,0,50,21]],[[0,50,21,200,50,21,200,100,0,0,100,0]]]
  const good=roofQuality([{roof:house}])
  assert.equal(Math.round(good.area),200)
  assert.deepEqual([good.flat,good.off],[0,0])
  const mixed=roofQuality([{roof:[...house,[[0,0,0,200,0,0,200,100,0,0,100,0]]]}])
  assert.equal(mixed.flat,.5)
  assert.equal(roofQuality([{roof:[[[0,0,0,200,0,0,200,50,60,0,50,60]]]}]).off,1)
  assert.deepEqual([0,pitch,pitch+2.9,pitch+3.1,10].map(kindOf),['flat','good','good','off','off'])
})
test('a shorter range loads only the tiles inside it and widening brings the rest',async()=>{
  let range=600
  const wait=()=>new Promise(r=>setImmediate(r))
  const stream=createStream({tiles:[{key:'near',at:[0,0]},{key:'far',at:[4,0]}],fetch:async()=>1,build:()=>({dispose(){}}),range:()=>range})
  stream.update(250,250,9)
  await wait()
  stream.update(250,250,9)
  assert.deepEqual(stream.slots.map(s=>s.state),['built','idle'])
  assert.equal(stream.pending,0)
  range=3000
  stream.update(250,250,9)
  assert.equal(stream.pending,1)
})
