// A distant fog edge should show no dither, settle between frames, and leave
// no trail behind the ship. Set CLOUDS to compare another cloud module.
import assert from 'node:assert/strict'
import {withVite} from './harness.mjs'

await withVite(async({page,url,errors})=>{
 await page.goto(url+'src/conditions.js')
 const result=await page.evaluate(async module=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {createClouds}=await import(module)
  const {weatherMaps}=await import('/src/weatherMaps.js')
  const {scenario}=await import('/src/weather.js')
  const w=400,h=225,renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true})
  renderer.setSize(w,h)
  const camera=new T.PerspectiveCamera(9,w/h,1,49000)
  const scene=new T.Scene()
  scene.background=new T.Color(.04,.07,.12)
  scene.add(new T.Mesh(new T.PlaneGeometry(60000,60000).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x103040})))
  const bar=new T.Mesh(new T.PlaneGeometry(1,20),new T.MeshBasicMaterial({color:0x201008,side:T.DoubleSide}))
  scene.add(bar)
  const sun=new T.Vector3(.95,.05,-.3).normalize()
  const light={sunDir:{value:sun},moonDir:{value:sun.clone().negate()},hazeColor:{value:new T.Vector3(.4,.5,.6)},
   daylight:{value:.8},moonlight:{value:0},twilight:{value:.5},winter:{value:0}}
  const fields=weatherMaps()({east:3500,north:4300,time:175,mission:0,worldTime:Date.UTC(2026,5,21,4,16),weather:scenario('golden')},'golden')
  const gl=renderer.getContext()
  function draw(clouds,time,{pan=0,blade}={}){
   camera.position.set(3500+pan,110,-4300)
   camera.lookAt(1500+pan,130,-4900)
   camera.updateMatrixWorld()
   bar.visible=blade!==undefined
   bar.position.set(blade??0,0,-60).applyMatrix4(camera.matrixWorld)
   bar.quaternion.copy(camera.quaternion)
   const begin=performance.now(),data=new Uint8Array(w*h*4)
   clouds(renderer,scene,camera,fields,time)
   gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
   return {ms:performance.now()-begin,red:Float32Array.from({length:w*h},(_,i)=>data[4*i])}
  }
  // Clouds are wide and flat here. Any fast change along a row is dither.
  const grain=({red})=>{
   let sum=0,n=0
   for(let y=58;y<108;y++)for(let x=8;x<w-8;x++){
    const p=y*w+x;sum+=(red[p]-(red[p-3]+red[p+3])/2)**2;n++
   }
   return Math.sqrt(sum/n)
  }
  const apart=(a,b)=>Math.sqrt(a.red.reduce((s,v,i)=>s+(v-b.red[i])**2,0)/a.red.length)
  const clouds=createClouds(light),first=draw(clouds,175),times=[]
  let last=first,flicker
  for(let i=1;i<=8;i++){
   const next=draw(clouds,175+i/30,{pan:i*.5})
   times.push(next.ms)
   flicker=apart(next,last)
   last=next
  }
  const moved=grain(last)
  // Sweep a blade across the view. Away from its last position, the picture
  // should match the same frames without it.
  const sweep=on=>{
   const view=createClouds(light)
   let frame
   for(let i=0;i<4;i++)frame=draw(view,176+i/30,{blade:on?i-3:undefined})
   return frame
  }
  const swept=sweep(true),empty=sweep(false)
  let sum=0,n=0
  for(let y=0;y<h;y++)for(let x=0;x<w*.45;x++){sum+=Math.abs(swept.red[y*w+x]-empty.red[y*w+x]);n++}
  times.sort((a,b)=>a-b)
  return {first:grain(first),moved,flicker,trail:sum/n,ms:Math.round(times[4]),error:gl.getError()}
 },process.env.CLOUDS??'/src/clouds.js')
 console.log(result)
 assert.deepEqual(errors,[])
 assert.equal(result.error,0)
 assert(result.first<4,'a single frame should hide the ray offsets')
 assert(result.moved<2.5,'a moving view should hide the ray offsets')
 assert(result.flicker<1,'the moving dither should settle')
 assert(result.trail<1.5,'a passing blade should leave no trail')
})
