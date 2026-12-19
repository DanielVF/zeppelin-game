import * as T from 'three'
import {sampleMaps} from './weatherGrid.js'

// Resolve a new scenario immediately. Keep continuous updates off the
// render thread and drop stale jobs on a seek, restart or weather edit.
export function weatherMaps(background=false){
 const maps=[]
 let worker,busy=false,generation=0,previous,profile,last,fields=[]
 function textureFor({data,size,...grid},index){
  let texture=maps[index]
  if(texture?.image.width!==size){
   texture?.dispose()
   texture=maps[index]=new T.DataTexture(data,size,size)
  }
  texture.minFilter=texture.magFilter=T.LinearFilter
  texture.image.data=data
  texture.needsUpdate=true
  return {...grid,texture}
 }
 function upload(grid){
  fields=grid.map(({far,currents,...l},i)=>({
   ...textureFor(l,2*i),far:far&&textureFor(far,2*i+1),currents:currents&&textureFor(currents,12)
  }))
 }
 return (s,key)=>{
  const stamp=[key,s.mission,Math.floor(s.time),Math.floor(s.worldTime/1000)].join('/')
  const reset=!last||key!==profile||s.time<last.time||s.mission!==last.mission||
   Math.abs(s.worldTime-last.worldTime)>4000||Math.hypot(s.east-last.east,s.north-last.north)>350
  if(!reset&&(previous===stamp||busy))return fields
  previous=stamp
  profile=key
  const {east,north,time,mission,weather,worldTime,worldStart}=s
  last={east,north,time,mission,weather,worldTime,worldStart}
  if(reset||!background||(weather&&!weather.layers.length)){
   generation++
   upload(sampleMaps(last))
  }else{
   if(!worker){
    worker=new Worker(new URL('./weather.worker.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
     busy=false
     if(data.generation===generation)upload(data.fields)
    }
    worker.onerror=()=>{busy=background=false;worker.terminate()}
   }
   busy=true
   worker.postMessage({state:last,generation})
  }
  return fields
 }
}
