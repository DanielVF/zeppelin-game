import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {start} from '../src/simulation.js'
import {scenario,windAir} from '../src/weather.js'
import {bowFront,floorHeight,sill} from '../src/cabinShell.js'
import {across,createOutlook,rows} from '../src/cabinOutlook.js'
import {cast,createRadiance,hulls,near,nearness,patches,rays,solids,underHull} from '../src/cabinRadiance.js'
import {lamps,throughWindows} from '../src/cabinLight.js'
import {hullProfile,standingEye} from '../src/cab.js'
import {surfaces,uniforms} from '../src/cabinShader.js'
import {castLayer,gather,pickLayer} from '../src/cabinBatch.js'
import {cabin} from '../src/cabinMaterials.js'

const value=v=>({value:v})
function sky(state,air){
 return {sunDir:value(new T.Vector3(air.east,air.elevation,air.south)),hazeColor:value(new T.Color(.5,.7,.8).lerp(new T.Color(.003,.005,.012),1-air.daylight)),daylight:value(air.daylight),
   twilight:value(air.twilight),moonlight:value(0),winter:value(air.winter),hazeScale:value(state.weather.haze),snowline:value(air.snowline)}
}
function outdoors(clock,weather='clear'){
 const state={...start(),weather:scenario(weather),worldTime:Date.parse(`2026-07-15T${clock}:00Z`)},air=windAir(state)
 return [state,sky(state,air),air]
}
const total=list=>list.reduce((n,v)=>n+v,0)

test('the panorama follows the time of day and rests while nothing changes',()=>{
 const outlook=createOutlook(),noon=outdoors('10:00')
 assert.equal(outlook.update(...noon),true)
 assert.equal(outlook.data.length,across*rows*3)
 assert.ok(outlook.data.every(v=>Number.isFinite(v)&&v>=0))
 const day=total(outlook.data)
 assert.ok(outlook.beam>.5)
 assert.equal(outlook.update(...noon),false)
 // Turning the ship leaves the panorama alone, as it is kept in world axes.
 assert.equal(outlook.update({...noon[0],heading:80},noon[1],noon[2]),false)
 outlook.update(...outdoors('23:00'))
 assert.equal(outlook.beam,0)
 assert.ok(total(outlook.data)<day/20)
})

test('a bank of cloud takes the direct sun away',()=>{
 const outlook=createOutlook()
 outlook.update(...outdoors('10:00','white'))
 assert.ok(outlook.beam<.2,`${outlook.beam}`)
 assert.ok(outlook.data.every(v=>Number.isFinite(v)&&v>=0))
})

test('the sun reaches a point only through the window band',()=>{
 const from=[0,floorHeight,1]
 assert.equal(throughWindows(from,[-.8,.6,0]),1)
 assert.equal(throughWindows(from,[-.2,.98,0]),0)
 assert.equal(throughWindows(from,[-.99,.1,0]),0)
 assert.equal(throughWindows(from,[0,.5,-.87]),1)
 // From the bow it also comes in aft of abeam, through a slanting window.
 assert.equal(throughWindows([-.9,-.2,-1.9],[-.99,.05,.1]),1)
 // The bulkhead has no window.
 assert.equal(throughWindows([0,0,1],[0,.05,1]),0)
})

test('lines of sight end on glass, cloth, floor or a console',()=>{
 assert.equal(cast(0,0,0,1e-4,1e-4,-1),-1)
 assert.equal(patches[cast(0,0,1,1e-4,-1,1e-4)].normal[1],1)
 assert.equal(patches[cast(0,0,1,1e-4,1,1e-4)].out,4)
 assert.equal(patches[cast(0,-1.2,-.8,-1,1e-4,1e-4)].out,0)
 assert.equal(patches[cast(0,0,1,1e-4,1e-4,1)].out,3)
 // Below the sill, each front wall has cloth of its own facing into the room.
 for(const x of [-1,0,1])assert.deepEqual(patches[cast(x*1.7,-1.2,-1.1,1e-4,1e-4,-1)].normal.map(v=>Math.sign(Math.round(v*10))+0),[-x+0,0,1])
 const [x,y,z]=solids.engines
 assert.equal(patches[cast(0,y,z,Math.sign(x),1e-4,1e-4)].out,-1)
})

test('the hull hides the sky overhead but not the horizon',()=>{
 assert.equal(underHull(0,1,0),1)
 assert.equal(underHull(1,0,0),0)
 assert.equal(underHull(0,0,-1),0)
})

test('corners and undersides are closer to something than the open floor',()=>{
 const field=nearness(),{cells:[w,h],low,high}=near
 const at=(...p)=>{
   const [i,j,k]=p.map((v,a)=>Math.floor((v-low[a])/(high[a]-low[a])*near.cells[a]))
   return field[(k*h+j)*w+i]/255*near.reach
 }
 assert.equal(at(0,0,1.65),near.reach)
 assert.ok(at(0,floorHeight+.03,1.65)<.08)
 assert.ok(at(0,sill-.05,bowFront+.15)<.09)
 assert.ok(at(0,sill-.05,bowFront+.15)<at(0,sill+.3,bowFront+.3))
})

