import test from 'node:test'
import assert from 'node:assert/strict'
import {ridgeFlow} from '../src/ridge.js'

const ridge=e=>850*Math.exp(-((e/450)**2))
const water=()=>0
const air={profile:{stability:.75,inversion:1500,seed:42}}
const column=(e,agl,u=10,v=0,t=0,profile=air,ground=ridge)=>
  ridgeFlow(e,0,ground(e,0)+agl,t,u,v,profile,ground)
const difference=(a,b)=>Math.hypot(a.east-b.east,a.north-b.north,a.up-b.up)

test('cross-ridge flow lifts upstream, speeds up at the crest and recovers after an extended lee',()=>{
  assert.ok(column(-500,180).up>2)
  assert.ok(column(0,180).east>column(0,180,10,0,0,air,water).east+1)
  assert.ok(column(500,180).up<-2)
  assert.ok(column(1200,120).east<5)
  assert.ok(column(2400,120).east<7)
  assert.ok(column(4300,120).east>9)
  assert.ok(column(-500,180,-10).up<-2)
  assert.ok(column(500,180,-10).up>2)
})

test('along-ridge flow produces little lee or lift and strong crosswinds produce recirculation',()=>{
  assert.ok(difference(column(500,120,0,10),column(500,120,0,10,0,air,water))<.5)
  assert.ok(column(1700,160,16).east<0)
  assert.ok(column(1700,600,16).east>10)
  assert.ok(column(1700,2,16).east>0)
  assert.ok(Math.abs(column(1700,2,16).up)<.1)
})

test('standing motion downstream strengthens in a stable layer',()=>{
  const stable={profile:{stability:1,inversion:1800,seed:42}}
  const neutral={profile:{stability:0,inversion:1800,seed:42}}
  assert.ok(column(3400,850,16,0,0,stable).up-column(3400,850,16,0,0,neutral).up>.4)
  assert.ok(column(4200,850,16,0,0,stable).up-column(4200,850,16,0,0,neutral).up<-.4)
})

test('surface texture moves with the current, is reproducible, and has bounded vertical wind',()=>{
  const base=column(100,2,8,0,0,air,water)
  const advected=column(100+8*.5,2,8,0,.5,air,water)
  const fixed=column(100,2,8,0,.5,air,water)
  assert.ok(difference(base,advected)<.002)
  assert.ok(difference(base,advected)<difference(base,fixed))
  const readings=Array.from({length:24},(_,i)=>column(80*i,2,8,0,0,air,water))
  assert.ok(Math.max(...readings.map(w=>w.east))-Math.min(...readings.map(w=>w.east))>1)
  assert.ok(readings.every(w=>Math.abs(w.up)<.01))
  assert.deepEqual(readings[7],column(560,2,8,0,0,air,water))
  assert.ok(difference(readings[7],column(560,2,8,0,0,{profile:{seed:55}},water))>.1)
})

test('velocity is continuous across terrain tiles, wind sector boundaries and clock changes',()=>{
  const left=column(799.999,190,10,-.00001)
  const right=column(800.001,190,10,.00001)
  assert.ok(difference(left,right)<.002)
  assert.ok(difference(column(800,190,10,0,84.999),column(800,190,10,0,85.001))<.002)
  const midnight=20000*86400
  assert.ok(difference(column(800,190,10,0,0,{...air,second:midnight-1}),
    column(800,190,10,0,0,{...air,second:midnight}))<.002)
})
