import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {cabBottomDown,finEdge,finReach,finTip,hullProfile,hullRadius,hullShades,motorCars,standingEye} from '../src/cab.js'
import {createShip,finGeometry,finThickness,hinge,hullGeometry,keelGeometry,keelSection,sweptBlade} from '../src/airship.js'
import {blurArc,sweptGeometry} from '../src/propBlur.js'
import {blurSurroundings,facets} from '../src/shipSkin.js'
import {vault} from '../src/cabinShell.js'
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
  for(const z of [45,52,60,66])assert.ok(finThickness(z,finEdge(z)-.004)<.12)
  assert.ok(finThickness(54,7)>.4)
  for(const {points} of corners(finGeometry(0,true)))for(const p of points)
    assert.ok(p.y>hullRadius(p.z+hinge)+.1)
})

test('the ship can rest on her cars with her nose raised and keep her tail clear',()=>{
  const beam=Math.max(...hullProfile.map(p=>p[1]))
  assert.ok(finReach<beam)
  // The hull and fins behind the aft car stay above a slope of six degrees.
  const rest=motorCars[1],rise=z=>cabBottomDown-(z-rest)*Math.tan(6*Math.PI/180)
  for(let z=rest;z<=75;z+=.5)assert.ok(Math.max(hullRadius(z),z<=44?-keelSection(z)[1][1]:0,z>=hinge-20&&z<=finTip?finEdge(z):0)<rise(z),`${z}`)
})

test('the keel is let into the hull and leaves room for the cars below',()=>{
  for(let z=-48;z<=44;z+=.5){
    const [[wide,top],[narrow,low]]=keelSection(z)
    assert.ok(Math.hypot(wide,top)<hullRadius(z)*1.004*Math.cos(Math.PI/facets),`${z}`)
    assert.ok(narrow<wide&&low<top)
  }
  // The roofs of the control car and the motor cars.
  const lowest=Math.min(...Array.from({length:93},(_,i)=>keelSection(i-48)[1][1]))
  assert.ok(lowest>standingEye[1]+vault(0)&&lowest>-13.2,`${lowest}`)
})

test('the shadow of the hull follows her outline',()=>{
  for(let z=-74;z<=70;z++){
    const shade=Math.max(...hullShades.map(([at,long])=>11*Math.sqrt(Math.max(0,1-((z-at)/long)**2))))
    assert.ok(Math.abs(shade-hullRadius(z))<.75,`${z}`)
  }
})

test('nothing but the hubs enters the space the blades sweep',t=>{
  // The lettering is drawn on a canvas, which node lacks.
  const pen=new Proxy({},{get:()=>()=>{},set:()=>true})
  globalThis.document={createElement:()=>({getContext:()=>pen})}
  t.after(()=>{delete globalThis.document})
  const ship=createShip({}),hubs=ship.userData.propBlur.userData.hubs
  assert.equal(hubs.length,4)
  const a=new T.Vector3(),b=new T.Vector3(),triangle=[a,b,new T.Vector3()]
  ship.updateMatrixWorld(true)
  let lowest=0
  for(const mesh of ship.children){
    if(mesh===ship.userData.propBlur||mesh.name||!mesh.geometry)continue
    if(hubs.some(h=>mesh.position.distanceTo(new T.Vector3(...h))<1e-6))continue
    const {position}=mesh.geometry.attributes,index=mesh.geometry.index
    const count=(index??position).count
    for(let i=0;i<count;i+=3){
      triangle.forEach((v,k)=>v.fromBufferAttribute(position,index?index.getX(i+k):i+k).add(mesh.position))
      for(const v of triangle)lowest=Math.min(lowest,v.y)
      // Follow each edge through a slab as deep as the blades.
      for(let k=0;k<3;k++)for(let f=0;f<=1;f+=.05){
        const p=triangle[k].clone().lerp(triangle[(k+1)%3],f)
        for(const [x,y,z] of hubs){
          const r=Math.hypot(p.x-x,p.y-y)
          assert.ok(Math.abs(p.z-z)>.3||r<.4||r>4.05,`${p.toArray()} by ${[x,y,z]}`)
        }
      }
    }
  }
  assert.ok(Math.abs(lowest+cabBottomDown)<.03,`${lowest}`)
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
