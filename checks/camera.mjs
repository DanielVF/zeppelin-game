import assert from 'node:assert/strict'
import {checkpoint} from '../src/checkpoint.js'
import {start} from '../src/simulation.js'
import {travel} from '../src/plate.js'
import {withVite} from './harness.mjs'

await withVite(async({page,url,errors})=>{
 page.setDefaultTimeout(300000)
 const hash=checkpoint({...start(),paused:true},{station:7,external:false,yaw:0,pitch:0,zoom:1})
 // Skip landscape generation during input-only checks on software WebGL.
 // Supply a screenshot path to also exercise the bridge model and ray picking.
 if(!process.argv[2])await page.route('**/',async route=>{
   const response=await route.fetch()
   await route.fulfill({response,body:(await response.text()).replace('<canvas','<canvas style="display:none"')})
 })
 await page.goto(url+hash)
 const waitForMode=selector=>page.waitForSelector(selector+' #sky',{state:'attached'})
 const outside='.positioning:not(.photograph)'
 await waitForMode(outside)
 if(process.argv[2]){
   await page.waitForFunction(()=>document.querySelector('#sky').width>500)
   const sky=page.locator('#sky')
   const bounds=await sky.boundingBox()
   const x=bounds.x+bounds.width*.5,y=bounds.y+bounds.height*.64
   await page.mouse.move(x,y)
   assert.match(await sky.getAttribute('title'),/ground glass/)
   await page.screenshot({path:process.argv[2]})
   await page.mouse.click(x,y)
 }else await page.keyboard.press('Enter')
 await waitForMode('.photograph')
 assert.ok(await page.locator('#disconnect').isHidden())
 console.log('Entered the glass')
 await page.keyboard.press('Escape')
 await waitForMode(outside)
 // It stands on the port side, facing out.
 await page.keyboard.down('w')
 await page.waitForFunction(side=>JSON.parse(atob(location.hash.slice(8).replaceAll('-','+').replaceAll('_','/'))).view.rig?.bridgeX===side,-travel.side,{timeout:30000})
 await page.keyboard.up('w')
 console.log('Rolled to the window')
 await page.keyboard.press('Enter')
 await waitForMode('.photograph')
 await page.locator('#cloth .back').click()
 await waitForMode(outside)
 await page.keyboard.press('Escape')
 await waitForMode('.captain')
 assert.deepEqual(errors,[])
 console.log('Returned to Captain')
},{pageOptions:{permissions:['local-network-access'],viewport:{width:1152,height:680}}})
