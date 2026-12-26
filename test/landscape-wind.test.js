import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {detailView} from '../src/detailView.js'
import {createSmoke} from '../src/smoke.js'
import {signalResponse,windSignals} from '../src/windSignals.js'
import {buildTown} from '../src/towns/build.js'
import {plans} from '../src/towns/plans.js'
import {vegetationWind} from '../src/vegetation.js'
import {lakeWind} from '../src/lakeWind.js'
import {windAir} from '../src/weather.js'

function camera(zoom=1){
  const c=new T.PerspectiveCamera(72,1.6,1,49000)
  c.position.set(0,50,0)
  c.zoom=zoom
  c.updateProjectionMatrix()
  return c
}

test('binoculars retain foreground and distant plumes even with a busy foreground',()=>{
  const scene=new T.Scene(),c=camera(5)
  const smoke=createSmoke(scene,{sampleWind:()=>({east:0,north:0,up:0})})
  for(let i=0;i<35;i++)smoke.addSource({east:i-17,north:700,alt:20,domestic:false})
  smoke.addSource({east:0,north:5500,alt:20,domestic:false})
  smoke.addSource({east:6000,north:5500,alt:20,domestic:false})
  const mesh=scene.children[0]
  const centers=()=>{
    smoke.update(0,0,undefined,c.position,undefined,detailView(c,true))
    return Array.from({length:mesh.geometry.instanceCount},(_,i)=>
      new T.Vector3().fromBufferAttribute(mesh.geometry.attributes.center,i))
  }
  const points=centers()
  assert(points.some(p=>p.z< -5400))
  assert(points.some(p=>p.z> -800))
  assert(points.every(p=>p.x<100))
  assert(mesh.material.depthTest)
  c.lookAt(6000,20,-5500)
  assert(centers().some(p=>p.x>5900))
})

test('magnified views retain distant woods and pennants in the viewing direction',()=>{
  const c=camera(5),detail=detailView(c,true)
  assert(detail.woodedTile(0,8200,8200))
  assert(!detail.woodedTile(0,-8200,8200))
  const scene=new T.Scene()
  const update=windSignals(scene,[{east:0,north:8200,alt:18,length:4,kind:'pennant'}])
  update(0,detail,0,windAir({worldTime:Date.UTC(2026,6,15,13)}))
  assert.equal(scene.children[0].count,1)
  update(0,detailView(camera()),0,windAir({worldTime:Date.UTC(2026,6,15,13)}))
  assert.equal(scene.children[0].count,0)
})

test('flags droop in a lull and open progressively downwind',()=>{
  assert.equal(signalResponse(0,0).lift,0)
  assert(signalResponse(1,0).lift<signalResponse(5,0).lift)
  for(const [e,n] of [[-1,0],[0,2],[3,-4]]){
    const {angle,speed}=signalResponse(e,n)
    const direction=new T.Vector3(1,0,0).applyAxisAngle(new T.Vector3(0,1,0),angle)
    assert(Math.abs(direction.x-e/speed)<1e-6)
    assert(Math.abs(direction.z+n/speed)<1e-6)
  }
})

test('waterfront trees have anchored roots and flexible crowns, with flags and mast pennants',()=>{
  const town=buildTown(plans.get('Argegno'))
  const signals=town.userData.windSignals
  assert(signals.some(s=>s.kind==='flag'))
  assert(signals.some(s=>s.kind==='pennant'))
  const sway=town.children[0].geometry.getAttribute('treeSway')
  let anchored=false,bending=false
  for(let i=0;i<sway.count;i++){
    if(sway.getX(i)!==0&&sway.getZ(i)===0)anchored=true
    if(sway.getZ(i)>1)bending=true
  }
  assert(anchored&&bending)
})

test('near and distant vegetation sample the same wind after a clock reset',()=>{
  const v=vegetationWind(),position=new T.Vector3(-6400,230,190)
  const state={mission:0,time:0,worldTime:Date.UTC(2026,6,15,13)}
  const step=()=>v.update(position,state,windAir(state),'clear')
  step()
  const fields=['leafWind','farLeafWind'].map(name=>v.uniforms[name].value.image.data)
  const first=fields.map(field=>field.slice())
  state.worldTime-=8*3600000
  step()
  fields.forEach((field,i)=>assert.notDeepEqual(field,first[i]))
  state.worldTime+=8*3600000
  step()
  fields.forEach((field,i)=>assert.deepEqual(field,first[i]))
})

test('background wind grids match synchronous lake and vegetation fields',async()=>{
  const savedWorker=globalThis.Worker,savedOnMessage=globalThis.onmessage,savedPost=globalThis.postMessage
  try{
    let reply
    globalThis.onmessage=null
    globalThis.postMessage=msg=>reply?.({data:msg})
    await import('../src/wind.worker.js')
    const dispatch=globalThis.onmessage
    globalThis.Worker=class{
      constructor(){reply=e=>this.onmessage?.(e)}
      postMessage(data){queueMicrotask(()=>dispatch({data}))}
      terminate(){}
    }
    const position=new T.Vector3(-6250,120,260)
    const state={mission:1,time:100,worldTime:Date.UTC(2026,6,15,13)}
    const air=windAir(state)
    const syncLake=lakeWind(false),asyncLake=lakeWind(true)
    const syncVeg=vegetationWind(false),asyncVeg=vegetationWind(true)
    syncLake.update(position,state,air,'clear')
    syncVeg.update(position,state,air,'clear')
    asyncLake.update(position,state,air,'clear')
    asyncVeg.update(position,state,air,'clear')
    await new Promise(r=>setTimeout(r,0))
    assert.deepEqual(asyncLake.uniforms.breeze.value.image.data,syncLake.uniforms.breeze.value.image.data)
    assert.deepEqual(asyncLake.uniforms.swellWind.value.image.data,syncLake.uniforms.swellWind.value.image.data)
    assert.deepEqual(asyncVeg.uniforms.leafWind.value.image.data,syncVeg.uniforms.leafWind.value.image.data)
    assert.deepEqual(asyncVeg.uniforms.farLeafWind.value.image.data,syncVeg.uniforms.farLeafWind.value.image.data)
    assert.equal(asyncLake.version,2)
    assert.equal(asyncVeg.version,2)
  }finally{
    globalThis.Worker=savedWorker
    globalThis.onmessage=savedOnMessage
    globalThis.postMessage=savedPost
  }
})
