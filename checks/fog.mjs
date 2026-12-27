// Capture fog banks with the game renderer for before/after comparisons.
// Usage: node checks/fog.mjs <output directory> [view ...]
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {withVite} from './harness.mjs'

const morning=Date.UTC(2026,9,15,6,30),evening=Date.UTC(2026,9,15,16,10)
const dawn=Date.UTC(2026,5,21,4,16)
const shots={
 golden:{key:'golden',eye:[350,3900,440],target:[3550,120,-4660],worldTime:dawn},
 patch:{key:'golden',eye:[350,3900,300],target:[1500,130,-5200],fov:28,worldTime:dawn},
 low:{key:'golden',eye:[600,4350,130],target:[1500,130,-5200],worldTime:dawn},
 shower:{key:'shower',eye:[-6250,-260,220],target:[-5750,200,3660],worldTime:Date.UTC(2026,5,15,7)},
 bank:{key:'autumn',eye:[-6100,-2500,150],target:[-7000,40,600],worldTime:Date.UTC(2026,9,15,6,30)}
}
const [,,out='/tmp',...names]=process.argv
await withVite(async({page,url,errors})=>{
 page.setDefaultTimeout(0)
 await page.goto(url+'src/conditions.js')
 await page.evaluate(async()=>{
  document.body.innerHTML='<canvas id="scene" style="width:1600px;height:900px"></canvas>'
  const canvas=document.getElementById('scene')
  const draw=(await import('/src/world.js')).createWorld(canvas,{preview:true})
  const {scenario}=await import('/src/weather.js')
  const initial=(await import('/src/simulation.js')).start()
  window.capture=({key,eye:[east,north,alt],target,worldTime,fov,frames=1})=>{
   for(let i=0;i<frames;i++){
    const time=175+i/30
    draw({...initial,east,north,alt,worldTime:worldTime+i*33,time,weather:key?scenario(key):undefined},{target,fov})
   }
   return canvas.toDataURL('image/png').split(',')[1]
  }
 })
 for(const name of names.length?names:Object.keys(shots)){
  const begin=performance.now()
  const png=await page.evaluate(s=>window.capture(s),{...shots[name],frames:Number(process.env.FRAMES??1)})
  assert.deepEqual(errors,[])
  writeFileSync(out+'/'+name+'.png',Buffer.from(png,'base64'))
  console.log(name,((performance.now()-begin)/1000).toFixed(1)+' s')
 }
},{args:['--enable-unsafe-swiftshader','--disable-dev-shm-usage'],pageOptions:{viewport:{width:1600,height:900}}})
