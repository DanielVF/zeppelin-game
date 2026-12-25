import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {shipUniforms,castShip,dimSun,shipShaded} from '../src/shipShade.js'

test('the ship frame carries world points and the sun into hull coordinates',()=>{
  const ship=new T.Group(),sun=new T.Vector3(.4,.8,-.3).normalize()
  ship.position.set(-9000,420,14000)
  ship.rotation.set(.05,-1.2,.02,'YXZ')
  castShip(ship,sun)
  const {shipFrame,shipSunward}=shipUniforms
  const bow=new T.Vector3(0,0,-75)
  const back=ship.localToWorld(bow.clone()).applyMatrix4(shipFrame.value)
  assert.ok(back.distanceTo(bow)<1e-6)
  // A point down the sunbeam from the bow sees the bow in front of the sun.
  const shaded=ship.localToWorld(bow.clone()).addScaledVector(sun,-500).applyMatrix4(shipFrame.value)
  const {x,y,z,w}=shipSunward.value
  assert.ok(shaded.addScaledVector(new T.Vector3(x,y,z),500).distanceTo(bow)<1e-6)
  assert.equal(w,1)
})

test('there is no shadow after sunset or without a ship',()=>{
  const ship=new T.Group()
  castShip(ship,new T.Vector3(.99,-.1,0).normalize())
  assert.equal(shipUniforms.shipSunward.value.w,0)
  castShip(ship,new T.Vector3(0,1,0),false)
  assert.equal(shipUniforms.shipSunward.value.w,0)
})

test('only the first directional light is dimmed',()=>{
  const chunk=dimSun('#include <lights_fragment_begin>','vec2(.5)','point')
  assert.equal(chunk.split('directLight.color*=sunLit.x').length,2)
  const shader={uniforms:{},vertexShader:T.ShaderLib.lambert.vertexShader,fragmentShader:T.ShaderLib.lambert.fragmentShader}
  shipShaded(new T.MeshLambertMaterial()).onBeforeCompile(shader)
  assert.match(shader.fragmentShader,/shipSunAt\(shipPoint\)/)
  assert.match(shader.vertexShader,/shipPoint=\(modelMatrix/)
  assert.equal(shader.uniforms.shipFrame,shipUniforms.shipFrame)
})
