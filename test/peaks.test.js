import test from 'node:test'
import assert from 'node:assert/strict'
import peaks from '../src/peaks.js'
import {region,terrainHeight} from '../src/terrain.js'

test('chart peaks sit on high summits of the current terrain',()=>{
 for(const [east,north] of peaks){
  const height=terrainHeight(east,north),at=east+', '+north
  assert.ok(height>=1000,at)
  assert.ok(east>region.west&&east<region.east&&north>region.south&&north<region.north,at)
  for(const x of [-50,0,50])for(const y of [-50,0,50])assert.ok(terrainHeight(east+x,north+y)<=height,at)
 }
})

test('the chart marks the well-known mountains but not the foothills',()=>{
 const near=(east,north)=>peaks.some(([x,y])=>Math.hypot(x-east,y-north)<500)
 assert.ok(near(13150,950),'Grigna')
 assert.ok(near(15300,16650),'Legnone')
 assert.ok(near(19450,-9600),'Resegone')
 assert.ok(near(-600,-3300),'San Primo')
 assert.ok(peaks.every(([,north])=>north>-25000))
})
