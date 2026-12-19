import {stripeColors} from './stripe.js'
import {webcamAxis} from './webcam.js'
import {surfaces,axisNames} from './flightControls.js'

export function stickValue(raw,invert){
 if(!Number.isFinite(raw))return null
 const magnitude=Math.min(1,Math.max(0,(Math.abs(raw)-.08)/.92))
 if(!magnitude)return 0
 return (invert?-1:1)*Math.sign(raw)*magnitude
}

export function gamepadControls(getState,getPlayer,send){
 const settings={},camera=webcamAxis()
 for(const [i,key] of surfaces.entries()){
   let saved
   try{saved=JSON.parse(localStorage.getItem('stick.'+key))}catch{}
   settings[key]={axis:saved?.axis??i,invert:saved?.invert??false,device:saved?.device}
 }
 function input(key,pads){
   const {axis,invert,device}=settings[key]
   if(device==='webcam'){
     const value=camera.value(axis)
     return value===null?null:invert?-value:value
   }
   const pad=pads.find(p=>device===deviceKey(p))
   return stickValue(pad?.axes[axis],invert)
 }
 const deviceKey=p=>JSON.stringify([p.id,p.index])
 let devices='',pads=[],panel
 function refresh(){
   let hint=''
   try{
     pads=Array.from(navigator.getGamepads()).filter(p=>p&&p.connected!==false&&p.axes.length)
     if(!pads.length)hint='Connect a gamepad or joystick and press a button to activate it.'
   }catch{
     pads=[]
     hint=window.isSecureContext?'Gamepad access unavailable. Check browser support and permissions.':'Gamepad access requires HTTPS or localhost. Open the flight over a secure connection.'
   }
   const list=JSON.stringify(pads.map(p=>[deviceKey(p),p.axes.length]))
   if(panel?.isConnected&&devices!==list){
     devices=list
     panel.querySelector('small').textContent=hint
     for(const key of surfaces){
       const select=panel.querySelector('#'+key+'Axis'),cfg=settings[key]
       select.replaceChildren()
       if(!cfg.device&&pads.length)cfg.device=deviceKey(pads[0])
       for(const pad of pads){
         const group=document.createElement('optgroup')
         group.label=(pad.index+1)+' · '+pad.id
         for(let i=0;i<pad.axes.length;i++){
           const label=pad.mapping==='standard'?['Left X','Left Y','Right X','Right Y'][i]:null
           const option=new Option('Pad '+(pad.index+1)+' · '+(label||'Axis '+(i+1)),JSON.stringify([deviceKey(pad),i]))
           group.append(option)
         }
         select.append(group)
       }
       const webcam=document.createElement('optgroup')
       webcam.label='Webcam stripes'
       for(const color of [...stripeColors,0]){
         webcam.append(new Option('Webcam · '+(color||'Automatic'),JSON.stringify(['webcam',color])))
       }
       select.append(webcam)
       select.value=JSON.stringify([cfg.device,cfg.axis])
       if(select.selectedIndex<0){
         const placeholder=new Option('Choose axis','',true,true)
         placeholder.disabled=true
         select.prepend(placeholder)
       }
     }
   }
 }
 function mount(root){
   panel=root
   devices=''
   panel.innerHTML='<b class="eyebrow">Control axes</b><small></small>'+surfaces.map(key=>{
     const name=axisNames[key]
     return `<section id="${key}Stick">
       <div class="row"><label><input type="checkbox" class="take"> ${name}</label><span></span><button aria-label="Release ${key}">Release</button></div>
       <div class="row"><select aria-label="${name} axis" id="${key}Axis"></select><output></output>
       <label><input type="checkbox" aria-label="Invert ${key}" class="invert"> Invert</label></div>
     </section>`
   }).join('')+'<p>Check any axes to fly from any station. Each engine axis controls two engines. Centre stops them, negative reverses and positive drives ahead. Release both sides to resume any previous speed hold.</p><div id="webcam"></div>'
   for(const key of surfaces){
     const row=panel.querySelector('#'+key+'Stick'),cfg=settings[key]
     const select=row.querySelector('select'),invert=row.querySelector('.invert')
     invert.checked=cfg.invert
     select.onchange=invert.onchange=()=>{
       if(select.value)[cfg.device,cfg.axis]=JSON.parse(select.value)
       cfg.invert=invert.checked
       try{localStorage.setItem('stick.'+key,JSON.stringify(cfg))}catch{}
       update()
     }
     row.querySelector('.take').onchange=e=>{
       const binding=getState().bindings[key],value=input(key,pads)
       if(e.target.checked&&value!==null)send({type:'bind',surface:key,value})
       else if(binding)send({type:'unbind',surface:key,token:binding.token})
     }
     row.querySelector('button').onclick=()=>send({type:'unbind',surface:key,token:getState().bindings[key]?.token})
   }
   camera.mount(panel.querySelector('#webcam'))
   refresh()
   update()
 }
 function update(){
   const s=getState(),p=getPlayer()
   if(!panel?.isConnected||!s?.bindings)return
   for(const key of surfaces){
     const binding=s.bindings[key],mine=binding&&binding.id===p?.id
     const row=panel.querySelector('#'+key+'Stick'),value=input(key,pads)
     const take=row.querySelector('.take')
     take.checked=!!mine
     take.disabled=!p||(!mine&&(!!binding||value===null||!!s.end||s.mooring!==null))
     const owner=mine?'You':binding?s.crew[binding.id].name:'Available'
     const name=row.querySelector('span')
     if(name.textContent!==owner)name.textContent=owner
     row.querySelector('button').hidden=!binding||mine||!(p?.id==='host'||p?.station===1)
     row.querySelector('select').disabled=!!mine&&settings[key].device!=='webcam'
     row.querySelector('.invert').disabled=!settings[key].device
     const output=row.querySelector('output'),reading=value===null?'—':Math.round(value*100)+'%'
     if(output.textContent!==reading)output.textContent=reading
   }
 }
 const last={}
 function poll(){
   const s=getState(),p=getPlayer()
   if(!s?.bindings||!p)return
   const owned=surfaces.filter(key=>s.bindings[key]?.id===p.id)
   if(!owned.length&&!panel?.isConnected)return
   refresh()
   update()
   for(const key of owned){
     const {token}=s.bindings[key],value=input(key,pads),now=performance.now()
     const prev=last[key]
     if(prev?.token===token&&prev.value===value&&now-prev.time<250)continue
     last[key]={token,value,time:now}
     send({type:value===null?'unbind':'stick',surface:key,token,value})
   }
 }
 setInterval(poll,1000/30)
 return mount
}
