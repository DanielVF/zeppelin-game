import * as T from 'three'
import {waterLevel} from './terrain.js'

const foam=new T.MeshLambertMaterial({
  vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,
  polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
})
foam.forceSinglePass=true

// Two spreading foam crests. Only fixed half-second samples persist, so
// catching up after a boat comes into view produces the same trail.
export function sailWake(water){
  const duration=14,history=[],rows=duration*2+1
  const geometry=new T.BufferGeometry(),indices=[]
  const position=new T.BufferAttribute(new Float32Array(rows*6*3),3).setUsage(T.DynamicDrawUsage)
  const color=new T.BufferAttribute(new Float32Array(rows*6*4),4).setUsage(T.DynamicDrawUsage)
  for(let i=0;i<rows-1;i++)for(const edge of [0,1,3,4]){
    const a=i*6+edge
    indices.push(a,a+1,a+6,a+6,a+1,a+7)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('position',position)
  geometry.setAttribute('color',color)
  const mesh=new T.Mesh(geometry,foam)
  mesh.frustumCulled=false
  water.add(mesh)

  function reset(){history.length=0}
  function sample({east,north,heading,speed},time){
    if(waterLevel(east,north)!==0)return reset()
    history.unshift({east,north,heading,speed,time})
    if(history.length>=rows)history.pop()
  }
  function draw(now,time,visible){
    mesh.visible=visible
    if(!visible)return
    let row=0
    function crest(b,age){
      const x=Math.cos(b.heading),z=Math.sin(b.heading)
      const strength=Math.min(1,b.speed/2)
      const alpha=.8*strength*(1-age/duration)**1.5
      const radius=2.3+age*(.36+.22*strength)
      const width=.75+.14*age
      let i=row++*6
      for(const side of [-1,1])for(const edge of [-1,0,1]){
        const offset=side*(radius+width*edge)
        position.setXYZ(i,b.east+x*offset,.07,-b.north+z*offset)
        color.setXYZW(i++,.68,.9,.85,edge===0?alpha:0)
      }
    }
    crest(now,0)
    for(const b of history){
      const age=time-b.time
      if(age>=duration)break
      if(age>0)crest(b,age)
    }
    geometry.setDrawRange(0,(row-1)*24)
    position.needsUpdate=color.needsUpdate=true
  }
  return {mesh,duration,reset,sample,draw}
}
