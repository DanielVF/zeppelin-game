// Fly the same clocked weather and 30 Hz physics as the host, without WebGL.
import assert from 'node:assert/strict'
import {performance} from 'node:perf_hooks'
import {start,step} from '../src/simulation.js'
import {terrainHeight,tracks} from '../src/terrain.js'
import {scenario} from '../src/weather.js'

function fly(name,route,heading,alt,speed){
  const [[east,north],...targets]=route
  const s=start(0,0,{east,north,heading,speed,alt})
  s.weather=scenario('clear')
  const ticks=[]
  let clearance=Infinity
  for(const [e,n] of targets){
    const limit=s.time+750
    while(Math.hypot(s.east-e,s.north-n)>300){
      assert.ok(s.time<limit,`Missed ${e}, ${n}`)
      s.target=(360+Math.atan2(e-s.east,n-s.north)*180/Math.PI)%360
      s.worldTime=Date.UTC(2026,5,15,10)+Math.round(s.time*1000)
      const begin=performance.now()
      step(s,1/30)
      ticks.push(performance.now()-begin)
      assert.equal(s.end,'')
      clearance=Math.min(clearance,s.alt-terrainHeight(s.east,s.north))
    }
  }
  ticks.sort((a,b)=>a-b)
  assert.ok(clearance>20)
  console.log(name,{ticks:ticks.length,seconds:Math.round(s.time),minCentreAGL:Math.floor(clearance),
    p95TickMs:ticks[Math.floor(ticks.length*.95)].toFixed(3)})
}

const south=[-2054,-60000]
const ring=[[2000,-60000],[2000,-48000],[-7200,-48000],[-7200,-60000]]
fly('Seam, Duomo and both circuits',[[-2054,-44000],[-2054,-53446],south,...ring,south,...ring.reverse(),south],180,360,100)
fly('Argegno to Como',tracks[0],171,280,76)
