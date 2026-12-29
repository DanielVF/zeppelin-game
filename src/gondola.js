import {bridgeStations} from './bridgeStations.js'
import {createShell} from './cabinShell.js'
import {bowFront,frontGap,frontPlan,frontWalls,sidePosts} from './cabinPlan.js'
import {createFittings} from './cabinFittings.js'
import {cabin} from './cabinMaterials.js'
import {drawCabin,drawCover,gather} from './cabinBatch.js'
import {lightCabin} from './cabinLight.js'
import {createRecorders} from './recorders.js'
import {parked} from './plate.js'
import {helmSeat} from './bridgeWalk.js'
import * as T from 'three'

function fieldGlasses(){
 const group=new T.Group()
 const {leather,black,brass,lens}=cabin
 // The objectives point away from the viewer along local -Z.
 function tube(material,x,z,r,length,end=r){
   const mesh=new T.Mesh(new T.CylinderGeometry(end,r,length,40).rotateX(Math.PI/2),material)
   mesh.position.set(x,0,z);group.add(mesh)
   return mesh
 }
 for(const x of [-.068,.068]){
   tube(leather,x,-.03,.061,.15,.044)
   tube(brass,x,-.096,.063,.022)
   tube(black,x,-.112,.064,.014)
   tube(brass,x,-.12,.061,.004)
   tube(brass,x,.039,.048,.018)
   tube(black,x,.05,.045,.009)
   tube(brass,x,.077,.029,.05)
   tube(black,x,.107,.039,.029)
   tube(brass,x,.118,.04,.004)
   tube(black,x,.126,.042,.013)
   tube(lens,x,.133,.029,.003)
   tube(cabin.nickel,x-.009,.135,.008,.001).position.y=.012
 }
 for(const z of [-.06,.031]){
   const hinge=tube(brass,0,z,.013,.14)
   hinge.rotation.y=Math.PI/2
 }
 tube(brass,0,0,.014,.17)
 tube(brass,0,.066,.027,.039)
 for(let i=0;i<6;i++)tube(brass,0,.051+i*.006,.028,.002)
 tube(black,0,.087,.022,.004)
 group.rotation.y=-.43
 group.position.set(-.47,-.566,bowFront+.18)
 return group
}

// Lean the last ten centimetres while looking down, easing back near posts.
export function bridgeEye(offset,{bridgeX:x,bridgeZ:z,pitch},sway){
 const lean=.1*T.MathUtils.smoothstep(-pitch,25,70)
 function reach(gap,clearance){
   return lean*(1-T.MathUtils.smoothstep(gap,.12,.4))*T.MathUtils.smoothstep(clearance,.08,.25)
 }
 const gap=frontGap(x,z)
 // The front window closest by, or the first of two as close.
 const {out,reach:wall}=frontWalls.find(({out,reach:wall})=>wall-x*out[0]-z*out[1]<=gap+1e-9)
 // Posts stand at the corners, seen square to that window.
 const ahead=reach(gap,Math.min(...frontPlan.map(p=>Math.abs((x-p[0])*out[1]-(z-p[1])*out[0]))))
 offset.set(x+out[0]*ahead+Math.sign(x)*reach(2.26-Math.abs(x),Math.min(...sidePosts.map(u=>Math.abs(z-1.65-u)))),0,z+out[1]*ahead)
 if(sway){
   // Preserve clearance when already leaning against the glass.
   offset.x+=sway.x*T.MathUtils.smoothstep(2.26-Math.abs(offset.x),.02,.12)
   offset.y+=sway.y
   offset.z+=sway.z*T.MathUtils.smoothstep(frontGap(offset.x,offset.z),.02,.12)
 }
 return offset
}

// Apply the small tilt about the ship's axes before the player's free
// look, so a roll becomes a nod when looking out a side window.
const gaze=new T.Vector3(),rad=Math.PI/180
export function captainGaze(camera,ship,heading,{yaw,pitch,reading},sway){
 let up=pitch*rad-.105,turn=(heading+yaw)*rad
 if(reading!=null){
   gaze.set(Math.sin(yaw*rad)*Math.cos(up),Math.sin(up),-Math.cos(yaw*rad)*Math.cos(up)).applyQuaternion(ship.quaternion)
   up=Math.asin(T.MathUtils.clamp(gaze.y,-1,1))
   turn=Math.atan2(gaze.x,-gaze.z)
 }
 up=Math.max(-Math.PI/2+.001,up)
 if(sway){
   camera.rotation.set(sway.pitch*rad,-(heading+sway.turn)*rad,-sway.roll*rad,'YXZ')
   camera.rotateY(-yaw*rad)
   camera.rotateX(up)
 }else camera.rotation.set(up,-turn,0,'YXZ')
}

// The helmsman sits upright too, facing the bow.
export function helmGaze(camera,heading){
 camera.rotation.set(helmSeat.pitch*rad,-heading*rad,0,'YXZ')
}

// Local coordinates relative to the standing eye. Render separately so the
// near plane for the landscape can stay far enough out for mountain detail.
export function createBridge(wallChart,log){
 const room=new T.Scene(),eye=new T.PerspectiveCamera(60,1,.02,15)
 const {crossing}=createShell(room)
 const fittings=createFittings(room),recorders=createRecorders(room,log)
 const glasses=fieldGlasses()
 room.add(glasses)
 room.updateMatrixWorld(true)
 // Project the model's corners onto the canvas for a keyboard-accessible
 // hit area that follows every change of view, zoom and ship attitude.
 const corners=[]
 for(const x of [-.132,.132])for(const y of [-.064,.064])for(const z of [-.12,.136]){
   corners.push(glasses.localToWorld(new T.Vector3(x,y,z)))
 }
 const point=new T.Vector3()
 const stations=bridgeStations(room,eye,wallChart,[...fittings,...recorders.targets])
 const batch=gather(room,{frames:[crossing],...stations}),here=new T.Matrix4()
 // Bring the cabin and its light up to date before drawing any of it.
 // `outdoors` holds the ship, the light on the landscape, the weather and
 // which dome lamps are on.
 function prepare(renderer,camera,outdoors,offset,state,rig=parked,framing=false){
   const {ship}=outdoors,unfinished=stations.update(state,rig),cleared=crossing.visible===!framing
   recorders.update()
   // Keep the glass clear while the plate camera is being aimed.
   crossing.visible=!framing
   eye.position.copy(offset)
   eye.quaternion.copy(ship.quaternion).invert().multiply(camera.quaternion)
   eye.aspect=camera.aspect;eye.zoom=camera.zoom;eye.fov=camera.fov
   eye.updateProjectionMatrix()
   room.updateMatrixWorld()
   const spreading=lightCabin(renderer,{...outdoors,state},{scene:room,eye:eye.position,toRoom:here,moved:batch.follow()||!cleared,stand:rig})
   return unfinished||spreading
 }
 function render(renderer,place){
   drawCabin(renderer,room,eye,batch.opaque)
   const bounds=new T.Box2()
   for(const corner of corners){
     point.copy(corner).project(eye)
     if(point.z<1)bounds.expandByPoint(point)
   }
   place?.(bounds)
 }
 const cover=(renderer,target)=>drawCover(renderer,room,eye,batch.opaque,target)
 return {prepare,cover,render,pick:stations.pick}
}
