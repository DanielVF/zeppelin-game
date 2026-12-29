import {canRoll,clamp,travel} from './plate.js'
import {frontAt} from './cabinPlan.js'
export const helm={x:.59,z:-.31}
export const engine={x:1.64,y:-.14,z:1.65,distance:1.27}
export const elevator={x:-engine.x,z:engine.z}
// Seated at the helm, look out over the dials. The frame ends six tenths of
// the way down the wheel.
export const helmSeat={back:1.19,pitch:-12}
export const seatFov=72

// Face the controls after leaving a console, or forward after leaving navigation.
export const stationExits={
 2:{bridgeX:helm.x,bridgeZ:helm.z+1.5,yaw:0,pitch:-14},
 3:{bridgeX:elevator.x+1.5,bridgeZ:elevator.z,yaw:-90,pitch:-12},
 4:{bridgeX:engine.x-1.5,bridgeZ:engine.z,yaw:90,pitch:-12},
 5:{bridgeX:0,bridgeZ:3.1,yaw:0,pitch:-10}
}

function blocked(x,z){
 return (x<elevator.x+.32&&Math.abs(z-elevator.z)<.86)||
   (Math.abs(x-helm.x)<.54&&z>helm.z-.34&&z<helm.z+.39)||
   (x>engine.x-.32&&Math.abs(z-engine.z)<1.04)
}

// Metres from the forward viewing position. Lean over the rail, stopping
// short of the window posts and the trim on the aft bulkhead.
export function bridgePosition(x,z){
 const bridgeX=Math.max(-2.14,Math.min(2.14,x))
 return {bridgeX,bridgeZ:Math.max(frontAt(bridgeX,.12),Math.min(4.34,z))}
}

// `pace` eases steps in and out. Without it, every move is at full speed.
export function walkBridge(view,keys,seconds,tripod,pace){
 const forward=Number(keys.has('w'))-Number(keys.has('s'))
 const right=Number(keys.has('d'))-Number(keys.has('a'))
 if(seconds<=0)return
 const speed=(view.station===7 ? .85 : 1.6)/Math.max(1,Math.hypot(forward,right))
 const clear=(x,z)=>view.station===7?canRoll(x,z):!blocked(x,z)&&
   (!tripod||Math.hypot(x-tripod.bridgeX,z-tripod.bridgeZ)>.56)
 const yaw=view.yaw*Math.PI/180
 const sin=Math.sin(yaw),cos=Math.cos(yaw)
 const wanted=pace?pace.step(speed*forward,speed*right,yaw,seconds):
   {x:speed*seconds*(forward*sin+right*cos),z:speed*seconds*(right*sin-forward*cos)}
 const count=Math.ceil(Math.hypot(wanted.x,wanted.z)/.1)
 if(!count)return
 const {bridgeX:fromX,bridgeZ:fromZ}=view
 // Step each axis separately so walking into a console slides along its edge.
 const dx=wanted.x/count,dz=wanted.z/count
 for(let i=0;i<count;i++){
   const next=bridgePosition(view.bridgeX+dx,view.bridgeZ+dz)
   // Reach the same window stops even when a frame takes a long step.
   const bridgeX=view.station===7?clamp(next.bridgeX,-travel.side,travel.side):next.bridgeX
   const bridgeZ=view.station===7?clamp(next.bridgeZ,travel.front(bridgeX),travel.aft):next.bridgeZ
   // Older flight links can put the eye inside a relocated console.
   const inside=!clear(view.bridgeX,view.bridgeZ)
   if(inside||clear(bridgeX,view.bridgeZ))view.bridgeX=bridgeX
   if(inside||clear(view.bridgeX,bridgeZ))view.bridgeZ=bridgeZ
 }
 pace?.bump(wanted,{x:view.bridgeX-fromX,z:view.bridgeZ-fromZ})
}

// Step up close to something on the wall and look straight at it.
export function closeUp({at:[x,y,z],turn},distance=.5){
 const {bridgeX,bridgeZ}=bridgePosition(x+distance*Math.sin(turn),z+distance*Math.cos(turn))
 const dx=x-bridgeX,dz=z-bridgeZ
 // The captain looks six degrees below level when `pitch` is zero.
 return {bridgeX,bridgeZ,zoom:2.6,yaw:Math.atan2(dx,-dz)*180/Math.PI,pitch:Math.atan2(y,Math.hypot(dx,dz))*180/Math.PI+6}
}

// Look over the photographer's shoulder. Shorten the boom at the bulkheads
// and look down more steeply when there's little room behind the tripod.
export function tripodEye({bridgeX,bridgeZ,yaw}){
 const angle=yaw*Math.PI/180,sin=Math.sin(angle),cos=Math.cos(angle)
 const back=Math.min(4.22,bridgeZ+1.46*cos+.35*sin)
 const crossesConsoles=Math.min(back,bridgeZ)<2.75&&Math.max(back,bridgeZ)>.55
 const side=crossesConsoles?1.26:2.06
 const x=Math.max(-side,Math.min(side,bridgeX-1.46*sin+.35*cos))
 const z=Math.max(frontAt(x,.16),back)
 const dx=bridgeX-x,dz=z-bridgeZ,distance=Math.hypot(dx,dz)
 const y=.54+Math.max(0,1-distance)*.37
 return {x,y,z,yaw:Math.atan2(dx,dz),pitch:-Math.atan2(y,distance)+Math.min(.15,distance*.13)}
}
