import test from 'node:test'
import assert from 'node:assert/strict'
import {nesso,nessoQuays,bridgeDeck} from '../src/towns/east.js'
import {makeCrowd} from '../src/towns/crowd.js'

const crowd=()=>makeCrowd(nesso.crowd,nesso.seed)
const close={x:0,y:40,z:-90},away={...close,z:-1150}
const outdoors=c=>c.people.filter(p=>p.mode!=='inside')

test('Nesso starts with children playing and some working adults ignoring the airship',()=>{
  const c=crowd()
  assert.equal(outdoors(c).length,17)
  assert.equal(outdoors(c).filter(p=>p.child).length,12)
  assert.equal(c.people.filter(p=>p.child).length,50)
  assert.ok(new Set(c.people.filter(p=>p.role==='fisherman').map(p=>p.coat)).size>1)
  c.advance(2,{...close,z:-600})
  const watching=outdoors(c).filter(p=>p.watching)
  assert.ok(watching.length>0&&watching.every(p=>p.child))
  assert.ok(outdoors(c).some(p=>!p.child&&!p.responsive))
})

test('a low pass draws a first wave through doorways, lingering brings the rest and leaving clears the quays',()=>{
  const c=crowd()
  c.advance(2,close)
  const first=outdoors(c)
  assert.ok(first.length>17&&first.length<50)
  assert.ok(first.some(p=>p.mode==='emerging'&&p.x===p.door))
  c.advance(9,close)
  const second=outdoors(c).length
  assert.ok(second>first.length&&second<70)
  c.advance(55,close)
  assert.equal(outdoors(c).length,70)
  assert.ok(c.people.filter(p=>p.child&&p.watching&&!p.walking).length>40)
  assert.ok(c.people.some(p=>!p.child&&!p.watching))
  c.advance(3,away)
  assert.ok(outdoors(c).length>50)
  c.advance(170,away)
  assert.equal(outdoors(c).length,17)
})

test('the children chase a passing ship along their bank and gather ahead of adults',()=>{
  const c=crowd()
  c.advance(55,{...close,x:-65,z:-15})
  const group=c.people.filter(p=>p.bank[0]<0&&p.child)
  const mean=()=>group.reduce((sum,p)=>sum+p.x,0)/group.length
  const before=mean()
  c.advance(25,{...close,x:40,z:-15})
  assert.ok(mean()>before+10)
  assert.ok(group.every(p=>p.lane<.5))
  assert.ok(c.people.filter(p=>!p.child&&p.watching).every(p=>p.row>.5))
})

test('Nesso lanes stay on the bridge and quay surfaces',()=>{
  const route=nesso.crowd.paths[0]
  for(let i=route.start*10;i<=route.end*10;i++){
    for(const lane of [0,1]){
      const {x,y,z}=route.point(i/10,lane)
      if(Math.abs(x)<12){
        assert.ok(Math.abs(z)<1.2&&y>=bridgeDeck(x))
      }else{
        assert.ok(nessoQuays.some(([centre,front,back,w,h])=>
          Math.abs(x-centre)<=w/2&&z>=front&&z<=back&&y===h+.38),[x,y,z].join())
      }
    }
  }
})

test('high overflight and poor conditions attract fewer people',()=>{
  const high=crowd(),quiet=crowd()
  high.advance(60,{...close,y:1000})
  quiet.advance(60,close,.25)
  assert.equal(outdoors(high).length,17)
  assert.ok(outdoors(quiet).length<25)
})

test('flight time drives the crowd off camera and binoculars reveal it',async()=>{
  const {Scene,PerspectiveCamera}=await import('three')
  const {addPeople}=await import('../src/towns/people.js')
  const {worldPoint}=await import('../src/towns/plans.js')
  const scene=new Scene(),camera=new PerspectiveCamera(57,1,1,49000)
  const draw=addPeople(scene)
  const state={...worldPoint(nesso,0,-100),alt:40,time:0}
  const air={darkness:0},detail={inFrame:()=>false}
  camera.position.set(nesso.east,10,1200-nesso.north)
  draw(state,air,detail,camera,1080)
  state.time=65
  draw(state,air,detail,camera,1080)
  assert.equal(scene.children.length,0)
  detail.inFrame=()=>true
  camera.zoom=8
  camera.updateProjectionMatrix()
  draw(state,air,detail,camera,1080)
  const root=scene.children[0]
  assert.equal(root.children.find(mesh=>mesh.geometry.type==='IcosahedronGeometry').count,70)
  for(const mesh of root.children){
    assert.ok(mesh.count<=mesh.instanceMatrix.count)
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  }
  camera.zoom=1
  camera.updateProjectionMatrix()
  draw(state,air,detail,camera,1080)
  assert.equal(root.visible,false)
})
