import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {readdirSync,readFileSync} from 'node:fs'
import {waterways,course,fleet,bargeAt,afloat,bargeGeometry,addBarges} from '../src/barges.js'
import {loads,length,beam} from '../src/bargeModel.js'
import {models} from '../src/milan/districts/genova.js'
import {Mesher} from '../src/milan/mesher.js'
import {streetHeight} from '../src/milanGrade.js'
import {riverAt} from '../src/rivers.js'
import {inMilan} from '../src/milan.js'
import {landscapeTile} from '../src/shore.js'

const fleets=waterways.map((_,w)=>fleet(w)),barges=fleets.flat()

test('one barge model floats level and carries every load',()=>{
  for(const load of loads){
    const g=bargeGeometry(load)
    g.computeBoundingBox()
    const {min,max}=g.boundingBox
    assert.ok(max.z<beam/2+.15&&min.z>-beam/2-.15,load)
    assert.ok(max.x<=length/2+.1&&min.x>-20,load)
    assert.ok(min.y<-.3&&min.y>-.8&&max.y<5,load)
    assert.ok(g.attributes.position.array.every(Number.isFinite))
    assert.ok(g.attributes.position.count/3<1500,load)
  }
})

test('barges work both canals and rivers, and most Navigli have traffic',()=>{
  for(const [w,list] of fleets.entries())assert.ok(list.length,waterways[w].name)
  const canal=barges.filter(b=>b.run.way.canal)
  assert.ok(canal.length>80&&barges.length-canal.length>50)
  assert.ok(barges.filter(b=>!b.moored).length>60)
  for(const w of waterways)assert.equal(course(w).canal,/^(Naviglio|Canale)/.test(w.name),w.name)
  // The crew must see the same boats without exchanging them.
  assert.deepEqual(fleet(2).map(b=>[b.load,bargeAt(b,500).x]),fleets[2].map(b=>[b.load,bargeAt(b,500).x]))
})

test('every barge stays in the water, clear of the banks and of the others',()=>{
  for(const time of [0,1234.5,5000,20000]){
    const at=barges.map(b=>({b,p:bargeAt(b,time)}))
    for(const {b,p} of at){
      const a=afloat(p),name=`${b.run.way.name} at ${p.x}, ${p.n}`
      assert.ok(a&&a.room>.2&&a.fall<.25,name+': '+JSON.stringify(a))
      assert.ok(Math.abs(a.level-p.level)<.25,name)
      assert.ok(!inMilan(p.x,p.n),name)
    }
    for(let i=0;i<at.length;i++)for(let j=0;j<i;j++){
      const {p}=at[i],{p:q}=at[j],dx=q.x-p.x,dn=q.n-p.n
      if(Math.hypot(dx,dn)>36)continue
      assert.ok(Math.abs(dn*p.ux-dx*p.un)>beam+.3,`barges meet at ${p.x}, ${p.n}`)
    }
  }
})

test('traffic drifts downstream without jumping',()=>{
  for(const b of barges)if(!b.moored){
    const a=bargeAt(b,100),c=bargeAt(b,110),d=Math.hypot(c.x-a.x,c.n-a.n)
    if(d>100)continue // Back to the head of the run.
    assert.ok(d>6&&d<16,String(d))
    assert.ok(c.level<=a.level+.05)
  }
})

test('the drawn bank does not rise through the hold',()=>{
  // One moored barge from each waterway, against the actual terrain mesh.
  let checked=0
  for(const list of fleets){
    const p=list.find(b=>b.moored)
    if(!p)continue
    const west=Math.floor(p.x/2000)*2000,south=Math.floor(p.n/2000)*2000,{land,indices}=landscapeTile(west,south)
    const ground=(x,z)=>{
      for(let i=0;i<indices.length;i+=3){
        const [a,b,c]=[0,1,2].map(k=>3*indices[i+k])
        const ax=land[a]-land[c],az=land[a+2]-land[c+2],bx=land[b]-land[c],bz=land[b+2]-land[c+2]
        const px=x-land[c],pz=z-land[c+2],det=ax*bz-bx*az,u=(px*bz-bx*pz)/det,v=(ax*pz-px*az)/det
        if(u>=-1e-9&&v>=-1e-9&&u+v<=1+1e-9)return land[c+1]+u*(land[a+1]-land[c+1])+v*(land[b+1]-land[c+1])
      }
    }
    for(const f of [-8,0,8])for(const o of [-1.7,1.7]){
      const h=ground(p.x+p.ux*f-p.un*o,-(p.n+p.un*f+p.ux*o))
      if(h===undefined)continue // In the next tile.
      checked++
      assert.ok(h-p.level<.7,`${p.run.way.name}: ${(h-p.level).toFixed(2)} m at ${p.x}, ${p.n}`)
    }
  }
  assert.ok(checked>60)
})

test('barges on the inner canals of Milan lie in the water and clear of the bridges',()=>{
  const folder=new URL('../data/milan/districts/',import.meta.url)
  const all=readdirSync(folder).flatMap(f=>JSON.parse(readFileSync(new URL(f,folder))).features)
  const bridges=all.filter(f=>f.properties.kind==='bridge')
  const moored=all.filter(f=>f.properties.model==='genova/barge')
  assert.ok(moored.length>=35)
  for(const {id,geometry,properties:{angle,props}} of moored){
    const [e,n]=geometry.coordinates,c=Math.cos(angle),s=Math.sin(angle)
    const spot=(x,z)=>[e+x*c+z*s,n-(z*c-x*s)]
    for(const x of [-.3,0,.3])for(const z of [-.5,.5]){
      const r=riverAt(...spot(props.dx+x*props.l,props.dz+z*props.w))
      assert.ok(r?.distance<0,id)
      assert.ok(Math.abs(streetHeight(e,n)+props.y-r.level)<.35,id)
    }
    const [x,y]=spot(props.dx,props.dz)
    for(const b of bridges){
      const [[a,k],[d,m]]=b.geometry.coordinates
      assert.ok(Math.hypot(x-(a+d)/2,y-(k+m)/2)>props.l/2+b.properties.width/2,id+' under '+b.id)
    }
  }
  // The district draws the shared model at the size it asks for.
  const b=new Mesher()
  models.barge({b},{y:-3,l:15,w:2.3,load:'wood',dz:4})
  const z=b.p.filter((_,i)=>i%3===2),h=b.p.filter((_,i)=>i%3===1)
  assert.ok(Math.min(...z)>2.6&&Math.max(...z)<5.4&&Math.min(...h)<-3&&Math.max(...h)<2)
})

test('a preview shows its barges in one frame and a flight within a few',()=>{
  const p=bargeAt(fleets[13].find(b=>b.moored),0)
  const detail={zoom:1,position:new T.Vector3(p.x,p.level+60,-p.n),inFrame:()=>true}
  const shown=(preview,frames)=>{
    const scene=new T.Scene(),update=addBarges(scene,{},preview)
    let more
    for(let i=0;i<frames;i++)more=update(0,detail)
    return {more,count:scene.children.reduce((n,m)=>n+m.count,0)}
  }
  const once=shown(true,1)
  assert.ok(once.count>5&&!once.more)
  assert.deepEqual(shown(false,waterways.length),once)
  assert.equal(shown(false,1).more,true)
})
