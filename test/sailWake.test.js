import test from 'node:test'
import assert from 'node:assert/strict'
import {Group} from 'three'
import {sailWake} from '../src/sailWake.js'

test('a tack leaves the earlier wake in place and it fades with simulation time',()=>{
  const wake=sailWake(new Group())
  const {attributes:{position,color},drawRange}=wake.mesh.geometry
  const boat={east:-5800,north:-1700,heading:0,speed:4}
  wake.sample(boat,0)
  boat.north+=2
  wake.sample(boat,.5)
  boat.east+=2
  boat.heading=Math.PI/2
  wake.draw(boat,1,true)
  // Midpoints between the left and right crests trace the hull's route.
  const center=i=>[(position.getX(i+1)+position.getX(i+4))/2,
    -(position.getZ(i+1)+position.getZ(i+4))/2]
  assert.deepEqual([center(0),center(6),center(12)],
    [[-5798,-1698],[-5800,-1698],[-5800,-1700]])
  assert.ok(color.getW(1)>color.getW(13))
  wake.draw(boat,wake.duration+1,true)
  assert.equal(drawRange.count,0)
})

test('a clock reset clears the wake and a stationary boat leaves no foam',()=>{
  const wake=sailWake(new Group())
  const boat={east:-5800,north:-1700,heading:0,speed:4}
  wake.sample(boat,0)
  wake.reset()
  boat.speed=0
  wake.draw(boat,.5,true)
  assert.equal(wake.mesh.geometry.drawRange.count,0)
  assert.equal(wake.mesh.geometry.attributes.color.getW(1),0)
})

test('sailboats skip missed time on the southern approach to Como',async()=>{
  const {addFleet}=await import('../src/models.js')
  const scene=new Group(),water=new Group()
  const update=addFleet(scene,water)
  update(900,-14600,1)
  const boats=scene.children.filter(m=>m.visible&&m.children.length)
  assert.ok(boats.length)
  const positions=()=>boats.map(m=>[m.position.x,m.position.z])
  const initial=positions()
  for(let i=1;i<=10;i++)update(900+i/2,-14600,1)
  const underway=positions()
  assert.notDeepEqual(underway,initial)
  update(906,-20000,1)
  update(3600,-14600,1)
  assert.deepEqual(positions(),underway)
  assert.ok(water.children.filter(m=>m.visible).every(m=>m.geometry.drawRange.count===0))
  update(0,-14600,1)
  assert.deepEqual(positions(),initial)
})
