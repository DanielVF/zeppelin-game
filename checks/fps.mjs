import {chromium} from 'playwright'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:480,height:320}})
 const errors=[]
 page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 // Start before the first animation frame and observe changes in-page so
 // slow software rendering doesn't race Playwright's input events.
 await page.addInitScript(()=>{
  // Test the UI and Three.js counters without rasterizing millions of triangles on SwiftShader.
  for(const name of ["drawElements","drawArrays","drawElementsInstanced","drawArraysInstanced"])
   WebGL2RenderingContext.prototype[name]=()=>{}
  window.addEventListener('DOMContentLoaded',()=>{
   const button=document.querySelector('#fps'),panel=document.querySelector('#timings')
   const press=()=>document.body.dispatchEvent(new KeyboardEvent('keydown',{key:'f',bubbles:true}))
   const observer=new MutationObserver(()=>{
    if(panel.innerText.includes('World')){
     observer.disconnect()
     window.report=panel.innerText
     press()
    }else if(/^<?\d+ FPS$/.test(panel.innerText.trim()))press()
   })
   observer.observe(panel,{childList:true})
   button.click()
  })
 })
 await page.goto(server.resolvedUrls.local[0],{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>window.report,null,{timeout:120000,polling:100})
 const report=await page.evaluate(()=>window.report)
 console.log(report)
 assert.match(report,/[1-9]\d* calls/)
 assert.ok(await page.locator('#timings').isHidden())
 assert.deepEqual(errors,[])
}finally{
 await browser.close()
 await server.close()
}
