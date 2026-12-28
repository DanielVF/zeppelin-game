import {sampleMaps} from './weatherGrid.js'

onmessage=({data:{state,generation}})=>{
 const fields=sampleMaps(state)
 postMessage({generation,time:state.time,fields},fields.flatMap(f=>[f.data.buffer,f.far?.data.buffer,f.currents?.data.buffer].filter(Boolean)))
}
