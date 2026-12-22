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
  const result=await page.evaluate(async()=>{
    const T=await import('/node_modules/three/build/three.module.js')
    const {createClouds}=await import('/src/clouds.js')
    const {flightRenderer,lake}=await import('/src/world.js')
    const renderer=flightRenderer()
    const gl=renderer.getContext()
    // Hold the centre of a Pigra shutter in view while crossing depth bins.
    // Zoom isolates depth errors from aliasing at the edges of the shutter.
    const {buildTown}=await import('/src/towns/build.js')
    const {plans}=await import('/src/towns/plans.js')
    const {default:details}=await import('/src/towns/inland-details.js')
    const blocks=buildTown(plans.get('Pigra'),details.Pigra).getObjectByName('Town blocks')
    const houses=new T.Scene()
    blocks.material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
    houses.add(blocks)
    const target=new T.Vector3().fromArray(blocks.userData.lights)
    const eye=new T.PerspectiveCamera(49,1,1,49000)
    const pixel=new Uint8Array(4)
    renderer.setSize(128,128)
    for(const [near,distance] of [[1,300],[1,2500],[.12,1500]]){
      eye.near=near
      eye.zoom=distance/10
      eye.updateProjectionMatrix()
      for(let i=0;i<40;i++){
        eye.position.copy(target)
        eye.position.z-=distance+i*.13
        eye.lookAt(target)
        renderer.render(houses,eye)
        gl.readPixels(64,64,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
        if(pixel[0]<40||pixel[0]>120)throw Error('Pigra shutter lost at '+distance+' m, red='+pixel[0])
      }
    }
    const width=512,height=64
    renderer.setSize(width,height)
    const camera=new T.PerspectiveCamera(9,width/height,1,30000)
    const scene=new T.Scene()
    const sun=new T.Vector3(.8,.55,-.25).normalize()
    const light={sunDir:{value:sun},moonDir:{value:sun.clone().negate()},
      hazeColor:{value:new T.Vector3(.4,.5,.6)},daylight:{value:1},
      moonlight:{value:0},twilight:{value:0},winter:{value:0}}
    const render=createClouds(light)
    // An empty bank enables the full atmospheric pass without obscuring the gradient.
    const texture=new T.DataTexture(new Uint8Array(4),1,1)
    texture.needsUpdate=true
    const bank=[{generated:true,kind:'breva',texture,east:0,north:0,
      span:24000,low:0,high:300,visibility:4200,detail:0,windEast:0,windNorth:0,
      air:{second:0,occupancy:0,darkness:0}}]
    // Project a repeated window pattern with a four-pixel pitch and
    // slide it by one pixel. Its average brightness should stay steady.
    camera.position.set(0,0,0)
    const unit=2*Math.tan(camera.fov*Math.PI/360)*100/height
    scene.background=new T.Color(.65,.52,.38)
    const windows=new T.InstancedMesh(new T.PlaneGeometry(2.5*unit,3*unit),
      new T.MeshBasicMaterial({color:0x242424}),128)
    for(let i=0;i<128;i++)windows.setMatrixAt(i,new T.Matrix4().makeTranslation((4*i-256)*unit,0,-100))
    scene.add(windows)
    const data=new Uint8Array(256*4)
    const direct=[[],bank,[]].map(fields=>{
      const levels=[]
      for(let i=0;i<8;i++){
        windows.position.x=i/8*unit
        render(renderer,scene,camera,fields,0)
        gl.readPixels(128,32,256,1,gl.RGBA,gl.UNSIGNED_BYTE,data)
        const red=data.filter((_,j)=>j%4===0)
        levels.push(red.reduce((a,b)=>a+b)/red.length)
      }
      return {variation:Math.max(...levels)-Math.min(...levels),mean:levels.reduce((a,b)=>a+b)/8}
    })
    const {windAir}=await import('/src/weather.js')
    const {water,reflect}=lake(scene,light,render)
    const surface=water.materialAt(0)
    const plane=new T.PlaneGeometry(500,500).rotateX(-Math.PI/2)
    plane.computeBoundingBox()
    water.add(new T.Mesh(plane,surface))
    const state={time:0,worldTime:Date.UTC(2026,5,15,7)}
    const air=windAir(state)
    // Pan past the same pattern at four reflection texels per window.
    windows.scale.set(2,2,1)
    windows.position.set(0,2*unit,0)
    camera.position.y=unit
    const reflected=[[],bank,[]].map(fields=>{
      const levels=[]
      for(let i=0;i<8;i++){
        camera.position.x=i/8*2*unit
        reflect(renderer,camera,state,air,fields,'clear')
        const target=surface.uniforms.reflection.value.renderTarget
        renderer.readRenderTargetPixels(target,0,target.height/2-2,256,1,data)
        const red=data.filter((_,j)=>j%4===0)
        levels.push(red.reduce((a,b)=>a+b)/red.length)
      }
      return {variation:Math.max(...levels)-Math.min(...levels),mean:levels.reduce((a,b)=>a+b)/8}
    })
    return [...direct,...reflected]
  })
  assert.deepEqual(errors,[])
  console.log(result)
  for(const {variation,mean} of result){
    assert(mean>50 && mean<200)
    assert(variation<20,'window rows should not pulse during a slow pan')
  }
}finally{
  await browser.close()
  await server.close()
}
