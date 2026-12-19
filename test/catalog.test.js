import {landmarksByTown} from '../scripts/town-coverage.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {buildingCatalog} from '../src/towns/catalog.js'
import {sights} from '../src/terrain.js'
import {plans,estates} from '../src/towns/plans.js'

test('building index covers every settlement with independent, renderable models',()=>{
  const entries=buildingCatalog()
  assert.deepEqual(new Set(entries.map(e=>e.town)),new Set(sights.map(l=>l.name)))
  assert.equal(new Set(entries.map(e=>e.town+'/'+e.name)).size,entries.length)
  for(const source of new Set(entries.map(e=>e.source)))assert.ok(existsSync(source),source)
  for(const {positions,colors,name} of entries){
    assert.ok(positions.length>0&&positions.length%9===0,name)
    assert.equal(positions.length,colors.length)
    assert.ok(positions.every(Number.isFinite)&&colors.every(Number.isFinite),name)
  }
  for(const plan of plans.values()){
    const town=entries.filter(e=>e.town===plan.name)
    for(const church of plan.churches??[])assert.ok(town.some(e=>e.name===church.name))
    assert.ok(town.filter(e=>e.type==='House').length>=(plan.houses?.length??0))
    assert.equal(town.filter(e=>e.name.startsWith('Landing pier')).length,plan.piers?.length??0)
  }
  assert.ok(entries.some(e=>e.town==='Varenna'&&e.type==='House'))
  const custom=entries.filter(e=>e.type==='Landmark'&&e.source.endsWith('-details.js'))
  const tracked=Object.entries(landmarksByTown).flatMap(([town,names])=>names.map(name=>town+'/'+name))
  for(const {name} of estates)tracked.push(name+'/'+name)
  assert.deepEqual(custom.map(e=>e.town+'/'+e.name).sort(),tracked.sort(),
    'Update landmarksByTown in scripts/town-coverage.js to match the custom models')
  const villa=entries.find(e=>e.name==='Villa d’Este')
  assert.equal(villa.source,'src/towns/resorts-details.js')
  const x=villa.positions.filter((_,i)=>i%3===0)
  assert.ok(Math.max(...x)-Math.min(...x)>80,'Villa includes both wings')
})
