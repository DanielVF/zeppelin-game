import assert from 'node:assert/strict'
import {checkpoint} from '../src/checkpoint.js'
import {start} from '../src/simulation.js'
import {onshore} from '../src/onshore.js'
import {withVite} from './harness.mjs'

await withVite(async({page,url,errors})=>{
 page.setDefaultTimeout(180000)
 // Keep the input and worker check fast on machines without a GPU.
 // Pass a screenshot prefix to exercise the full WebGL renderer.
 const prefix=process.argv[2]
 if(!prefix)await page.route('**/src/world.js*',route=>route.fulfill({
   contentType:'text/javascript',body:'export function createWorld(){return ()=>{}}'
 }))
 const hash=checkpoint({...start(),paused:true},{station:onshore,external:false,yaw:0,pitch:0,zoom:1})
 const view=()=>page.evaluate(()=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view)
 await page.goto(url+hash)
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
},{pageOptions:{viewport:{width:900,height:580}},logErrors:true})
