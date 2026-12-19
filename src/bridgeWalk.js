export const helm={x:.59,z:-.31}
export const engine={x:1.64,z:1.65,distance:1.27}
export const elevator={x:-engine.x,z:engine.z}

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
 return {bridgeX:Math.max(-2.14,Math.min(2.14,x)),bridgeZ:Math.max(-1.23,Math.min(4.34,z))}
}

export function walkBridge(view,keys,seconds){
 const forward=Number(keys.has('w'))-Number(keys.has('s'))
 const right=Number(keys.has('d'))-Number(keys.has('a'))
 const length=Math.hypot(forward,right)
 if(!length||seconds<=0)return
 const step=1.6*seconds/length
 const yaw=view.yaw*Math.PI/180
 const sin=Math.sin(yaw),cos=Math.cos(yaw)
 // Step each axis separately so walking into a console slides along its edge.
 const count=Math.ceil(1.6*seconds/.1)
 const dx=step*(forward*sin+right*cos)/count,dz=step*(right*sin-forward*cos)/count
 for(let i=0;i<count;i++){
   const {bridgeX,bridgeZ}=bridgePosition(view.bridgeX+dx,view.bridgeZ+dz)
   // Older flight links can put the eye inside a relocated console.
   const inside=blocked(view.bridgeX,view.bridgeZ)
   if(inside||!blocked(bridgeX,view.bridgeZ))view.bridgeX=bridgeX
   if(inside||!blocked(view.bridgeX,bridgeZ))view.bridgeZ=bridgeZ
 }
}
