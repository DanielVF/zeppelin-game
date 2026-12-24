import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage()
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await page.goto(server.resolvedUrls.local[0]+'src/plate.js')
 const samples=await page.evaluate(async()=>{
   const T=await import('/node_modules/three/build/three.module.js')
   const {plateOptics}=await import('/src/plateOptics.js')
   const {initialRig}=await import('/src/plate.js')
   const renderer=new T.WebGLRenderer({logarithmicDepthBuffer:true})
   renderer.setSize(360,260)
   const camera=new T.PerspectiveCamera(36,18/13,1,49000)
   const color=new T.DataTexture(new Uint8Array([255,0,0,255,0,255,0,255,0,0,255,255,80,80,80,255]),2,2)
   const depth=new T.DataTexture(new Uint8Array([180,0,0,255]),1,1)
   color.needsUpdate=depth.needsUpdate=true
   const pass=plateOptics(),gl=renderer.getContext()
   function sample(rig,printing=true,x=90,y=65,outdoors=false){
     pass(renderer,camera,{...initialRig,bridgeX:-.62,bridgeZ:-.63,...rig},{speed:0,time:0},printing,color,depth,null,outdoors)
     const pixel=new Uint8Array(4)
     gl.readPixels(x,y,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
     return [...pixel]
   }
   // Sharp red post at 2 m before a green field at 1 km. Measure how far
   // the edge spreads and whether the post bleeds over the blurred field.
   const at=z=>Math.log2(1+z)/Math.log2(camera.far+1)
   const tint=(near,far)=>{
     const t=new T.DataTexture(Float32Array.from({length:360*260*4},(_,i)=>(i%1440<720?near:far)[i%4]),360,260,T.RGBAFormat,T.FloatType)
     t.needsUpdate=true
     return t
   }
   const edge=tint([1,0,0,1],[0,1,0,1]),steps=tint([at(2),0,0,1],[at(1000),0,0,1])
   function across(rig){
     pass(renderer,camera,{...initialRig,shutter:3,...rig},{speed:0,time:0},false,edge,steps,null,true)
     const row=new Uint8Array(360*4)
     gl.readPixels(0,130,360,1,gl.RGBA,gl.UNSIGNED_BYTE,row)
     // The glass is reversed, so the red post is on the right.
     let mixed=0
     for(let x=0;x<360;x++){
       // Ignore the faint veil that the frosted glass adds to every pixel.
       const [r,g]=row.subarray(x*4)
       if(Math.min(r,g)>.4*Math.max(r,g))mixed++
     }
     return mixed
   }
   const edges={close:across({focus:100,iris:0}),distant:across({focus:0,iris:0}),stopped:across({focus:0,iris:3})}
   return {edges,red:sample({}),green:sample({},true,270),glass:sample({},false,270,195),
     openGlass:sample({iris:0},false,270,195),stoppedGlass:sample({iris:5},false,270,195),
     slowGlass:sample({shutter:0},false,270,195),
     dark:sample({iris:7},true,270),white:sample({shutter:0},true,270),
     shore:sample({yaw:180},true,90,65,true),aft:sample({yaw:180}),post:sample({bridgeX:-1.19},true,180,130),
     // Same ray passes through an upright from the aisle and clears it
     // when the front element is over the sill, both on glass and on paper.
     aisle:sample({bridgeX:-1,bridgeZ:-.3,pitch:0},true,59,130),
     window:sample({bridgeX:-1,bridgeZ:-.89,pitch:0},true,59,130),
     windowGlass:sample({bridgeX:-1,bridgeZ:-.89,pitch:0},false,300,129),
     clear:sample({},true,180,130)}
 })
 assert.deepEqual(errors,[])
 const {red,green,glass,dark,white,aft,post,clear}=samples
 assert.ok(red[0]<green[0]&&glass[0]>glass[1]*2)
 // Focused on the post, its edge stays clean. Focused on the distance, the
 // post itself softens, and stopping down sharpens it again.
 console.log(samples.edges)
 assert.ok(samples.edges.close<=1)
 assert.ok(samples.edges.distant>samples.edges.stopped)
 assert.deepEqual(glass,samples.slowGlass)
 assert.ok(samples.stoppedGlass[0]<glass[0]&&glass[0]<samples.openGlass[0])
 assert.ok(dark[0]<green[0]&&green[0]<white[0])
 assert.ok(clear[0]>0)
 assert.deepEqual(samples.shore,red)
 assert.ok(samples.window[0]>0&&samples.windowGlass[0]>0)
 // Unexposed paper prints as the deepest purple-brown, not neutral black.
 for(const p of [aft,post,samples.aisle])assert.deepEqual(p,aft)
 assert.ok(aft[0]<45&&aft[0]>aft[2]&&aft[2]>aft[1])
 const warmth=p=>p[0]/p[1]
 assert.ok(warmth(dark)>warmth(green)&&warmth(green)>warmth(white))
 console.log(samples)
 await page.evaluate(async()=>{
   document.body.innerHTML='<canvas id="sky"></canvas>'
   await import('/src/ui.css')
   const {photographer}=await import('/src/photographer.js')
   const view={station:7},canvas=document.querySelector('#sky')
   const app=photographer(view,canvas,()=>app.show(false))
   app.show(true)
   window.stationTest={app,view}
 })
 const mounted=page.locator('.lensRack [aria-pressed=true]')
 assert.equal(await page.locator('.lensRack button').count(),3)
 assert.equal(await mounted.getAttribute('data-lens'),'200')
 for(const lens of [120,300,200]){
   await page.locator('[data-lens="'+lens+'"]').click()
   assert.equal(await mounted.count(),1)
   assert.equal(await mounted.getAttribute('data-lens'),String(lens))
   assert.equal(await page.evaluate(()=>window.stationTest.view.rig.lens),lens)
 }
 const screen=page.locator('#cloth .screen')
 await screen.hover()
 await page.mouse.down({button:'right'})
 await page.mouse.wheel(0,-100)
 await page.waitForFunction(()=>window.stationTest.view.rig.focus===17)
 assert.ok(await page.locator('.loupe').isVisible())
 await page.mouse.up({button:'right'})
 await page.locator('.loupe').waitFor({state:'hidden'})
 const dial=page.locator('[data-wheel="iris"]')
 await dial.hover()
 await page.mouse.wheel(0,-100)
 await page.waitForFunction(()=>window.stationTest.view.rig.iris===3)
 await dial.dblclick()
 assert.equal(await dial.locator('strong').textContent(),'ƒ/8')
 const rail=page.locator('.focusRack input')
 const bounds=await rail.boundingBox()
 const glassBounds=await screen.boundingBox()
 assert.ok(bounds.height>glassBounds.height*.85)
 await rail.click({position:{x:bounds.width/2,y:bounds.height*.75}})
 assert.ok(await page.evaluate(()=>window.stationTest.view.rig.focus>70))
 const tilt=await page.locator('[data-wheel=tilt]').boundingBox()
 for(const key of ['tilt','shift','rise']){
   const control=page.locator('[data-wheel='+key+']')
   assert.doesNotMatch(await control.innerText(),/[0-9°]/)
   if(key!=='tilt')assert.ok(tilt.width>(await control.boundingBox()).width*1.4)
 }
 await page.locator('.release').hover()
 await page.mouse.down()
 await page.mouse.up()
 await page.waitForTimeout(240)
 assert.equal(await page.evaluate(()=>window.stationTest.view.exposing),false)
 await page.mouse.down()
 await page.waitForFunction(()=>window.stationTest.view.exposing)
 await page.mouse.up()
 await page.evaluate(()=>{
   if(!window.stationTest.view.exposing)throw Error('Shutter did not fire')
   window.stationTest.app.capture()
 })
 await page.locator('.proof').click()
 await page.locator('.back').click()
 assert.equal(await page.locator('body > #sky').count(),1)
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 await server.close()
}
