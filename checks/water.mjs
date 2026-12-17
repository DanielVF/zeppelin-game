import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

// Measure motion on the rendered lake without camera movement or changing light.
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const server=await createServer({server:{port:0}})
try{
  await server.listen()
  const page=await browser.newPage()
  page.on('console',m=>{if(m.type()==='error')console.error(m.text())})
  await page.route('**/water-test',route=>route.fulfill({contentType:'text/html',body:'<body></body>'}))
  await page.goto(server.resolvedUrls.local[0]+'water-test')
  const results=await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const {lakeMaterial}=await import('/src/landscape.js')
    const renderer=new T.WebGLRenderer()
    const size=256
    renderer.setSize(size,size)
    const camera=new T.OrthographicCamera(-32,32,32,-32,1,500)
    camera.position.y=150
    camera.rotation.x=-Math.PI/2
    const breeze=new T.DataTexture(new Uint8Array(8),2,1)
    const material=lakeMaterial({
      breeze:{value:breeze},breezeMix:{value:1},center:{value:new T.Vector2()},
      size:{value:new T.Vector2(size,size)},time:{value:0},
      sunDir:{value:new T.Vector3(.8,.6,0)},moonDir:{value:new T.Vector3(0,-1,0)},
      tint:{value:new T.Vector3(1,1,1)},daylight:{value:1}
    })
    const plane=new T.PlaneGeometry(64,64,64,1).rotateX(-Math.PI/2)
    plane.setAttribute('shore',new T.Float32BufferAttribute(new Float32Array(plane.attributes.position.count).fill(200),1))
    const lake=new T.Mesh(plane,material)
    function frame(time){
      material.uniforms.time.value=time
      renderer.render(lake,camera)
      const gl=renderer.getContext()
      const pixels=new Uint8Array(size*size*4)
      gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      return pixels
    }
    return [[0,0],[2,0],[-4,0],[0,4],[2,-2]].flatMap(([east,north])=>{
      // Adjacent halves of the same plane have opposite winds.
      breeze.image.data.set([128+16*east,128-16*north,0,0,128-16*east,128+16*north,0,0])
      breeze.needsUpdate=true
      const a=frame(0),b=frame(1/3)
      // 0.75 times wind speed for 1/3 s at four pixels per metre.
      function error(start,dx,dy){
        let sum=0
        for(let y=8;y<size-8;y++)for(let x=start+8;x<start+size/2-8;x++){
          const i=(y*size+x)*4+1
          sum+=Math.abs(a[i]-b[i+4*(dx+size*dy)])
        }
        return sum/((size-16)*(size/2-16))
      }
      return [1,-1].map(sign=>{
        const start=sign===1?0:size/2
        const dx=sign*east,dy=sign*north
        return {east:dx,north:dy,still:error(start,0,0),downwind:error(start,dx,dy),upwind:error(start,-dx,-dy)}
      })
    })
  })
  console.table(results)
  for(const {east,north,still,downwind,upwind} of results){
    if(!east&&!north)assert.equal(still,0)
    else assert.ok(downwind<still&&downwind<upwind)
  }
}finally{
  await server.close()
  await browser.close()
}
