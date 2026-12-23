import {bridgeStations} from './bridgeStations.js'
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Long, slightly wavy grain across the mahogany window ledge.
function mahogany(){
 const canvas=document.createElement('canvas')
 canvas.width=1024;canvas.height=256
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#995329';ctx.fillRect(0,0,1024,256)
 for(let i=0;i<1500;i++){
   const y=Math.random()*270-7
   ctx.strokeStyle=i%3?'#40180526':'#ffc67733'
   ctx.lineWidth=Math.random()*1.5
   ctx.beginPath()
   ctx.moveTo(0,y)
   ctx.bezierCurveTo(330,y+18*Math.sin(y*.08),650,y-10*Math.cos(y*.12),1024,y+Math.random()*3)
   ctx.stroke()
 }
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=4
 return texture
}

function fieldGlasses(brass){
 const group=new T.Group()
 const leather=0x27201c,black=0x12161a,bronze=0x84572c
 // The objectives point away from the viewer along local -Z.
 function tube(color,x,z,r,length,end=r){
   const geometry=new T.CylinderGeometry(end,r,length,40).rotateX(Math.PI/2)
   const mesh=new T.Mesh(geometry,new T.MeshPhongMaterial({
     color,shininess:color===leather?9:60,specular:color===brass?0xffdd98:0x56504c
   }))
   mesh.position.set(x,0,z);group.add(mesh)
   return mesh
 }
 for(const x of [-.068,.068]){
   tube(leather,x,-.03,.061,.15,.044)
   tube(brass,x,-.096,.063,.022)
   tube(black,x,-.112,.064,.014)
   tube(bronze,x,-.12,.061,.004)
   tube(brass,x,.039,.048,.018)
   tube(black,x,.05,.045,.009)
   tube(brass,x,.077,.029,.05)
   tube(black,x,.107,.039,.029)
   tube(brass,x,.118,.04,.004)
   tube(black,x,.126,.042,.013)
   tube(0x285067,x,.133,.029,.003)
   tube(0x9abfcd,x-.009,.135,.008,.001).position.y=.012
 }
 for(const z of [-.06,.031]){
   const hinge=tube(brass,0,z,.013,.14)
   hinge.rotation.y=Math.PI/2
 }
 tube(bronze,0,0,.014,.17)
 tube(brass,0,.066,.027,.039)
 for(let i=0;i<6;i++)tube(bronze,0,.051+i*.006,.028,.002)
 tube(black,0,.087,.022,.004)
 group.rotation.y=-.43
 group.position.set(-.47,-.566,-1.04)
 return group
}

export const frontPosts=[-2.26,-1.19,.86,2.26],sidePosts=[-1.55,1,2.5]

// Lean the last ten centimetres while looking down, easing back near posts.
export function bridgeEye(offset,{bridgeX:x,bridgeZ:z,pitch}){
 const lean=.1*T.MathUtils.smoothstep(-pitch,25,70)
 function reach(gap,along,posts){
   const clearance=Math.min(...posts.map(u=>Math.abs(along-u)))
   return lean*(1-T.MathUtils.smoothstep(gap,.12,.4))*T.MathUtils.smoothstep(clearance,.08,.25)
 }
 return offset.set(x+Math.sign(x)*reach(2.26-Math.abs(x),z-1.65,sidePosts),0,
   z-reach(1.35+z,x,frontPosts))
}

