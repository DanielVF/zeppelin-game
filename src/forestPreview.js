import {createWorld} from './world.js'
import {scenario} from './weather.js'
import {start} from './simulation.js'

const views={
  alpine:['Monte Bregagno',[4300,13500,1210],[900,1080,-15700]],
  boughs:['Snowy firs',[2230,15080,858],[2110,840,-15150],Date.UTC(2026,0,15,10)],
  snow:['Snowy slopes',[4300,13500,1210],[900,1080,-15700],Date.UTC(2026,0,15,10)],
  ridge:['Lakeside ridge',[-6250,-260,210],[-6700,380,-1300]],
  layers:['Overlapping ridges',[-6250,-260,480],[-2400,400,5700]],
  moon:['Moonlight',[-6250,-260,480],[-2400,400,5700],Date.UTC(2026,5,29,21)],
  near:['Treetops',[-6500,1000,520],[-6400,490,-1500]],
  aerial:['Overhead',[-5800,-260,1250],[-6500,130,-400]],
  zoom:['Binoculars',[-6250,-260,210],[-5000,270,2650]],
  autumn:['Autumn',[-6250,-260,210],[-6700,380,-1300],Date.UTC(2026,9,26,10)],
  winter:['Winter',[-6250,-260,210],[-6700,380,-1300],Date.UTC(2026,0,15,10)]
}
const el=id=>document.getElementById(id)
const view=el('view'),canvas=el('stage'),run=el('run'),status=el('status')
for(const [key,[label]] of Object.entries(views))view.add(new Option(label,key))
const preset=new URLSearchParams(location.search).get('view')
if(Object.hasOwn(views,preset))view.value=preset
const all=el('all')
let draw,counts,socket,pending,session,ready=false
// A background tab may suspend animation frames. Keep the capture queue moving.
const paint=()=>new Promise(resolve=>{
  const fallback=setTimeout(resolve,150)
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    clearTimeout(fallback)
    resolve()
  }))
})
const ms=t=>Math.round((performance.now()-t)*10)/10

// The Python development server accepts bounded, same-origin WebSocket
// messages. A new server session means a rebuild may have changed shaders.
function connect(){
  socket=new WebSocket(location.origin.replace(/^http/,'ws')+'/forest-capture')
  socket.onmessage=({data})=>{
    const msg=JSON.parse(data)
    if(msg.session){
      if(session&&session!==msg.session)return location.reload()
      session=msg.session
      ready=true
      sendPending()
    }else if(pending&&msg.saved===pending.report.key){
      clearTimeout(pending.timer)
      pending.resolve()
      pending=null
    }
  }
  socket.onclose=()=>{
    ready=false
    if(session||pending)setTimeout(connect,2000)
  }
}
function sendPending(){
  if(!pending||!ready||socket.readyState!==WebSocket.OPEN)return
  const {report,blob}=pending
  socket.send(JSON.stringify({report,size:blob.size}))
  for(let i=0;i<blob.size;i+=60000)socket.send(blob.slice(i,i+60000))
}

// Keep exactly one unacknowledged pair and resend it after a disconnect.
function upload(report,blob){
  return new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>{
      pending=null
      socket.close()
      reject(Error('Server did not confirm the upload.'))
    },20000)
    pending={report,blob,resolve,timer}
    if(socket.readyState===WebSocket.CLOSED&&!session)connect()
    else sendPending()
  })
}

async function capture(key){
  const [, [east,north,alt],target,epoch=Date.UTC(2026,5,15,10)]=views[key]
  status.textContent='Rendering the first frame…'
  await paint()
  const state={...start(),east,north,alt,weather:scenario('clear')}
  const camera={target,zoom:key==='zoom'?5:1,binoculars:key==='zoom'}
  const init=performance.now()
  draw??=createWorld(canvas,{preview:true,profile:({render,memory})=>{
    counts={calls:render.calls,triangles:render.triangles,...memory}
  }})
  const setupMs=ms(init)
  const gl=canvas.getContext('webgl2'),pixel=new Uint8Array(4)
  function frame(time){
    const t=performance.now()
    draw({...state,time,worldTime:epoch+time*1000},camera)
    const submitMs=ms(t)
    gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL failed to render the scene.')
    return {submitMs,frameMs:ms(t),...counts}
  }
  const first=frame(0)
  const encode=performance.now()
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96))
  if(!blob)throw Error('Canvas capture failed.')
  const jpegMs=ms(encode)
  const still=el('still'),save=el('save')
  if(still.src)URL.revokeObjectURL(still.src)
  still.src=save.href=URL.createObjectURL(blob)
  save.download=key+'.jpg'
  save.hidden=false
  el('waiting').hidden=true
  el('resolution').textContent=canvas.width+' × '+canvas.height+' · WebGL 2'
  const warm=[]
  // Limit repeat work on software renderers.
  const samples=first.frameMs>5000?1:5
  for(let i=1;i<=samples;i++){
    status.textContent='Measuring warm frame '+i+' of '+samples+'…'
    await paint()
    warm.push(frame(i*.5))
  }
  const median=warm.map(f=>f.frameMs).sort((a,b)=>a-b)[Math.floor(samples/2)]
  const report={key,captured:new Date().toISOString(),width:canvas.width,height:canvas.height,setupMs,first,warm,medianMs:median,jpegMs}
  el('metrics').replaceChildren()
  for(const [label,value] of Object.entries({'First frame':first.frameMs+' ms',[samples===1?'Warm frame':'Warm median']:median+' ms',
    'Draw calls':first.calls,'Triangles':first.triangles,'Geometries':first.geometries,'Textures':first.textures,'JPEG':jpegMs+' ms'})){
    const group=document.createElement('div')
    group.innerHTML='<dt>'+label+'</dt><dd>'+value.toLocaleString()+'</dd>'
    el('metrics').append(group)
  }
  status.textContent='Sending '+views[key][0]+' to the server…'
  await upload(report,blob)
}

async function sequence(keys){
  run.disabled=all.disabled=view.disabled=true
  const progress=el('progress')
  progress.replaceChildren()
  const steps=keys.map(key=>{
    const item=document.createElement('span')
    item.textContent=views[key][0]
    progress.append(item)
    return item
  })
  const failed=[]
  for(const [i,key] of keys.entries()){
    view.value=key
    const step=steps[i]
    step.dataset.state='working'
    try{
      await capture(key)
      step.dataset.state='saved'
      step.textContent+=' ✓'
    }catch(error){
      step.dataset.state='failed'
      step.textContent+=' ✕'
      step.title=error.message
      failed.push(views[key][0])
      status.textContent=error.message
      console.error(error)
      // Keep the local download available if there is no capture server.
      if(!session)break
    }
  }
  const saved=steps.filter(step=>step.dataset.state==='saved').length
  if(saved===keys.length){
    status.textContent='Saved '+saved+' of '+keys.length+' images and profiles to forest-captures/'
  }else if(session){
    status.textContent='Saved '+saved+' of '+keys.length+'. Failed views — '+failed.join(', ')
  }
  run.disabled=all.disabled=view.disabled=false
}
function captureAll(){
  // Start with the chosen view, including old bookmarks, then visit the rest.
  const first=view.value
  return sequence([first,...Object.keys(views).filter(key=>key!==first)])
}
run.onclick=()=>sequence([view.value])
view.onchange=()=>{
  history.replaceState(null,'','?view='+view.value)
  run.click()
}
all.onclick=captureAll
connect()
captureAll()
