import * as T from 'three'
import {sampleMaps} from './weatherGrid.js'
import {createWeatherBlend} from './weatherBlend.js'

// Resolve a new scenario immediately. Keep continuous updates off the
// render thread and drop stale jobs on a seek, restart or weather edit.
// In the background mode, call blend before each frame. It returns the maps
// to draw, on their way from one update to the next.
export function weatherMaps(background=false){
 const smooth=background,spare=[]
 let worker,busy=false,generation=0,previous,profile,last
 let from,fields=[],fieldsTime=0,pending,begun=0,span=1,turn=0,mixer
 function textureFor({data,size,...grid}){
  const at=spare.findIndex(t=>t.image.width===size)
  const texture=at<0?new T.DataTexture(data,size,size):spare.splice(at,1)[0]
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.image.data=data
  texture.needsUpdate=true
  return {...grid,texture}
 }
 const upload=grid=>grid.map(({far,currents,...l})=>({
  ...textureFor(l),far:far&&textureFor(far),currents:currents&&textureFor(currents)
 }))
 function release(set){
  for(const f of set??[])for(const map of [f,f.far,f.currents])if(map)spare.push(map.texture)
  // Sizes repeat from one update to the next. Keep one set in reserve.
  while(spare.length>14)spare.shift().dispose()
 }
 function jump(grid,time){
  release(from)
  release(fields)
  from=pending=undefined
  fields=upload(grid)
  fieldsTime=time
 }
 function receive(grid,time){
  if(smooth)pending={grid,time}
  else jump(grid,time)
 }
 function maps(s,key){
  const stamp=[key,s.mission,Math.floor(s.time),Math.floor(s.worldTime/1000)].join('/')
  const reset=!last||key!==profile||s.time<last.time||s.mission!==last.mission||
   Math.abs(s.worldTime-last.worldTime)>4000||Math.hypot(s.east-last.east,s.north-last.north)>350
  if(!reset&&(previous===stamp||busy))return fields
  previous=stamp
  profile=key
  const {east,north,time,mission,weather,worldTime,worldStart}=s
  last={east,north,time,mission,weather,worldTime,worldStart}
  if(reset||weather&&!weather.layers.length){
   generation++
   jump(sampleMaps(last),time)
  }else if(!background)receive(sampleMaps(last),time)
  else{
   if(!worker){
    worker=new Worker(new URL('./weather.worker.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
     busy=false
     if(data.generation===generation)receive(data.fields,data.time)
    }
    worker.onerror=()=>{busy=background=false;worker.terminate()}
   }
   busy=true
   worker.postMessage({state:last,generation})
  }
  return fields
 }
 // Play the updates back at the rate they were sampled, about one behind.
 // The next one waits until the last has fully arrived.
 maps.blend=(renderer,time)=>{
  if(pending&&(!from||time>=begun+span)){
   // Carry a small overrun forward so the motion keeps its pace.
   const late=from?time-begun-span:0
   begun=time-(late<.1?late:0)
   release(from)
   from=fields
   fields=upload(pending.grid)
   span=T.MathUtils.clamp(1.02*(pending.time-fieldsTime),.4,4)
   fieldsTime=pending.time
   pending=undefined
   turn++
  }
  if(!from)return fields
  mixer??=createWeatherBlend()
  return mixer(renderer,from,fields,T.MathUtils.clamp((time-begun)/span,0,1),turn)
 }
 return maps
}