// Local coordinates relative to the standing eye. Render separately so the
// near plane for the landscape can stay far enough out for mountain detail.
export function createBridge(){
 const room=new T.Scene(),eye=new T.PerspectiveCamera(60,1,.02,15)
 const batches=new Map()
 const brass=0xd49c50,wood=0x75401f,trim=0x492613,frame=0x253634
 const grain=new T.MeshPhongMaterial({map:mahogany(),shininess:24,specular:0x513723})
 function part(color,x,y,z,geometry){
   if(!batches.has(color))batches.set(color,[])
   batches.get(color).push(geometry.translate(x,y,z))
 }
 // A wide, straight row of windows with a continuous shelf and handrail.
 function wall(x,z,rotation,width,posts){
   function add(c,u,y,d,geometry){
     part(c,x,0,z,geometry.translate(u,y,d).rotateY(rotation))
   }
   const box=(c,u,y,d,w,h,t)=>add(c,u,y,d,new T.BoxGeometry(w,h,t))
   const rail=(c,y,d,r)=>add(c,0,y,d,new T.CylinderGeometry(r,r,width,24).rotateZ(Math.PI/2))
   box(wood,0,-1.2,0,width,1.05,.12)
   box(frame,0,1,0,width,.52,.13)
   box(trim,0,.74,0,width,.065,.16)
   box(brass,0,.717,.08,width,.008,.018)
   for(const u of posts){
     box(frame,u,.038,0,.067,1.4,.09)
     box(wood,u,.038,.056,.049,1.4,.04)
     box(brass,u,.038,.077,.005,1.4,.007)
     for(const y of [-.59,.67]){
       box(brass,u,y,.061,.072,.08,.048)
       add(trim,u,y,.086,new T.SphereGeometry(.008,10,6))
     }
     box(trim,u,-1.2,.07,.075,.99,.04)
     box(brass,u,-.78,.305,.024,.028,.38)
   }
   box(grain,0,-.67,.2,width,.08,.46)
   rail(wood,-.671,.431,.041)
   rail(brass,-.696,.453,.006)
   rail(brass,-.78,.49,.023)
   rail(trim,-.622,.093,.014)
 }
 wall(0,-1.35,0,4.6,frontPosts)
 for(const side of [-1,1])wall(side*2.26,1.65,-side*Math.PI/2,6,sidePosts.map(u=>side*u))
 // A closed bulkhead at the aft end of the bridge.
 part(frame,0,-.3,4.65,new T.BoxGeometry(4.6,2.7,.12))
 for(let i=-5;i<=5;i++){
   part(wood,i*.42,-.3,4.56,new T.BoxGeometry(.06,2.7,.08))
 }
 part(trim,0,-.62,4.52,new T.BoxGeometry(4.6,.09,.09))
 for(const y of [1.05,-1.7])part(wood,0,y,1.65,new T.BoxGeometry(4.65,.08,6.1))
 for(let i=-9;i<=9;i++){
   part(trim,i*.24,-1.659,1.65,new T.BoxGeometry(.008,.004,6))
 }
 for(const [color,parts] of batches){
   room.add(new T.Mesh(mergeGeometries(parts),color.isMaterial?color:new T.MeshPhongMaterial({color,shininess:42,specular:color===brass?0xffda86:0x393636})))
 }
 const glasses=fieldGlasses(brass)
 const shadow=new T.Mesh(new T.CircleGeometry(.17,40),new T.MeshBasicMaterial({color:0x210e02,transparent:true,opacity:.54}))
 shadow.rotation.x=-Math.PI/2
 shadow.position.set(glasses.position.x,-.629,glasses.position.z-.035)
 room.add(glasses,shadow)
 const light=new T.PointLight(0xffdcad,4,5),sky=new T.HemisphereLight()
 light.position.set(-.48,.41,.32)
 room.add(light,sky)
 // Project the model's corners onto the canvas for a keyboard-accessible
 // hit area that follows every change of view, zoom and ship attitude.
 const corners=[]
 for(const x of [-.132,.132])for(const y of [-.064,.064])for(const z of [-.12,.136]){
   corners.push(glasses.localToWorld(new T.Vector3(x,y,z)))
 }
 const point=new T.Vector3()
 const stations=bridgeStations(room,eye)
 function render(renderer,camera,ship,ambient,place,offset,state,rig){
   stations.update(state,rig)
   eye.position.copy(offset)
   eye.quaternion.copy(ship.quaternion).invert().multiply(camera.quaternion)
   eye.aspect=camera.aspect;eye.zoom=camera.zoom;eye.fov=camera.fov
   eye.updateProjectionMatrix()
   sky.copy(ambient);sky.intensity+=.6
   renderer.autoClear=false
   renderer.clearDepth()
   renderer.render(room,eye)
   renderer.autoClear=true
   const bounds=new T.Box2()
   for(const corner of corners){
     point.copy(corner).project(eye)
     if(point.z<1)bounds.expandByPoint(point)
   }
   place?.(bounds)
 }
 return {render,pick:stations.pick}
}
