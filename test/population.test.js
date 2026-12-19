import test from 'node:test'
import assert from 'node:assert/strict'
import {landmarks,waterLevel} from '../src/terrain.js'
import {worldPoint} from '../src/towns/plans.js'
import {population} from '../src/towns/population.js'
import {townViews} from '../src/towns/views.js'
import {makeCrowd} from '../src/towns/crowd.js'

test('every mapped town has residents, entrances, street walkers and both survey views',()=>{
  assert.deepEqual([...population.keys()],landmarks.map(t=>t.name))
  for(const site of landmarks){
    const {crowd}=population.get(site.name)
    const views=townViews(site)
    assert.ok(views.crowd&&views.streets,site.name)
    assert.ok(crowd.outside>0&&crowd.outside<crowd.total,site.name)
    assert.ok(crowd.streets.some(s=>s.count>0),site.name)
    for(const route of crowd.paths){
      assert.ok(route.doors.length&&route.gathering.length,site.name)
      for(const [s,z] of route.doors){
        assert.ok(s>=route.start&&s<=route.end,site.name+' door outside path')
        assert.ok(z>route.point(s,1).z,site.name+' entrance obstructs the path')
      }
    }
  }
})

test('walks stay on land and within the render bounds',()=>{
  const problems=new Set()
  for(const [name,{plan,crowd,centre}] of population){
    for(const route of [...crowd.streets,...crowd.paths]){
      const n=Math.ceil((route.end-route.start)/2)
      for(let i=0;i<=n;i++)for(const lane of [0,.5,1]){
        const s=i===n?route.end:route.start+(route.end-route.start)*i/n
        const {x,y,z}=route.point(s,lane)
        const {east,north}=worldPoint(plan,x,z)
        if(!(Math.hypot(x,y-centre.y,z)<=crowd.radius))problems.add(name+' bounds')
        if(waterLevel(east,north)!==null&&name!=='Nesso')problems.add(name+' water')
      }
    }
  }
  assert.deepEqual([...problems],[])
})

test('airship arrivals draw people out at lake level and in mountain villages',()=>{
  const failures=[]
  for(const [name,{plan,crowd,centre}] of population){
    const sim=makeCrowd(crowd,plan.seed)
    const visitors=sim.people.filter(p=>p.entrance)
    assert.equal(visitors.length,crowd.total,name)
    assert.equal(visitors.filter(p=>p.mode==='stroll').length,crowd.outside,name)
    sim.advance(8,{...centre,y:centre.y+45})
    if(!visitors.some((p,i)=>i>=crowd.outside&&p.mode!=='inside'))failures.push(name)
    assert.ok(sim.people.every(p=>Number.isFinite(p.x+p.y+p.z)),name)
  }
  assert.deepEqual(failures,[])
})
