import test from 'node:test'
import assert from 'node:assert/strict'
import {Color} from 'three'
import {Assembly} from '../src/assembly.js'
import {cabBottomDown,frontGondola,standingEye} from '../src/cab.js'
import {addCabins,cloth as skin} from '../src/cabinExterior.js'
import {hull} from '../src/cabinRadiance.js'
import {bay,frontPosts,sideEdges,sill,wallFront} from '../src/cabinShell.js'

const ship=new Assembly()
addCabins(ship)
const near=(a,b,slack=1e-6)=>assert.ok(Math.abs(a-b)<slack,`${a} should equal ${b}`)
// Corners relative to the standing eye, with the colour of each.
const corners=[]
for(let i=0;i<ship.p.length;i+=3)corners.push([...[0,1,2].map(k=>ship.p[i+k]-standingEye[k]),new Color(...ship.c.slice(i,i+3)).getHexString()])
const front=corners.filter(([,,z])=>z<20)

test('the cars share the bridge’s place in the ship',()=>{
 standingEye.forEach((v,i)=>near(v,-hull.at[i]))
 assert.ok(ship.p.every(Number.isFinite))
 assert.equal(ship.p.length,ship.c.length)
})

test('the control car keeps its length, and its lowest point sets the altimeter',()=>{
 near(front.reduce((low,[,y])=>Math.min(low,y),0)+standingEye[1],-cabBottomDown,.02)
 const cloth=front.filter(c=>'#'+c[3]===skin).map(c=>c[2])
 near(Math.min(...cloth),wallFront,.04)
 near(Math.max(...cloth),wallFront+frontGondola.length,.04)
})

test('every pane on the bridge has its counterpart outside',()=>{
 // Lower panes begin at the sill, a centimetre behind each side of the frame.
 const outer=(axis,where)=>front.filter(c=>Math.abs(c[1]-sill)<1e-6&&where(c)).map(c=>c[axis])
 const has=(line,at,name)=>assert.ok(line.some(v=>Math.abs(v-at)<1e-3),`${name} ${at}`)
 const bow=outer(0,([x,,z])=>z<wallFront-.03&&Math.abs(x)<2.3)
 for(let i=1;i<frontPosts.length;i++){
   const {columns,pane}=bay(frontPosts[i-1],frontPosts[i])
   for(const x of columns)for(const edge of [x-.01,x+pane+.01])has(bow,edge,'bow')
 }
 for(const side of [-1,1]){
   const run=outer(2,([x])=>x*side>2.26),edges=sideEdges.map(u=>u*side).sort((a,b)=>a-b)
   for(let i=1;i<edges.length;i++){
     const {columns,pane}=bay(edges[i-1],edges[i])
     for(const u of columns)for(const edge of [u-.01,u+pane+.01])has(run,edge*side+1.65,'side')
   }
 }
})

test('the navigator can lean out without meeting a rail or a handle',()=>{
 for(const [x,y] of front)if(y<.6)assert.ok(Math.abs(x)<2.6,`${x} ${y}`)
})
