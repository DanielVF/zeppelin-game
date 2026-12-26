import test from 'node:test'
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import {Mesh,MeshBasicMaterial,Vector3,InstancedMesh} from 'three'
import {Mesher,pack,lattice} from '../src/milan/mesher.js'
import {crowns} from '../src/milan/fabric.js'
import {createStream,tileDistance,loadRange,dropRange,tileIndex} from '../src/milan/stream.js'
import {buildTile} from '../src/milan/tile.js'

const material=new MeshBasicMaterial(),wait=()=>new Promise(r=>setImmediate(r))
test('packed vertices return within a centimetre and keep facade data and bounds',()=>{
  const p=[],c=[],w=[]
  for(let i=0;i<600;i++){
    p.push(Math.sin(i)*270+31.7,Math.cos(i*3)*60+20,Math.sin(i*7)*265-4.1)
    c.push(i/600,.5,1)
    w.push(i%120,i%3?-1.4:31.337,30.52,i%2?-11:20)
  }
  const m=new Mesher()
  m.p=p.slice();m.c=c.slice();m.w=w.slice()
  const mesh=m.build(material),a=mesh.geometry.attributes,v=new Vector3()
  const sphere=mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrix)
  for(let i=0;i<600;i++){
    v.fromBufferAttribute(a.position,i).applyMatrix4(mesh.matrix)
    assert.ok(Math.abs(v.x-p[i*3])<.008&&Math.abs(v.y-p[i*3+1])<.002&&Math.abs(v.z-p[i*3+2])<.008)
    assert.ok(sphere.distanceToPoint(v)<=0)
    assert.equal(a.wall.getX(i)/32,w[i*4])
    assert.ok(Math.abs(a.wall.getY(i)/100-w[i*4+1])<=.005)
    assert.equal(a.wall.getW(i),w[i*4+3])
  }
  assert.ok(sphere.radius<400)
  assert.equal(Object.values(a).reduce((n,x)=>n+x.array.byteLength,0)/600,20)
})
test('tiles that share a border place its corners on the same lattice',()=>{
  const world=(offset,p)=>{
    const local=p.map((v,i)=>i%3?v:v-offset),{position,middle,step}=pack(local,p.map(()=>1),[])
    return i=>position[i*4]*step[0]+middle[0]+offset
  }
  // Both tiles are 500 m wide and meet at east 500.
  const west=world(250,[500,3.21,77.013,0,0,0]),east=world(750,[500,3.21,77.013,1000,0,0])
  assert.equal(west(0),500)
  assert.equal(east(0),500)
  const {step,middle}=lattice(-250,250,1/256)
  assert.ok(Number.isInteger(middle/step))
})
test('tiles load nearest first, build within the frame limit and unload with hysteresis',async()=>{
  const tiles=tileIndex({'./a_4_0.json':'','./a_0_0.json':'','./b_2_0.json':'','./b_60_-3.json':''}),log=[]
  assert.deepEqual(tiles[3],{key:'b_60_-3',at:[60,-3],url:''})
  const stream=createStream({tiles,fetch:async t=>t.key.slice(2),build:(at,data)=>{
    log.push('+'+data)
    return {dispose:()=>log.push('-'+data)}
  }})
  assert.equal(tileDistance([0,0],500,250,250),0)
  assert.equal(tileDistance([2,0],500,0,250),1000)
  stream.update(0,250)
  assert.equal(stream.pending,3)
  await wait()
  for(let i=1;i<=3;i++){
    stream.update(0,250)
    assert.equal(log.length,i)
  }
  assert.deepEqual(log,['+0_0','+2_0','+4_0'])
  assert.equal(stream.pending,0)
  // Between the two ranges nothing changes in either direction.
  stream.update(2000-(loadRange+dropRange)/2-200,250)
  assert.equal(log.length,3)
  stream.update(-dropRange-100,250)
  assert.deepEqual(log.slice(3).sort(),['-0_0','-2_0','-4_0'])
  stream.update(-(loadRange+dropRange)/2,250)
  assert.equal(stream.pending,0)
  // A file that arrives after the viewer has gone is not kept.
  stream.update(0,250)
  stream.update(-50000,250)
  await wait()
  assert.ok(stream.slots.every(s=>s.state==='idle'&&!s.data))
})
test('a tile in progress resumes over several updates and is dropped cleanly',async()=>{
  let steps=0
  const done=[],stream=createStream({tiles:[{key:'0_0',at:[0,0]}],fetch:async()=>1,ready:s=>done.push(s.key),
    build:function*(){while(steps<5){steps++;yield}return {dispose(){done.push('gone')}}}})
  stream.update(0,0)
  await wait()
  stream.update(0,0,1,-1)
  assert.equal(stream.waiting,1)
  assert.equal(steps,0)
  stream.update(-99999,0)
  assert.equal(stream.slots[0].job,undefined)
  assert.deepEqual(done,[])
  stream.update(0,0)
  await wait()
  stream.update(0,0)
  assert.equal(steps,5)
  assert.deepEqual(done,['0_0'])
  stream.update(-99999,0)
  assert.deepEqual(done,['0_0','gone'])
})
test('a tile with every kind of feature builds, and disposing releases all it owns',()=>{
  const e=-2740,n=-54220,q=p=>p.map(v=>Math.round(v*10))
  const roof=[q([e,n,0,e+10,n,0,e+10,n+10,0,e,n+10,0])]
  const data={
    buildings:[{id:'x',s:'house',e:15,sill:0,c:3,col:'#ffffff',walls:[{p:roof[0],t:[0,0,1,2]}],roof:[roof]}],
    surfaces:[{k:'street',r:[q([e,n,e+40,n,e+40,n+40])]},{k:'water',canal:1,r:[q([e,n,e+9,n,e+9,n+9])]}],
    quays:[{p:q([e-20,n,e+20,n-7])}],skirts:[{p:q([e,n,e+30,n])}],
    bridges:[{a:[e,n-7],b:[e,n+7],w:8,rise:.8}],lines:[{k:'tram',p:q([e,n-30,e,n+30])},{k:'track',p:q([e,n-30,e,n+30])}],
    trees:[[e,n,3,11,0,0],[e+9,n,3,11,0,1],[e,n+9,1,2,0,2]],
    fences:[{p:q([e,n,e+30,n]),h:2,t:.1,c:'#38413d',rail:1},{p:q([e,n,e+30,n]),h:3,t:.4,c:'#cdb48c'}],
    lamps:[[e,n]],trams:[[e,n,1,'#a63a28']],models:[{m:'a/b',e,n,a:1,high:9}],smoke:[{e,n,up:20}]
  }
  let props
  const tile=buildTile([-6,-109],500,data,material,{material,shapes:crowns()},{'a/b':(k,p,near)=>{
    props=p
    k.slab('#fff',0,0,0,1,p.high,1)
    near.add(k=>k.slab('#fff',0,0,0,1,1,1))
  }})
  assert.equal(props.high,9)
  assert.equal(tile.smoke[0].kind,'works')
  const owned=new Set(),gone=new Set()
  tile.group.traverse(o=>{
    if(!o.isMesh)return
    const thing=o instanceof InstancedMesh?o:o.geometry
    owned.add(thing)
    thing.addEventListener('dispose',()=>gone.add(thing))
    if(o.isInstancedMesh)return
    for(const v of o.geometry.attributes.position.array)assert.ok(Number.isFinite(v))
    // Everything stands near this street and its canal, never at the datum of another place.
    assert.ok(Math.abs(o.position.y+75)<40,String(o.position.y))
  })
  assert.ok(owned.size>=6)
  tile.dispose()
  assert.deepEqual(gone,owned)
  assert.equal(tile.group.children.length,0)
  const error=console.error,seen=[]
  console.error=m=>seen.push(m)
  buildTile([-6,-109],500,{models:[{m:'a/none',e,n}]},material,{},{})
  console.error=error
  assert.match(seen[0],/a\/none/)
})

// The city loads every module in this folder and reads its models. One without
// them stops all the tiles, so shared helpers belong in src/milan.
test('every module in the districts folder exports models',async()=>{
  const folder=new URL('../src/milan/districts/',import.meta.url)
  for(const file of readdirSync(folder)){
    const {models}=await import(new URL(file,folder))
    assert.equal(typeof models,'object',file)
  }
})
