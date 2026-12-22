// Keep at most one frame of queries in flight. Reading an unfinished query
// synchronously would stall the render loop we're measuring.
function gpuTimer(gl){
 const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
 if(!ext)return null
 let pending=[],open=false
 function clear(){
  for(const [,query] of pending)gl.deleteQuery(query)
  pending=[]
 }
 return {
  clear,
  start(name){
   const query=gl.createQuery()
   if(!query)return
   gl.beginQuery(ext.TIME_ELAPSED_EXT,query)
   pending.push([name,query])
   open=true
  },
  stop(){
   if(open)gl.endQuery(ext.TIME_ELAPSED_EXT)
   open=false
  },
  poll(){
   if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
    clear()
    return null
   }
   if(!pending.length||!gl.getQueryParameter(pending.at(-1)[1],gl.QUERY_RESULT_AVAILABLE))return
   const times={}
   for(const [name,q] of pending)times[name]=gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6
   clear()
   return times
  },
  get ready(){return !pending.length}
 }
}

export function frameMeter(button,panel){
 let mode=0,since,frames,cpu,calls,triangles,gpu,sample,timer
 let current,last,autoReset
 function reset(){
  since=performance.now()
  frames=calls=triangles=0
  cpu={}
 }
 button.onclick=()=>{
  mode=(mode+1)%3
  if(timer)timer.clear()
  gpu=null
  reset()
  button.setAttribute('aria-pressed',String(!!mode))
  panel.hidden=!mode
  panel.textContent=mode===2?'Sampling render times…':'Measuring FPS…'
 }
 function finishStage(){
  if(!current)return
  if(sample)timer.stop()
  const now=performance.now()
  cpu[current]=(cpu[current]??0)+now-last
  last=now
 }
 const meter={
  begin(renderer){
   timer??=gpuTimer(renderer.getContext())||false
   sample=timer?.ready
   autoReset=renderer.info.autoReset
   renderer.info.autoReset=false
   renderer.info.reset()
   current='Flight & camera'
  },
  stage(name,render=false){
   finishStage()
   current=name
   if(render&&sample)timer.start(name)
  },
  end(renderer){
   finishStage()
   current=null
   calls+=renderer.info.render.calls
   triangles+=renderer.info.render.triangles
   renderer.info.autoReset=autoReset
  }
 }
 function display(elapsed){
  const rate=frames*1000/elapsed
  const fps=frames&&rate<1?"&lt;1":Math.round(rate)
  let html='<strong>'+fps+' FPS</strong>'
  if(!frames)html+=' · 3D idle'
  else if(mode===2){
   const row=(name,c,g)=>'<div><span>'+name+'</span><span>'+c+'</span><span>'+g+'</span></div>'
   const ms=n=>n==null?'—':n.toFixed(2)
   const total=times=>Object.values(times).reduce((a,b)=>a+b,0)
   html+=' · '+(elapsed/frames).toFixed(1)+' ms / frame'
   html+=row('Pass · ms','CPU avg','GPU last')
   for(const [name,time] of Object.entries(cpu))html+=row(name,ms(time/frames),ms(gpu?.[name]))
   html+=row('Total',ms(total(cpu)/frames),ms(gpu&&total(gpu)))
   html+='<footer>'+Math.round(calls/frames)+' calls · '+Math.round(triangles/frames).toLocaleString()+' triangles</footer>'
   if(!gpu)html+=timer?'GPU sample pending':'GPU timing unavailable'
  }
  panel.innerHTML=html
 }
 return {
  get active(){return mode!==0},
  frame(draw,state,view){
   if(mode===2&&timer){
    const result=timer.poll()
    if(result!==undefined)gpu=result
   }
   last=performance.now()
   if(draw?.(state,view,mode===2?meter:undefined))frames++
   const elapsed=performance.now()-since
   if(elapsed>=500){
    display(elapsed)
    reset()
   }
  }
 }
}
