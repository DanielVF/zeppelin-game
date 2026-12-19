import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'

const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0'}})
let browser
try{
 const url=await new Promise(resolve=>server.stdout.on('data',line=>{
   const match=/http:\/\/localhost:\d+/.exec(line)
   if(match)resolve(match[0])
 }))
 browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-gpu']})
 const page=await browser.newPage()
 page.setDefaultTimeout(30000)
 page.on('pageerror',e=>console.error(e))
 await page.addInitScript(()=>{
   window.requests=[]
   navigator.mediaDevices.getUserMedia=async options=>{
     requests.push(options)
     if(requests.length===1)throw new DOMException('Denied','NotAllowedError')
     const canvas=document.createElement('canvas')
     canvas.width=320
     canvas.height=240
     const ctx=canvas.getContext('2d')
     window.red=null
     window.blue=null
     setInterval(()=>{
       ctx.fillStyle='#888'
       ctx.fillRect(0,0,320,240)
       for(const [color,x,angle] of [['red',80,red],['blue',240,blue]]){
         if(angle===null)continue
         ctx.save()
         ctx.translate(x,120)
         ctx.rotate(-angle*Math.PI/180)
         ctx.fillStyle=color
         ctx.fillRect(-9,-70,18,140)
         ctx.restore()
       }
     },33)
     return window.stream=canvas.captureStream(30)
   }
 })
 await page.route(url+"/",async route=>{
   const response=await route.fetch()
   await route.fulfill({response,body:(await response.text()).replace("<canvas",'<canvas style="display:none"')})
 })
 await page.goto(url)
 await page.click('#crew')
 await page.selectOption('#rudderAxis',{label:'Webcam · Red'})
 await page.selectOption('#elevatorAxis',{label:'Webcam · Blue'})
 assert.equal(await page.evaluate(()=>requests.length),0)
 await page.click('#webcam button')
 await page.waitForSelector('#webcam small:text("denied")')
 await page.click('#webcam button')
 const axes=(rudder,elevator)=>page.waitForFunction(([r,e])=>
   document.querySelector('#rudderStick output')?.textContent===r+'%'&&
   document.querySelector('#elevatorStick output')?.textContent===e+'%',[rudder,elevator])
 await axes(0,0)
 await page.check('#rudderStick .take')
 await page.check('#elevatorStick .take')
 await page.click('#close')
 await page.keyboard.press('3')
 await page.evaluate(()=>{window.red=55;window.blue=-55})
 await page.waitForSelector('#angle:text("-26.0°")')
 await page.click('#crew')
 await axes(100,-100)
 await page.check('#elevatorStick .invert')
 await axes(100,100)
 await page.waitForSelector('#angle:text("26.0°")')
 await page.evaluate(()=>window.red=null)
 await axes(0,100)
 await page.waitForTimeout(1500)
 assert.ok(await page.isChecked('#rudderStick .take'))
 await page.selectOption('#rudderAxis',{label:'Webcam · Green'})
 await page.evaluate(()=>window.red=-55)
 await page.waitForSelector('#webcam small:text("Red")')
 await axes(0,100)
 await page.selectOption('#rudderAxis',{label:'Webcam · Red'})
 await axes(-100,100)
 await page.evaluate(()=>window.blue=null)
 await axes(-100,0)
 await page.waitForSelector('#angle:text("0.0°")')
 await page.click('#webcam button')
 await page.waitForSelector('#rudderStick .take:disabled:not(:checked)')
 await page.waitForSelector('#elevatorStick .take:disabled:not(:checked)')
 assert.equal(await page.evaluate(()=>stream.getVideoTracks()[0].readyState),'ended')
 await page.reload()
 await page.click('#crew')
 assert.equal(await page.evaluate(()=>requests.length),0)
 assert.ok(await page.isChecked('#elevatorStick .invert'))
 assert.equal(await page.inputValue('#rudderAxis'),JSON.stringify(['webcam','Red']))
 console.log('Webcam controls passed')
}finally{
 await browser?.close()
 server.kill()
}
