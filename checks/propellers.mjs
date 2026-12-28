// Spin the propellers up until they blur, in clear air and among clouds.
// Supply a path prefix to save the pictures.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {withVite} from './harness.mjs'

const shots=process.argv[2]
await withVite(async({page,url,errors})=>{
 await page.goto(url+'src/conditions.js')
 const {pictures,...result}=await page.evaluate(async keep=>{
   const T=await import('/node_modules/three/build/three.module.js')
   const {createShip}=await import('/src/airship.js')
   const {createClouds}=await import('/src/clouds.js')
   const {flightRenderer}=await import('/src/world.js')
   const {shipUniforms,castShip}=await import('/src/shipShade.js')
   const {cloudUniforms}=await import('/src/cloudShade.js')
   const {windAir}=await import('/src/weather.js')
   const value=v=>({value:v}),sun=new T.Vector3(.5,.6,.55).normalize()
   const light={sunDir:value(sun),moonDir:value(sun.clone().negate()),hazeColor:value(new T.Color(0xbdd9e8)),daylight:value(1),
     moonlight:value(0),twilight:value(0),winter:value(0),hazeScale:value(1),snowline:value(3000),...shipUniforms,...cloudUniforms}
   const width=480,height=360,renderer=flightRenderer()
   renderer.setSize(width,height)
   const scene=new T.Scene(),ship=createShip(light),clouds=createClouds(light)
   scene.background=new T.Color(.12,.22,.12)
   const lamp=new T.DirectionalLight(0xffeed3,2.05)
   lamp.position.copy(sun)
   scene.add(lamp,ship)
   const state={east:0,north:0,alt:600,heading:0,time:0,worldTime:Date.UTC(2026,5,15,10)}
   ship.position.y=state.alt
   castShip(ship,sun)
   const blur=ship.userData.propBlur
   clouds.amid(blur,blur.userData.amidCloud)
   ship.userData.light(state,light,windAir(state))
   // Look at the aft port engine from behind, clear of the hull.
   const camera=new T.PerspectiveCamera(30,width/height,.3,49000),hub=new T.Vector3(-13.5,-8.8,25.8).add(ship.position)
   const look=(x,y,z)=>{camera.position.copy(hub).add(new T.Vector3(x,y,z));camera.lookAt(hub);camera.updateMatrixWorld()}
   const texture=new T.DataTexture(new Uint8Array([0,255,255,255]),1,1)
   texture.needsUpdate=true
   // A bank of fog below, or all around.
   const bank=(low,high)=>[{kind:'breva',generated:true,low,high,visibility:15,detail:0,texture,
     air:{second:0,occupancy:0,darkness:0},east:0,north:0,span:5000,windEast:0,windNorth:0}]
   const gl=renderer.getContext(),pictures={}
   let time=0
   function draw(name,speed,fields,turn=.02){
     time+=turn
     ship.userData.update({time,propSpeed:[speed,speed,speed,speed]})
     clouds(renderer,scene,camera,fields,time)
     const data=new Uint8Array(width*height*4)
     gl.readPixels(0,0,width,height,gl.RGBA,gl.UNSIGNED_BYTE,data)
     if(keep&&name)pictures[name]=renderer.domElement.toDataURL()
     // Mean brightness around a circle at 3 m, away from struts and boat.
     const at=Array.from({length:40},(_,i)=>{
       const a=(-.25+.5*i/39)*Math.PI*1.2+Math.PI,p=new T.Vector3(3*Math.sin(a),3*Math.cos(a),0).add(hub).project(camera)
       const k=4*(Math.round((p.y+1)*height/2)*width+Math.round((p.x+1)*width/2))
       return (data[k]+data[k+1]+data[k+2])/3
     })
     return at
   }
   const gap=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i]))),mean=a=>a.reduce((x,y)=>x+y)/a.length
   const out={}
   look(-7,1,24)
   for(const [label,fields] of [['clear',[]],['cloud',bank(350,560)]]){
     const without=()=>{
       blur.scale.setScalar(0)
       try{return draw('',1,fields)}finally{blur.scale.setScalar(1)}
     }
     const turning=[0,.06,.12].map(()=>draw(label+'-slow',.25,fields,.09))
     if(keep&&label==='clear')for(const v of [.3,.36,.42])draw(label+'-'+v,v,fields)
     // The clouds settle over some frames before the pictures can match.
     const still=[]
     for(let i=0;i<4;i++)still.push(draw(label+'-ring',1,fields,.05))
     const bare=without()
     out[label]={slow:Math.max(gap(turning[0],turning[1]),gap(turning[1],turning[2])),steady:gap(still[2],still[3]),shown:Math.abs(mean(still[3])-mean(bare)),ring:mean(still[3]),bare:mean(bare)}
   }
   look(-60,3,6)
   draw('side',1,[])
   look(-18,3,-34)
   draw('ahead',1,[])
   // Buried in fog, the ring is lost with everything else.
   look(-7,1,24)
   const inside=bank(500,700),ring=draw('fog',1,inside)
   blur.scale.setScalar(0)
   out.lost=Math.abs(mean(ring)-mean(draw('',1,inside)))
   return {...out,pictures}
 },!!shots)
 console.log(result)
 for(const [name,data] of Object.entries(pictures))await writeFile(shots+name+'.png',Buffer.from(data.split(',')[1],'base64'))
 assert.deepEqual(errors,[])
 for(const view of [result.clear,result.cloud]){
   assert.ok(view.slow>15,'slow blades should show')
   assert.ok(view.steady<6,'a ring should not flicker as it turns')
   assert.ok(view.shown>6,'a ring should show against its background')
 }
 assert.ok(result.lost<3,'dense fog should hide the ring')
},{logErrors:true})
