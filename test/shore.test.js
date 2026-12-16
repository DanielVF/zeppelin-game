import test from 'node:test'
import assert from 'node:assert/strict'
import {landscapeTile} from '../src/shore.js'

function area(points,a,b,c){
  const x=points[3*a],z=points[3*a+2]
  return ((points[3*c]-x)*(points[3*b+2]-z)-(points[3*b]-x)*(points[3*c+2]-z))/2
}

test('land and water partition the entire tile with a common shoreline',()=>{
  // Include narrow inlets, a quay, and the Bellagio headland.
  for(const [x,n] of [[-8000,-4000],[-10000,-10000],[-12000,-16000],[2000,4000]]){
    const {land,indices,bank,water,depth}=landscapeTile(x,n)
    let total=0
    for(let i=0;i<indices.length;i+=3){
      const a=area(land,indices[i],indices[i+1],indices[i+2])
      assert.ok(a>0)
      total+=a
    }
    for(let i=0;i<depth.length;i+=3){
      const a=area(water,i,i+1,i+2)
      assert.ok(a>0)
      total+=a
    }
    assert.ok(Math.abs(total-4000000)<.001)
    function contour(vertices,distances){
      assert.ok(vertices.every(Number.isFinite))
      assert.ok(distances.every(d=>d>=0))
      const points=new Set()
      distances.forEach((d,i)=>{
        if(!d)points.add(vertices.slice(i*3,i*3+3).map(Math.fround).join(','))
      })
      assert.ok(points.size>0)
      return points
    }
    assert.deepEqual(contour(land,bank),contour(water,depth))
  }
})

test('independently generated tiles align across the lake and its banks',()=>{
  function edge(south){
    const {land,bank,water,depth}=landscapeTile(-6000,south)
    const samples=new Set()
    for(const [vertices,d] of [[land,bank],[water,depth]]){
      d.forEach((value,i)=>{
        if(vertices[i*3+2]===2000)samples.add([vertices[i*3],vertices[i*3+1],value].map(Math.fround).join(','))
      })
    }
    return samples
  }
  assert.deepEqual(edge(-2000),edge(-4000))
})
