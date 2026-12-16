import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {plans,worldPoint} from '../src/towns/plans.js'
import {waterLevel,landmarks,terrainHeight} from '../src/terrain.js'
import {townViews} from '../src/towns/views.js'
import {towns,checklist,shoreDistance} from '../scripts/town-coverage.js'

test('coverage measures shoreline segments on all three arms of Como',()=>{
  assert.equal(shoreDistance(5,3,[[[0,0],[10,0]]]),3)
  const names=new Set(towns.map(t=>t.name))
  for(const name of ['Como','Lecco','Gera Lario','Chiasso',"Lanzo d'Intelvi"])assert.ok(names.has(name),name)
  for(const name of ['Lugano','Primaluna','Monza'])assert.ok(!names.has(name),name)
})
test('saved town checklist matches registered scenery',()=>{
  assert.equal(readFileSync(new URL('../data/town-coverage.md',import.meta.url),'utf8'),checklist(),
    'Refresh with node scripts/town-coverage.js > data/town-coverage.md')
})

test('all settlements within 10 km have plans and clear approaches',()=>{
  for(const {name} of towns){
    const plan=plans.get(name)
    assert.ok(plan,name+' needs a town plan')
    for(const [x,z] of plan.piers??[]){
      for(let d=1;d<=58;d++){
        const point=worldPoint(plan,x,z-d)
        assert.equal(waterLevel(point.east,point.north),0,name+' pier crosses land')
      }
    }
    const views=townViews(landmarks.find(site=>site.name===name))
    for(const key of ['water','gondola']){
      if(!views[key])continue
      const {east,north,alt,target:[x,y,z]}=views[key]
      for(let i=1;i<100;i++){
        const t=i/100
        const ground=terrainHeight(east+t*(x-east),north+t*(-z-north))
        assert.ok(alt+t*(y-alt)>ground,name+' terrain blocks the '+key+' view')
      }
    }
  }
})
