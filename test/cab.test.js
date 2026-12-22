import test from 'node:test'
import assert from 'node:assert/strict'
import {Euler,Vector3} from 'three'
import {cabAltitude} from '../src/cab.js'
import {start} from '../src/simulation.js'

test('the altimeter reads zero with the front cab base at lake level',()=>{
 assert.ok(Math.abs(cabAltitude({alt:16.23,pitch:0,roll:0}))<1e-10)
})

test('the altimeter follows the rendered cab through pitch and roll',()=>{
 const rad=Math.PI/180
 for(const pitch of [-12,8])for(const roll of [-15,20]){
  const base=new Vector3(0,-16.23,-34).applyEuler(new Euler(pitch*rad,-1, -roll*rad,'YXZ'))
  assert.ok(Math.abs(cabAltitude({alt:200,pitch,roll})-(200+base.y))<1e-10)
 }
})

test('sandbox altitude and initial hold reference the bottom of the cab',()=>{
 const s=start(0,0,{east:0,north:0,alt:75,heading:0,speed:0})
 assert.equal(cabAltitude(s),75)
 assert.equal(s.height,75)
})
