import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 p.setDefaultTimeout(15000)
 await p.route('http://localhost:9341/',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text()).replace('<canvas','<canvas style="display:none"')})
 })
 await p.goto('http://localhost:9341/#mission-2')
 await p.click('.plan[data-route="1"]')
 await p.waitForSelector('#missionNumber:text("Preset 02")')
 await p.click('#primary')
 await p.click('[data-action="divert"]')
 await p.waitForSelector('.route:text("Bellagio")')
 await p.keyboard.press('5')
 await p.waitForSelector('.diversion:visible')
 await p.click('[data-zoom="0"]')
 await p.waitForSelector('.scale:text("5 km")')
 // Scale labels use rounded distances. Compare pixels per km across zooms.
 const scale=()=>p.locator('.scale').evaluate(el=>parseFloat(el.style.width)/parseFloat(el.textContent))
 const before=await scale()
 await p.click('[data-zoom="1"]')
 assert.ok(Math.abs(await scale()/before-1.5)<.01)
 await p.keyboard.press('p')
 await p.waitForSelector('#notice:text("Flight paused")')
 await p.reload()
 await p.waitForSelector('#notice:text("Flight paused")')
 await p.keyboard.press('1')
 await p.waitForSelector('.route:text("Bellagio")')
 await p.click('#brief')
 await p.click('[data-mission="1"]')
 await p.waitForSelector('#missionNumber:text("Preset 01")')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
