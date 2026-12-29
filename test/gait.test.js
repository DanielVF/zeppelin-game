import test from 'node:test'
import assert from 'node:assert/strict'
import {gait} from '../src/gait.js'

function walk(g,forward,right,seconds,fps=60,yaw=0){
 const steps=[]
 for(let i=0;i<Math.round(seconds*fps);i++)steps.push(g.step(forward,right,yaw,1/fps))
 return steps
}
const total=steps=>steps.reduce((d,s)=>d-s.z,0)

test('a step starts gently, gathers pace and levels off without overshooting',()=>{
 const v=walk(gait(),1.6,0,1).map(s=>-s.z*60)
 assert.ok(v[0]<.05)
 // Acceleration rises before it falls.
 assert.ok(v[4]-v[3]>v[1]-v[0]&&v[4]-v[3]>v[20]-v[19])
 assert.ok(v.every((x,i)=>x<=1.6&&(!i||x>=v[i-1])))
 assert.ok(v[8]>.7&&v[20]>1.44&&v.at(-1)>1.599)
})

test('letting go stops within a quarter of a metre, then rests completely',()=>{
 const g=gait()
 walk(g,1.85,0,1)
 const steps=walk(g,0,0,1)
 assert.ok(total(steps)>.1&&total(steps)<.2)
 assert.ok(steps.every(s=>s.z<=0))
 assert.equal(Math.abs(steps.at(-1).z),0)
})

test('the frame rate does not change the distance',()=>{
 const far=[10,60,144].map(fps=>total(walk(gait(),1.6,0,1,fps)))
 for(const d of far)assert.ok(Math.abs(d-far[0])<1e-9)
})

test('turning redirects a walk at once',()=>{
 const g=gait()
 walk(g,1.6,0,1)
 const {x,z}=g.step(1.6,0,Math.PI/2,.1)
 assert.ok(x>.159&&Math.abs(z)<1e-9)
})

test('a wall takes only the speed that runs into it',()=>{
 for(const yaw of [0,.7,-2]){
   const g=gait()
   walk(g,1.6,.8,1,60,yaw)
   const wanted=g.step(1.6,.8,yaw,.001)
   g.bump(wanted,{x:wanted.x,z:0})
   const next=g.step(0,0,yaw,.001)
   assert.ok(Math.abs(next.z)<1e-5)
   assert.ok(Math.abs(next.x-wanted.x)<Math.abs(wanted.x)*.01)
 }
})
