// Click everything that hangs in the cabin. The game and the cabin are real,
// but a plain sky stands in for the landscape, which takes minutes to draw
// without a GPU. Supply a path prefix to save what the captain sees.
import assert from 'node:assert/strict'
import {checkpoint} from '../src/checkpoint.js'
import {start} from '../src/simulation.js'
import {domes} from '../src/cabinFittings.js'
import {recorders} from '../src/recorders.js'
import {vault,wallFront} from '../src/cabinShell.js'
import {withVite} from './harness.mjs'

const scenery=three=>`
 import * as T from ${three}
 import {createBridge,bridgeEye} from '/src/gondola.js'
 import {windAir} from '/src/weather.js'
 export function createWorld(canvas,{placeGlasses,wallChart,flightLog,bindPicker}){
  const renderer=new T.WebGLRenderer({canvas}),bridge=createBridge(wallChart,flightLog)
  const ship=new T.Group(),camera=new T.PerspectiveCamera(72,1,.1,100),offset=new T.Vector3(),value=v=>({value:v})
  bindPicker(bridge.pick)
  let drawn
  return (state,view)=>{
   const key=JSON.stringify([view,state.time])
   if(key===drawn)return
   drawn=key
   const w=canvas.clientWidth,h=canvas.clientHeight,air=windAir(state),haze=new T.Color(.5,.7,.8).multiplyScalar(.01+.99*air.daylight)
   renderer.setSize(w*.4,h*.4,false);renderer.setClearColor(haze);renderer.clear()
   camera.aspect=w/h;camera.zoom=view.zoom;camera.updateProjectionMatrix()
   camera.rotation.set(view.pitch*Math.PI/180-.105,-view.yaw*Math.PI/180,0,'YXZ');camera.updateMatrixWorld()
   const sky={sunDir:value(new T.Vector3(air.east,air.elevation,air.south)),moonDir:value(new T.Vector3(0,-1,0)),hazeColor:value(haze),daylight:value(air.daylight),
    twilight:value(air.twilight),moonlight:value(0),winter:value(air.winter),hazeScale:value(1),snowline:value(air.snowline)}
   bridge.prepare(renderer,camera,{ship,sky,air,lamps:view.lamps,reading:view.reading},bridgeEye(offset,view),{...state,pitch:0,roll:0},view.rig)
   bridge.render(renderer,placeGlasses)
  }
 }`
const shots=process.argv[2],width=1280,height=800,rad=Math.PI/180
const view={station:1,external:false,bridgeX:0,bridgeZ:2.9,yaw:0,pitch:6,zoom:1}
await withVite(async({page,url,errors})=>{
 page.setDefaultTimeout(40000)
 await page.route('**/src/world.js*',async route=>{
   const response=await route.fetch(),[three]=/"[^"]*\/three\.js[^"]*"/.exec(await response.text())
   await route.fulfill({response,body:scenery(three)})
 })
 const worldStart=Date.UTC(2026,5,15,process.env.NIGHT?22:8)
 await page.goto(url+checkpoint({...start(),paused:true,worldStart},view))
 const sky=page.locator('#sky')
 // Screen position of a point on the bridge, from the captain's pose.
 async function hover([x,y,z],hint){
   const box=await sky.boundingBox(),tilt=view.pitch*rad-.105
   const dy=y,dz=view.bridgeZ-z,far=dz*Math.cos(tilt)+dy*Math.sin(tilt),up=dy*Math.cos(tilt)-dz*Math.sin(tilt)
   const k=box.height/2/Math.tan(36*rad)/far
   const at=[box.x+box.width/2+(x-view.bridgeX)*k,box.y+box.height/2-up*k]
   for(let i=0;;i++){
     await page.mouse.move(at[0]+i%2,at[1])
     const [title,over]=await page.evaluate(([x,y])=>[document.querySelector('#sky').title,document.elementFromPoint(x,y)?.id],at)
     if(title.startsWith(hint))break
     assert.ok(i<60,`${hint} not found. The pointer is over #${over} and reads “${title}”`)
     await page.waitForTimeout(500)
   }
   return at
 }
 const click=at=>page.mouse.click(...at)
 const saved=()=>page.evaluate(()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view)
 const lamp=await hover([domes[0][0],vault(domes[0][0])-.05,domes[0][1]],'Dome lamp')
 if(shots)await page.screenshot({path:shots+'dark.png'})
 await click(lamp)
 await page.waitForFunction(()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view.lamps[0])
 if(shots){await page.waitForTimeout(1500);await page.screenshot({path:shots+'lit.png'})}
 await click(lamp)
 console.log('Dome lamp switched on and off')
 for(const [i,hint] of ['Barograph','Thermograph'].entries()){
   await click(await hover(recorders[i].at,hint))
   if(shots&&!i){await page.waitForTimeout(1500);await page.screenshot({path:shots+'barograph.png'})}
   await page.keyboard.press('Escape')
 }
 // Escape came back to the same spot, so the next aim is still true.
 console.log('Stepped up to both recorders and back')
 await click(await hover([-1.13,-.16,wallFront+.16],'Speaking tube'))
 await page.waitForFunction(()=>document.querySelector('nav button.active')?.textContent.startsWith('Engineering'))
 console.log('The speaking tube leads to Engineering')
 assert.equal((await saved()).station,4)
 assert.deepEqual(errors,[])
},{pageOptions:{permissions:['local-network-access'],viewport:{width,height}},logErrors:true})
