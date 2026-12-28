import * as T from 'three'
import {surfaces} from './cabinShader.js'
import {nextSeed} from './math.js'

// The cabin is modelled from thousands of named parts. Gather them into a
// few draw calls: one mesh for shaped parts, one instanced mesh for each
// repeated shape, and one batch for everything that moves. The original
// parts stay behind on a layer of their own, where the pointer finds them.
export const pickLayer=1,castLayer=2,solidLayer=3

// The shape of the cabin alone, white where it blocks the view. Follow the
// position worked out in cabinShader.js.
const shape=(side,colorWrite)=>new T.ShaderMaterial({side,colorWrite,
 polygonOffset:!colorWrite,polygonOffsetFactor:1,polygonOffsetUnits:2,vertexShader:`
 #include <batching_pars_vertex>
 void main(){
   #include <batching_vertex>
   mat4 place=modelMatrix;
   #ifdef USE_INSTANCING
     place=modelMatrix*instanceMatrix;
   #endif
   #ifdef USE_BATCHING
     place=modelMatrix*batchingMatrix;
   #endif
   vec4 world=place*vec4(position,1.);
   gl_Position=projectionMatrix*viewMatrix*world;
 }`,fragmentShader:'void main(){gl_FragColor=vec4(1.);}'})
const shapes=[true,false].map(color=>new Map([T.FrontSide,T.DoubleSide].map(side=>[side,shape(side,color)])))
function drawShape(renderer,scene,eye,solids,set){
 const worn=solids.map(mesh=>mesh.material),{mask}=eye.layers
 solids.forEach((mesh,i)=>mesh.material=set.get(worn[i].side))
 eye.layers.set(solidLayer)
 try{renderer.render(scene,eye)}
 finally{
   eye.layers.mask=mask
   solids.forEach((mesh,i)=>mesh.material=worn[i])
 }
}
// Shading the cabin is costly. Lay down its depth first, set back by a hair,
// so that only the nearest surface at each pixel is shaded.
export function drawCabin(renderer,scene,eye,solids){
 renderer.autoClear=false
 renderer.clearDepth()
 drawShape(renderer,scene,eye,solids,shapes[1])
 renderer.render(scene,eye)
 renderer.autoClear=true
}
// Mark in white where the cabin hides the landscape.
export function drawCover(renderer,scene,eye,solids,target){
 const {autoClear}=renderer,before=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
 renderer.autoClear=true
 renderer.setClearColor(0,1)
 renderer.setRenderTarget(target)
 drawShape(renderer,scene,eye,solids,shapes[0])
 renderer.setClearColor(color,alpha)
 renderer.setRenderTarget(before)
 renderer.autoClear=autoClear
}
// An unseen box around something thin or small, to make it easier to click.
export function clickPad(w,h,d,x=0,y=0,z=0){
 const pad=new T.Mesh(new T.BoxGeometry(w,h,d))
 pad.position.set(x,y,z);pad.name='pad'
 return pad
}
let seed=5
// No two sheets left the rolling mill alike. Vary each part a little.
function vary({tint,finish}){
 seed=nextSeed(seed)
 const a=(seed>>>24)/255-.5,b=(seed>>>16&255)/255-.5,metal=tint[3]>120
 return {tint:tint.map((v,i)=>i<3&&metal?Math.max(0,Math.min(255,v*(1+.09*a))):v),
   finish:finish.map((v,i)=>i||!metal?v:Math.max(20,Math.min(255,v+34*b)))}
}

