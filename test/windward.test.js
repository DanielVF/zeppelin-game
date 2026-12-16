import {fly} from '../checks/pilot.js'
import test from 'node:test'
import assert from 'node:assert/strict'

for(const [route,divert] of [[0,false],[1,false],[0,true],[1,true]])
test('Windward Shore route '+route+(divert?' diversion':' delivery'),()=>{
 const s=fly(2,route,divert)
 assert.equal(s.end,divert?'Diverted safely with cargo':'Machine parts delivered')
 assert.equal(s.cargo,divert?60:0)
 assert.equal(s.corrected,true)
 assert.ok(route===0?s.drift[0]>1:s.drift[1]>2)
})