test('stray light comes from the windows and dies out in the dark',()=>{
 const radiance=createRadiance(),{texels,depth}=radiance
 const none=[0,0,0],skies=v=>Array.from({length:5},()=>[v,v,v]),dark=patches.map(()=>none)
 const shine=(sky,skin)=>{
   const bright=radiance.balance(new Float32Array(rays.length*3).fill(sky),skies(skin),dark)
   radiance.gather(0,depth)
   return bright
 }
 shine(0,0)
 assert.ok(texels.every(v=>v===0||v===0x8000))
 const bright=shine(1,1)
 // Nothing indoors may outshine the sky that lights it.
 assert.ok(bright.flat().every(v=>v>0&&v<1))
 for(let i=0;i<texels.length;i+=4){
   const mean=T.DataUtils.fromHalfFloat(texels[i])
   assert.ok(mean>0&&mean<=1.001,`${i/4} ${mean}`)
 }
})

test('gathering parts keeps their size, the pointer’s targets and their motion',()=>{
 const room=new T.Scene(),box=new T.BoxGeometry(.1,.2,.3)
 const part=(material,x,parent=room)=>{
   const mesh=new T.Mesh(box,material)
   mesh.position.x=x;parent.add(mesh)
   return mesh
 }
 for(let i=0;i<20;i++)part(cabin.steel,-2+i*.2)
 const button=part(cabin.red,3),lever=new T.Group()
 room.add(lever);lever.position.z=-1
 const knob=part(cabin.black,0,lever)
 const {follow}=gather(room,{movers:[[lever,true]],targets:[button,knob]})
 const drawn=[]
 room.traverse(o=>{if((o.name==='drawn'||o.name==='moving')&&o.layers.isEnabled(0))drawn.push(o)})
 assert.equal(drawn.length,2)
 const size=new T.Box3().setFromObject(drawn.find(o=>o.name==='drawn'))
 assert.ok(Math.abs(size.min.x+2.05)<1e-4&&Math.abs(size.max.x-3.05)<1e-4)
 assert.ok(drawn.every(o=>o.layers.isEnabled(castLayer)))
 // The parts themselves are found by the pointer, and never drawn.
 room.updateMatrixWorld(true)
 const pointer=new T.Raycaster(new T.Vector3(3,0,5),new T.Vector3(0,0,-1))
 pointer.layers.set(pickLayer)
 assert.equal(pointer.intersectObjects([button,knob])[0].object,button)
 assert.ok(!button.layers.isEnabled(0)&&!knob.layers.isEnabled(0))
 // Only motion large enough to see asks for new shadows.
 assert.equal(follow(),true)
 assert.equal(follow(),false)
 lever.position.y+=.001;room.updateMatrixWorld(true)
 assert.equal(follow(),false)
 lever.position.y+=.01;room.updateMatrixWorld(true)
 assert.equal(follow(),true)
})

test('the hull that shades the cabin follows the envelope overhead',()=>{
 for(const [z,r] of hullProfile){
   if(z< -71||z>35)continue
   const shade=Math.max(...hulls.map(({at,axes})=>axes[0]*Math.sqrt(Math.max(0,1-((z-standingEye[2]-at[2])/axes[2])**2))))
   assert.ok(Math.abs(shade-r)<.65,`${z} ${shade} ${r}`)
 }
 // Abeam, the sun goes behind the envelope a little above 36 degrees.
 const at=degrees=>underHull(Math.cos(degrees*Math.PI/180),Math.sin(degrees*Math.PI/180),0,.001)
 assert.equal(at(34),0)
 assert.equal(at(40),1)
})

test('every instrument has a lamp of its own, and the dome lamps come first',()=>{
 assert.equal(lamps.length,uniforms.lampAt.value.length)
 assert.deepEqual(lamps.map(l=>!!l.dome),lamps.map((_,i)=>i<uniforms.lampMap.value.length))
 // Even switched on, they stay far below their old strength.
 assert.ok(lamps.every(l=>l.power<=.16))
})

test('glass on a moving part keeps its own shader',()=>{
 const room=new T.Scene(),bowl=new T.Group(),box=new T.BoxGeometry(.1,.1,.1)
 bowl.add(new T.Mesh(box,cabin.black),new T.Mesh(box,cabin.cover));room.add(bowl)
 gather(room,{movers:[[bowl,false]]})
 const panes=[]
 room.traverse(o=>{if(o.name==='drawn')panes.push(o)})
 assert.deepEqual(panes.map(o=>[o.parent,o.material]),[[bowl,surfaces.glass]])
})