// Merge shaped parts, given as [geometry, matrix, look] in one shared frame.
function merge(parts,cells){
 let count=0,corners=0
 for(const [g] of parts){
   count+=g.attributes.position.count
   corners+=g.index?.count??g.attributes.position.count
 }
 const position=new Float32Array(count*3),normal=new Int16Array(count*4),tints=new Uint8Array(count*4),finishes=new Uint8Array(count*4)
 const seam=cells&&new Float32Array(count*4),index=new (count>65535?Uint32Array:Uint16Array)(corners)
 let at=0,next=0
 for(const [g,{elements:e},look] of parts){
   const p=g.attributes.position,n=g.attributes.normal,s=g.attributes.seam,size=p.count
   const flip=e[0]*(e[5]*e[10]-e[6]*e[9])-e[4]*(e[1]*e[10]-e[2]*e[9])+e[8]*(e[1]*e[6]-e[2]*e[5])<0
   // Undo stretching twice over, so normals stay square to the surface.
   const sx=1/(e[0]**2+e[1]**2+e[2]**2),sy=1/(e[4]**2+e[5]**2+e[6]**2),sz=1/(e[8]**2+e[9]**2+e[10]**2)
   const {tint,finish}=vary(look)
   for(let i=0;i<size;i++){
     const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=at+i
     position[k*3]=e[0]*x+e[4]*y+e[8]*z+e[12]
     position[k*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13]
     position[k*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14]
     const u=n.getX(i)*sx,v=n.getY(i)*sy,w=n.getZ(i)*sz
     const a=e[0]*u+e[4]*v+e[8]*w,b=e[1]*u+e[5]*v+e[9]*w,c=e[2]*u+e[6]*v+e[10]*w,f=32767/(Math.sqrt(a*a+b*b+c*c)||1)
     normal[k*4]=a*f;normal[k*4+1]=b*f;normal[k*4+2]=c*f
     tints.set(tint,k*4);finishes.set(finish,k*4)
     if(seam)for(let j=0;j<4;j++)seam[k*4+j]=s?s.getComponent(i,j):j<2?1:2
   }
   const list=g.index
   for(let i=0,c=list?.count??size;i<c;i+=3)for(let j=0;j<3;j++){
     const k=flip&&j?3-j:j
     index[next++]=at+(list?list.getX(i+k):i+k)
   }
   at+=size
 }
 const geometry=new T.BufferGeometry()
 geometry.setIndex(new T.BufferAttribute(index,1))
 geometry.setAttribute('position',new T.BufferAttribute(position,3))
 geometry.setAttribute('normal',new T.BufferAttribute(normal,4,true))
 geometry.setAttribute('tint',new T.BufferAttribute(tints,4,true))
 geometry.setAttribute('finish',new T.BufferAttribute(finishes,4,true))
 if(seam)geometry.setAttribute('seam',new T.BufferAttribute(seam,4))
 return geometry
}

function repeat(shape,parts){
 const geometry=new T.BufferGeometry(),count=parts.length
 geometry.setIndex(shape.index)
 for(const name of ['position','normal'])geometry.setAttribute(name,shape.attributes[name])
 const tints=new Uint8Array(count*4),finishes=new Uint8Array(count*4)
 const mesh=new T.InstancedMesh(geometry,surfaces.solid,count)
 parts.forEach(([,matrix,look],i)=>{
   const {tint,finish}=vary(look)
   mesh.setMatrixAt(i,matrix);tints.set(tint,i*4);finishes.set(finish,i*4)
 })
 geometry.setAttribute('tint',new T.InstancedBufferAttribute(tints,4,true))
 geometry.setAttribute('finish',new T.InstancedBufferAttribute(finishes,4,true))
 return mesh
}

