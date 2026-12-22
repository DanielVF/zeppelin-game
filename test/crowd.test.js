import test from 'node:test'
import assert from 'node:assert/strict'
import {nesso,nessoQuays,bridgeDeck} from '../src/towns/east.js'
import {makeCrowd} from '../src/towns/crowd.js'

const crowd=()=>makeCrowd(nesso.crowd,nesso.seed)
const close={x:0,y:40,z:-90},away={...close,z:-1150}
const waterfront=c=>c.people.filter(p=>p.entrance&&p.mode!=='inside')

test('Nesso starts with children playing and some working adults ignoring the airship',()=>{
  const c=crowd()
  assert.equal(waterfront(c).length,17)
  assert.equal(waterfront(c).filter(p=>p.child).length,12)
  assert.equal(c.people.filter(p=>p.child).length,65)
  assert.ok(new Set(c.people.filter(p=>p.role==='fisherman').map(p=>p.coat)).size>1)
  c.advance(2,{...close,z:-600})
  const watching=waterfront(c).filter(p=>p.watching)
  assert.ok(watching.length>0&&watching.every(p=>p.child))
  assert.ok(waterfront(c).some(p=>!p.child&&!p.responsive))
})

test('a low pass draws a first wave through doorways, lingering brings the rest and leaving clears the quays',()=>{
  const c=crowd()
  c.advance(2,close)
  const first=waterfront(c)
  assert.ok(first.length>17&&first.length<50)
  assert.ok(first.some(p=>p.mode==='emerging'&&p.x===p.door))
  c.advance(9,close)
  const second=waterfront(c).length
  assert.ok(second>first.length&&second<70)
  c.advance(55,close)
  assert.equal(waterfront(c).length,70)
  assert.ok(c.people.filter(p=>p.entrance&&p.child&&p.watching&&!p.walking).length>40)
  assert.ok(c.people.some(p=>!p.child&&!p.watching))
  c.advance(3,away)
  assert.ok(waterfront(c).length>50)
  c.advance(170,away)
  assert.equal(waterfront(c).length,17)
})

test('the children chase a passing ship along their bank and gather ahead of adults',()=>{
  const c=crowd()
  c.advance(55,{...close,x:-65,z:-15})
  const group=c.people.filter(p=>p.bank?.[0]<0&&p.child)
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
  assert.equal(waterfront(high).length,17)
  assert.ok(waterfront(quiet).length<25)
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
  for(let i=1;i<=325;i++){
    state.time=i/5
    draw(state,air,detail,camera,1080)
  }
  assert.equal(scene.children.length,0)
  detail.inFrame=()=>true
  camera.zoom=8
  camera.updateProjectionMatrix()
  draw(state,air,detail,camera,1080)
  const root=scene.getObjectByName('Nesso pedestrians')
  assert.equal(root.children.find(mesh=>mesh.geometry.type==='IcosahedronGeometry').count,91)
  for(const mesh of root.children){
    assert.ok(mesh.count<=mesh.instanceMatrix.count)
    assert.ok(mesh.instanceMatrix.array.every(Number.isFinite))
  }
  camera.zoom=1
  camera.updateProjectionMatrix()
  draw(state,air,detail,camera,1080)
  assert.equal(root.visible,false)
})

test('children span different ages and gather in irregularly spaced groups',()=>{
  const c=crowd()
  c.advance(70,close)
  const kids=waterfront(c).filter(p=>p.child)
  assert.ok(kids.some(p=>p.height<1)&&kids.some(p=>p.height>1.68))
  assert.ok(new Set(kids.map(p=>p.friends.length)).size>=3)
  const bank=kids.filter(p=>p.bank[0]<0).sort((a,b)=>a.x-b.x)
  const gaps=bank.slice(1).map((p,i)=>p.x-bank[i].x)
  assert.ok(gaps.some(d=>d>2)&&gaps.some(d=>d<.8))
})

test('walkers keep moving on both hillsides throughout a long visit',()=>{
  const c=crowd()
  c.advance(60,close)
  const walkers=c.people.filter(p=>!p.entrance)
  assert.equal(walkers.length,21)
  const start=walkers.map(p=>p.pace)
  c.advance(12,close)
  assert.ok(walkers.every((p,i)=>p.pace>start[i]&&p.mode==='stroll'))
  assert.equal(new Set(walkers.map(p=>p.route)).size,8)
  assert.ok(walkers.some(p=>p.x<-70)&&walkers.some(p=>p.x>90))
})

test('hillside street surfaces clear terrain and building terraces',async()=>{
  const {terrainHeight}=await import('../src/terrain.js')
  const {worldPoint}=await import('../src/towns/plans.js')
  for(const path of nesso.crowd.streets){
    for(let s=0;s<=path.end;s+=.25)for(const lane of [0,.5,1]){
      const {x,y,z}=path.point(s,lane)
      const {east,north}=worldPoint(nesso,x,z)
      assert.ok(y>=terrainHeight(east,north))
      assert.ok(!nesso.houses.some(h=>Math.abs(x-h.x)<h.width/2+.5&&
        z>h.z-h.depth/2-3&&z<h.z+h.depth/2+.5))
    }
  }
})

test('binoculars bring in one new crowd per frame, nearest first',async()=>{
  const {Scene,PerspectiveCamera}=await import('three')
  const {addPeople}=await import('../src/towns/people.js')
  const scene=new Scene(),camera=new PerspectiveCamera(57,1,1,49000)
  const draw=addPeople(scene)
  const state={east:nesso.east,north:nesso.north,alt:40,time:900}
  camera.position.set(state.east,40,-state.north)
  camera.zoom=20
  camera.updateProjectionMatrix()
  const frame=()=>draw(state,{darkness:0},{inFrame:()=>true},camera,1080)
  assert.equal(frame(),true)
  assert.deepEqual(scene.children.map(m=>m.name),['Nesso pedestrians'])
  frame()
  assert.equal(scene.children.length,2)
})
