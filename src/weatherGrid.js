import {windCloudMaps} from './windClouds.js'
import {markClearance} from './clearance.js'
import {weatherAt,column} from './weather.js'

// Keep small wisps near the ship while covering the full 26 km ray range
// independently of patch size. Snap each grid to its own world-space cells.
function grid(state,l,size,cell){
 const span=cell*size
 const east=Math.round(state.east/cell)*cell,north=Math.round(state.north/cell)*cell
 const data=new Uint8Array(size*size*4),range=255/(l.high-l.low)
 // Clear cells must taper cumulus down to its base. Interpolating toward
 // the full layer top would raise translucent spikes along every gap.
 for(let j=0;j<size;j++)for(let k=0;k<size;k++){
  const p=(j*size+k)*4
  const c=column(l,east+(k+.5-size/2)*cell,north+(j+.5-size/2)*cell)
  data[p]=Math.round(((c?.base??l.base)-l.low)*range)
  data[p+2]=Math.round((c?.density??0)*255)
  data[p+1]=l.kind==='cumulus'&&data[p+2]===0?data[p]:
    Math.min(255,Math.round(((c?.top??l.top)-l.low)*range))
 }
 return {data:markClearance(data,size),size,east,north,span}
}

export function sampleMaps(state){
 const authored=weatherAt(state).map(l=>{
  const cell=Math.max(18,Math.min(145,Math.round(l.scale/10)))
  return {...l,...grid(state,l,192,cell),far:grid(state,l,224,250)}
 })
 return authored.concat(windCloudMaps(state))
}
