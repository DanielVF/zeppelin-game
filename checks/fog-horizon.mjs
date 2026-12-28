// Fog, scud and the wind veil overlap. Neither the horizon, where rays start
// to descend, nor the order of the layers may change which one is in front.
import assert from 'node:assert/strict'
import {withVite} from './harness.mjs'

await withVite(async({page,url,errors})=>{
 await page.goto(url+'src/conditions.js')
 const result=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {createClouds}=await import('/src/clouds.js')
  const size=64,renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true})
  renderer.setSize(size,size)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(4,1,1,49000)
  scene.background=new T.Color(0)
  camera.position.y=40
  camera.updateMatrixWorld()
  const sun=new T.Vector3(.3,.08,-.95).normalize()
  const light={sunDir:{value:sun},moonDir:{value:sun.clone().negate()},hazeColor:{value:new T.Vector3(.4,.5,.6)},
   daylight:{value:.8},moonlight:{value:0},twilight:{value:.5},winter:{value:0}}
  const texture=new T.DataTexture(new Uint8Array([0,255,255,255]),1,1)
  texture.needsUpdate=true
  const layer={low:0,detail:0,texture,east:0,north:0,span:60000,windEast:0,windNorth:0,
   air:{second:0,occupancy:0,darkness:0},far:{texture,east:0,north:0,span:60000}}
  const fog={...layer,kind:'fog',high:120,visibility:300}
  const others={
   veil:{...layer,kind:'tivano',generated:true,high:400,visibility:1500},
   scud:{...layer,kind:'scud',generated:true,high:220,visibility:780}}
  const gl=renderer.getContext(),out={}
  function view(fields){
   const clouds=createClouds(light),data=new Uint8Array(size*size*4)
   for(let i=0;i<4;i++)clouds(renderer,scene,camera,fields,i/30)
   gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,data)
   return data
  }
  const row=(data,y)=>[0,1,2].map(c=>{
   let sum=0
   for(let x=0;x<size;x++)sum+=data[4*(y*size+x)+c]
   return sum/size
  })
  const apart=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])))
  for(const [name,other] of Object.entries(others)){
   const a=view([fog,other]),b=view([other,fog])
   const below=size/2-5,above=size/2+4
   out[name]={step:apart(row(a,below),row(a,above)),
    order:Math.max(apart(row(a,below),row(b,below)),apart(row(a,above),row(b,above)))}
  }
  return {...out,error:gl.getError()}
 })
 console.log(result)
 assert.deepEqual(errors,[])
 assert.equal(result.error,0)
 for(const name of ['veil','scud']){
  assert(result[name].step<3,name+' should not change at the horizon')
  assert(result[name].order<3,name+' should not depend on the layer order')
 }
})
