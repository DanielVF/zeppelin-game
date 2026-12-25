import data from './landuse-data.js'
import region from './region.json' with {type:'json'}
import {noise} from './terrain.js'

// Land use south of the hills, on a 200 m grid. See data/plain.md.
// a arable, t arable with tree rows, m meadow, w water meadow, r rice,
// f wood, h heath, g gravel and water.
const {cell,cols,rows}=data
const cells=[...data.runs.matchAll(/([a-z])([0-9A-Z]+)/g)].map(([,use,n])=>use.repeat(parseInt(n,36))).join('')
if(cells.length!==cols*rows)throw Error('Invalid land use data')
const ramp=(a,b,x)=>{
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}
const at=(i,j)=>cells[Math.max(0,Math.min(rows-1,j))*cols+Math.max(0,Math.min(cols-1,i))]
export const landUse=(x,n)=>at(Math.floor((x-region.west)/cell),Math.floor((n-region.south)/cell))
export const inLowland=n=>n<-32500

// How far the ground is under cultivation, from 0 to 1. Woods and heath
// meet the fields along a ragged edge instead of the grid lines.
export function lowland(x,n){
  if(!inLowland(n))return 0
  const u=(x-region.west)/cell-.5,v=(n-region.south)/cell-.5
  const i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j
  const farmed=(i,j)=>'atmwr'.includes(at(i,j))?1:0
  const part=(1-b)*((1-a)*farmed(i,j)+a*farmed(i+1,j))+b*((1-a)*farmed(i,j+1)+a*farmed(i+1,j+1))
  return ramp(.32,.62,part+.3*(noise(x/95,n/95)-.5))*ramp(-32500,-35500,n)
}

// Springs rise along a belt that crosses the plain just north of Milan. Below
// it the land was watered. Above it, dry farming with mulberries prevailed.
const belt=[[-40000,-49000],[-26000,-52000],[-8000,-49000],[14000,-46500],[29000,-47000],[40000,-41000]]
export function irrigated(x,n){
  const k=Math.max(1,belt.findIndex(([e])=>x<=e)),[a,b]=belt[k-1],[c,d]=belt[k]??belt.at(-1)
  const line=b+(d-b)*Math.max(0,Math.min(1,(x-a)/(c-a)))
  return ramp(1500,-2500,n-line+1800*(noise(x/2100,n/2100)-.5))
}
