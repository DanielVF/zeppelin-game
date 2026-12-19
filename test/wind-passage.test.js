import test from 'node:test'
import assert from 'node:assert/strict'
import {passage} from '../checks/wind-passage.mjs'
import {start,hullWind,step} from '../src/simulation.js'
import {scenario} from '../src/weather.js'

for(const north of [false,true]){
 test('clocked Breva favours the '+(north?'channel northbound':'sheltered bank southbound')+' after turns',()=>{
  const bank=passage(north,true),channel=passage(north,false)
  const [fast,slow]=north?[channel,bank]:[bank,channel]
  assert.ok(fast.miss<40&&slow.miss<40)
  assert.ok(slow.seconds>fast.seconds*1.06,JSON.stringify({bank,channel}))
 })
}


function sample(east,north,alt,id){
 const s=start(0,0,{east,north,alt,heading:90,speed:76})
 s.worldStart=s.worldTime=Date.UTC(2026,6,15,13)
 if(id)s.weather=scenario(id)
 return s
}

test('real western ridges produce opposite vertical forces on the clocked ship',()=>{
 const lift=sample(-10000,2700,1050),sink=sample(-7800,2700,1150)
 for(const s of [lift,sink])step(s,1/30)
 assert.ok(lift.wind.up>1&&sink.wind.up< -1)
 assert.ok(lift.vz>0&&sink.vz<0)
 assert.ok(Math.abs(sink.pitchRate)>.001)
})

test('a rain shaft descends through the hull and replay survives a weather switch',()=>{
 const wet=sample(-5700,-2900,280,'shower')
 const first=hullWind(wet)
 const dry=hullWind(sample(-5700,-2900,280))
 assert.ok(first.wind.up<dry.wind.up-1.5)
 assert.deepEqual(hullWind(structuredClone(wet)),first)
})

test('the same altitude reaches the upper wind sooner on an inversion day',()=>{
 const layer=id=>hullWind(sample(-6000,-2100,600,id)).wind
 const shallow=layer('lakefog'),mixed=layer('spring')
 assert.ok(shallow.east>mixed.east+3)
 assert.ok(mixed.north>shallow.north+2)
})
