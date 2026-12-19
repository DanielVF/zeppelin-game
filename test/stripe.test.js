import test from 'node:test'
import assert from 'node:assert/strict'
import {stripeDetector,stripeTracker} from '../src/stripe.js'

const detect=stripeDetector(160,120)
function paint(frame,color,angle,cx=80,width=10,length=90){
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a)
 for(let y=-60;y<60;y++)for(let x=-cx;x<160-cx;x++){
   if(Math.abs(x*c+y*s)<width/2&&Math.abs(x*s-y*c)<length/2)
     frame.set(color,((y+60)*160+x+cx)*4)
 }
}
test('signed angle from vertical in all stripe colours',()=>{
 for(const [name,rgb] of Object.entries({Red:[255,0,0],Orange:[255,135,0],Blue:[0,0,255],Green:[0,170,0],White:[255,255,255],Black:[0,0,0]})){
   for(const angle of [-60,-30,0,30,60]){
     const frame=new Uint8Array(160*120*4).fill(120)
     paint(frame,rgb,angle)
     const hit=detect(frame)[name]
     assert.equal(hit.color,name)
     assert.ok(Math.abs(hit.angle-angle)<1)
   }
 }
})
test('rejects large uniform regions and prefers prominent stripes with continuity',()=>{
 const frame=new Uint8Array(160*120*4).fill(255)
 paint(frame,[0,0,0],0,80,50,50)
 assert.deepEqual(detect(frame),{})
 paint(frame,[255,0,0],0,25,10)
 const red=detect(frame)
 paint(frame,[0,0,255],0,135,12)
 const both=detect(frame)
 assert.equal(both.Red.color,'Red')
 assert.equal(both.Blue.color,'Blue')
 assert.equal(both[0].color,'Blue')
 assert.equal(detect(frame,red)[0].color,'Red')
})
test('filters isolated errors, smooths motion and drops stale samples',()=>{
 const tracker=stripeTracker()
 let time=0
 const sample=angle=>tracker.sample(angle===null?null:{angle,color:'Red'},time+=33)
 assert.equal(sample(1),null)
 assert.equal(sample(-1),null)
 assert.equal(sample(2).value,0)
 assert.equal(sample(60).value,0)
 assert.equal(sample(0).value,0)
 sample(-55)
 const start=sample(-55).value
 assert.ok(start<0&&start>-1)
 for(let i=0;i<10;i++)sample(-55)
 assert.equal(sample(null).value,-1)
 time+=250
 assert.equal(sample(null),null)
 assert.equal(sample(0),null)
})
