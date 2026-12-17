import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
const server=spawn(process.env.PYTHON || process.execPath, [process.env.PYTHON ? 'server.py' : 'server.mjs'],{env:{...process.env,PORT:'0'}})
const url=await new Promise(resolve=>server.stdout.on('data',line=>{
 const match=/http:\/\/localhost:\d+/.exec(line)
 if(match)resolve(match[0])
}))
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-gpu','--disable-dev-shm-usage']})
const errors=[]
async function open(){
 const p=await b.newPage({permissions:["local-network-access"],viewport:{width:960,height:620}})
 p.on('pageerror',e=>errors.push(e.message))
 // Exercise station UI, worker and real peers without rendering six concurrent scenes.
 await p.route(url+'/',async route=>{
  const response=await route.fetch()
  await route.fulfill({response,body:(await response.text()).replace('<canvas','<canvas style="display:none"')})
 })
 await p.goto(url)
 await p.waitForSelector('#s0:not(:empty)',{state:'attached'})
 await p.addStyleTag({content:'*{backdrop-filter:none!important;filter:none!important;box-shadow:none!important}'})
 await p.click('#crew')
 return p
}
try{
 const host=await open()
 await host.click('#host')
 await host.waitForSelector('#leave')
 const code=(await host.locator('main h3').textContent()).split(' ')[1]
 await host.click('#close')
 const guests=[]
 for(let i=0;i<5;i++){
  const p=await open()
  await p.fill('#name','Crew '+i)
  await p.fill('#code',code)
  await p.click('#join')
  await p.waitForSelector('dialog',{state:'hidden'})
  console.log("Guest",i+1);guests.push(p)
  if(i<4){
    await p.waitForFunction(count=>document.querySelector('#count').textContent===count+' / 6',i+2)
    await p.keyboard.press(String(i+2))
    await p.waitForSelector(['#plus:enabled','#minus:enabled','#astern:enabled','#chart select:enabled'][i])
  }
 }
 await host.waitForFunction(()=>document.querySelector('#count').textContent==='6 / 6')
 const [helm,alt,eng,nav,observer]=guests
 await helm.click('#plus')
 await host.waitForTimeout(300);await host.click('#primary')
 assert.equal(await host.inputValue('#hd'),'176')
 await host.click('#close')
 await alt.click('#minus')
 await alt.waitForSelector('#captainMode[aria-pressed=false]')
 await host.click('#primary')
 await host.fill('#al','240')
 await host.click('#height')
 await alt.waitForSelector('#captainMode[aria-pressed=true]')
 assert.match(await alt.textContent('#captainMode'),/240 m/)
 await eng.click('#astern')
 await eng.getByText('Astern 25%', {exact:true}).waitFor()
 await eng.click('#stop')
 await eng.locator('[data-engine="-1"]').press('ArrowLeft')
 await nav.locator('#chart select').selectOption('1')
 await nav.click('[data-chart=sight]')
 await observer.keyboard.press('b')
 assert.equal(await observer.getAttribute('#binoculars','aria-pressed'),'true')
 assert.equal(await host.getAttribute('#binoculars','aria-pressed'),'false')
 for(const [label,value] of [['speed','42'],['direction','90']]){
   await observer.click('[aria-label="Order '+label+'"]')
   await observer.fill('#gauges form:not([hidden]) input',value)
   await observer.keyboard.press('Enter')
 }
 await helm.waitForSelector('[data-action=accept]')
 await observer.click('[aria-label="Order altitude"]')
 await observer.fill('#gauges form:not([hidden]) input','450')
 await observer.keyboard.press('Enter')
 await host.waitForSelector('.target:text("450 m")')
 await host.waitForSelector('.target:text("42 km/h")')
 await helm.click('[data-action=accept]')
 await host.waitForSelector('.target:text("090°")')
 await observer.keyboard.press('6')
 await observer.waitForSelector('body.exterior',{state:'attached'})
 await observer.keyboard.press('2')
 await observer.waitForSelector('#plus:enabled')
 assert.equal(await helm.locator('#plus').isEnabled(),true)
 await host.click('#pause')
 await observer.getByText('Flight paused').waitFor()
 await host.click('#conditions')
 await host.selectOption('#yearSeason','0')
 await host.selectOption('#period','Night')
 await host.click('#applyTime')
 await observer.waitForSelector('#clock:text("22:00:00")')
 assert.match(await observer.textContent('#season'),/Winter/)
 await host.click('#conditions')
 await host.click('#editWeather')
 await host.selectOption('#wx-presets','white')
 await host.click('#wx-close')
 await observer.click('#conditions')
 await observer.waitForSelector('#skyReport:text("1200 m")')
 assert.equal(await observer.locator('#editWeather').count(),0)
 assert.equal(await observer.locator('#applyTime').count(),0)
 await observer.click('#close')
 await host.click('#brief')
 await host.click('[data-action=brief2]')
 await host.click('.plan[data-route="0"]')
 await observer.waitForFunction(()=>document.title.includes('Windward'))
 await nav.waitForSelector('.diversion:visible')
 assert.deepEqual(errors,[])
 console.log('Six browser clients passed crew join, station controls, independent optics, shared stations and shared pause.')
}finally{
 console.log(errors)
 await b.close();server.kill()
}
