import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {townSections,markCells,atlasSlots,createTownShadows,sectionSize} from '../src/townShadows.js'
import {atlasSize,cells,cellSize,slotCount} from '../src/townShade.js'

function town(boxes,x=0,z=0){
  const group=new T.Group()
  group.position.set(x,0,z)
  for(const [px,pz,w,d,h=20] of boxes){
    group.add(new T.Mesh(new T.BoxGeometry(w,h,d).translate(px,h/2,pz)))
  }
  group.updateMatrixWorld(true)
  return group.children
}
const row=n=>Array.from({length:n},(_,i)=>[i*40,0,20,20])
const at=(data,x,z,east=0,south=0)=>{
  const k=2*(Math.floor((z-south)/cellSize+cells/2)*cells+Math.floor((x-east)/cellSize+cells/2))
  return [data[k],data[k+1]]
}

test('a small town is one section and a large one is split into parts that size',()=>{
  assert.equal(townSections(town(row(8))).length,1)
  const parts=townSections(town(row(30),5000,-3000))
  assert.ok(parts.length>=3&&parts.length<=4)
  for(const {min,max} of parts)assert.ok(max.x-min.x<=sectionSize)
  const all=parts.reduce((a,b)=>a.union(b),new T.Box3())
  assert.ok(Math.abs(all.min.x-4990)<.01&&Math.abs(all.max.x-6170)<.01)
})

test('atlas slots never overlap or leave the atlas',()=>{
  const slots=atlasSlots()
  assert.equal(slots.length,slotCount)
  for(const [i,a] of slots.entries()){
    assert.ok(a.x+a.size<=atlasSize&&a.y+a.size<=atlasSize)
    for(const b of slots.slice(i+1))assert.ok(a.x+a.size<=b.x||b.x+b.size<=a.x||a.y+a.size<=b.y||b.y+b.size<=a.y)
  }
})

test('cells name the sections that can shade them',()=>{
  const data=new Uint8Array(cells*cells*2)
  const box=(x,z)=>new T.Box3(new T.Vector3(x-100,0,z-100),new T.Vector3(x+100,40,z+100))
  // A low sun in the east (+x) throws shadows west.
  const sun=new T.Vector3(1,.15,0).normalize()
  markCells(data,[{slot:3,box:box(0,0)},{slot:7,box:box(260,0)}],0,0,sun)
  assert.equal(at(data,0,0)[0],4)
  assert.equal(at(data,260,0)[0],8)
  assert.ok(at(data,60,0).includes(8),'the eastern section reaches its neighbour')
  assert.deepEqual(at(data,-250,0)[0],4)
  assert.deepEqual(at(data,620,0),[0,0],'nothing is shaded on the sunny side')
  assert.deepEqual(at(data,-3000,0),[0,0])
})

// Stand in for the renderer and record what would be drawn.
function rig(meshes){
  const sunDir={value:new T.Vector3(.5,.7,.5).normalize()}
  const shadows=createTownShadows({sunDir},meshes)
  let draws=0,target
  const renderer={setRenderTarget(t){target=t},render(){if(target===shadows.atlas)draws++}}
  const view=(x,z,zoom=1)=>({zoom,position:new T.Vector3(x,200,z),inFrame:()=>true})
  return {shadows,sunDir,frame(x,z,all=false,zoom){
    draws=0
    const pending=shadows.update(renderer,view(x,z,zoom),0,all)
    return {draws,pending}
  }}
}

test('maps are kept while flying and drawn again as the sun moves',()=>{
  const {sunDir,frame}=rig([...town(row(8)),...town(row(8),900,900)])
  assert.equal(frame(0,-1000).draws,2)
  for(let i=1;i<20;i++)assert.equal(frame(i,-1000+i*2).draws,0)
  sunDir.value.applyAxisAngle(new T.Vector3(0,1,0),.002)
  assert.equal(frame(20,-960).draws,2)
  assert.equal(frame(20,-960).draws,0)
  sunDir.value.set(.9,-.1,.4).normalize()
  const {draws,pending}=frame(20,-960)
  assert.ok(!draws&&!pending,'no work at night')
})

test('the sharpest map follows the visitor from section to section',()=>{
  const {shadows,frame}=rig([...town(row(4)),...town(row(4),400)])
  const sharpest=()=>shadows.sections.indexOf(shadows.slots[0].section)
  frame(50,0)
  assert.equal(sharpest(),0)
  // Hovering between the two must not redraw them on every step.
  frame(265,0)
  assert.equal(frame(275,0).draws+frame(265,0).draws,0)
  assert.equal(frame(450,0).draws,2)
  assert.equal(sharpest(),1)
})

test('distant towns that fill the small maps are not drawn again every frame',()=>{
  // Twenty towns beyond the range of the middle tier, for sixteen small maps.
  const {frame}=rig(Array.from({length:20},(_,i)=>town(row(4),3000+i%4*300,Math.floor(i/4)*300-600)).flat())
  frame(0,0,true)
  for(let i=0;i<4;i++)assert.equal(frame(i,0,true).draws,0)
})

test('a crowded view spreads out its first draw and fades before the omitted sections',()=>{
  const {shadows,frame}=rig(Array.from({length:40},(_,i)=>town(row(4),i%8*300,Math.floor(i/8)*300)).flat())
  let total=0,frames=0,step
  do{step=frame(0,0);total+=step.draws;frames++;assert.ok(step.draws<=6)}while(step.pending)
  assert.equal(total,slotCount)
  assert.equal(frames,Math.ceil(slotCount/6))
  const drawn=shadows.slots.filter(s=>s.section).map(s=>s.section)
  const omitted=shadows.sections.filter(s=>!drawn.includes(s))
  const reach=shadows.uniforms.townGrid.value.z
  for(const {box} of omitted)assert.ok(Math.hypot(Math.max(0,box.min.x),Math.max(0,box.min.z))>=reach-1e-6)
})

test('a point in the shade lies behind its caster in the atlas',()=>{
  const {shadows,sunDir,frame}=rig(town([[0,0,20,20,40]],46000,-52000))
  frame(46000,-52000)
  const slot=shadows.slots.find(s=>s.section),{value}=shadows.uniforms.townSlots
  const project=p=>{const q=new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(value[slot.index]);return q}
  const roof=new T.Vector3(46000,40,-52000)
  const ground=roof.clone().addScaledVector(sunDir.value,-40/sunDir.value.y)
  const a=project(roof),b=project(ground),rect=shadows.uniforms.townRects.value[slot.index]
  assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-6)
  assert.ok(b.z>a.z&&a.z>0)
  assert.ok(a.x>rect.x&&a.x<rect.z&&a.y>rect.y&&a.y<rect.w)
})

test('the atlas exists before the ground is drawn, even at night with no town near',()=>{
  const {shadows,sunDir}=rig(town(row(4)))
  sunDir.value.set(.9,-.1,.4).normalize()
  const targets=[],renderer={setRenderTarget(t){targets.push(t)},render(){}}
  const view={zoom:1,position:new T.Vector3(0,200,60000),inFrame:()=>true}
  shadows.update(renderer,view,0)
  assert.ok(targets.includes(shadows.atlas))
  targets.length=0
  shadows.grow()
  shadows.update(renderer,view,0)
  assert.ok(targets.includes(shadows.atlas),'and again once it has grown')
})
