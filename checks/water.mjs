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
    const swell=new T.DataTexture(new Uint8Array(4).fill(128),1,1)
    const reflection=new T.DataTexture(new Uint8Array([127,166,190,255]),1,1)
    swell.needsUpdate=reflection.needsUpdate=true
    const material=lakeMaterial({
      breeze:{value:breeze},breezeMix:{value:1},center:{value:new T.Vector2()},breezeSpan:{value:64},
      swellWind:{value:swell},swellMix:{value:1},swellCenter:{value:new T.Vector2()},
      rainArea:{value:new T.Vector3()},reflection:{value:reflection},
      size:{value:new T.Vector2(size,size)},time:{value:0},
      sunDir:{value:new T.Vector3(.8,.6,0)},moonDir:{value:new T.Vector3(0,-1,0)},
      tint:{value:new T.Vector3(1,1,1)},daylight:{value:1},
      twilight:{value:0},moonlight:{value:0},winter:{value:0},hazeColor:{value:new T.Vector3(.55,.7,.82)}
    })
    const plane=new T.PlaneGeometry(64,64,64,1).rotateX(-Math.PI/2)
    plane.setAttribute('shore',new T.Float32BufferAttribute(new Float32Array(plane.attributes.position.count).fill(200),1))
    let lake=new T.Mesh(plane,material)
    function frame(time,view=camera){
      material.uniforms.time.value=time
      renderer.render(lake,view)
      const gl=renderer.getContext()
      const pixels=new Uint8Array(size*size*4)
      gl.readPixels(0,0,size,size,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      return pixels
    }
    const motion=[[0,0],[1,0],[2,0],[-4,0],[0,4],[2,-2]].flatMap(([east,north])=>{
      // Adjacent halves of the same plane have opposite winds.
      breeze.image.data.set([128+7*east,128-7*north,128,128,128-7*east,128+7*north,128,128])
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

    function meanDelta(a,b){
      let sum=0,count=0
      for(let y=100;y<150;y++)for(let x=100;x<150;x++){
        const i=4*(y*size+x)+1
        sum+=b[i]-a[i]
        count++
      }
      return sum/count
    }
    breeze.image.data.fill(128)
    breeze.needsUpdate=true
    swell.image.data[0]=170
    swell.needsUpdate=true
    const frameAtRest=frame(0)
    const residual=frame(1/3).reduce((sum,value,i)=>sum+Math.abs(value-frameAtRest[i]),0)

    // A captain at 200 m gets broad contrast in the lake at 900 m range
    // even after the ripples are smaller than one pixel.
    const farView=new T.PerspectiveCamera(42,1,1,2500)
    farView.position.set(0,200,0)
    farView.lookAt(0,0,-900)
    const widePlane=new T.PlaneGeometry(3000,2300).rotateX(-Math.PI/2).translate(0,0,-1150)
    widePlane.setAttribute('shore',new T.Float32BufferAttribute([400,400,400,400],1))
    lake=new T.Mesh(widePlane,material)
    material.uniforms.breezeSpan.value=9600
    const lowRelief=new T.DataTexture(new Uint8Array(1),1,1,T.RedFormat)
    lowRelief.needsUpdate=true
    material.uniforms.relief.value=lowRelief
    swell.image.data.fill(128)
    swell.needsUpdate=true
    const visibility=[1,-1].map(side=>{
      material.uniforms.sunDir.value.set(0,200,side*900).normalize()
      breeze.image.data.fill(128)
      breeze.needsUpdate=true
      const smooth=frame(0,farView)
      breeze.image.data.set([163,128,128,128,163,128,128,128])
      breeze.needsUpdate=true
      return meanDelta(smooth,frame(0,farView))
    })
    return {motion,residual:residual/(size*size*4),visibility}

  })
  console.table(results.motion)
  console.log({residual:results.residual,visibility:results.visibility})
  for(const {east,north,still,downwind,upwind} of results.motion){
    if(!east&&!north)assert.equal(still,0)
    else {
      assert.ok(downwind<still&&downwind<upwind)
      // Check contrast as well as direction. Almost invisible ripples
      // can still travel at exactly the expected speed.
      if(Math.abs(east)===1)assert.ok(still>.4,'light breeze should break up the mirror finish')
    }
  }
  assert.ok(results.residual>.1)
  assert.ok(results.visibility[0]<-2&&results.visibility[1]>2)
}finally{
  await server.close()
  await browser.close()
}
