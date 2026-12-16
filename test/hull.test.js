import test from 'node:test'
import assert from 'node:assert/strict'
import {start,hullWind,step} from '../src/simulation.js'

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,`${a} should equal ${b}`)

test('eight rotated corners share the flight clock and uniform wind causes no torque',()=>{
  const s={...start(),east:0,north:0,heading:90,time:123}
  const points=new Set()
  const drift={east:2,north:3,up:-1}
  const air=hullWind(s,(e,n,h,t)=>{
    assert.equal(t,s.time)
    near(Math.abs(e),75)
    near(Math.abs(n),11)
    near(Math.abs(h-s.alt),11)
    points.add([Math.sign(e),Math.sign(n),Math.sign(h-s.alt)].join())
    return drift
  })
  assert.equal(points.size,8)
  assert.deepEqual(air.wind,drift)
  for(const axis of ['pitch','roll','yaw'])near(air[axis],0)
})

test('a rotating flow about each body axis gives the corresponding angular rate',()=>{
  // North-facing hull. +pitch lifts nose, +roll lifts port, +yaw turns right.
  const fields={
    pitch:(x,y,z)=>({east:0,north:-z,up:y}),
    roll:(x,y,z)=>({east:z,north:0,up:-x}),
    yaw:(x,y,z)=>({east:y,north:-x,up:0})
  }
  for(const [axis,field] of Object.entries(fields)){
    const s={...start(),east:0,north:0,heading:0}
    const air=hullWind(s,(e,n,h)=>field(e*.01,n*.01,(h-s.alt)*.01))
    for(const k of Object.keys(fields))near(air[k],k===axis?1.8/Math.PI:0)
    for(const v of Object.values(air.wind))near(v,0)
  }
})

test('a pitched, banked hull samples at world altitude and averages a linear field',()=>{
  const s={...start(),pitch:15,roll:30,heading:42}
  const levels=[]
  const air=hullWind(s,(e,n,h)=>{
    levels.push(h)
    return {east:e,north:n,up:h}
  })
  assert.ok(Math.max(...levels)>s.alt+33)
  near(air.wind.up,s.alt)
  for(const k of ['pitch','roll','yaw'])near(air[k],0)
})

test('thermal crossing feeds all three attitude controls in a flight step',()=>{
  const s={...start(),east:2210,north:1080,heading:90,target:90,alt:500,height:500}
  step(s,1/30)
  assert.ok(s.wind.up>0)
  assert.ok(Math.abs(s.rate)>1e-5)
  assert.ok(Math.abs(s.roll-2*s.rate/60)>1e-5)
  assert.ok(Math.abs(s.pitch+3*s.wind.up/90)>1e-5)
})
