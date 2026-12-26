import {onshore,restoreShore} from './onshore.js'
import {restoreRig} from './plate.js'
import {surfaces,resumeHold} from './flightControls.js'
import {validStart} from './sandbox.js'
import {bridgePosition} from './bridgeWalk.js'
import {validWeather} from './weather.js'
import {validTime} from './conditions.js'
import {flightState} from './flight.js'
import {engineState} from './engines.js'
import {start} from './simulation.js'
import {sights,havens} from './terrain.js'

const missions=['sandbox','morning-dispatch','windward-shore','race-the-train','through-the-pass']
const defaults=start()
const fields=[...Object.keys(defaults),'spawn','haven','proposal','wind','groundSpeed','inZone']
const number=x=>Number.isFinite(x)&&Math.abs(x)<1e7
const vector=(x,n)=>Array.isArray(x)&&x.length===n&&x.every(number)
const point=x=>vector(x,2)

export function checkpoint(state,view){
  const flight=Object.fromEntries(fields.map(k=>[k,state[k]]))
  if(state.bindings?.enginesLeft||state.bindings?.enginesRight){
    flight.throttle=[...state.throttle]
    flight.suspendedSpeed=state.suspendedSpeed
  }
  for(const key of surfaces)if(state.bindings?.[key])resumeHold(flight,key)
  const json=JSON.stringify({version:3,mission:missions[state.mission],flight,view})
  return '#flight='+btoa(json).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}

export function restore(hash){
  if(!hash.startsWith('#flight=')||hash.length>8192)return null
  try{
    const json=atob(hash.slice(8).replaceAll('-','+').replaceAll('_','/'))
    const {version,mission:id,flight:s,view:v}=JSON.parse(json)
    if(![2,3].includes(version)||!s||!v)return null
    s.pendingHeading??=s.order?.station===2&&!s.order.accepted?s.order.value:null
    if(s.pendingHeading!==null&&!number(s.pendingHeading))return null
    s.speedTarget??=null
    s.speedTrim??=0
    if(s.speedTarget!==null&&(!number(s.speedTarget)||s.speedTarget<0||s.speedTarget>120))return null
    s.weather??=null
    if(s.weather!==null&&!validWeather(s.weather))return null
    s.worldStart??=null
    if(s.worldStart!==null&&!validTime(s.worldStart))return null
    if(version===2){
      // Legacy cells started at 150 kg. Preserve each remaining fraction.
      if(!vector(s.gas,12)||!number(s.alt)||!number(s.rate))return null
      const initial=flightState(s.alt,s.east,s.north,s.time)
      initial.gas=initial.gas.map((kg,i)=>kg*s.gas[i]/150)
      Object.assign(s,initial,{yawRate:s.rate})
    }
    if(s.mission===0&&(!validStart(s.spawn)||s.mooring!==null||s.cargo!==0||
       !['','Ground contact','Outside the flight region'].includes(s.end)))return null
    if(![0,1,2,3,4].includes(s.mission)||id!==missions[s.mission]||![0,1].includes(s.route)||
       ![s.divert,s.corrected,s.hot].every(x=>typeof x==='boolean')||
       (s.haven!==undefined&&(!Number.isInteger(s.haven)||!havens[s.haven]))||(s.mission!==2&&s.divert)||(s.drift!==null&&!point(s.drift)))return null
    if(!vector(s.throttle,4)||s.throttle.some(x=>Math.abs(x)>100))return null
    // Earlier flights had instantaneous engines, already at the lever setting.
    if(s.propSpeed===undefined){
      const initial=engineState(s.throttle)
      if(s.fuel<=0){initial.drive.fill(0);initial.propSpeed.fill(0)}
      Object.assign(s,initial)
    }
    for(const [key,value] of Object.entries(defaults)){
      if(key==='worldStart')continue // Timestamp validated separately above.
      if(typeof value==='boolean'&&typeof s[key]!=='boolean')return null
      if(typeof value==='number'&&!number(s[key]))return null
      if(Array.isArray(value)&&key!=='plot'&&!vector(s[key],value.length))return null
    }
    if(s.propSpeed.some(x=>Math.abs(x)>1)||s.drive.some(x=>Math.abs(x)>100)||
       s.engineLag.some(x=>x<0||x>1)||s.gearWait.some(x=>x<0||x>1))return null
    // Scenery replays from time zero, so bound the work a link can request.
    if(s.gas.some(x=>x<0)||s.gasTemp.some(t=>t<150||t>400)||s.time<0||s.time>86400||typeof s.paused!=='boolean'||
       !['','Ground contact','Outside the flight region','Dispatch delivered','Delivered without visual fix','Diverted safely with cargo','Machine parts delivered','Delivered without drift correction','You beat the train','The train arrived first','Landed at Varenna'].includes(s.end)||
       (s.mooring!==null&&(!number(s.mooring)||s.mooring<0||s.mooring>1))||
       (s.waypoint!==null&&!point(s.waypoint))||
       (s.proposal!=null&&!number(s.proposal))||
       (s.fix!==null&&(!number(s.fix.at)||!point(s.fix.point)||(s.fix.worldTime!=null&&!validTime(s.fix.worldTime))))||
       (s.order!==null&&(![2,3].includes(s.order.station)||!number(s.order.value)||typeof s.order.accepted!=='boolean'))||
       !Array.isArray(s.plot)||s.plot.length>4||
       !s.plot.every(a=>Number.isInteger(a.i)&&sights[a.i]&&number(a.b)&&number(a.time))||
       (s.wind!==undefined&&![s.wind.east,s.wind.north,s.wind.up].every(number))||
       (s.groundSpeed!==undefined&&!number(s.groundSpeed))||
       (s.inZone!==undefined&&typeof s.inZone!=='boolean'))return null
    const {station,external,yaw,pitch,zoom}=v
    if(![1,2,3,4,5,6,7,onshore].includes(station)||typeof external!=='boolean'||
       ![yaw,pitch,zoom].every(number)||zoom<.65||zoom>3)return null
    const flight=Object.fromEntries(fields.filter(k=>Object.hasOwn(s,k)).map(k=>[k,s[k]]))
    // Older saves could have a heading awaiting helm approval.
    if(s.pendingHeading!=null){
      flight.target=s.pendingHeading
      flight.freeHelm=false
      flight.order={station:2,value:flight.target,accepted:true}
    }
    flight.rudder=flight.freeHelm?Math.max(-1,Math.min(1,flight.rudder)):0
    flight.elevator=flight.freePitch?Math.max(-1,Math.min(1,flight.elevator)):0
    const view={station,external,yaw,pitch,zoom}
    if(v.shore)view.shore=restoreShore(v.shore)
    if(v.rig)view.rig=restoreRig(v.rig)
    if(station===1&&number(v.bridgeX)&&number(v.bridgeZ))Object.assign(view,bridgePosition(v.bridgeX,v.bridgeZ))
    return {flight,view}
  }catch{return null}
}
