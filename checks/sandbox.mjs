import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {restore} from '../src/checkpoint.js'

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:1100,height:760}})
 const errors=[]
 p.on('pageerror',e=>{console.error(e);errors.push(e)})
 p.setDefaultTimeout(10000)
 const flight=()=>restore(new URL(p.url()).hash)?.flight
 await p.route("**/",async route=>{
   const response=await route.fetch()
   await route.fulfill({response,body:(await response.text()).replace("<canvas","<canvas style='display:none'")})
 })
 await p.goto(process.env.URL||'http://localhost:9341/')
 await p.waitForSelector('#tasks:text("Jump")')
 assert.equal(flight().mission,0)
 await p.click('#sandbox')
 await p.selectOption('#place',{label:'Bellagio'})
 await p.fill('[name=alt]','600')
 await p.fill('[name=heading]','45')
 await p.fill('[name=speed]','30')
 await p.selectOption('#skyPreset','spring')
 await p.selectOption('#flightTime','Night')
 await p.fill('#flightName','Evening')
 await p.click('#storeFlight')
 await p.waitForSelector('#savedStatus:text("saved")')
 await p.selectOption('#library','3')
 await p.click('[data-mission="3"]')
 await p.waitForSelector('#tasks:text("Train")')
 await p.click('#sandbox')
 await p.selectOption('#library','@Evening')
 await p.click('#setup .gold')
 await p.waitForSelector('#clock:text("22:00")')
 assert.equal(flight().mission,0)
 assert.equal(flight().spawn.heading,45)
 assert.equal(flight().spawn.speed,30)
 assert.equal(flight().spawn.alt,600)
 assert.equal(flight().weather.layers[0].kind,'cumulus')
 const start=flight().spawn
 await p.reload()
 await p.waitForSelector('#tasks:text("Jump")')
 assert.deepEqual(flight().spawn,start)
 await p.click('#primary')
 assert.equal(await p.locator('#deliver').count(),0)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
