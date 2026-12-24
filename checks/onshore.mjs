import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {createServer} from 'vite'
import {checkpoint} from '../src/checkpoint.js'
import {start} from '../src/simulation.js'
import {onshore} from '../src/onshore.js'

const server=await createServer({server:{host:'127.0.0.1',port:0,hmr:false}})
await server.listen()
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:900,height:580}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
 page.setDefaultTimeout(180000)
 // Keep the input and worker check fast on machines without a GPU.
 // Pass a screenshot prefix to exercise the full WebGL renderer.
 const prefix=process.argv[2]
 if(!prefix)await page.route('**/src/world.js*',route=>route.fulfill({
   contentType:'text/javascript',body:'export function createWorld(){return ()=>{}}'
 }))
 const hash=checkpoint({...start(),paused:true},{station:onshore,external:false,yaw:0,pitch:0,zoom:1})
 const view=()=>page.evaluate(()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view)
 await page.goto(server.resolvedUrls.local[0]+hash)
 if(prefix)await page.waitForFunction(()=>document.querySelector('#sky').width>500)
 await page.waitForFunction(()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view.shore)
 assert.equal(await page.locator('nav button').count(),7)
 assert.ok(!await page.locator('nav').innerText().then(s=>/camera/i.test(s)))
 const startPose=(await view()).shore
 console.log('Landed',startPose)
 if(prefix)await page.screenshot({path:prefix+'.png'})
 await page.keyboard.down('w')
 await page.waitForFunction(x=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view.shore.north!==x,startPose.north)
 await page.keyboard.up('w')
 await page.keyboard.press('6')
 await page.waitForSelector('.exterior #sky')
 await page.waitForFunction(()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view.station===6)
 const saved=(await view()).shore
 await page.keyboard.press('7')
 await page.waitForSelector('.onshore #sky')
 assert.deepEqual((await view()).shore,saved)
 await page.click('#shoreCamera')
 await page.waitForSelector('.photograph #sky')
 if(prefix)await page.screenshot({path:prefix+'-glass.png'})
 await page.keyboard.press('Space')
 await page.waitForSelector('.proof:visible')
 await page.keyboard.press('Escape')
 await page.click('#cloth .back')
 await page.click('#board')
 await page.waitForSelector('.captain #sky')
 await page.waitForFunction(()=>!JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view.shore)
 // The ship is paused, so only a fresh landing can move the captain.
 await page.keyboard.press('7')
 await page.waitForFunction(()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view.shore)
 const next=(await view()).shore
 for(const p of [startPose,saved])assert.ok(Math.hypot(next.east-p.east,next.north-p.north)>=25)
 console.log('Landed again',next)
 assert.deepEqual(errors,[])
 console.log('Walked, switched stations, made a print and boarded')
}finally{await browser.close();await server.close()}
