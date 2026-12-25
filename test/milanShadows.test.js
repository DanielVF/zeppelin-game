import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createTownShadows} from '../src/townShadows.js'
import {createCityShadows,reaches,shadowFocus,aimMap} from '../src/milan/shadows.js'
import {atlasSize,slotCount,citySlots} from '../src/townShade.js'
import {Mesher} from '../src/milan/mesher.js'
import {planting,crowns} from '../src/milan/fabric.js'

const material=new T.MeshBasicMaterial(),ground=-75
const area={west:-5000,east:0,south:-56000,north:-50500}
function block(x,z,size=20,high=20){
  const group=new T.Group(),near=new T.Group(),m=new Mesher()
  group.add(near)
  m.box('#ffffff',0,high/2,0,size,high,size)
  group.add(m.build(material))
  m.box('#ffffff',0,1,0,1,2,1)
  near.add(m.build(material))
  planting([[0,0,3,11,0,0],[9,0,3,11,0,0]],{material,shapes:crowns()},{local:(e,n)=>[e,-n],y:()=>0,group,near})
  group.position.set(x,ground,z)
  group.updateMatrixWorld(true)
  return {group,near}
}
// Stand in for the renderer and record which casters each map would draw.
function rig(blocks=[[-2000,53400]]){
  const sunDir={value:new T.Vector3(.5,.7,.5).normalize()},light={sunDir,winter:{value:0}}
  const towns=createTownShadows(light,[])
  const city=createCityShadows(light,towns,area,ground)
  towns.grow()
  const tiles=blocks.map(b=>block(...b))
  for(const {group,near} of tiles)city.add(group,near)
  let target,drawn
  const renderer={setRenderTarget(t){target=t},render(scene){
    assert.equal(target,towns.atlas)
    const {x,y}=towns.atlas.viewport
    drawn.push({level:city.maps.findIndex(m=>m.x===x&&m.y===y),
      casters:scene.children.flatMap(g=>g.children).filter(c=>c.visible)
        .map(({isInstancedMesh,count,geometry})=>({trees:isInstancedMesh,count,size:geometry.attributes.position.count}))})
  }}
  const camera=new T.PerspectiveCamera(49,1.5,1,49000)
  return {sunDir,towns,city,tiles,camera,frame(x,z,{up=100,all=false,shown=true}={}){
    drawn=[]
    camera.position.set(x,ground+up,z)
    camera.updateMatrixWorld()
    const pending=city.update(renderer,camera,all,shown)
    return {drawn,pending,levels:drawn.map(d=>d.level)}
  }}
}

test('the city takes the second half of a larger atlas',()=>{
  const {towns,city}=rig()
  assert.deepEqual([towns.atlas.width,towns.atlas.height],[atlasSize,2*atlasSize])
  assert.equal(city.maps.length,citySlots)
  assert.equal(new Set(city.maps.map(m=>m.x+','+m.y)).size,citySlots)
  for(const m of city.maps)assert.ok(m.index>=slotCount&&m.y>=atlasSize&&m.y+2048<=2*atlasSize&&m.x+2048<=atlasSize)
})

test('the maps widen with height, in steps that hold through small climbs',()=>{
  for(const h of [2,60,150,400,900,5000]){
    const [a,b,c]=reaches(h)
    assert.ok(a>=120&&a<b&&b<c&&c<=3300,String([h,a,b,c]))
  }
  let last=reaches(100)[0],changes=0
  for(let i=0;i<200;i++){
    const [next]=reaches(155+8*Math.sin(i),last)
    changes+=next!==last
    last=next
  }
  assert.ok(changes<=1)
})

test('a long lens moves the fine maps to its subject',()=>{
  const camera=new T.PerspectiveCamera(49,1.5,1,49000)
  camera.position.set(0,ground+300,0)
  camera.lookAt(0,ground,-2000)
  camera.updateMatrixWorld()
  assert.deepEqual(shadowFocus(camera,ground).z,0)
  camera.zoom=5
  camera.updateProjectionMatrix()
  const {x,z,distance}=shadowFocus(camera,ground)
  assert.ok(Math.abs(x)<1&&Math.abs(z+2000)<1&&distance<500)
})

test('a shaded point lies behind its caster in every map, high sun or low',()=>{
  for(const sun of [[.5,.7,.5],[.9,.06,-.4],[0,1,0]]){
    const {towns,city,sunDir,frame}=rig()
    sunDir.value.set(...sun).normalize()
    frame(-2000,53400,{all:true})
    const roof=new T.Vector3(-1990,ground+20,53390),foot=roof.clone().addScaledVector(sunDir.value,-20/sunDir.value.y)
    let used=0
    for(const {index,level} of city.maps){
      const at=p=>new T.Vector4(p.x,p.y,p.z,1).applyMatrix4(towns.uniforms.townSlots.value[index])
      const a=at(roof),b=at(foot),r=towns.uniforms.townRects.value[index]
      if(b.x<r.x||b.x>r.z||b.y<r.y||b.y>r.w)continue
      used++
      assert.ok(Math.hypot(a.x-b.x,a.y-b.y)<1e-6)
      assert.ok(b.z>a.z&&a.z>0&&b.z<1,`map ${level}: ${a.z} ${b.z}`)
    }
    assert.ok(used>=3)
  }
})

