import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
const server=spawn(process.env.PYTHON || process.execPath, [process.env.PYTHON ? 'server.py' : 'server.mjs'],{env:{...process.env,PORT:'0'}})
const url=await new Promise(resolve=>server.stdout.on('data',line=>{
 const match=/http:\/\/localhost:\d+/.exec(line)
 if(match)resolve(match[0])
}))
const b=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--disable-gpu','--disable-dev-shm-usage']})
try{
 const p=await b.newPage({viewport:{width:1200,height:760}})
 // Exercise controls without loading the terrain renderer.
 await p.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
   document.querySelector('#sky').style.display='none'
 }))
 await p.goto(url)
 await p.waitForSelector('#s0:not(:empty)')
 await p.keyboard.press('5')
 await p.waitForSelector('#chart select:enabled')
 const tool=name=>p.click('button[data-tool="'+name+'"]')
 const marks=p.locator('.ink > g')
 async function drag(x,y,dx,dy){
   await p.mouse.move(x,y)
   await p.mouse.down()
   await p.mouse.move(x+dx,y+dy,{steps:5})
   await p.mouse.up()
 }
 assert.equal(await p.getAttribute('button[data-tool=""]','aria-pressed'),'true')
 await tool('Pencil')
 await drag(400,300,80,50)
 assert.equal(await marks.count(),1)
 await tool('Eraser')
 await p.mouse.click(440,325)
 assert.equal(await marks.count(),0)
 await tool('Bearing')
 await p.mouse.click(500,300)
 assert.equal(await marks.count(),0)
 for(const [dx,dy,label] of [[0,-100,'000°'],[100,0,'090°'],[0,100,'180°'],[-100,0,'270°'],[-100,-100,'315°']]){
   await p.mouse.move(500,300)
   await p.mouse.down()
   await p.mouse.move(500+dx,300+dy)
   assert.equal(await marks.locator('text').textContent(),label)
   await p.mouse.up()
   assert.equal(await marks.locator('text').textContent(),label)
   await tool('Eraser')
   await p.mouse.click(500+dx/2,300+dy/2)
   assert.equal(await marks.count(),0)
   await tool('Bearing')
 }
 await tool('Dividers')
 const unit=await p.locator('.paper-map').evaluate(el=>el.getScreenCTM().a)
 await p.mouse.move(400,300)
 await p.mouse.down()
 await p.mouse.move(400+unit*120,300)
 const distance=parseFloat(await marks.locator('text').textContent())
 assert.ok(Math.abs(distance-10)<.1)
 await p.mouse.up()
 assert.equal(parseFloat(await marks.locator('text').textContent()),distance)
 await tool('Angle')
 await drag(500,300,100,100)
 const path=marks.last().locator('path').first()
 const [a,c]=await path.evaluate(el=>[el.getPointAtLength(0).x,el.getPointAtLength(el.getTotalLength()).x])
 assert.equal(a,c)
 const transform=()=>p.getAttribute('.chart-world','transform')
 const before=await transform()
 await p.keyboard.down('Space')
 await drag(400,300,100,100)
 await p.keyboard.up('Space')
 assert.notEqual(await transform(),before)
 assert.equal(await marks.count(),2)
 assert.equal(await p.getAttribute('.paper-map','data-tool'),'Angle')
 const atCursor=()=>p.locator('.chart-world').evaluate(el=>{
   const {x,y}=new DOMPoint(500,400).matrixTransform(el.getScreenCTM().inverse())
   return [x,y]
 })
 const point=await atCursor()
 await p.mouse.wheel(0,-100)
 await p.waitForFunction(()=>document.querySelector('.chart-world').getAttribute('transform').includes('scale(1.5)'))
 const zoomed=await atCursor()
 assert.ok(Math.hypot(point[0]-zoomed[0],point[1]-zoomed[1])<.01)
 await p.keyboard.press('p')
 await p.waitForSelector('#pause[data-paused=true]')
 const [hh,mm,ss]=(await p.textContent('.chart-clock')).split(':')
 for(const [hand,degrees] of [['hours',(+hh%12)*30+mm/2+ss/120],['minutes',mm*6+ss/10],['seconds',ss*6]]){
   const rotation=await p.getAttribute('.flight-clock .'+hand,'transform')
   assert.ok(Math.abs(parseFloat(rotation.slice(7))-degrees)<.001)
 }
 await tool('Timestamp')
 await p.mouse.click(420,470)
 assert.equal(await marks.count(),3)
 const stamp=marks.last().locator('text')
 assert.equal(await stamp.textContent(),hh+'h'+mm)
 const box=await stamp.boundingBox()
 assert.ok(box.x>420 && box.y+box.height<470)
 await tool('Eraser')
 await stamp.click()
 assert.equal(await marks.count(),2)
 await tool('Angle')
 const heading=parseInt(await p.textContent('#s2'))
 for(const side of ['port','starboard']){
   await p.click('.'+side)
   await p.waitForSelector('#sighting strong:not(:empty)')
   const sign=side==='port'?-1:1
   for(let i=0;i<2;i++)await drag(600+sign*300,300,-sign*600,0)
   const bearing=String((heading+sign*210+360)%360).padStart(3,'0')+'°'
   await p.waitForFunction(expected=>document.querySelector('#sighting strong').textContent===expected,bearing)
   for(const [dy,expected] of [[50,"+8.0°"],[-100,"-8.0°"]]){
     await drag(800,300,0,dy)
     await p.waitForFunction(value=>document.querySelector(".angles output").textContent===value,expected)
   }
   await p.mouse.click(800,300)
   await p.click('.return')
   assert.equal(await p.textContent('.azimuth output'),bearing)
   assert.equal(await p.getAttribute('.paper-map','data-tool'),'Angle')
 }
 console.log('Navigation tools, temporary pan, wheel zoom and both sight transfers passed.')
}finally{
 await b.close()
 server.kill()
}
