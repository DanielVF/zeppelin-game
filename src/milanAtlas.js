import * as T from 'three'
import extent from '../data/milan/extent.json'
import streets from '../data/milan/streets.json'
import water from '../data/milan/water.json'
import rail from '../data/milan/rail.json'
import areas from '../data/milan/areas.json'
import registration from '../data/milan/registration.json'
import {bounds} from './milan.js'

export const districts=areas.features
export const controls=registration['1910full'].controls
const limit=extent.features.find(f=>f.id==='milan-v1')
export const layers=[
  ['areas','Work districts','#7856af',districts,5],
  ['streets','Streets','#fff4d5',streets.features,10],
  ['rail','Rail & tram','#332238',rail.features,14],
  ['water','Waterways','#00e4ff',water.features,16],
  ['walls','Spanish circuit','#ffb333',extent.features.filter(f=>f.id==='ring-001'),19],
  ['limit','City limit','#ff384d',[limit],22]
]

// One reusable texture, independent of tile streaming. Canvas Y runs south.
// Only viz line weights vary with scale. The axes stay at their atlas positions.
export function atlas(){
  const canvas=document.createElement('canvas')
  const west=Math.floor(bounds.west)-100,north=Math.ceil(bounds.north)+100
  canvas.width=Math.ceil((bounds.east-west+100)/2)
  canvas.height=Math.ceil((north-bounds.south+100)/2)
  const ctx=canvas.getContext('2d')
  ctx.setTransform(.5,0,0,-.5,-west/2,north/2)
  ctx.lineJoin=ctx.lineCap='round'
  const texture=new T.CanvasTexture(canvas)
  texture.anisotropy=4
  texture.colorSpace=T.SRGBColorSpace
  const uniforms={
    atlas:{value:texture},atlasAlpha:{value:1},
    atlasRect:{value:new T.Vector4(west,north-canvas.height*2,canvas.width*2,canvas.height*2)}
  }
  function path({geometry:{type,coordinates}}){
    ctx.beginPath()
    for(const line of type==='LineString'?[coordinates]:coordinates){
      ctx.moveTo(...line[0])
      for(let i=1;i<line.length;i++)ctx.lineTo(...line[i])
    }
  }
  let last
  function paint(active,scale){
    const key=active.join(',')+scale
    if(key===last)return
    last=key
    ctx.clearRect(west,north-2*canvas.height,2*canvas.width,2*canvas.height)
    ctx.save()
    path(limit)
    ctx.clip()
    for(const [id,,color,features,width] of layers){
      if(id==='limit')ctx.restore()
      if(!active.includes(id))continue
      for(const [i,f] of features.entries()){
        path(f)
        if(f.geometry.type==='Polygon'&&id!=='limit'&&id!=='walls'){
          ctx.fillStyle=id==='areas'?`hsla(${(i*137+244)%360},55%,73%,.36)`:color+'80'
          ctx.fill('evenodd')
        }
        ctx.setLineDash(id==='areas'?[32,16]:id==='walls'?[60,12]:[])
        ctx.strokeStyle=id==='rail'?'#fff4d5':'#1d202a'
        ctx.lineWidth=width*scale+(id==='streets'?6:3)
        ctx.stroke()
        ctx.strokeStyle=color
        ctx.lineWidth=width*scale
        ctx.stroke()
      }
    }
    texture.needsUpdate=true
  }
  return {uniforms,paint}
}