// `frames` hold parts that are shown or moved together, and `movers` turn or
// slide by themselves, given as [object, whether its shadow matters]. Parts
// under a target remain for the pointer to find.
export function gather(scene,{frames=[],movers=[],targets=[]}){
 scene.updateMatrixWorld(true)
 const matrix=new T.Matrix4(),moving=new Map(movers),kept=new Set(targets),spent=[]
 const homes=new Map([scene,...frames,...moving.keys()].map(o=>[o,new Map()]))
 const into=new Map([...homes.keys()].map(o=>[o,o.matrixWorld.clone().invert()]))
 const visit=(o,home,pickable)=>{
   if(homes.has(o))home=o
   pickable||=kept.has(o)
   for(const child of o.children)visit(child,home,pickable)
   if(!o.isMesh)return
   if(o.name==='pad'){
     o.layers.set(pickLayer)
     return
   }
   const {look}=o.material
   if(!look){
     if(pickable)o.layers.enable(pickLayer)
     return
   }
   const local=into.get(home).clone().multiply(o.matrixWorld),lists=homes.get(home)
   const put=(kind,part)=>lists.has(kind)?lists.get(kind).push(part):lists.set(kind,[part])
   if(o.isInstancedMesh)for(let i=0;i<o.count;i++){
     o.getMatrixAt(i,matrix)
     put(moving.has(home)||look.draw!=='solid'?look.draw:o.geometry,[o.geometry,local.clone().multiply(matrix),look])
   }else put(look.draw,[o.geometry,local,look])
   if(pickable||moving.has(o))o.layers.set(pickLayer)
   else spent.push(o)
   if(!moving.has(o))o.matrixAutoUpdate=false
 }
 visit(scene,scene,false)
 const solids=[],opaque=[]
 for(const [home,lists] of homes){
   if(moving.has(home)){
     // Glass has a shader of its own, so it rides along as a separate mesh.
     const glass=lists.get('glass'),parts=[...lists].flatMap(([kind,list])=>kind==='glass'?[]:list)
     if(parts.length)solids.push([home,merge(parts)])
     if(glass){
       const pane=new T.Mesh(merge(glass),surfaces.glass)
       pane.name='drawn';pane.frustumCulled=false
       home.add(pane)
     }
     continue
   }
   for(const [kind,parts] of lists){
     const mesh=kind.isBufferGeometry?repeat(kind,parts):new T.Mesh(merge(parts,kind==='cloth'),surfaces[kind])
     mesh.name='drawn'
     mesh.frustumCulled=false
     // Draw the big plain surfaces last, where most of them are hidden.
     mesh.renderOrder=kind==='floor'||kind==='cloth'?1:0
     // Rivets are too small to leave a shadow. Sunlight already has to pass
     // the window band, so cloth and floor would only shade themselves.
     if(!['glass','cloth','floor'].includes(kind)&&!kind.userData?.tiny)mesh.layers.enable(castLayer)
     if(kind!=='glass'){mesh.layers.enable(solidLayer);opaque.push(mesh)}
     home.add(mesh)
   }
 }
 for(const mesh of spent)mesh.removeFromParent()
 if(!solids.length)return {opaque,follow:()=>false}
 const vertices=solids.reduce((n,[,g])=>n+g.attributes.position.count,0),corners=solids.reduce((n,[,g])=>n+g.index.count,0)
 const batch=new T.BatchedMesh(solids.length,vertices,corners,surfaces.solid)
 batch.name='moving'
 batch.frustumCulled=batch.perObjectFrustumCulled=batch.sortObjects=false
 batch.layers.enable(castLayer);batch.layers.enable(solidLayer)
 opaque.push(batch)
 const places=solids.map(([home,geometry])=>{
   const id=batch.addInstance(batch.addGeometry(geometry))
   return {home,id,casts:moving.get(home),last:new T.Matrix4().makeScale(0,0,0),shadow:new T.Matrix4().makeScale(0,0,0)}
 })
 scene.add(batch)
 // Bring the batch up to date. Returns whether anything moved far enough
 // to leave a different shadow.
 return {opaque,follow(){
   let moved=false
   for(const {home,id,casts,last,shadow} of places){
     const now=home.matrixWorld
     if(now.equals(last))continue
     batch.setMatrixAt(id,now)
     last.copy(now)
     if(!casts||now.elements.every((v,i)=>Math.abs(v-shadow.elements[i])<.003))continue
     shadow.copy(now)
     moved=true
   }
   return moved
 }}
}
