import {start} from '../src/simulation.js'
import {fly} from '../checks/pilot.js'
import test from 'node:test'
import assert from 'node:assert/strict'

test('Windward always launches on the low lake passage',()=>{
 const s=start(2,1)
 assert.deepEqual([s.route,s.height,s.heading],[0,180,62])
})

for(const divert of [false,true])
test('Windward Shore'+(divert?' diversion':' delivery'),()=>{
 const s=fly(2,0,divert)
 assert.equal(s.end,divert?'Diverted safely with cargo':'Machine parts delivered')
 assert.equal(s.cargo,divert?60:0)
 assert.equal(s.corrected,true)
 assert.ok(s.drift[0]>1)
})
