import test from 'node:test'
import assert from 'node:assert/strict'
import {terrainHeight,waterLevel} from '../src/terrain.js'
import {landscapeTile} from '../src/shore.js'
import {plans,worldPoint} from '../src/towns/plans.js'
import {bed,channel,nessoElevation} from '../src/nesso.js'

test('Nesso lake inlet reaches the cascades and the regional DEM joins continuously',()=>{
  const plan=plans.get('Nesso')
  for(let z=0;z<=130;z++){
    const {east,north}=worldPoint(plan,channel(z),z)
    if(z!==62)assert.equal(waterLevel(east,north),z<62?0:null)
    assert.ok(Math.abs(terrainHeight(east,north)-bed(z))<.01)
  }
  for(const [x,y] of [[1,0],[-1,0],[0,1],[0,-1]]){
    for(const d of [299.99,300,301]){
      assert.ok(Math.abs(nessoElevation(-4825+x*d,-3815+y*d,335)-335)<.001)
    }
  }
})

test('Nesso terrain meets at tile edges, with fine triangles confined to the gorge',()=>{
  function seam(south){
    const {land,indices}=landscapeTile(-6000,south)
    const edge=new Set()
    let fine=0
    for(const k of indices){
      const x=land[k*3],h=land[k*3+1],z=land[k*3+2]
      if(z===4000)edge.add([x,h].join(','))
      if(Math.abs(x+4900)<20&&Math.abs(z-3840)<20){
        if(h>0)assert.ok(Math.abs(h-terrainHeight(x,-z))<.001)
        fine++
      }
    }
    if(south===-4000)assert.ok(fine>1500)
    assert.ok(indices.length<120000)
    return edge
  }
  assert.deepEqual(seam(-4000),seam(-6000))
})
