import test from 'node:test'
import assert from 'node:assert/strict'
import {farmTile,cascina,fieldAngle} from '../src/farms.js'
import {terrainHeight,waterLevel,landmarks} from '../src/terrain.js'
import {townAt} from '../src/towns/plans.js'
import {nearbyRail} from '../src/railways.js'

test('Brianza field rows and farms stay clear of settlements, water and tracks',()=>{
  const tile=farmTile(-9000,-23000)
  const trees=[],courts=[]
  tile.scatter((...p)=>trees.push(p),(...p)=>courts.push(p))
  assert.ok(trees.length>0&&courts.length>0)
  for(const [x,n,h,angle] of [...trees,...courts]){
    assert.equal(waterLevel(x,n),null)
    assert.equal(terrainHeight(x,n),h)
    assert.equal(townAt(x,n),undefined)
    assert.equal(nearbyRail(x,n,angle===undefined?16:50),undefined)
  }
  assert.ok(cascina().attributes.position.array.every(Number.isFinite))
  for(const {east:x,north:n} of landmarks){
    const local=farmTile(Math.floor(x/2000)*2000+1000,Math.floor(n/2000)*2000+1000)
    assert.equal(local.cover(x,n,terrainHeight(x,n)),0)
  }
  farmTile(1000,1000).scatter(assert.fail,assert.fail)
})

// Collect the exact paths sent to the canvas without requiring a browser.
function polygons(tile){
  const paths=[]
  tile.paint({
    canvas:{width:384},setTransform(){},fillRect(){},
    beginPath(){paths.push([])},lineTo(x,n){paths.at(-1).push([x,n])},
    closePath(){},fill(){},stroke(){}
  })
  return paths
}

test('parallel groups turn around towns, with consistent edges across streaming seams',()=>{
  const {east:x,north:n}=landmarks.find(t=>t.name==='Grandate')
  assert.ok(Math.abs(Math.cos(fieldAngle(x+300,n,0)))<1e-8)
  assert.ok(Math.abs(Math.sin(fieldAngle(x,n+300,1)))<1e-8)
  const seam=tile=>polygons(tile).filter(p=>p.some(([e,y])=>e< -8000&&Math.abs(y+23000)<950)&&
    p.some(([e,y])=>e> -8000&&Math.abs(y+23000)<950))
  const west=seam(farmTile(-9000,-23000))
  assert.ok(west.length>2)
  assert.deepEqual(west,seam(farmTile(-7000,-23000)))
})

test('planted trees trace the painted field edges',()=>{
  const tile=farmTile(-9000,-23000),plots=polygons(tile)
  let total=0,aligned=0
  tile.scatter((x,n)=>{
    total++
    if(plots.some(poly=>poly.some(([a,b],i)=>{
      const [e,y]=poly[(i+1)%poly.length],dx=e-a,dy=y-b
      const t=Math.max(0,Math.min(1,((x-a)*dx+(n-b)*dy)/(dx*dx+dy*dy||1)))
      return (x-a-t*dx)**2+(n-b-t*dy)**2<6**2
    })))aligned++
  },()=>{})
  assert.ok(total>100&&aligned/total>.98,aligned+' of '+total+' close to an edge')
})
