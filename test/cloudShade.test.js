import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createClouds} from '../src/clouds.js'
import {cloudUniforms,cloudSpan} from '../src/cloudShade.js'
import {dimSun,shipShaded} from '../src/shipShade.js'

const map=()=>new T.DataTexture(new Uint8Array(4),1,1)
const deck=()=>[{kind:'deck',texture:map(),east:0,north:0,span:9000,far:{texture:map(),east:0,north:0,span:56000},
  low:900,high:1400,visibility:180,detail:.6,windEast:0,windNorth:0}]

// Stand in for the renderer and count the bakes.
function rig(){
  const sunDir={value:new T.Vector3(.5,.7,.5).normalize()}
  const clouds=createClouds({sunDir})
  let bakes=0,target
  const renderer={setRenderTarget(t){target=t},render(){assert.ok(target);bakes++}}
  return {sunDir,shade(fields,x=0,z=0){
    bakes=0
    clouds.shade(renderer,fields,new T.Vector3(x,200,z),0)
    assert.equal(target??null,null,'the screen is the target again')
    return bakes
  }}
}

test('sunlight under the clouds is baked again only when something changes',()=>{
  const {sunDir,shade}=rig(),fields=deck()
  assert.equal(shade(fields),1)
  assert.equal(shade(fields,20,-30),0)
  assert.equal(shade(fields,2000,0),1)
  const {x,y,w}=cloudUniforms.cloudGrid.value
  assert.ok(Math.abs(x-2000)<cloudSpan/100&&y===0,'the map stays centred on the camera')
  assert.ok(Math.abs(w-sunDir.value.y)<1e-9)
  assert.equal(shade(deck(),2000,0),1,'the clouds moved on')
  sunDir.value.applyAxisAngle(new T.Vector3(0,1,0),.01)
  assert.equal(shade(fields,2000,0),1)
})

test('clear skies and nights leave the sun alone',()=>{
  const {sunDir,shade}=rig()
  shade(deck())
  assert.equal(cloudUniforms.cloudGrid.value.z,1)
  assert.equal(shade([]),0)
  assert.equal(cloudUniforms.cloudGrid.value.z,0)
  sunDir.value.set(.9,-.1,.4).normalize()
  assert.equal(shade(deck()),0)
  assert.equal(cloudUniforms.cloudGrid.value.z,0)
})

test('light lost to the clouds returns as skylight',()=>{
  const chunk=dimSun('#include <lights_fragment_begin>','vec2(.5,.8)','spot')
  assert.match(chunk,/clearSun=sunThrough\(spot\)/)
  assert.equal(chunk.split('sunLit.x*clearSun').length,2)
  assert.equal(chunk.split('(1.-clearSun)*sunLit.y').length,2)
  const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader}
  shipShaded(new T.MeshLambertMaterial()).onBeforeCompile(shader)
  assert.equal(shader.uniforms.cloudSun,cloudUniforms.cloudSun)
})