test('the last map reaches every corner of the city whatever the sun',()=>{
  const {towns,city,sunDir,frame}=rig()
  for(let a=0;a<6;a+=.5)for(const up of [.05,.4,2]){
    sunDir.value.set(Math.cos(a),up,Math.sin(a)).normalize()
    // From far outside, only this one is drawn.
    assert.deepEqual(frame(-2000,40000,{up:800,all:true}).levels,[citySlots-1])
    const {index}=city.maps.at(-1),r=towns.uniforms.townRects.value[index]
    for(const x of [area.west,area.east])for(const n of [area.south,area.north])for(const y of [ground-5,ground+40]){
      const q=new T.Vector4(x,y,-n,1).applyMatrix4(towns.uniforms.townSlots.value[index])
      // Clear of the rim, where the shader fades the map out.
      const rim=Math.min(q.x-r.x,r.z-q.x)/(r.z-r.x),end=Math.min(q.y-r.y,r.w-q.y)/(r.w-r.y)
      assert.ok(rim>.01&&end>.01&&q.z>0&&q.z<1,[x,n,a,up,rim,end,q.z].join())
    }
  }
})

test('small moves shift a map by whole texels',()=>{
  const camera=new T.OrthographicCamera(),sun=new T.Vector3(.5,.6,.3).normalize()
  const place=x=>{
    aimMap(camera,sun,x,ground,53000,120)
    const p=new T.Vector3(-2000,ground,53000).project(camera)
    return [p.x*1024,p.y*1024]
  }
  const start=place(-2000)
  for(const x of [-1999.97,-1993.21,-1980.5])place(x).forEach((v,k)=>{
    const d=v-start[k]
    assert.ok(Math.abs(d-Math.round(d))<1e-3,String(d))
  })
})

test('maps are spread over frames, then kept until something moves',()=>{
  const {sunDir,frame}=rig()
  const seen=[]
  for(let i=0;i<citySlots;i++){
    const {levels,pending}=frame(-2000,53400)
    assert.equal(levels.length,1)
    assert.equal(pending,i<citySlots-1)
    seen.push(...levels)
  }
  assert.deepEqual(seen,[0,1,2,3])
  for(let i=1;i<10;i++)assert.equal(frame(-2000+i,53400).drawn.length,0)
  assert.deepEqual(frame(-1980,53400).levels,[0],'only the finest has been left behind')
  // Eleven seconds of sun matter to the finest map and not to the coarsest.
  sunDir.value.applyAxisAngle(new T.Vector3(0,1,0),.002)
  const levels=[]
  for(let i=0;i<5;i++)levels.push(...frame(-1980,53400).levels)
  assert.ok(levels.includes(0)&&!levels.includes(3))
})

test('arriving tiles are gathered before the maps are drawn again',()=>{
  const {city,frame}=rig()
  frame(-2000,53400,{all:true})
  const {group,near}=block(-1900,53400)
  city.add(group,near)
  let wait=0
  for(;;wait++){
    const {drawn,pending}=frame(-2000,53400)
    assert.ok(pending||drawn.length)
    if(drawn.length)break
  }
  assert.ok(wait>5&&wait<30)
  let settled=0
  while(frame(-2000,53400).pending)settled++
  assert.ok(settled<200)
  // One at the far end of the city concerns the last map alone.
  const far=block(-4800,55800)
  city.add(far.group,far.near)
  assert.deepEqual(frame(-2000,53400,{all:true}).levels,[citySlots-1])
  city.remove(far.group)
  frame(-2000,53400,{all:true})
  assert.equal(frame(-2000,53400).pending,false)
  city.remove(group)
  assert.equal(city.scene.children.length,1)
  assert.equal(frame(-2000,53400,{all:true}).levels.length,citySlots)
})

test('railings only reach the finest map, and trees are drawn once with simpler crowns farther out',()=>{
  const {frame}=rig()
  const {drawn}=frame(-2000,53400,{all:true})
  drawn.sort((a,b)=>a.level-b.level)
  assert.deepEqual(drawn.map(d=>d.casters.length),[3,2,2,2])
  const [first,,,last]=drawn.map(d=>d.casters.find(c=>c.trees))
  assert.ok(first.size>last.size)
  assert.equal(first.count,2)
})

test('night and hidden scenery switch the city shade off without any work',()=>{
  const {towns,sunDir,frame}=rig(),shade=towns.uniforms.cityShade
  frame(-2000,53400,{all:true})
  assert.equal(shade.value,1)
  assert.equal(frame(-1000,53400,{shown:false}).drawn.length,0)
  assert.equal(shade.value,0)
  sunDir.value.set(.9,-.1,.4).normalize()
  const {drawn,pending}=frame(-1000,53400)
  assert.ok(!drawn.length&&!pending&&!shade.value)
})
