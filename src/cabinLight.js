import * as T from 'three'
import {caster,startShader,uniforms} from './cabinShader.js'
import {surroundings as outlook,across,rows} from './cabinOutlook.js'
import {createRadiance,lookOut,near,nearness,patches,rays,underHull,volume} from './cabinRadiance.js'
import {castLayer} from './cabinBatch.js'
import {domes} from './cabinFittings.js'
import {recorders} from './recorders.js'
import {elevator,engine,helm} from './bridgeWalk.js'
import {floorHeight,head,sill,vault,wallAft,wallFront,wallSide} from './cabinShell.js'

// Light for the control car, shared by the bridge and the altitude station.
// Each part refreshes only when something it depends on has moved far enough
// to see: the panorama as the ship travels, the stray light as she turns, and
// each shadow map when the sun, the hands or the camera stand move.
const mapSize=2048,lampSize=1024
const {max,min,abs,hypot}=Math
const luma=c=>.2126*c[0]+.7152*c[1]+.0722*c[2]

// Position, strength and direction of the lamps. The last number is the
// cosine at half strength. Only the dome lamps cast shadows, so they come
// first. They stay off unless switched on: in flight each instrument has a
// small shaded lamp of its own, and the windows stay dark. No source found so
// far shows red light aboard, so these are ordinary warm bulbs, turned low.
const warm=[1,.74,.44]
export const lamps=[
 ...domes.map(([x,z])=>({at:[x,vault(x)-.075,z],aim:[0,-1,0],spread:-.9,power:.16,dome:true})),
 // The chart board, the altitude panel, the helm and its compass.
 {at:[1.42,.72,4.275],aim:[0,-.876,.482],spread:.72,power:.05},
 ...[-.44,.44].map(z=>({at:[elevator.x+.16,-.06,elevator.z+z],aim:[-.5,-.866,0],spread:.35,power:.05,steady:true})),
 {at:[helm.x,-.208,helm.z+.1],aim:[0,-.96,-.28],spread:.3,power:.026},
 {at:[helm.x+.5,-.492,helm.z-.055],aim:[0,-.75,.66],spread:.35,power:.006},
 ...[-.46,.46].map(z=>({at:[engine.x-.25,engine.y+.7,engine.z+z],aim:[.42,-.907,0],spread:.45,power:.042})),
 ...recorders.map(({at:[x,y,z],turn},recorder)=>({recorder,at:[x+.086*Math.sin(turn),y+.062,z+.086*Math.cos(turn)],
   aim:[-.4*Math.sin(turn),-.917,-.4*Math.cos(turn)],spread:.2,power:.003}))
]

// Outward faces of the car: port, starboard, bow, bulkhead and roof.
const faces=[[-1,0,0],[1,0,0],[0,0,-1],[0,0,1],[0,1,0]]

// How much of the window band the sun reaches a point through.
export function throughWindows([x,y,z],[u,v,w]){
 const tx=((u>0?wallSide:-wallSide)-x)/(u||-1e-9),tz=((w>0?wallAft:wallFront)-z)/(w||-1e-9)
 if(w>0&&tz<tx)return 0
 const height=y+v*max(0,min(tx,tz))
 return height>sill&&height<head?1:0
}

function depthMap(width,height,type){
 const target=new T.WebGLRenderTarget(width,height,{minFilter:T.NearestFilter,magFilter:T.NearestFilter})
 target.depthTexture=new T.DepthTexture(width,height,type,undefined,undefined,undefined,T.LinearFilter,T.LinearFilter)
 target.depthTexture.compareFunction=T.LessEqualCompare
 return target
}

