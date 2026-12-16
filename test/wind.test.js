import test from 'node:test'
import assert from 'node:assert/strict'
import {windAt,sailStep,thermalAt} from '../src/wind.js'
import {shoreline} from '../src/terrain.js'

function boat(){
  return {heading:0,tack:1,east:0,north:0,speed:0,boom:0,heel:0,fill:0}
}
test('wind varies with shoreline, height and time while replaying consistently',()=>{
  const x=shoreline(-1,14000)+10
  const w=windAt(x,14000,10,90)
  assert.deepEqual(w,windAt(x,14000,10,90))
  assert.ok(Math.abs(w.up)>Math.abs(windAt(x,14000,600,90).up))
  assert.notEqual(w.east,windAt(x,14000,10,150).east)
  assert.notEqual(w.north,windAt(0,14000,10,90).north)
})
test('beating into a headwind alternates tacks and gains ground',()=>{
  const b=boat()
  let changes=0
  for(let i=0;i<1000;i++){
    const tack=b.tack
    sailStep(b,{east:0,north:-3},0,b.east,.5)
    if(tack!==b.tack)changes++
    assert.ok(Math.abs(b.east)<80)
  }
  assert.ok(changes>=3&&b.north>350)
})
test('opposite beam reaches mirror trim and heel, running eases the boom',()=>{
  const reach=east=>{
    const b=boat()
    for(let i=0;i<20;i++)sailStep(b,{east,north:0},0,0,.5)
    return b
  }
  const port=reach(3),starboard=reach(-3),run=boat()
  assert.ok(port.boom>0&&port.heel>0)
  assert.equal(port.boom,-starboard.boom)
  assert.equal(port.heel,-starboard.heel)
  for(let i=0;i<20;i++)sailStep(run,{east:.1,north:3},0,0,.5)
  assert.ok(run.boom>port.boom&&run.heel<port.heel)
  assert.equal(reach(0).speed,0)
})

test('both sails sheet in close hauled and spread wing-and-wing on a run',()=>{
  function trim(degrees){
    const a=degrees*Math.PI/180,b=boat()
    for(let i=0;i<30;i++)sailStep(b,{east:3*Math.sin(a),north:-3*Math.cos(a)},0,0,.5)
    return b
  }
  const close=trim(50),beam=trim(90),run=trim(180)
  for(const sail of ['boom','jib']){
    assert.ok(close[sail]>0&&close[sail]<beam[sail])
    assert.equal(beam[sail],-trim(-90)[sail])
    assert.ok(Math.abs(run[sail])>1.3)
  }
  assert.ok(run.boom*run.jib<0)
  sailStep(run,{east:-.01,north:3},0,0,.5)
  assert.ok(run.boom>1.3&&run.jib< -1.3)
})

test('a westerly rises over the ridge and sinks on its lee slope',()=>{
  // The ridge at 3.2 km east rises to about 895 m.
  const windward=windAt(3000,2500,950,0),lee=windAt(3400,2500,950,0)
  assert.ok(windward.east>0 && lee.east>0)
  assert.ok(windward.up>.4 && lee.up<-.1)
  assert.ok(windAt(3000,2500,2500,0).up<.1)
})

test('morning thermal has a rising core, surrounding sink and a finite lifetime',()=>{
  const core=thermalAt(2280,1080,500,0)
  assert.ok(core.up>1)
  assert.ok(thermalAt(2190,1080,500,0).up<-.1)
  assert.ok(thermalAt(2370,1080,500,0).up<-.1)
  assert.ok(thermalAt(2280,1080,500,240).up<.1)
  assert.equal(thermalAt(2280,1080,3000,0).up,0)
  assert.equal(thermalAt(0,0,500,0).up,0)
})
