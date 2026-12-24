import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.goto(server.resolvedUrls.local[0]+'src/landscape.js')
 const black=await page.evaluate(async()=>{
   const T=await import('/node_modules/three/build/three.module.js')
   const {hillsideMaterial}=await import('/src/landscape.js')
   const renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true})
   // Crop the lower centre at full pixel density, far from the map origin.
   const camera=new T.PerspectiveCamera(72,1920/1080,.12,49000)
   camera.setViewOffset(1920,1080,832,952,256,128)
   camera.position.set(36600,101.64,56000)
   camera.rotation.set(-.45,.5,0,'YXZ')
   renderer.setSize(256,128)
   const ground=new T.PlaneGeometry(50,50).rotateX(-Math.PI/2).translate(36600,100,56000)
   for(const [name,size] of Object.entries({wood:2,gradient:2,bank:1,cultivation:1,street:1})){
     const data=new Float32Array(ground.attributes.position.count*size)
     if(name==='bank')data.fill(100)
     ground.setAttribute(name,new T.BufferAttribute(data,size))
   }
   const material=hillsideMaterial({
     forestZoom:{value:1},daylight:{value:1},seasonTint:{value:new T.Color(1,1,1)},
     sunDir:{value:new T.Vector3(0,1,0)},snowline:{value:2000}
   })
   const dry=new T.DataTexture(new Uint8Array([255,128,128,0]),1,1)
   dry.needsUpdate=true
   material.uniforms.rivers.value=dry
   renderer.render(new T.Mesh(ground,material),camera)
   const gl=renderer.getContext(),pixels=new Uint8Array(256*128*4)
   gl.readPixels(0,0,256,128,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   let dark=0
   for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]<15)dark++
   return dark
 })
 assert.equal(black,0,'Sunlit ground should have no black pixels at walking height')
}finally{await browser.close();await server.close()}
