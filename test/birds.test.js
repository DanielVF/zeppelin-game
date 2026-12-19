import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,steer,addBirds} from '../src/birds.js'
import {start} from '../src/simulation.js'
import {windAir} from '../src/weather.js'

const bird=()=>({e:0,n:0,h:150,yaw:0,bank:0,sign:1,phase:0,mode:'glide'})
const flat=()=>0
const breeze=()=>({east:3,north:0,up:0})
const rising=()=>({...breeze(),up:2})
const still=()=>({up:0})

test('soaring gains height and drifts downwind through a full turn, then leaves fading lift',()=>{
 const b=bird()
 for(let i=0;i<200;i++){
  if(i%5===0)steer(b,i/10,1,null,flat,rising,rising)
  advance(b,.1)
 }
 assert.equal(b.mode,'thermal')
 assert.ok(b.h>175&&b.yaw>6)
 assert.ok(Math.hypot(b.e-60,b.n)<6)
 steer(b,25,1,null,flat,breeze,still)
 assert.equal(b.mode,'glide')
 const h=b.h
 advance(b,.2)
 assert.ok(b.h<h)
})

test('ridge flight crabs into wind, reverses along the slope and turns away from rising ground',()=>{
 const b=bird(),slope=e=>e*.5
 steer(b,0,1,null,slope,rising,still)
 assert.equal(b.mode,'ridge')
 assert.ok(Math.cos(b.target)>0&&Math.sin(b.target)<0)
 steer(b,20,1,null,slope,rising,still)
 assert.ok(Math.cos(b.target)<0)
 b.h=60;b.yaw=Math.PI/2
 steer(b,21,1,null,slope,rising,still)
 assert.ok(b.escape&&Math.sin(b.target)<0)
})

test('daylight encounters use simulation time and disappear at night',()=>{
 const models=[],run=addBirds({add:m=>models.push(m)})
 const s=start(1),air=windAir({...s,worldTime:Date.UTC(2026,5,15,7)})
 run(s,air)
 s.time=3
 run(s,air)
 const b=models[0],position=b.position.clone()
 assert.ok(b.visible&&b.children[0].children[0].material.opacity===1)
 run(s,air)
 assert.ok(position.equals(b.position))
 s.time++
 run(s,air)
 assert.ok(position.distanceTo(b.position)>1)
 run(s,{...air,darkness:1})
 assert.ok(!b.visible)
})
