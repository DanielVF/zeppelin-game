import {windGrid,span} from './windGrid.js'
import {terrainHeight,waterLevel} from './terrain.js'
import {windAir} from './weather.js'

const surface=(e,n)=>(waterLevel(e,n)??NaN)+2
const crown=(e,n)=>{
  const ground=terrainHeight(e,n)
  return ground>1650?NaN:ground+14
}

const specs={
  lakeRipples:()=>windGrid(64,.5,surface),
  lakeSwells:()=>windGrid(32,3,surface),
  vegNear:()=>windGrid(32,1,crown),
  vegFar:()=>windGrid(24,3,crown,span*3)
}

const grids=new Map()

onmessage=({data:{key,kind,generation,x,z,time,tick,reset,mission,start,weather}})=>{
  let grid=grids.get(key)
  if(!grid){
    grid=specs[kind]()
    grids.set(key,grid)
  }
  const sample=(t,weight)=>({t,weight,air:windAir({time:t,worldStart:start,worldTime:start+1000*t,mission,weather})})
  const history=kind==='lakeRipples'
    ? t=>[sample(Math.max(0,t-1.5),1)]
    : kind==='lakeSwells'
      ? t=>{
          const recent=Math.max(0,t-12),earlier=Math.max(0,t-44)
          return recent===earlier?[sample(recent,1)]:[sample(recent,.59),sample(earlier,.41)]
        }
      : t=>[sample(t,1)]
  grid.update({x,z},time,reset,history,mission)
  const copy=grid.texture.image.data.slice()
  postMessage({key,generation,data:copy,x0:grid.center.x,z0:grid.center.y,tick},[copy.buffer])
}
