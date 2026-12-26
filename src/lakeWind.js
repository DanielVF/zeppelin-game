import {windGrid,asyncWindGrid,span} from './windGrid.js'
import {waterLevel} from './terrain.js'
import {windAir} from './weather.js'

export function lakeWind(background=false){
  const surface=(e,n)=>(waterLevel(e,n)??NaN)+2
  const ripples=background?asyncWindGrid('lakeRipples',64,.5,surface):windGrid(64,.5,surface)
  const swells=background?asyncWindGrid('lakeSwells',32,3,surface):windGrid(32,3,surface)
  const uniforms={
    breeze:{value:ripples.texture},breezeMix:ripples.mix,center:{value:ripples.center},
    swellWind:{value:swells.texture},swellMix:swells.mix,swellCenter:{value:swells.center},
    breezeSpan:{value:span}
  }
  let mission,clock,weather
  return {uniforms,get version(){return ripples.version+swells.version},update(position,state,air,weatherKey){
    const {time,worldTime=air.second*1000,mission:id}=state
    const start=state.worldStart??worldTime-time*1000
    const reset=id!==mission||Math.abs(start-clock)>1100||weatherKey!==weather
    // Reconstruct the surface response from shared weather history when a
    // player joins or a new part of the lake comes into view.
    const sample=(t,weight)=>({t,weight,air:t===time?air:
      windAir({...state,time:t,worldStart:start,worldTime:start+1000*t})})
    ripples.update(position,time,reset,tick=>[sample(Math.max(0,tick-1.5),1)],id,state,start)
    swells.update(position,time,reset,tick=>{
      const recent=Math.max(0,tick-12),earlier=Math.max(0,tick-44)
      return recent===earlier?[sample(recent,1)]:[sample(recent,.59),sample(earlier,.41)]
    },id,state,start)
    mission=id
    clock=start
    weather=weatherKey
  }}
}
