// City views and measurements. VIEWS selects a subset so runs stay short.
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const views=(process.env.VIEWS||'M01,M02,trial-venezia,approach,all-trials').split(',')
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--enable-precise-memory-info']})
try{
 const page=await browser.newPage({viewport:{width:Number(process.env.W||1100),height:Number(process.env.H||720)}})
 page.setDefaultTimeout(90000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 const off=process.env.OFF??'overlay,controls'
 await page.goto(new URL(`milan.html?view=${views[0]}&off=${off}&${process.env.QUERY||''}`,process.env.URL||'http://localhost:9341/').href)
 // A shader or module failure should surface at once, not as a timeout.
 const ready=async()=>{
  const failed=setInterval(()=>errors.length&&page.close().catch(()=>{}),1000)
  try{await page.waitForFunction(()=>document.querySelector('canvas').dataset.scenery==='ready')}
  catch(error){throw errors.length?Error('Page failed: '+errors.join('\n')):error}
  finally{clearInterval(failed)}
 }
 await ready()
 const next=act=>page.evaluate(()=>+document.querySelector('canvas').dataset.frame).then(async f=>{
  await act()
  await page.waitForFunction(f=>+document.querySelector('canvas').dataset.frame>f,f)
  await ready()
 })
 for(const view of views){
  if(await page.locator('#view').inputValue()!==view)await next(()=>page.selectOption('#view',view))
  const frames=[]
  for(let i=0;i<Number(process.env.FRAMES||1);i++){
   await next(()=>page.evaluate(()=>document.querySelector('aside').dispatchEvent(new Event('input'))))
   frames.push(JSON.parse(await page.evaluate(()=>document.querySelector('canvas').dataset.profile)))
  }
  const {trials,ms,...last}=frames.at(-1),heap=await page.evaluate(()=>performance.memory?.usedJSHeapSize)
  console.log(view,JSON.stringify({ms:frames.map(f=>f.ms),...last,heapMB:Math.round(heap/1e6)}))
  if(process.env.CAPTURES)await page.screenshot({path:`${process.env.CAPTURES}/${view}.jpg`,quality:90})
  assert.deepEqual(errors,[])
 }
}finally{await browser.close()}
