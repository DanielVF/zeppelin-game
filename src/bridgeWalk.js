// Metres from the starting eye position. Lean over the rail, stopping
// short of the window posts and the trim on the aft bulkhead.
export function bridgePosition(x,z){
 return {bridgeX:Math.max(-2.14,Math.min(2.14,x)),bridgeZ:Math.max(-1.23,Math.min(4.34,z))}
}

export function walkBridge(view,keys,seconds){
 const forward=Number(keys.has('w'))-Number(keys.has('s'))
 const right=Number(keys.has('d'))-Number(keys.has('a'))
 const length=Math.hypot(forward,right)
 if(!length)return
 const step=1.6*seconds/length
 const yaw=view.yaw*Math.PI/180
 const sin=Math.sin(yaw),cos=Math.cos(yaw)
 Object.assign(view,bridgePosition(
   view.bridgeX+step*(forward*sin+right*cos),
   view.bridgeZ+step*(right*sin-forward*cos)
 ))
}
