import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 await page.goto(server.resolvedUrls.local[0]+'src/optics.js')
 const results=await page.evaluate(async()=>{
  const T=await import('/node_modules/three/build/three.module.js')
  const {createFilm}=await import('/src/optics.js')
  const renderer=new T.WebGLRenderer(),gl=renderer.getContext()
  const vertexShader='varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const daylight={value:1}
  const film=createFilm({daylight},vertexShader)
  const scene=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   vertexShader,fragmentShader:`
    void main(){
     float d=distance(gl_FragCoord.xy,vec2(64.,64.));
     gl_FragColor=vec4(d<2.?vec3(18.,12.,5.):vec3(.01),1.);
    }`
  }))
  scene.frustumCulled=false
  const camera=new T.OrthographicCamera()
  function render(size,type,samples){
   renderer.setSize(size,size)
   film.begin(renderer,size,size,type,samples)
   renderer.render(scene,camera)
   film.finish(renderer)
   const row=new Uint8Array(size*4)
   gl.readPixels(0,64,size,1,gl.RGBA,gl.UNSIGNED_BYTE,row)
   if(gl.getError()!==gl.NO_ERROR)throw Error('Film rendering failed')
   return [64,68,76,104].map(x=>row[x*4])
  }
  return [
   render(128,T.HalfFloatType,4),
   render(129,T.HalfFloatType),
   render(129,T.UnsignedByteType)
  ]
 })
 const [clear,cloudy,ldr]=results
 for(const [core,near,halo,dark] of [clear,cloudy]){
  assert.ok(core>near && near>halo && halo>dark+5 && dark>0,'Small HDR lights should retain a fading halo')
 }
 assert.ok(Math.abs(clear[2]-cloudy[2])<=2,'Resizing by one pixel should keep the halo stable')
 assert.ok(ldr[0]>200 && ldr[3]>0 && ldr[3]<30,'8-bit film should preserve highlights and shadows')
 console.log(results)
}finally{
 await browser.close()
 await server.close()
}
