import assert from 'node:assert/strict'
import {fly} from './pilot.js'

for(const [mission,route,hour] of [[2,0,15],[2,1,15],[1,0,7],[1,0,15]]){
 const s=fly(mission,route,false,Date.UTC(2026,6,15,hour-2))
 console.log({mission,route,hour,seconds:Math.round(s.time),result:s.end})
 assert.equal(s.end,mission===1?'Dispatch delivered':'Machine parts delivered')
}
