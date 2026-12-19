import {stripeColors,stripeDetector,stripeTracker} from './stripe.js'

export function webcamAxis(){
 const video=document.createElement('video'),canvas=document.createElement('canvas')
 video.muted=true
 video.playsInline=true
 canvas.hidden=true
 canvas.setAttribute('aria-label','Mirrored webcam preview')
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 let panel,session,status=''

 function display(message){
   status=message
   if(!panel?.isConnected)return
   const button=panel.querySelector('button'),label=panel.querySelector('small')
   const action=session?(session.stream?'Disable webcam':'Cancel'):'Enable webcam'
   if(button.textContent!==action)button.textContent=action
   if(label.textContent!==message)label.textContent=message
 }
 function stop(message=''){
   const old=session
   session=null
   clearInterval(old?.timer)
   if(old?.callback!==undefined)video.cancelVideoFrameCallback(old.callback)
   old?.stream?.getTracks().forEach(track=>track.stop())
   video.srcObject=null
   canvas.hidden=true
   canvas.width=0
   display(message)
 }
 async function enable(){
   if(!window.isSecureContext)return display('Webcam requires HTTPS or localhost.')
   if(!navigator.mediaDevices?.getUserMedia||!ctx)return display('Webcam unavailable in this browser.')
   const current=session={}
   display('Allow camera access in your browser to track a stripe.')
   try{
     const stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480}},audio:false})
     if(session!==current)return stream.getTracks().forEach(track=>track.stop())
     current.stream=stream
     const track=stream.getVideoTracks()[0]
     track.onended=()=>{if(session===current)stop('Camera disconnected. Enable to retry.')}
     display('Starting webcam…')
     video.srcObject=stream
     await video.play()
     if(session!==current)return
     const scale=192/Math.max(video.videoWidth,video.videoHeight)
     const w=canvas.width=Math.max(1,Math.round(video.videoWidth*scale))
     const h=canvas.height=Math.max(1,Math.round(video.videoHeight*scale))
     const detect=stripeDetector(w,h)
     const axes=[0,...stripeColors],trackers={},previous={}
     for(const axis of axes)trackers[axis]=stripeTracker()
     current.values={}
     canvas.hidden=false
     ctx.setTransform(-1,0,0,1,w,0)
     // Only count fresh video frames toward the median, even on slow cameras.
     let fresh=false,lastTime=-1
     function onFrame(){
       if(session!==current)return
       fresh=true
       current.callback=video.requestVideoFrameCallback(onFrame)
     }
     if(video.requestVideoFrameCallback)current.callback=video.requestVideoFrameCallback(onFrame)
     current.timer=setInterval(()=>{
       if(session!==current)return
       const now=performance.now()
       if(track.muted||video.readyState<2||!(video.requestVideoFrameCallback?fresh:video.currentTime!==lastTime)){
         if(now-current.lastFrame>200)display('Waiting for camera…')
         return
       }
       current.lastFrame=now
       fresh=false
       lastTime=video.currentTime
       ctx.drawImage(video,0,0,w,h)
       const hits=detect(ctx.getImageData(0,0,w,h).data,previous)
       const labels=[]
       for(const axis of axes){
         const hit=hits[axis],tracker=trackers[axis]
         const reading=tracker.sample(hit,now)
         previous[axis]=tracker.target
         current.values[axis]=hit&&reading?reading.value:0
         if(!axis||!hit||!reading)continue
         labels.push(axis+' '+Math.round(reading.angle)+'°')
         const a=hit.angle*Math.PI/180,dx=Math.sin(a)*hit.length/2,dy=Math.cos(a)*hit.length/2
         ctx.save()
         ctx.resetTransform()
         ctx.beginPath()
         ctx.moveTo(hit.x-dx,hit.y+dy)
         ctx.lineTo(hit.x+dx,hit.y-dy)
         ctx.strokeStyle='#181818'
         ctx.lineWidth=3
         ctx.stroke()
         ctx.strokeStyle='#ffe395'
         ctx.lineWidth=1
         ctx.stroke()
         ctx.restore()
       }
       display(labels.join(' · ')||'No stripes in view · axes neutral')
     },1000/30)
   }catch(error){
     if(session!==current)return
     stop(error.name==='NotAllowedError'?'Camera access denied. Allow camera access in site settings and try again.':
       error.name==='NotFoundError'?'No camera found. Connect a webcam and try again.':'Cannot start camera. Check that it is available and try again.')
   }
 }
 window.addEventListener('pagehide',()=>stop())
 return {
   mount(root){
     panel=root
     panel.innerHTML='<div class="row"><b class="eyebrow">Webcam stripe</b><button type="button"></button></div><small role="status"></small><p>Choose a stripe color for each axis. Missing stripes stay assigned at zero. Vertical is zero. Tilt right for positive, left for negative. Full travel at 45°. Video stays on this device. Disable here to stop the camera.</p>'
     panel.querySelector('button').onclick=()=>session?stop():enable()
     panel.querySelector('small').after(canvas)
     display(status)
   },
   value(axis){
     if(!session?.values)return null
     if(performance.now()-session.lastFrame>200)return 0
     return session.values[axis]??0
   }
 }
}
