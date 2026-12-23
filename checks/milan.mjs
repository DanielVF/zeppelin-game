import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {restore} from '../src/checkpoint.js'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
try{
 const page=await browser.newPage({viewport:{width:1100,height:720},deviceScaleFactor:Number(process.env.DPR||1)})
 page.setDefaultTimeout(120000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)})
 page.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text())}})
 await page.goto(new URL('milan.html',process.env.URL||'http://localhost:9341/').href)
 let frame=0
 async function capture(name){
  await page.waitForFunction(f=>+document.querySelector('canvas').dataset.frame>f,frame)
  frame=await page.evaluate(()=>+document.querySelector('canvas').dataset.frame)
  console.log(name,await page.locator('#info').innerText(),await page.evaluate(()=>performance.memory?.usedJSHeapSize))
  if(process.env.CAPTURES)await page.screenshot({path:process.env.CAPTURES+'/'+name+'.jpg',quality:92})
  assert.deepEqual(errors,[])
 }
 await capture('overview')
 console.log(await page.evaluate(()=>{
  const gl=document.querySelector('canvas').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return [gl.drawingBufferWidth,gl.drawingBufferHeight,ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)]
 }))
 assert.ok(await page.locator('#labels span:visible').count()>10)
 await page.keyboard.press('m')
 await capture('bare')
 assert.equal(await page.locator('#labels span:visible').count(),0)
 await page.keyboard.press('m')
 await capture('atlas')
 for(const name of ['duomo','north','south','seam','lake']){
  await page.selectOption('#view',name)
  await capture(name)
  if(name==='duomo'){
   await page.keyboard.press('m')
   await capture('duomo-bare')
   await page.keyboard.press('m')
   await capture('duomo-warm')
  }
 }
 assert.equal(await page.locator('#labels span:visible').count(),0)
 await page.selectOption('#place',{index:1})
 await page.click('#fly')
 await page.waitForFunction(()=>location.hash.startsWith('#flight=')&&document.querySelector('#tasks')?.textContent.includes('Jump'))
 const {flight}=restore(new URL(page.url()).hash)
 assert.equal(flight.spawn.north,-53446)
 await page.waitForFunction(hash=>location.hash!==hash,new URL(page.url()).hash)
 await page.keyboard.press('p')
 await page.waitForFunction(()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).flight.paused)
 if(process.env.CAPTURES)await page.screenshot({path:process.env.CAPTURES+'/flight.jpg'})
 await page.keyboard.press('m')
 await page.keyboard.press('5')
 await page.waitForSelector('.paper-map:visible')
 assert.equal(await page.locator('[data-zoom="0"]').textContent(),'Fit start')
 if(process.env.CAPTURES)await page.screenshot({path:process.env.CAPTURES+'/chart.jpg'})
 assert.deepEqual(errors,[])
}finally{await browser.close()}
