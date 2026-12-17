import test from 'node:test'
import assert from 'node:assert/strict'
import {railways,service,atDistance,previewTime,offsets} from '../src/railways.js'
import {landmarks,waterLevel,terrainHeight} from '../src/terrain.js'
import {landscapeTile} from '../src/shore.js'

test('the three pre-1900 lines stay on land with gentle grades and level platforms',()=>{
  assert.deepEqual(railways.map(line=>line.stops.map(stop=>stop.name)),[
    ['Lecco','Abbadia Lariana','Mandello del Lario','Lierna','Varenna','Bellano','Dervio','Dorio','Colico'],
    ['Varese','Induno Olona','Arcisate','Porto Ceresio'],
    ['Saronno','Lomazzo','Como']
  ])
  for(const line of railways){
    for(const stop of line.stops){
      const town=landmarks.find(p=>p.name===stop.name)
      assert.ok(Math.hypot(stop.x-town.east,stop.n-town.north)<600,stop.name)
      for(const offset of [-28,0,28]){
        const p=atDistance(line,stop.s+offset)
        assert.equal(p.h,stop.h)
        assert.ok(!p.tunnel)
      }
    }
    let previous=0
    for(let s=0;s<line.length;s+=2){
      const p=atDistance(line,s)
      assert.equal(waterLevel(p.x,p.n),null)
      if(s)assert.ok(Math.abs(p.h-previous)<.06)
      previous=p.h
      if(!p.tunnel)assert.ok(terrainHeight(p.x,p.n)<p.h)
    }
  }
})

test('the shared clock stops mixed trains at each platform and returns them on the same line',()=>{
  railways.forEach((line,i)=>{
    line.stops.forEach((stop,j)=>{
      const t=previewTime(line,j)+offsets[i]
      for(const dt of [-10,0,10])assert.equal(service(line,t+dt).s,stop.s)
    })
    let last=service(line,0).s
    const directions=new Set()
    for(let t=1;t<8000;t++){
      const {s,direction}=service(line,t)
      directions.add(direction)
      assert.ok(Math.abs(s-last)<=13.001)
      assert.ok(s>=30&&s<=line.length-30)
      last=s
    }
    assert.equal(directions.size,2)
  })
})

test('the Varenna shelf joins adjacent terrain tiles at matching heights',()=>{
  function edge(south){
    const {land}=landscapeTile(4000,south)
    const samples=new Set()
    for(let i=0;i<land.length;i+=3){
      if(land[i+2]===-8000)samples.add([land[i],land[i+1]].map(Math.fround).join(','))
    }
    return samples
  }
  const south=edge(6000)
  assert.ok(south.size>20)
  assert.deepEqual(south,edge(8000))
})
