import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,Vector3} from 'three'
import {elevation} from '../src/elevation.js'
import {terrainHeight} from '../src/terrain.js'
import {streetHeight} from '../src/milanGrade.js'
import {inMilan} from '../src/milan.js'
import {createSmoke,plumeShare} from '../src/smoke.js'
import source from '../data/milan/trials.json' with {type:'json'}
import built from '../data/milan/trial-geometry.json' with {type:'json'}
import grades from '../data/milan/grades.json' with {type:'json'}

const flat=c=>typeof c[0]==='number'?[c]:c.flatMap(flat)
test('trial features have sources, one owner and stay inside milan-v1',()=>{
  const ids=source.features.map(f=>f.id)
  assert.equal(new Set(ids).size,ids.length)
  for(const f of source.features){
    const p=f.properties
    assert.equal(p.targetYear,1898,f.id)
    assert.ok(p.sources.length&&p.confidence&&p.status,f.id)
    for(const [x,n] of flat(f.geometry.coordinates))assert.ok(inMilan(x,n),f.id)
  }
  for(const {buildings,trees} of Object.values(built)){
    for(const b of buildings)for(const {p} of b.walls)for(let i=0;i<p.length;i+=3)assert.ok(inMilan(p[i]/10,p[i+1]/10),b.id)
    for(const [e,n] of trees)assert.ok(inMilan(e,n))
  }
})
test('city grades meet surveyed streets and return to the raw terrain',()=>{
  for(const {benchmarks,slope,origin,asl} of grades.pads)for(const [e,n,h] of benchmarks){
    assert.ok(Math.abs(terrainHeight(e,n)+198-h)<1.4,`${e} ${n}`)
    // Exact plane under every building, with no terrain breaking the paving.
    const plane=asl-198+(e-origin[0])*slope[0]+(n-origin[1])*slope[1]
    assert.ok(Math.abs(terrainHeight(e,n)-plane)<1e-6)
  }
  // Street level under the rest of the city comes from the bare-earth grid.
  for(const [e,n] of [[-3500,-53500],[-2800,-54000],[-2300,-52300]])assert.ok(Math.abs(streetHeight(e,n)+198-119.5)<3.5,`${e} ${n}`)
  for(const [e,n] of [[-6000,-53500],[-2050,-45100],[800,-50000]])assert.equal(terrainHeight(e,n),elevation(e,n)-198)
})
test('works smoke comes from the reviewed stacks and the plume handover never leaves a gap',()=>{
  const stacks=source.features.filter(f=>f.properties.kind==='stack')
  assert.equal(stacks.length,4)
  for(const s of stacks)assert.ok(s.properties.sources.some(id=>/^P/.test(id)))
  for(let d=0;d<=9500;d+=100)assert.ok(plumeShare('works',d)+plumeShare('complex',d)>.99,String(d))
  assert.equal(plumeShare('complex',12600),0)
})
test('works plume reverses with the wind and keeps its slot among nearer trains',()=>{
  const centre=(east,trains=0)=>{
    const scene=new Scene(),smoke=createSmoke(scene,{sampleWind:()=>({east,north:0,up:0})})
    for(let i=0;i<trains;i++)smoke.addSource({kind:'train',seed:i,east:0,north:1400,alt:10})
    smoke.addSource({kind:'works',seed:3,east:0,north:0,alt:40})
    smoke.update(0,1,undefined,new Vector3(0,100,-1500))
    const {geometry}=scene.children[0],c=geometry.attributes.center,t=geometry.attributes.shade
    // The merged billows should still represent 72 seconds of half-second
    // emissions and keep the densely sampled core at the chimney.
    let sum=0,emissions=0,drawn=0,core=0
    for(let i=0;i<geometry.instanceCount;i++)if(t.getX(i)<.1){
      const weight=t.getZ(i)
      sum+=c.getX(i)*weight
      emissions+=weight
      drawn++
      if(weight===1&&Math.abs(c.getX(i))<50)core++
    }
    assert.ok(emissions>140&&emissions<150)
    assert.ok(drawn<72&&core>=16)
    return sum/emissions
  }
  assert.ok(centre(6)>80)
  assert.ok(centre(-6)<-80)
  assert.ok(centre(6,40)>80)
})
