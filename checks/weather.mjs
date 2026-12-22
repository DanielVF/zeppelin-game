import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'

const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0'}})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-dev-shm-usage']})
try{
 const url=await new Promise(resolve=>server.stdout.on('data',line=>{
  const match=/http:\/\/localhost:\d+/.exec(line)
  if(match)resolve(match[0])
 }))
 const page=await browser.newPage({viewport:{width:1100,height:760}})
 const errors=[]
 page.on('pageerror',err=>errors.push(err.message))
 await page.addInitScript(()=>{
  window.flight=()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).flight
 })
 await page.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>document.querySelector('#sky').style.display='none'))
 await page.goto(url)
 await page.waitForSelector('#s0:not(:empty)',{state:'attached'})
 if(!await page.evaluate(()=>flight().paused))await page.click('#pause')
 await page.waitForFunction(()=>flight().paused)
 await page.click('#conditions')
 assert.match(await page.textContent('#localDate'),/^\d{4}-\d\d-\d\d · \d\d:\d\d:\d\d/)
 assert.match(await page.textContent('#localWind'),/Wind from .* at .* m\/s/)
 assert.equal(await page.locator('dialog input, dialog select, dialog button:not(#close), #help').count(),0)
 await page.click('#close')
 await page.click('#sandbox')
 await page.click('#designSky')
 await page.selectOption('#wx-presets','golden')
 await page.waitForFunction(()=>document.querySelector('#wx-photo img').naturalWidth===928)
 await page.click('#wx-match')
 await page.waitForFunction(()=>document.querySelector('#clock').textContent==='06:16:00')
 await page.selectOption('#wx-presets','white')
 assert.equal(await page.isVisible('#wx-photo'),false)
 await page.waitForFunction(()=>flight().weather?.layers.length===2)
 await page.fill('#wx-base','420')
 await page.press('#wx-base','Tab')
 await page.click('#wx-key')
 await page.fill('#wx-top','920')
 await page.press('#wx-top','Tab')
 await page.waitForFunction(()=>flight().weather.layers[0].keys[0]?.top===920)
 await page.fill('#wx-name','Test bank')
 await page.click('#wx-save')
 await page.selectOption('#wx-presets','clear')
 await page.waitForFunction(()=>!flight().weather.layers.length)
 await page.selectOption('#wx-presets','@Test bank')
 await page.waitForFunction(()=>flight().weather.layers[0]?.base===420)
 await page.reload()
 await page.waitForSelector('#s0:not(:empty)',{state:'attached'})
 await page.click('#sandbox')
 await page.click('#designSky')
 assert.equal(await page.inputValue('#wx-base'),'420')
 assert.deepEqual(errors,[])
 console.log('Weather designer, keyframes, local presets and paused reload passed')
}finally{
 await browser.close()
 server.kill()
}
