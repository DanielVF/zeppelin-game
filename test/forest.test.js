import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {forestRenderer,woodland,forestDetailLayer} from '../src/forest.js'

function hillside(){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([
    -8000,500,-1000,-7750,600,-1000,-7750,600,-1250,-8000,500,-1250
  ],3))
  geometry.setAttribute('wood',new T.Float32BufferAttribute([1,0,1,0,1,1,1,1],2))
  geometry.setAttribute('bank',new T.Float32BufferAttribute([150,150,150,150],1))
  geometry.setIndex([0,1,2,2,3,0])
  return {x:-7000,n:1000,mesh:{geometry},woods:woodland(-7000,1000),farms:{cover:()=>0}}
}

test('forest cover agrees across tile edges and leaves open ground',()=>{
  const left=woodland(-9000,1000),right=woodland(-7000,1000)
  for(let n=0;n<=2000;n+=50){
    const args=[-8000,n,500,.5,150,0]
    assert.deepEqual(left.cover(...args),right.cover(...args))
  }
  for(const args of [[1430,.5,150,0],[300,1.4,150,0],[300,.5,15,0],[300,.5,150,.8]])
    assert.equal(left.cover(-8000,1000,...args)[0],0)
})

test('skyline and middle-distance trees partition stable roots on the rendered slope',()=>{
  const {woods,mesh,farms}=hillside()
  const sample=distant=>{
    const list=[]
    woods.scatter(mesh.geometry,farms,(...tree)=>list.push(tree),distant)
    return list
  }
  const far=sample(true),middle=sample(false)
  assert.deepEqual(far,sample(true))
  assert.deepEqual(middle,sample(false))
  assert(far.length>20&&middle.length>280)
  const trees=[...far,...middle]
  assert.equal(new Set(trees.map(([e,n])=>e+','+n)).size,trees.length)
  for(const [e,,h] of trees)assert(Math.abs(h-500-.4*(e+8000))<1e-6)
  farms.cover=()=>1
  assert.equal(sample(true).length+sample(false).length,0)
})

test('near models stream out while the distant silhouettes remain and dispose with the tile',()=>{
  const scene=new T.Scene()
  const forest=forestRenderer(scene,{forestZoom:{value:1}},null)(hillside())
  const detail={zoom:1,inFrame:()=>true,position:new T.Vector3(-7900,600,-1100)}
  assert.equal(scene.children.length,1)
  const skyline=scene.children[0]
  assert(!skyline.layers.isEnabled(forestDetailLayer))
  forest.update(detail)
  assert(scene.children.some(m=>m.geometry.attributes.branch))
  detail.position.x=1000
  forest.update(detail)
  assert(!scene.children.some(m=>m.geometry.attributes.branch))
  assert.deepEqual(scene.children.filter(m=>m.visible),[skyline])
  forest.dispose()
  assert.equal(scene.children.length,0)
})

test('high meadows retain scattered smaller trees below the bare summits',()=>{
  const {woods,mesh,farms}=hillside()
  const {position,wood}=mesh.geometry.attributes
  function sample(h){
    for(let i=0;i<position.count;i++){
      const e=position.getX(i),n=-position.getZ(i)
      position.setY(i,h)
      wood.setXY(i,...woods.cover(e,n,h,.4,150,0))
    }
    const heights=[]
    for(const distant of [true,false])
      woods.scatter(mesh.geometry,farms,(e,n,ground,size)=>heights.push(size),distant)
    return heights
  }
  const low=sample(500),upper=sample(1200)
  assert(low.length>100)
  assert(upper.length>0&&upper.length<low.length*.1)
  assert(Math.max(...upper)<Math.max(...low)*.8)
  assert.equal(sample(1450).length,0)
})
