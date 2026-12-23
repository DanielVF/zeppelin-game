import region from './region.json' with {type:'json'}
import {nessoElevation} from './nesso.js'
import encoded from './elevation-data.js'

// Local equirectangular coordinates shared by the DEM, settlements and lakes.
export function project(lon,lat) {
  return [(lon-9.218)*77540,(lat-45.945)*111150]
}

const cols=(region.east-region.west)/50+1
const rows=(region.north-region.south)/50+1
function unpack() {
  const data=atob(encoded)
  const heights=new Uint16Array(cols*rows)
  let height=0, i=0
  for(let p=0;p<heights.length;p++) {
    const code=data.charCodeAt(i++)
    height=code===255 ? data.charCodeAt(i++)*256+data.charCodeAt(i++) : height+code-127
    heights[p]=height
  }
  if(i!==data.length) throw new Error('Invalid elevation data')
  return heights
}
const dem=unpack()

// Metres above sea level. Keep the last sample beyond the playable boundary.
export function elevation(x,n) {
  const u=Math.min(cols-1,Math.max(0,x/50-region.west/50))
  const v=Math.min(rows-1,Math.max(0,n/50-region.south/50))
  const col=Math.min(cols-2,Math.floor(u)), row=Math.min(rows-2,Math.floor(v))
  const i=row*cols+col, j=i+cols, dx=u-col, dy=v-row
  const base=(1-dy)*(dem[i]*(1-dx)+dem[i+1]*dx)+dy*(dem[j]*(1-dx)+dem[j+1]*dx)
  return nessoElevation(x,n,base)
}
