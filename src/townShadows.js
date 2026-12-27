import * as T from 'three'
import {townSkylight} from './towns/skylight.js'
import {skylineMap} from './clouds.js'
import {atlasSize,cellSize,cells,tiers,slotCount,citySlots} from './townShade.js'

const {min,max,abs,hypot,floor,ceil}=Math
export const sectionSize=400
// Casters this far up the sunbeam still reach a section.
const upstream=800

// Most towns fit one map. Halve the larger ones until each part is the size
// of a small town, with its box drawn tightly around the buildings in it.
export function townSections(meshes,limit=sectionSize){
  const sections=[],point=new T.Vector3()
  function split(boxes){
    const all=new T.Box3()
    for(const box of boxes)all.union(box)
    const w=all.max.x-all.min.x,d=all.max.z-all.min.z
    const axis=w>d?'x':'z',middle=(all.min[axis]+all.max[axis])/2
    const sides=[[],[]]
    if(max(w,d)>limit)for(const box of boxes)sides[Number(box.min[axis]+box.max[axis]>2*middle)].push(box)
    if(sides[0].length&&sides[1].length)sides.forEach(split)
    else sections.push(all)
  }
  const towns=new Map()
  for(const mesh of meshes){
    if(!towns.has(mesh.parent))towns.set(mesh.parent,[])
    towns.get(mesh.parent).push(mesh)
  }
  for(const parts of towns.values()){
    const whole=new T.Box3()
    for(const mesh of parts){
      mesh.geometry.boundingBox??mesh.geometry.computeBoundingBox()
      whole.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld))
    }
    if(max(whole.max.x-whole.min.x,whole.max.z-whole.min.z)<=limit){
      sections.push(whole)
      continue
    }
    const patches=new Map()
    for(const {geometry,matrixWorld} of parts){
      const {position}=geometry.attributes
      for(let i=0;i<position.count;i++){
        point.fromBufferAttribute(position,i).applyMatrix4(matrixWorld)
        const key=floor(point.x/25)*100000+floor(point.z/25)
        let box=patches.get(key)
        if(!box)patches.set(key,box=new T.Box3())
        box.expandByPoint(point)
      }
    }
    split([...patches.values()])
  }
  return sections
}

// Name the two nearest sections that can shade each cell of the grid.
export function markCells(data,drawn,east,z,sun){
  data.fill(0)
  const nearest=new Float32Array(cells*cells*2).fill(Infinity)
  const west=east-cellSize*cells/2,north=z-cellSize*cells/2
  const flat=hypot(sun.x,sun.z)||1,sx=sun.x/flat,sz=sun.z/flat
  for(const {slot,box:{min:a,max:b}} of drawn){
    const reach=min(900,(b.y-a.y)*flat/max(.02,sun.y))+cellSize
    const range=(low,high,origin)=>[max(0,floor((low-reach-origin)/cellSize)),min(cells-1,floor((high+reach-origin)/cellSize))]
    const [i0,i1]=range(a.x,b.x,west),[j0,j1]=range(a.z,b.z,north)
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=west+(i+.5)*cellSize,y=north+(j+.5)*cellSize,half=cellSize/2
      const dx=max(a.x-x,0,x-b.x),dz=max(a.z-y,0,y-b.z)
      const away=hypot(dx,dz)
      // A shadow falls away from the sun, never towards it.
      if(max(dx,dz)>half&&max(sx*(a.x-x),sx*(b.x-x))+max(sz*(a.z-y),sz*(b.z-y))<-cellSize)continue
      const k=2*(j*cells+i)
      if(away<nearest[k]){
        nearest[k+1]=nearest[k]
        data[k+1]=data[k]
        nearest[k]=away
        data[k]=slot+1
      }else if(away<nearest[k+1]){
        nearest[k+1]=away
        data[k+1]=slot+1
      }
    }
  }
}

// The large map takes one quadrant of the atlas, the next tier two more.
export function atlasSlots(){
  const slots=[],quadrants=[[0,0],[2048,0],[0,2048],[2048,2048]]
  let quadrant=0
  tiers.forEach(({size,count},tier)=>{
    const side=2048/size
    for(let i=0;i<count;i++){
      const [x,y]=quadrants[quadrant+floor(i/side**2)],k=i%side**2
      slots.push({index:slots.length,tier,size,x:x+k%side*size,y:y+floor(k/side)*size})
    }
    quadrant+=ceil(count/side**2)
  })
  return slots
}

