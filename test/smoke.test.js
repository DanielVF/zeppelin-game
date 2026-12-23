import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Scene,Vector3} from 'three'
import {chimneyFire,createSmoke,smokeVelocity} from '../src/smoke.js'

function plumes(sampleWind){
  const scene=new Scene()
  const smoke=createSmoke(scene,{sampleWind})
  const mesh=scene.children[0]
  const viewer=new Vector3(0,90,0)
  return {
    smoke,
    update:time=>smoke.update(time,1,undefined,viewer),
    centers:()=>Array.from({length:mesh.geometry.instanceCount},(_,i)=>{
      const pos=mesh.geometry.getAttribute('center')
      return [pos.getX(i),pos.getY(i),-pos.getZ(i)]
    })
  }
}

test('moving exhaust follows the atmosphere from the position where each puff was emitted',()=>{
  const wind=(east,north,alt,time)=>({
    east:time<6?7:0,north:alt>=36?6:0,up:0
  })
  const live=plumes(wind),joining=plumes(wind)
  for(const {smoke} of [live,joining]){
    smoke.addSource({kind:'steamer',seed:2,locate:time=>time<8?{east:-10*time,north:0,alt:20}:undefined})
  }
  for(let t=0;t<=12;t+=.5)live.update(t)
  joining.update(12)
  const centers=live.centers()
  assert.deepEqual(centers,joining.centers())
  assert(centers.some(([east,alt,north])=>east>25&&alt>36&&north>5))
  assert(centers.some(([east,alt])=>east<-65&&alt<36))
  assert(centers.every(([east])=>east>-80))
  live.update(50)
  assert.equal(live.centers().length,0)
})

test('stable inversion limits vertical rise for puffs released underneath',()=>{
  const wind={east:10,north:0,up:0},style={span:35,rise:4}
  const inversion={stability:.9,inversion:50}
  const puff={phase:.5,alt:50,base:15}
  const free=smokeVelocity(puff,style,wind,12)
  const trapped=smokeVelocity(puff,style,wind,12,inversion)
  const above=smokeVelocity({...puff,base:75,alt:90},style,wind,12,inversion)
  assert(free.up>0)
  assert.equal(trapped.up,0)
  assert.equal(trapped.east,free.east)
  assert.equal(trapped.spread,1)
  assert.deepEqual(above,free)
})

test('the same group of chimneys lights more domestic fires in cold weather',()=>{
  const active=temperature=>Array.from({length:100},(_,seed)=>seed)
    .filter(seed=>chimneyFire(seed,{profile:{temperature}}))
  const cold=active(-5),warm=active(25)
  assert(cold.length>=45&&cold.length<=65)
  assert(cold.length>2*warm.length)
  assert(warm.every(seed=>cold.includes(seed)))
})

test('flight spreads a cold factory plume across frames and matches a still capture',t=>{
  let clock=0
  t.mock.method(performance,'now',()=>clock++)
  function make(budget){
    const scene=new Scene(),viewer=new Vector3(0,850,6000)
    const air={profile:{temperature:18}}
    const smoke=createSmoke(scene,{budget,ambient:()=>air,sampleWind:()=>({east:5,north:0,up:0})})
    smoke.addSource({kind:'complex',seed:3,east:0,north:0,alt:40})
    return {geometry:scene.children[0].geometry,update:()=>smoke.update(0,1,air,viewer,0)}
  }
  const flight=make(12),still=make(Infinity)
  assert.equal(flight.update(),true)
  assert.equal(flight.geometry.instanceCount,0)
  let frames=1
  while(flight.update())assert.ok(++frames<30)
  assert.equal(still.update(),false)
  assert.ok(flight.geometry.instanceCount>0)
  assert.equal(flight.geometry.instanceCount,still.geometry.instanceCount)
  assert.deepEqual(flight.geometry.attributes.center.array,still.geometry.attributes.center.array)
})
