// Isolate crown motion from moving shadows, smoke and the camera.
import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'src/conditions.js')
  const motion=await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const {vegetationWind,foliageGLSL}=await import('/src/vegetation.js')
    const renderer=new T.WebGLRenderer()
    const count=128
    renderer.setSize(count,1)
    const {uniforms}=vegetationWind()
    const material=new T.ShaderMaterial({
      uniforms,
      vertexShader:'void main(){gl_Position=vec4(position,1.);}',
      fragmentShader:foliageGLSL+`
        void main(){
          vec2 root=vec2(gl_FragCoord.x*13.,40.);
          vec3 flow=foliageFlow(root);
          vec2 bend=bendAt(root,flow,2.3);
          gl_FragColor=vec4(.5+.25*bend,.5+.5*flow.z,1.);
        }`
    })
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
    mesh.frustumCulled=false
    const camera=new T.Camera()
    const gl=renderer.getContext()
    function frame(t){
      uniforms.leafTime.value=t
      renderer.render(mesh,camera)
      const pixels=new Uint8Array(count*4)
      gl.readPixels(0,0,count,1,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      return pixels
    }
    return [0,1,6,-6].map(speed=>{
      const texture=uniforms.leafWind.value
      for(let i=0;i<texture.image.data.length;i+=4)texture.image.data[i]=128+7*speed
      texture.needsUpdate=true
      const a=frame(0),b=frame(.8)
      let bend=0,sway=0
      for(let i=0;i<a.length;i+=4){
        bend+=a[i]-127.5
        sway+=Math.abs(a[i]-b[i])
      }
      return {speed,bend:bend/count,sway:sway/count}
    })
  })
  // View one fir side-on in both detail levels. Compare the same lower
  // branches above and below the snowline, with haze and wind held fixed.
  const firs=await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const {forestRenderer,forestDetailLayer}=await import('/src/forest.js')
    const {vegetationWind}=await import('/src/vegetation.js')
    const {hillsideMaterial}=await import('/src/landscape.js')
    const renderer=new T.WebGLRenderer({alpha:true})
    renderer.setSize(100,200)
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-5,5,10,-10,1,1500)
    camera.layers.enable(forestDetailLayer)
    const light={...vegetationWind().uniforms,forestZoom:{value:1},winter:{value:1},
      daylight:{value:1},snowline:{value:0},sunDir:{value:new T.Vector3(0,.8,.6)},
      seasonTint:{value:new T.Vector3(1,1,1)},hazeScale:{value:0}}
    const forest=forestRenderer(scene,light,hillsideMaterial(light).uniforms.grain.value)
    const tile=forest({x:0,n:0,mesh:{},woods:{
      scatter(g,f,plant,distant){if(!distant)plant(0,0,1000,20,true)}
    }})
    function lowerBranches(snowline){
      light.snowline.value=snowline
      renderer.render(scene,camera)
      const gl=renderer.getContext(),pixels=new Uint8Array(100*30*4)
      gl.readPixels(0,50,100,30,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      let bright=0,visible=0
      for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]){
        visible++
        if(pixels[i]>150)bright++
      }
      return bright/visible
    }
    return [100,800].map(distance=>{
      camera.position.set(0,1010,distance)
      tile.update({position:camera.position,zoom:1})
      return {distance,bare:lowerBranches(1400),light:lowerBranches(995),heavy:lowerBranches(750)}
    })
  })
  console.table(firs)
  for(const fir of firs){
    assert.equal(fir.bare,0)
    assert(fir.light>.1&&fir.heavy>fir.light&&fir.heavy<1)
  }
  assert.deepEqual(errors,[])
  console.table(motion)
  const [calm,light,strong,reverse]=motion
  assert.equal(calm.sway,0)
  assert(light.sway>1&&strong.sway>light.sway)
  assert(strong.bend>light.bend&&light.bend>0&&reverse.bend<0)
}finally{
  await browser.close()
  await server.close()
}