// Depth from the sun for each nearby section of buildings. A map depends only
// on the section and the sun, so flying past costs nothing and each one is
// drawn again only as the sun moves on.
export function createTownShadows(light,meshes){
  const casters=new T.Scene()
  casters.matrixWorldAutoUpdate=false
  const material=new T.ShaderMaterial({
    side:T.DoubleSide,colorWrite:false,
    vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'void main(){}'
  })
  for(const mesh of meshes){
    const caster=new T.Mesh(mesh.geometry,material)
    caster.matrixAutoUpdate=false
    caster.matrixWorld.copy(mesh.matrixWorld)
    casters.add(caster)
  }
  const sections=townSections(meshes).map(box=>{
    const centre=box.getCenter(new T.Vector3())
    return {box,centre,radius:box.getSize(new T.Vector3()).length()/2}
  })
  const depth=new T.DepthTexture(atlasSize,atlasSize,T.UnsignedShortType)
  depth.compareFunction=T.LessEqualCompare
  depth.minFilter=depth.magFilter=T.LinearFilter
  const atlas=new T.WebGLRenderTarget(atlasSize,atlasSize,{format:T.RedFormat,generateMipmaps:false,depthTexture:depth})
  atlas.scissorTest=true
  const grid=new T.DataTexture(new Uint8Array(cells*cells*2),cells,cells,T.RGFormat)
  const skyline=skylineMap(light)
  const sky=townSkylight(casters,sections)
  const slots=atlasSlots()
  const every=slotCount+citySlots
  const uniforms={
    ...sky.uniforms,townDepth:{value:depth},townCells:{value:grid},townGrid:{value:new T.Vector4()},
    townSlots:{value:Array.from({length:every},()=>new T.Matrix4())},
    townRects:{value:Array.from({length:every},()=>new T.Vector4())},
    cityShade:{value:0},
    skyline:{value:skyline.texture},skylineCentre:{value:skyline.centre}
  }
  const camera=new T.OrthographicCamera(),corner=new T.Vector3(),toAtlas=new T.Matrix4()
  // Point the shaders at a map that has just been drawn into the atlas.
  function place(index,camera,x,y,size,texel){
    const {width,height}=atlas,u=size/width/2,v=size/height/2
    toAtlas.set(u,0,0,x/width+u, 0,v,0,y/height+v, 0,0,.5,.5, 0,0,0,1)
    const matrix=uniforms.townSlots.value[index]
      .multiplyMatrices(toAtlas,camera.projectionMatrix).multiply(camera.matrixWorldInverse)
    const e=matrix.elements
    e[3]=e[7]=e[11]=0
    e[15]=texel
    // Keep the filter inside the slot.
    uniforms.townRects.value[index].set((x+2)/width,(y+2)/height,(x+size-2)/width,(y+size-2)/height)
  }
  // An empty rectangle holds no point.
  const clear=index=>uniforms.townRects.value[index].set(0,0,0,0)
  let allocated=false
  // Make room for the city below the maps of the towns, which start afresh.
  function grow(){
    depth.dispose()
    atlas.setSize(atlasSize,2*atlasSize)
    for(const slot of slots)slot.sun=undefined
    allocated=false
  }
  function draw(renderer,slot,{box,centre,radius}){
    const sun=slot.sun.copy(light.sunDir.value)
    camera.position.copy(centre).addScaledVector(sun,radius+upstream)
    camera.lookAt(centre)
    camera.updateMatrixWorld()
    let w=0,h=0
    for(let i=0;i<8;i++){
      corner.set(i&1?box.max.x:box.min.x,i&2?box.max.y:box.min.y,i&4?box.max.z:box.min.z)
        .applyMatrix4(camera.matrixWorldInverse)
      w=max(w,abs(corner.x))
      h=max(h,abs(corner.y))
    }
    // Leave room for the filter and for the pavement at the walls.
    w+=6;h+=6
    Object.assign(camera,{left:-w,right:w,top:h,bottom:-h,near:0,far:2*radius+upstream})
    camera.updateProjectionMatrix()
    atlas.viewport.set(slot.x,slot.y,slot.size,slot.size)
    atlas.scissor.copy(atlas.viewport)
    renderer.setRenderTarget(atlas)
    renderer.render(casters,camera)
    place(slot.index,camera,slot.x,slot.y,slot.size,2*max(w,h)/slot.size)
  }

  let marked=''
  // Give the sharper maps to the nearest sections. The margins stop two
  // sections from trading places while the camera hovers between them.
  function assign(detail){
    const eye=detail.position,range=min(7800,4500*detail.zoom)
    const near=[]
    for(const section of sections){
      const {box:{min:a,max:b},centre,radius}=section
      const d=hypot(max(a.x-eye.x,0,eye.x-b.x),max(a.z-eye.z,0,eye.z-b.z))
      if(d>=range)continue
      const seen=d<1200||detail.inFrame(centre.x,-centre.z,centre.y,radius+250)
      near.push({section,d,rank:seen?d:d+range})
    }
    near.sort((a,b)=>a.rank-b.rank)
    const left=near.splice(slotCount)
    const distances=new Map(near.map(n=>[n.section,n.d]))
    for(const slot of slots)if(!distances.has(slot.section))slot.section=undefined
    // A distant section may borrow a sharp map until a nearer one wants it.
    const borrowed=(slot,tier,d)=>{
      const other=distances.get(slot.section)
      return slot.tier===tier&&(other>tiers[tier].within*1.3||(!tier&&other>d+60))
    }
    for(const {section,d} of near){
      const tier=tiers.findIndex(t=>d<t.within)
      const held=slots.find(s=>s.section===section)
      if(held&&held.tier<=tier)continue
      const free=slots.filter(s=>!s.section)
      const better=free.find(s=>s.tier===tier)??slots.find(s=>s.section&&borrowed(s,tier,d))??(held?undefined:free.find(s=>s.tier>tier)??free.at(-1))
      if(!better)continue
      if(held)held.section=undefined
      better.section=section
      better.sun=undefined
    }
    // Fade out before the first section left without a map.
    return min(range,...left.filter(n=>n.rank<range).map(n=>n.d))
  }

  // Returns true while maps are still waiting to be drawn.
  function update(renderer,detail,second,all){
    const sun=light.sunDir.value,eye=detail.position
    // The ground samples the atlas even at night or far from every town. An
    // unallocated depth texture would stop WebGL from drawing it at all.
    if(!allocated){
      renderer.setRenderTarget(atlas)
      renderer.setRenderTarget(null)
      allocated=true
    }
    sky.update(renderer,eye)
    skyline.update(renderer,eye,second)
    const strength=T.MathUtils.smoothstep(sun.y,.01,.05)
    uniforms.townGrid.value.w=strength
    if(!strength)return false
    const reach=assign(detail)
    const queue=[]
    for(const slot of slots){
      if(!slot.section)continue
      const stale=slot.sun?slot.sun.distanceTo(sun):Infinity
      if(stale>.0008)queue.push({slot,stale})
    }
    queue.sort((a,b)=>b.stale-a.stale)
    // The sun crosses this step in eleven seconds. Spread that work out, but
    // catch up at once with a new section or a change of the clock.
    const urgent=queue.filter(q=>q.stale>.02).length
    const batch=queue.slice(0,all?queue.length:urgent?min(urgent,6):2)
    for(const {slot} of batch){
      slot.sun??=new T.Vector3()
      draw(renderer,slot,slot.section)
    }
    if(batch.length)renderer.setRenderTarget(null)
    const drawn=slots.filter(s=>s.section&&s.sun)
    const x=Math.round(eye.x/512)*512,z=Math.round(eye.z/512)*512
    const stamp=[x,z,Math.round(sun.x*50),Math.round(sun.y*50),Math.round(sun.z*50),
      ...drawn.map(s=>s.index+':'+sections.indexOf(s.section))].join()
    if(stamp!==marked){
      markCells(grid.image.data,drawn.map(s=>({slot:s.index,box:s.section.box})),x,z,sun)
      grid.needsUpdate=true
      marked=stamp
    }
    uniforms.townGrid.value.set(x,z,reach,strength)
    return urgent>batch.length
  }
  return {uniforms,update,sections,slots,atlas,place,clear,grow}
}
