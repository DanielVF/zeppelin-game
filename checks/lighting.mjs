import {views} from '../src/weatherScenes/views.js'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const shots=[
 ...Object.entries(views).map(([key,v])=>[
  key,...(key==='golden'?[928,522]:[960,540]),...v.eye,v.target,v.time,v.elapsed,key==='alpine'?.93:.95
 ]),
 ['clear',840,472,-6250,-260,200,[-5750,200,3660],Date.UTC(2026,5,15,7),0,.95],
 ['clear',840,472,-6250,-260,200,[-5750,200,3660],Date.UTC(2026,0,3,21),0,.95]
]
const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',error=>errors.push(error.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0]+'src/conditions.js')
 await page.evaluate(async()=>{
  document.body.innerHTML='<canvas id="scene"></canvas>'
  const canvas=document.getElementById('scene')
  const draw=(await import('/src/world.js')).createWorld(canvas,{preview:true})
  const {scenario}=await import('/src/weather.js')
  const initial=(await import('/src/simulation.js')).start()
  window.capture=([key,w,h,east,north,alt,target,worldTime,time,quality])=>{
   canvas.style.cssText='width:'+w+'px;height:'+h+'px'
   draw({...initial,east,north,alt,worldTime,time,weather:scenario(key)},{target})
   return canvas.toDataURL('image/jpeg',quality).split(',')[1]
  }
 })
 for(const shot of shots){
  const jpeg=await page.evaluate(s=>window.capture(s),shot)
  assert.deepEqual(errors,[])
  const name=shot===shots.at(-1)?'night':shot[0]
  writeFileSync((process.argv[2]||'/tmp')+'/'+name+'-after.jpg',Buffer.from(jpeg,'base64'))
  console.log(name)
 }
}finally{
 await browser.close()
 await server.close()
}
