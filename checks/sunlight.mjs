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
    const renderer=new T.WebGLRenderer()
    const width=512,height=64
    renderer.setSize(width,height)
    const camera=new T.PerspectiveCamera(9,width/height,1,30000)
    camera.position.set(-5800,850,2000)
    const scene=new T.Scene()
    scene.background=new T.Color(.055,.09,.16)
    // Sweep through the old dot(ray,sun) = 0.25 cutoff on a uniform sky.
    const sun=new T.Vector3(.8,.55,-.25).normalize()
    const light={sunDir:{value:sun},moonDir:{value:sun.clone().negate()},
      hazeColor:{value:new T.Vector3(.4,.5,.6)},daylight:{value:1},
      moonlight:{value:0},twilight:{value:0},winter:{value:0}}
    const render=createClouds(light)
    // An empty bank enables the full atmospheric pass without obscuring the gradient.
    const texture=new T.DataTexture(new Uint8Array(4),1,1)
    texture.needsUpdate=true
    render(renderer,scene,camera,[{generated:true,kind:'breva',texture,east:0,north:0,
      span:24000,low:0,high:300,visibility:4200,detail:0,windEast:0,windNorth:0,
      air:{second:0,occupancy:0,darkness:0}}],0)
    const gl=renderer.getContext()
    const data=new Uint8Array(width*height*4)
    gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data)
    const red=x=>Array.from({length:10},(_,j)=>data[4*((27+j)*width+x)]).reduce((a,b)=>a+b)/10
    const slopes=Array.from({length:100},(_,j)=>Math.abs(red(210+j)-red(206+j)))
    return {maxJump:Math.max(...slopes),contrast:red(340)-red(172)}
  })
  assert.deepEqual(errors,[])
  console.log(result)
  assert(result.contrast>3,'sunward scattering should be visible')
  assert(result.maxJump<3,'sunlight should fade smoothly across the view')
}finally{
  await browser.close()
  await server.close()
}