function createLight(){
 const radiance=createRadiance()
 startShader()
 // Blurred copies for rough metal, made here because not every device can
 // draw to the half-float format this needs.
 const blurs=[0,1,2,3,4,5].map(i=>({width:across>>i,height:rows>>i,data:new Uint16Array((across>>i)*(rows>>i)*4).fill(15360)}))
 const view=new T.DataTexture(blurs[0].data,across,rows,T.RGBAFormat,T.HalfFloatType)
 view.mipmaps=blurs;view.generateMipmaps=false
 view.wrapS=T.RepeatWrapping;view.magFilter=T.LinearFilter;view.minFilter=T.LinearMipmapLinearFilter
 uniforms.outlook.value=view
 const solid=(data,[w,h,d],format,type)=>{
   const map=new T.Data3DTexture(data,w,h,d)
   Object.assign(map,{format,type,minFilter:T.LinearFilter,magFilter:T.LinearFilter,needsUpdate:true})
   return map
 }
 const glow=solid(radiance.texels,[volume[0],volume[1],volume[2]*3],T.RGBAFormat,T.HalfFloatType)
 uniforms.glow.value=glow
 uniforms.nearby.value=solid(nearness(),near.cells,T.RedFormat,T.UnsignedByteType)
 lamps.forEach(({at,aim,spread},i)=>{uniforms.lampAt.value[i].set(...at);uniforms.lampAim.value[i].set(...aim,spread)})

 const turn=new T.Quaternion(),back=new T.Quaternion(),spin=new T.Matrix4(),ray=new T.Vector3(),key=uniforms.key.value
 const seen=new Float32Array(across*rows*3),white=[1.13,.985,.9]
 const daylight=new Float32Array(rays.length*3),skies=faces.map(()=>[0,0,0]),shining=patches.map(()=>[0,0,0])
 const sun=new T.Color(),ember=new T.Color(0xff8343),colour=[0,0,0]
 // How far the hull hides each of these directions.
 const covered=rays.map(r=>underHull(...r,.06))
 let settled,slice=0,first=true,keyed,lit,scene,panoramaVersion
 let sunMap,lampMaps
 const eye=new T.OrthographicCamera(),lampEye=new T.PerspectiveCamera(150,1,.09,9)
 eye.layers.set(castLayer);lampEye.layers.set(castLayer)
 lampEye.up.set(0,0,-1)

 // Add up the daylight on the cloth and bounce it around the room.
 function relight(){
   const belly=[0,0,0]
   rays.forEach((r,i)=>{
     ray.set(...r).applyQuaternion(turn)
     lookOut(seen,ray.x,ray.y,ray.z,colour)
     for(let c=0;c<3;c++)daylight[i*3+c]=colour[c]
     if(ray.y<0)for(let c=0;c<3;c++)belly[c]-=colour[c]*ray.y*4/rays.length*.26
   })
   uniforms.belly.value.set(...belly)
   for(let i=0;i<rays.length;i++)for(let c=0;c<3;c++)daylight[i*3+c]+=(belly[c]-daylight[i*3+c])*covered[i]
   faces.forEach((f,i)=>{
     for(let c=0;c<3;c++){
       let sum=0
       for(let r=0;r<rays.length;r++)sum+=max(0,rays[r][0]*f[0]+rays[r][1]*f[1]+rays[r][2]*f[2])*daylight[r*3+c]
       skies[i][c]=sum*4/rays.length
     }
   })
   // The chart room has windows of its own, and a lamp at night.
   const level=uniforms.lampLevel.value
   for(let c=0;c<3;c++)skies[3][c]=.16*(skies[0][c]+skies[1][c])+level*warm[c]*.008
   skies.forEach((v,i)=>uniforms.clothSky.value[i].set(...v))
   const beam=uniforms.keyColor.value.toArray(),s=key.toArray(),outer=skies.map(v=>[...v])
   faces.forEach((f,i)=>{
     const on=i===3?0:max(0,f[0]*s[0]+f[1]*s[1]+f[2]*s[2])*(1-underHull(...s))
     for(let c=0;c<3;c++)outer[i][c]=(outer[i][c]+on*.75*beam[c])*(i===4?.62:1)
   })
   patches.forEach(({at,normal},i)=>{
     const sunny=max(0,normal[0]*s[0]+normal[1]*s[1]+normal[2]*s[2])
     let share=0
     if(sunny)for(const a of [-.5,0,.5])for(const b of [-.4,0,.4]){
       const p=[at[0]+(normal[0]?0:a),at[1]+(normal[1]?0:b),at[2]+(normal[2]?0:normal[0]?a:b)]
       share+=throughWindows(p,s)*(1-underHull(...s,.02,p))/9
     }
     for(let c=0;c<3;c++)shining[i][c]=share*sunny*.7*beam[c]
     lamps.forEach((lamp,k)=>{
       const l=lamp.at.map((v,j)=>v-at[j]),d=hypot(...l),face=l.reduce((n,v,j)=>n+v*normal[j],0)/d
       const cone=T.MathUtils.smoothstep(-l.reduce((n,v,j)=>n+v*lamp.aim[j],0)/d,lamp.spread-.22,lamp.spread+.22)
       if(face<=0||!cone)return
       const c=uniforms.lampColor.value[k]
       const strength=face*cone/(d*d+.1)
       shining[i][0]+=c.x*strength;shining[i][1]+=c.y*strength;shining[i][2]+=c.z*strength
     })
   })
   const bright=radiance.balance(daylight,outer,shining)
   const mean=(...list)=>[0,1,2].map(c=>list.reduce((n,i)=>n+bright[i][c],0)/list.length)
   const at=(test)=>mean(...patches.flatMap((p,i)=>test(p)?[i]:[]))
   const roof=side=>at(p=>p.out===4&&(side?p.at[0]*side>1.5:abs(p.at[0])<1.5))
   const tones=[at(p=>p.out===0),at(p=>p.out===1),at(p=>p.out===2),at(p=>p.out===3),roof(0),roof(-1),roof(1),at(p=>p.normal[1]===1)]
   tones.forEach((v,i)=>uniforms.tones.value[i].set(...v))
 }

 // Fit the shadow map around the room, seen from the sun.
 function shadeSun(renderer){
   sunMap??=depthMap(mapSize,mapSize,T.UnsignedIntType)
   const z=key.clone().negate(),x=new T.Vector3(0,1,0).cross(key).normalize()
   if(x.lengthSq()<.5)x.set(1,0,0)
   const y=key.clone().cross(x),lows=[9,9,9],highs=[-9,-9,-9]
   for(const a of [-wallSide,wallSide])for(const b of [floorHeight,1.05])for(const c of [wallFront,wallAft])[x,y,z].forEach((axis,i)=>{
     const v=axis.x*a+axis.y*b+axis.z*c
     lows[i]=min(lows[i],v-.06);highs[i]=max(highs[i],v+.06)
   })
   const span=highs.map((v,i)=>v-lows[i])
   uniforms.keySpan.value.set(...span)
   uniforms.keyAxes.value.set(x.x,x.y,x.z,y.x,y.y,y.z,z.x,z.y,z.z)
   uniforms.keyMap.value.set(x.x/span[0],x.y/span[0],x.z/span[0],-lows[0]/span[0],y.x/span[1],y.y/span[1],y.z/span[1],-lows[1]/span[1],
     z.x/span[2],z.y/span[2],z.z/span[2],-lows[2]/span[2],0,0,0,1)
   // The room as the camera should see it: x and y from -1 to 1, depth too.
   project(eye,uniforms.keyMap.value,uniforms.toRoom.value)
   draw(renderer,sunMap,eye)
   uniforms.keyDepth.value=sunMap.depthTexture;uniforms.keyBlock.value=sunMap.texture
 }
 const clip=new T.Matrix4().set(2,0,0,-1,0,2,0,-1,0,0,2,-1,0,0,0,1)
 function project(eye,map,toRoom){
   eye.matrixAutoUpdate=eye.matrixWorldAutoUpdate=false
   eye.projectionMatrix.copy(clip).multiply(map).multiply(toRoom)
   eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert()
 }
 function draw(renderer,target,eye){
   const {autoClear}=renderer,before=renderer.getRenderTarget(),color=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha()
   renderer.autoClear=true
   scene.overrideMaterial=caster
   renderer.setClearColor(0xffffff,1)
   renderer.setRenderTarget(target)
   renderer.render(scene,eye)
   renderer.setClearColor(color,alpha)
   scene.overrideMaterial=null
   renderer.setRenderTarget(before)
   renderer.autoClear=autoClear
 }
 function shadeLamps(renderer){
   lampMaps??=depthMap(lampSize*2,lampSize,T.UnsignedIntType)
   for(const i of [0,1]){
     lampEye.position.set(...lamps[i].at)
     lampEye.lookAt(lampEye.position.x,-9,lampEye.position.z)
     lampEye.updateMatrixWorld()
     lampEye.matrixWorldInverse.copy(lampEye.matrixWorld).invert()
     lampEye.updateProjectionMatrix()
     const map=uniforms.lampMap.value[i].copy(lampEye.projectionMatrix).multiply(lampEye.matrixWorldInverse)
     map.premultiply(spin.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1))
     project(eye,map,uniforms.toRoom.value)
     lampMaps.scissorTest=true
     lampMaps.viewport.set(i*lampSize,0,lampSize,lampSize)
     lampMaps.scissor.set(i*lampSize,0,lampSize,lampSize)
     draw(renderer,lampMaps,eye)
   }
   uniforms.lampDepth.value=lampMaps.depthTexture
 }

 // `stage` has the scene to draw, its transform into room coordinates, the
 // eye, and whether anything in it moved. Returns true while light is still
 // spreading, so a paused view can finish.
 return function light(renderer,{ship,state,sky,air,lamps:switches=[],reading},stage){
   const day=sky.daylight.value
   uniforms.toRoom.value.copy(stage.toRoom)
   uniforms.viewer.value.copy(stage.eye).applyMatrix4(stage.toRoom)
   const {stand}=stage
   uniforms.tripod.value.set(stand?.bridgeX??0,stand?.bridgeZ??0,stand?1:0)
   turn.copy(ship.quaternion);back.copy(turn).invert()
   uniforms.toWorld.value.setFromMatrix4(spin.makeRotationFromQuaternion(turn))
   outlook.update(state,sky,air)
   if(panoramaVersion!==outlook.version){
     panoramaVersion=outlook.version
     // Eyes in the cabin have adapted to the cool daylight, so take out some
     // of its blue. The landscape itself is graded by the film in optics.js.
     let fine=new Float32Array(across*rows*3)
     for(let k=0;k<fine.length;k+=3){
       const grey=.2126*outlook.data[k]+.7152*outlook.data[k+1]+.0722*outlook.data[k+2]
       for(let c=0;c<3;c++){
         const v=outlook.data[k+c]
         seen[k+c]=(v+grey)*.5*white[c]
         fine[k+c]=min(8,(v+(grey-v)*.35)*(1+white[c])*.5)
       }
     }
     for(const {width,height,data} of blurs){
       if(width<across){
         const next=new Float32Array(width*height*3)
         for(let j=0;j<height;j++)for(let i=0;i<width;i++)for(let c=0;c<3;c++){
           const at=(j*4*width+i*2)*3+c,down=width*6
           next[(j*width+i)*3+c]=(fine[at]+fine[at+3]+fine[at+down]+fine[at+down+3])/4
         }
         fine=next
       }
       for(let n=0;n<width*height;n++)for(let c=0;c<3;c++)data[n*4+c]=T.DataUtils.toHalfFloat(fine[n*3+c])
     }
     view.needsUpdate=true
   }
   // Eyes used to the cabin find the sun stronger than the landscape does.
   // The moon takes over as the only hard light once the sun has gone.
   const direct=1.45*2.05*day*outlook.beam/Math.PI,moon=.54*sky.moonlight.value/Math.PI
   if(direct>.002||moon<=0){
     key.copy(sky.sunDir.value)
     sun.set(0xffeed3).lerp(ember,sky.twilight.value)
     uniforms.keyColor.value.copy(sun).multiplyScalar(direct)
   }else{
     key.copy(sky.moonDir.value)
     uniforms.keyColor.value.set(0xc4d7ff).multiplyScalar(moon)
   }
   key.applyQuaternion(back).normalize()
   const {r,b}=uniforms.keyColor.value,shines=r+b>.004&&key.y>-.3&&underHull(...key.toArray(),.12)<1
   if(!shines)uniforms.keyColor.value.setRGB(0,0,0)
   // Lamps come on as the light goes, also under a heavy sky.
   const level=1-T.MathUtils.smoothstep(day*(.35+.65*max(outlook.beam,min(1,sky.sunDir.value.y*2.2))),.12,.62)
   uniforms.lampLevel.value=level
   uniforms.daylight.value=day
   uniforms.exposure.value=1.38+2*day
   const switched=domes.map((_,i)=>switches[i]?1:0)
   uniforms.domes.value.set(...switched)
   lamps.forEach(({power,steady,dome,recorder},i)=>{
     const p=power*(dome?switched[i]:steady?.55-.45*level:recorder==null||recorder===reading?level:.02*level)
     uniforms.lampColor.value[i].set(warm[0]*p,warm[1]*p,warm[2]*p)
   })
   const next=[outlook.version,...turn.toArray().map(v=>Math.round(v*70)),Math.round(level*30),...switched,reading,Math.round(luma(uniforms.keyColor.value.toArray())*50)].join()
   if(next!==settled){
     settled=next
     relight()
     slice=0
   }
   // Spread the sum over a few frames, except when entering the room.
   if(slice<volume[2]){
     const to=first?volume[2]:min(volume[2],slice+4)
     radiance.gather(slice,to)
     slice=to;first=false
     glow.needsUpdate=true
   }
   const dirty=stage.moved||scene!==stage.scene
   scene=stage.scene
   if(shines){
     const from=key.toArray().map(v=>Math.round(v*1400)).join()
     if(dirty||from!==keyed){keyed=from;shadeSun(renderer)}
   }else keyed=null
   if(switched.includes(1)){
     if(dirty||!lit){lit=true;shadeLamps(renderer)}
   }else lit=false
   return slice<volume[2]
 }
}
let shared
export const lightCabin=(...args)=>(shared??=createLight())(...args)
