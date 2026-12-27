import {Box3,Scene,Vector3} from 'three'
import {townSkylight} from '../src/towns/skylight.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {TownAssembly} from '../src/towns/surfaces.js'
import {plans} from '../src/towns/plans.js'
import {buildTown} from '../src/towns/build.js'
import {tileRoof} from '../src/towns/roofs.js'

test('catalogue cropping keeps the plaster datum at the threshold',()=>{
  const b=new TownAssembly()
  b.wall('#eee',40,2,0,9,4,9,0)
  const start=b.p.length,base=14
  b.wall('#fed',0,base+3,0,10,24,12,base)
  const {finish}=b.mesh().geometry.attributes
  const clipped=b.finishAttribute(start,base)
  assert.equal(clipped.count,finish.count-start/3)
  let buried=0
  for(let i=0;i<clipped.count;i++){
    if(clipped.getZ(i)!==1)continue
    const j=i+start/3
    if(b.p[j*3+1]<base){
      buried++
      assert.ok(finish.getY(j)<0)
      assert.equal(clipped.getY(i),0)
      assert.equal(clipped.getW(i),15*16)
    }else assert.equal(clipped.getY(i),finish.getY(j))
  }
  assert.ok(buried>0)
})

test('hipped and gabled roofs keep the same tile scale across pitches and axes',()=>{
  for(const [w,d] of [[12,19],[19,12],[12,12]])for(const gable of [null,'#efa']){
    const b=new TownAssembly()
    tileRoof(b,17000,7,-35000,w,d,3,'#975',gable)
    const {finish,position}=b.mesh().geometry.attributes
    let slopes=0
    for(let i=0;i<finish.count;i+=3){
      if(finish.getZ(i)!==2)continue
      slopes++
      for(let j=i;j<i+3;j++){
        assert.ok(Math.abs(finish.getX(j))<6*256)
        if(position.getY(j)===7)assert.equal(finish.getY(j),0)
        else assert.ok(finish.getY(j)>3/4.8*256)
      }
    }
    assert.equal(slopes,gable?4:6)
  }
})

test('a room and its distant light use the same threshold on every pane vertex',()=>{
  const b=new TownAssembly()
  for(let i=0;i<3;i++){
    const start=b.p.length
    b.face('#376',[i,0,2],[i+1,0,2],[i+1,2,2],[i,2,2])
    const shut=i===2
    const threshold=b.opening(start,false,shut)
    assert.equal(threshold===0,shut)
    const attr=b.finishAttribute(start)
    for(let j=0;j<6;j++)assert.equal(attr.getW(j)/4096,threshold)
    for(let j=0;j<6;j++)assert.equal(b.finishAttribute().getW(start/3+j),attr.getW(j))
  }
})

test('skylight is fixed to the ground as the camera moves between neighbourhoods',()=>{
  const near=new Box3(new Vector3(-10,0,-10),new Vector3(10,12,10))
  const casters=new Scene()
  const sky=townSkylight(casters,[{box:near}])
  let draws=0
  const renderer={setRenderTarget(){},render(scene,camera){
    assert.equal(scene,casters)
    camera.updateMatrixWorld()
    const centre=sky.uniforms.roofGrid.value
    const point=new Vector3(18,12,24).project(camera)
    assert.ok(Math.abs(point.x-(18-centre.x)/camera.right)<1e-6)
    assert.ok(Math.abs(point.y+(24-centre.y)/camera.top)<1e-6)
    assert.ok(point.z<new Vector3(18,0,24).project(camera).z)
    draws++
  }}
  for(const x of [0,3,65,90])sky.update(renderer,{x,z:0})
  assert.equal(draws,1)
  sky.update(renderer,{x:220,z:0})
  assert.equal(draws,2)
  sky.update(renderer,{x:2300,z:0})
  assert.equal(draws,2)
  assert.equal(sky.uniforms.roofGrid.value.z,0)
  sky.update(renderer,{x:0,z:0})
  assert.equal(draws,3)
  assert.equal(sky.uniforms.roofGrid.value.z,1)
})

test('the Varenna waterfront lights each open window and all three globes per lamp',()=>{
  const town=buildTown(plans.get('Varenna'))
  const blocks=town.getObjectByName('Town blocks')
  const panes=blocks.geometry.attributes.finish
  const rooms=[]
  for(let i=0;i<panes.count;i++){
    if(panes.getZ(i)===4){
      rooms.push(-panes.getW(i)/4096)
      i+=5
    }
  }
  assert.ok(rooms.length>0)
  assert.deepEqual(blocks.userData.lights.filter((v,i)=>i%4===3),rooms)

  const quay=town.getObjectByName('Waterfront')
  const {position,finish}=quay.geometry.attributes
  const bulbs=[]
  for(let i=0;i<finish.count;i++){
    if(finish.getZ(i)!==0||finish.getW(i)!==32)continue
    bulbs.push(new Vector3().fromBufferAttribute(position,i))
  }
  const lamps=quay.userData.lights
  assert.ok(lamps.length>0)
  for(let i=0;i<lamps.length;i+=4){
    assert.equal(lamps[i+3],1)
    for(const side of [-1,0,1]){
      const centre=new Vector3().fromArray(lamps,i)
      centre.x+=side*1.8
      centre.y-=Math.abs(side)
      assert.ok(bulbs.some(p=>p.distanceTo(centre)<.65))
    }
  }
})
