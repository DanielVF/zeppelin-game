// Fly from the same departure to the same arrival gate via the channel
// or west bank. Both pilots have the same speed hold and wind information.
import {start,step} from '../src/simulation.js'
import {waterLevel} from '../src/terrain.js'

export function passage(northbound,west,hour=15){
 const dir=northbound?1:-1
 const path=[[-6130,-350],[west?-6600:-5850,-1450],[west?-6480:-5880,-3450],[-6130,-4350]]
 if(northbound)path.reverse()
 const [east,north]=path.shift(),[finish,gate]=path.at(-1)
 const worldStart=Date.UTC(2026,6,15,hour-2)
 const s=start(0,0,{east,north,speed:76,heading:northbound?0:180,alt:200})
 let peakRoll=0,peakPitch=0,peakRudder=0
 for(let i=0;i<300*30&&!s.end;i++){
  s.worldTime=worldStart+Math.round(s.time*1000)
  if(i%30===0){
   if(path.length>1&&(path[0][1]-s.north)*dir<190)path.shift()
   const [x,y]=path[0]
   const bearing=Math.atan2(x-s.east,y-s.north)
   const cross=(s.wind?.east??0)*Math.cos(bearing)-(s.wind?.north??0)*Math.sin(bearing)
   s.target=(360+(bearing-Math.asin(Math.max(-1,Math.min(1,cross/21))))*180/Math.PI)%360
   if(waterLevel(s.east,s.north)!==0)throw Error('Off water')
  }
  step(s,1/30)
  peakRoll=Math.max(peakRoll,Math.abs(s.roll))
  peakPitch=Math.max(peakPitch,Math.abs(s.pitch))
  peakRudder=Math.max(peakRudder,Math.abs(s.rudderAngle))
  if((s.north-gate)*dir>=0){
   return {northbound,west,seconds:Math.round(s.time*10)/10,miss:Math.round(Math.abs(s.east-finish)),
     peakRoll,peakPitch,peakRudder}
  }
 }
 throw Error(s.end||'No arrival')
}
