import * as T from 'three'
import {windAt} from './wind.js'

export const span=9600
const encode=speed=>Math.round(Math.max(0,Math.min(255,128+7*speed)))

export function windGrid(cells,interval,sampleHeight,extent=span){
  const spacing=extent/cells
  const data=new Uint8Array(cells*cells*4).fill(128)
  const texture=new T.DataTexture(data,cells,cells)
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.needsUpdate=true
  const center=new T.Vector2()
  const cached=new Uint8Array(data.length)
  const heights=new Float32Array(cells*cells)
  const east=new Float32Array(cells*cells),north=new Float32Array(cells*cells)
  const mix={value:1}
  let last=-Infinity
  return {texture,center,mix,update(position,time,reset,history,mission){
    const tick=Math.floor(time/interval)*interval
    const x0=Math.round(position.x/spacing)*spacing,z0=Math.round(position.z/spacing)*spacing
    const dx=(x0-center.x)/spacing,dz=(z0-center.y)/spacing
    const relocated=Math.max(Math.abs(dx),Math.abs(dz))*spacing>=Math.max(600,spacing*2)
    reset ||= tick<last||tick-last>interval*2||relocated
    mix.value=(time-tick)/interval
    if(tick===last&&!reset)return
    const samples=history(tick)
    center.set(x0,z0)
    cached.set(data)
    if(reset||dx||dz){
      for(let row=0;row<cells;row++)for(let col=0;col<cells;col++){
        const e=x0+(col+.5-cells/2)*spacing,n=-z0-(row+.5-cells/2)*spacing
        heights[row*cells+col]=sampleHeight(e,n)
      }
    }
    east.fill(0)
    north.fill(0)
    // Finish one atmosphere before sampling the next so cached sun exposure
    // and slope thermals can be reused by neighboring water cells.
    for(const {t,air,weight} of samples){
      for(let row=0;row<cells;row++)for(let col=0;col<cells;col++){
        const i=row*cells+col,h=heights[i]
        if(Number.isNaN(h))continue
        const e=x0+(col+.5-cells/2)*spacing,n=-z0-(row+.5-cells/2)*spacing
        const wind=windAt(e,n,h,t,mission,air)
        east[i]+=weight*wind.east
        north[i]+=weight*wind.north
      }
    }
    for(let row=0;row<cells;row++)for(let col=0;col<cells;col++){
      const i=row*cells+col,k=i*4
      const oldCol=col+dx,oldRow=row+dz
      const reuse=!reset&&oldCol>=0&&oldCol<cells&&oldRow>=0&&oldRow<cells
      const j=(oldRow*cells+oldCol)*4
      data[k]=encode(east[i])
      data[k+1]=encode(-north[i])
      data[k+2]=reuse?cached[j]:data[k]
      data[k+3]=reuse?cached[j+1]:data[k+1]
    }
    texture.needsUpdate=true
    last=tick
  }}
}
