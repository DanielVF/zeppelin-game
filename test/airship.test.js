import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {finEdge,hullProfile,hullRadius} from '../src/cab.js'
import {finGeometry,finThickness,hullGeometry,keelGeometry,sweptBlade} from '../src/airship.js'
import {blurArc,sweptGeometry} from '../src/propBlur.js'
import {blurSurroundings,facets} from '../src/shipSkin.js'
import {across,rows} from '../src/cabinOutlook.js'

const corners=geometry=>{
  const {position,normal,skin}=geometry.attributes,at=(a,i)=>new T.Vector3().fromBufferAttribute(a,i)
  const triangles=[]
  for(let i=0;i<geometry.index.count;i+=3){
    const [a,b,c]=[0,1,2].map(k=>geometry.index.getX(i+k))
    const face=at(position,b).sub(at(position,a)).cross(at(position,c).sub(at(position,a)))
    triangles.push({area:face.length()/2,face:face.normalize(),normals:[a,b,c].map(k=>at(normal,k)),points:[a,b,c].map(k=>at(position,k)),skin:[a,b,c].map(k=>skin.getX(k))})
  }
  return triangles
}

test('the smooth profile passes through every station without overshooting',()=>{
  for(const [z,r] of hullProfile)assert.ok(Math.abs(hullRadius(z)-r)<1e-9)
  for(let i=1;i<hullProfile.length;i++){
    const [a,r]=hullProfile[i-1],[b,q]=hullProfile[i]
    for(let f=.1;f<1;f+=.2){
      const v=hullRadius(a+(b-a)*f)
      assert.ok(v>=Math.min(r,q)-1e-9&&v<=Math.max(r,q)+1e-9,`${a+(b-a)*f}`)
    }
  }
})

test('skins face outwards and agree with their normals',()=>{
  const parts={hull:hullGeometry(),keel:keelGeometry()}
  for(let i=0;i<4;i++)for(const moving of [false,true])parts['fin'+i+moving]=finGeometry(i,moving)
  for(const [name,geometry] of Object.entries(parts)){
    assert.ok(geometry.attributes.position.array.every(Number.isFinite),name)
    let wrong=0,total=0
    for(const {area,face,normals} of corners(geometry)){
      total+=area
      if(area>1e-6&&normals.some(n=>n.dot(face)<=0))wrong+=area
      for(const n of normals)assert.ok(Math.abs(n.length()-1)<1e-3,name)
    }
    assert.ok(wrong<total*.01,`${name}: ${wrong} of ${total}`)
  }
})

test('each panel of the hull keeps one tone around and lies on the profile',()=>{
  const bearings=new Set()
  for(const {normals,points} of corners(hullGeometry())){
    for(const n of normals)if(n.z>-.99)bearings.add(Math.round(Math.atan2(n.y,n.x)*1000))
    for(const p of points)assert.ok(Math.abs(Math.hypot(p.x,p.y)-hullRadius(p.z))<.06)
  }
  // Port and starboard of the seam at 180 degrees count once each.
  assert.ok(bearings.size<=facets+1)
})

test('the fins taper to their outline and the flaps clear the tail',()=>{
  for(const z of [45,55,62,68])assert.ok(finThickness(z,finEdge(z)-.004)<.12)
  assert.ok(finThickness(50,9)>.6)
  for(const {points} of corners(finGeometry(0,true)))for(const p of points)
    assert.ok(p.y>hullRadius(p.z+63)+.1)
})

test('blurred surroundings keep an even sky even',()=>{
  const out=blurSurroundings(new Float32Array(across*rows*3).fill(.4),new Float32Array(32*16*3*3))
  assert.ok(out.every(v=>Math.abs(v-.4)<.002))
})

test('fast blades smear into a closed ring, the same in reverse',()=>{
  for(const speed of [0,.1,.29])assert.equal(blurArc(speed),0)
  let last=0
  for(let speed=.3;speed<.505;speed+=.01){
    const arc=blurArc(speed)
    assert.ok(arc>=last&&arc>0)
    assert.equal(blurArc(-speed),arc)
    last=arc
  }
  // Each of two blades covers a quarter turn to either side.
  for(const speed of [.5,.8,1])assert.ok(Math.abs(blurArc(speed)-Math.PI/2)<1e-9)
})

test('the blur fills the reach of the blades around every hub',()=>{
  const hubs=[[-13.5,-8.8,-14.2],[13.5,-8.8,-14.2],[-13.5,-8.8,25.8],[13.5,-8.8,25.8]]
  const {position,rim}=sweptGeometry(sweptBlade,hubs).attributes,reach=[0,0,0,0]
  for(let i=0;i<position.count;i++){
    const engine=rim.getW(i),[x,y,z]=hubs[engine]
    const r=Math.hypot(position.getX(i)-x,position.getY(i)-y)
    assert.ok(Math.abs(r-Math.hypot(rim.getX(i),rim.getY(i)))<1e-4)
    assert.ok(Math.abs(position.getZ(i)-z)<.3)
    reach[engine]=Math.max(reach[engine],r)
  }
  for(const r of reach)assert.ok(Math.abs(r-3.93)<1e-3)
})
