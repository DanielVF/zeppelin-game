export const axisNames={rudder:'Rudder',elevator:'Elevator',enginesLeft:'Engines left',enginesRight:'Engines right'}
export const surfaces=Object.keys(axisNames)
export function engineBound(bindings,index){
 if(index===-1)return !!(bindings?.enginesLeft||bindings?.enginesRight)
 return !!bindings?.[index<2?'enginesLeft':'enginesRight']
}
const manual={rudder:'freeHelm',elevator:'freePitch'}

function applyAxis(s,key,raw){
 const value=Math.max(-1,Math.min(1,raw))
 if(manual[key]){
   s[manual[key]]=true
   s[key]=value
   return
 }
 if(s.speedTarget!=null){
   s.suspendedSpeed=s.speedTarget
   s.engineLag.fill(0)
 }
 s.speedTarget=null
 const first=key==='enginesLeft'?0:2
 s.throttle.fill(value*100,first,first+2)
}

export function resumeHold(s,key,bindings={}){
 if(!manual[key]){
   const first=key==='enginesLeft'?0:2
   s.throttle.fill(0,first,first+2)
   if(!engineBound(bindings,-1)){
     s.speedTarget=s.suspendedSpeed??s.speedTarget
     delete s.suspendedSpeed
   }
   return
 }
 s[key]=0
 s[manual[key]]=false
}

export function createFlightControls(){
 const bindings=Object.fromEntries(surfaces.map(key=>[key,null]))
 const lastSample={}
 let serial=0
 function release(s,key){
   bindings[key]=null
   resumeHold(s,key,bindings)
 }
 function command(s,p,c,now){
   const key=c.surface
   if(!surfaces.includes(key))return
   const binding=bindings[key]
   if(c.type==='bind'){
     if(binding||s.end||s.mooring!==null||!Number.isFinite(c.value))return
     bindings[key]={id:p.id,token:++serial}
     lastSample[key]=now
     applyAxis(s,key,c.value)
     if(manual[key]&&s.order?.station===(key==='rudder'?2:3))s.order=null
     return
   }
   // Samples travel on an unordered channel and can outlive their assignment.
   if(!binding||binding.token!==c.token)return
   if(c.type==='unbind'&&(binding.id===p.id||p.id==='host'||p.station===1)){
     release(s,key)
   }else if(c.type==='stick'&&binding.id===p.id&&Number.isFinite(c.value)){
     lastSample[key]=now
     if(!s.paused&&!s.end&&s.mooring===null)applyAxis(s,key,c.value)
   }
 }
 function leave(s,id){
   for(const key of surfaces)if(bindings[key]?.id===id)release(s,key)
 }
 function expire(s,now){
   for(const key of surfaces)if(bindings[key]&&now-lastSample[key]>2000)release(s,key)
 }
 function reset(s){
   for(const key of surfaces)if(bindings[key])applyAxis(s,key,0)
 }
 return {bindings,command,leave,expire,reset}
}
