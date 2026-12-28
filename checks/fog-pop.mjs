// The weather maps arrive about once a second. No single frame may show it.
// Set MAPS and CLOUDS to compare other modules.
import assert from 'node:assert/strict'
import {withVite} from './harness.mjs'

const views={
 golden:{eye:[3500,110,-4300],target:[1500,130,-4900]},
 squall:{eye:[350,440,-3900],target:[3550,500,-9000]},
 lakefog:{eye:[-6900,160,300],target:[-6300,60,-5000]}
}
const run=(name,view)=>withVite(async({page,url,errors})=>{
 page.setDefaultTimeout(0)
 await page.goto(url+'src/conditions.js')
 const result=await page.evaluate(async({name,view,cloudModule,mapModule})=>{
  // Hold each reply until four frames after its request, as in flight.
  let reply,asked=0,frame=0
  window.Worker=class extends Worker{
   postMessage(...args){
    asked=frame
    reply=new Promise(done=>this.addEventListener('message',done,{once:true}))
    super.postMessage(...args)
   }
  }
  const T=await import('/node_modules/three/build/three.module.js')
  const {createClouds}=await import(cloudModule)
  const {weatherMaps}=await import(mapModule)
  const {scenario}=await import('/src/weather.js')
  const w=96,h=54,renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true})
  renderer.setSize(w,h)
  const camera=new T.PerspectiveCamera(50,w/h,1,49000),scene=new T.Scene()
  scene.background=new T.Color(.04,.07,.12)
  scene.add(new T.Mesh(new T.PlaneGeometry(60000,60000).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x103040})))
  camera.position.set(...view.eye)
  camera.lookAt(...view.target)
  camera.updateMatrixWorld()
  const sun=new T.Vector3(.95,.15,-.3).normalize()
  const light={sunDir:{value:sun},moonDir:{value:sun.clone().negate()},hazeColor:{value:new T.Vector3(.4,.5,.6)},
   daylight:{value:.8},moonlight:{value:0},twilight:{value:.5},winter:{value:0}}
  const maps=weatherMaps(true),clouds=createClouds(light),weather=scenario(name),gl=renderer.getContext()
  const from=Date.UTC(2026,5,21,6,16),steps=[],turns=[]
  let past,known
  const begin=performance.now()
  let compiled
  for(let i=0;i<52;i++){
   const time=175+i/12
   const fresh=maps({east:view.eye[0]+25*i/12,north:-view.eye[2],time,mission:0,
    worldTime:from+i*1000/12,worldStart:from-175000,weather},name)
   const fields=maps.blend?.(renderer,time)??fresh
   clouds(renderer,scene,camera,fields,time)
   const data=new Uint8Array(w*h*4)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
   if(past&&i>7){
    let sum=0
    for(let p=0;p<data.length;p+=4)sum+=Math.abs(data[p]-past[p])+Math.abs(data[p+1]-past[p+1])
    steps.push(sum/(2*w*h))
    if(fresh!==known)turns.push(steps.length-1)
   }
   compiled??=performance.now()
   past=data
   known=fresh
   frame=i+1
   if(reply&&i-asked>=3){await reply;reply=undefined}
  }
  const sorted=steps.toSorted((a,b)=>a-b),median=sorted[sorted.length>>1]
  return {name,median,max:sorted.at(-1),ratio:sorted.at(-1)/median,turns,first:Math.round(compiled-begin),frame:Math.round((performance.now()-compiled)/51),
   atTurns:turns.map(i=>+steps[i].toFixed(3)),error:gl.getError()}
 },{name,view,cloudModule:process.env.CLOUDS??'/src/clouds.js',mapModule:process.env.MAPS??'/src/weatherMaps.js'})
 console.log(result)
 assert.deepEqual(errors,[])
 assert.equal(result.error,0)
 return result
})
const chosen=process.argv.slice(2)
const results=[]
for(const [name,view] of Object.entries(views))if(!chosen.length||chosen.includes(name))results.push(await run(name,view))
for(const {name,turns,ratio} of results){
 assert(turns.length>=2,name+' should receive several updates')
 assert(ratio<1.5,name+' should change evenly from frame to frame')
}
