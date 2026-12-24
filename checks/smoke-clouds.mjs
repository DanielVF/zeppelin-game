import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(server.resolvedUrls.local[0]+'src/conditions.js')
  const levels=await page.evaluate(async()=>{
    const {createClouds}=await import('/src/clouds.js')
    const {createSmoke}=await import('/src/smoke.js')
    const T=await import('/node_modules/three/build/three.module.js')
    // Look straight up through a dense layer spanning 100–300 metres.
    const renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true})
    renderer.setSize(64,64)
    const scene=new T.Scene(), camera=new T.PerspectiveCamera(45,1,1,49000)
    camera.rotation.x=Math.PI/2
    const light={daylight:{value:1},sunDir:{value:new T.Vector3(1,0,0)},moonDir:{value:new T.Vector3(0,-1,0)}}
    const {mesh}=createSmoke(scene,{light})
    const render=createClouds(light,mesh)
    const texture=new T.DataTexture(new Uint8Array([0,255,255,255]),1,1)
    texture.needsUpdate=true
    const field={kind:'breva',generated:true,low:100,high:300,visibility:15,detail:0,texture,
      air:{second:0,occupancy:0,darkness:0},east:0,north:0,span:5000,windEast:0,windNorth:0}
    const wall=new T.Mesh(new T.BoxGeometry(40,1,40),new T.MeshBasicMaterial({color:0xffffff}))
    wall.position.y=25
    scene.add(wall)
    mesh.geometry.instanceCount=1
    const {center,shape,shade}=mesh.geometry.attributes
    shape.setXYZW(0,20,20,0,0)
    shade.setXY(0,.01,1)
    function sample(height,blocked=false){
      wall.visible=blocked
      mesh.visible=height>0
      center.setXYZ(0,0,height,0)
      center.needsUpdate=true
      render(renderer,scene,camera,[field],0)
      const gl=renderer.getContext(),pixel=new Uint8Array(4)
      gl.readPixels(32,32,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
      return pixel[0]
    }
    return [sample(0),sample(50),sample(104),sample(400),sample(0,true),sample(50,true)]
  })
  assert.deepEqual(errors,[])
  const [cloud,front,inside,behind,wall,blocked]=levels
  assert(front+50<cloud,'near smoke should darken the cloud')
  assert(front<inside&&inside<cloud,'smoke just inside the cloud should fade partially')
  assert(Math.abs(behind-cloud)<10,'dense cloud should hide distant smoke')
  assert.equal(blocked,wall,'solid scenery should hide smoke')
}finally{
  await browser.close()
  await server.close()
}
