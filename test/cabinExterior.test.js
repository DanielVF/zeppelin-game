import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {Assembly} from '../src/assembly.js'
import {cabBottomDown,frontGondola,hullShades,standingEye} from '../src/cab.js'
import {addCabin,cabinSurfaces,cloth as skin,metals} from '../src/cabinExterior.js'
import {linen} from '../src/shipSkin.js'
import {hulls} from '../src/cabinRadiance.js'
import {bay,bowFront,frontGap,frontWalls,sideEdges,sill,wallFront} from '../src/cabinShell.js'

const ship=new Assembly()
addCabin(ship)
const near=(a,b,slack=1e-6)=>assert.ok(Math.abs(a-b)<slack,`${a} should equal ${b}`)
// Corners relative to the standing eye, with the colour of each.
const corners=[]
for(let i=0;i<ship.p.length;i+=3)corners.push([...[0,1,2].map(k=>ship.p[i+k]-standingEye[k]),new Color(...ship.c.slice(i,i+3)).getHexString()])
const front=corners.filter(([,,z])=>z<20)

test('the control car shares the bridge’s place in the ship',()=>{
 hulls.forEach(({at},i)=>[0,0,hullShades[i][0]].forEach((v,k)=>near(at[k]+standingEye[k],v)))
 assert.ok(ship.p.every(Number.isFinite))
 assert.equal(ship.p.length,ship.c.length)
})

test('the bow stands forward of a car as long as before, and its lowest point sets the altimeter',()=>{
 near(front.reduce((low,[,y])=>Math.min(low,y),0)+standingEye[1],-cabBottomDown,.02)
 const cloth=front.filter(c=>'#'+c[3]===skin).map(c=>c[2])
 near(Math.min(...cloth),bowFront,.05)
 near(Math.max(...cloth),wallFront+frontGondola.length,.04)
})

test('every pane on the bridge has its counterpart outside',()=>{
 // Lower panes begin at the sill, a centimetre behind each side of the frame.
 const outer=(axis,where)=>front.filter(c=>Math.abs(c[1]-sill)<1e-6&&where(c)).map(c=>c[axis])
 const has=(line,at,name)=>assert.ok(line.some(v=>Math.abs(v-at)<1e-3),`${name} ${at}`)
 for(const {from,to,along,out,origin,reach} of frontWalls){
   // Places along this window, of corners that lie on its glass.
   const run=front.filter(([x,y,z])=>Math.abs(y-sill)<1e-6&&Math.abs(x*out[0]+z*out[1]-reach-.034)<1e-3)
     .map(([x,,z])=>(x-origin[0])*along[0]+(z-origin[1])*along[1])
   const {columns,pane}=bay(from,to)
   for(const x of columns)for(const edge of [x-.01,x+pane+.01])has(run,edge,'bow')
 }
 for(const side of [-1,1]){
   const run=outer(2,([x])=>x*side>2.26),edges=sideEdges.map(u=>u*side).sort((a,b)=>a-b)
   for(let i=1;i<edges.length;i++){
     const {columns,pane}=bay(edges[i-1],edges[i])
     for(const u of columns)for(const edge of [u-.01,u+pane+.01])has(run,edge*side+1.65,'side')
   }
 }
})

test('the walls and the roof wear the cloth of the hull, and the bottom is metal',()=>{
 const doped=cabinSurfaces.filter(([,,metal])=>metal<0).map(([color])=>color)
 assert.ok(doped.includes(skin)&&skin===linen)
 for(const metal of Object.values(metals))assert.ok(!doped.includes(metal))
 const marked=new Assembly(new Map([...cabinSurfaces.map(([c,...s])=>[c,s]),['other',[1,0]]]))
 addCabin(marked)
 let cloth=0
 for(let i=0;i<marked.s.length;i+=2)if(marked.s[i+1]<0){
   cloth++
   assert.ok(marked.p[i/2*3+1]-standingEye[1]>-1.67,'no cloth below the floor')
 }
 assert.ok(cloth>1000)
 // The frame of the front sits on the skin, not out ahead of it.
 for(const [x,y,z] of front)if(y>-1.6&&y<.7&&z<wallFront)assert.ok(frontGap(x,z)>-.12,`${x} ${z}`)
})

test('the navigator can lean out without meeting a rail or a handle',()=>{
 for(const [x,y] of front)if(y<.6)assert.ok(Math.abs(x)<2.6,`${x} ${y}`)
})
