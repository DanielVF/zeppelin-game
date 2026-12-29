import {onshore} from './onshore.js'
import {lenses,limits,stops,times,focusDistance,initialRig,clamp} from './plate.js'
import {walkBridge} from './bridgeWalk.js'
import './photographer.css'

const names={iris:'Aperture',shutter:'Shutter',focus:'Focus',tilt:'Tilt',shift:'Shift',rise:'Rise'}
function reading(k,r){
 const n=r[k]
 if(k==='iris')return 'ƒ/'+stops[n]
 if(k==='shutter')return n?'1/'+times[n]:'1 s'
 if(k==='focus'){
   const m=focusDistance(r)
   return !n?'∞':m>=1000?(m/1000).toFixed(1)+' km':(m<10?m.toFixed(1):Math.round(m))+' m'
 }
 return ''
}
function ring(k,values){
 const small=!values
 const ticks=(values??['−','◆','+']).map((n,i)=>{
   const angle=small?(i-1)*125:(i-3.5)*36
   return `<i style="transform:rotate(${angle}deg)"><span style="transform:rotate(${-angle}deg)">${n}</span></i>`
 }).join('')
 return `<button data-wheel="${k}" class="dial ${small?'fine':''}"><span class="bezel">${ticks}<b></b></span><em>${names[k]}</em>${small?'':'<strong></strong>'}</button>`
}
export function photographer(view,canvas,exit){
 view.rig={...initialRig}
 const cloth=document.createElement('section')
 cloth.id='cloth'
 cloth.innerHTML=`<div class="bed">
   <div class="standard">
     <div class="maker">Meridian<span>✦ &nbsp; MILANO &nbsp; ✦</span></div>
     <div class="ringPair">${ring('iris',stops)}${ring('shutter',times)}</div>
     <div class="movements">${ring('tilt')}<div>${ring('shift')}${ring('rise')}</div></div>
     <div class="pneumatic">
       <svg viewBox="0 0 200 72" aria-hidden="true">
         <path d="M5 4 C-2 77 53 88 49 47 S81 5 85 34" fill="none" stroke="#0d0a09" stroke-width="7"/>
         <path d="M4 4 C-3 76 52 87 48 46 S80 4 84 33" fill="none" stroke="#6e4836" stroke-width="2"/>
         <path fill="#b38c52" stroke="#674622" d="M0 0h11v12H0z"/>
       </svg>
       <div class="release" role="button" tabindex="0" aria-label="Squeeze pneumatic release" title="Hold to squeeze the bulb · Space"><span></span></div>
       <em>Pneumatic<br>release<small>Hold to squeeze</small></em>
     </div>
     <div class="lensRack" role="group" aria-label="Lens rack">
       ${lenses.map(mm=>`<button data-lens="${mm}" aria-label="${mm} mm lens">
         <span class="socket"><i></i></span><span>${mm} mm</span>
       </button>`).join('')}
     </div>
     <div class="instructions">W A S D &nbsp; · &nbsp; Move &nbsp; / &nbsp; Drag glass &nbsp; · &nbsp; Aim<br>Scroll to focus &nbsp; / &nbsp; Hold right · Loupe</div>
     <button class="back">↶ &nbsp; Step back &nbsp; · &nbsp; Esc</button>
   </div>
   <div class="focusRack">
     <em>Focus</em>
     <input type="range" aria-label="Focus" min="0" max="100" step="1" orient="vertical">
     <strong></strong>
   </div>
   <div class="backboard"><div class="screen"><div class="etch"></div><div class="loupe" hidden></div></div>
   <span class="stamp">Nº 85 &nbsp; · &nbsp; ORTOCROMATICA &nbsp; · &nbsp; 13 × 18</span></div>
   ${[0,1,2,3].map(i=>`<div class="corner c${i}"></div>`).join('')}
 </div><button class="proof" hidden title="Return to ground glass"><canvas></canvas><span>Return to glass &nbsp; · &nbsp; Space</span></button>`
 const hint=document.createElement('div')
 hint.id='tripodHint'
 hint.textContent='WASD to move  ·  Drag to aim  ·  Click the camera or press Enter for the glass'
 document.body.append(cloth,hint)
 const get=s=>cloth.querySelector(s)
 const proof=get('.proof'),screen=get('.screen')
 const loupe=get('.loupe')
 function lift(){
   loupe.hidden=true
   delete view.loupe
 }
 function magnify(e){
   const box=screen.getBoundingClientRect()
   const x=clamp((e.clientX-box.left)/box.width,0,1)
   const y=clamp((e.clientY-box.top)/box.height,0,1)
   loupe.hidden=false
   loupe.style.left=x*100+'%'
   loupe.style.top=y*100+'%'
   view.loupe={x,y:1-y}
 }
 const rack=get('.focusRack input'),bulb=get('.release')
 let drag,review=false,squeeze
 const sockets=cloth.querySelectorAll('[data-lens]')
 function displayLens(){
   for(const slot of sockets){
     const mm=Number(slot.dataset.lens)
     const mounted=mm===view.rig.lens
     slot.setAttribute('aria-pressed',String(mounted))
     slot.title=mounted?mm+' mm mounted':'Mount '+mm+' mm lens'
   }
 }
 for(const slot of sockets)slot.onclick=()=>{
   const mm=Number(slot.dataset.lens)
   if(mm===view.rig.lens||squeeze||view.exposing||review)return
   view.rig.lens=mm
   displayLens()
 }
 rack.oninput=()=>set('focus',rack.valueAsNumber)
 rack.onwheel=screen.onwheel=e=>{e.preventDefault();set('focus',view.rig.focus-Math.sign(e.deltaY))}
 rack.ondblclick=()=>set('focus',initialRig.focus)
 function update(){
   const r=view.rig
   rack.value=r.focus
   const distance=reading('focus',r)
   get('.focusRack strong').textContent=distance
   rack.setAttribute('aria-valuetext',distance)
   for(const el of cloth.querySelectorAll('[data-wheel]')){
     const k=el.dataset.wheel,n=r[k],value=reading(k,r)
     if(value)el.querySelector('strong').textContent=value
     el.setAttribute('aria-label',names[k]+' '+value)
     el.title=names[k]+' · Drag or scroll · Double-click to reset'
     const [a,b]=limits[k]
     el.style.setProperty('--turn',((n-a)/(b-a)-.5)*(k==='iris'||k==='shutter'?252:250)+'deg')
   }
 }
 function set(k,n){
   view.rig[k]=clamp(Math.round(n),...limits[k])
   update()
 }
 function dismiss(){
   clearTimeout(squeeze);squeeze=null;bulb.classList.remove('compressed')
   review=false;view.exposing=false;proof.hidden=true
   cloth.classList.remove('closed')
 }
 function expose(){
   if(review){dismiss();return}
   if(view.exposing||squeeze)return
   drag=null;lift()
   bulb.classList.add('compressed')
   // Let the bulb compress before the pneumatic shutter trips. The shutter
   // ring determines exposure time independently of the squeeze.
   squeeze=setTimeout(()=>{
     squeeze=null
     view.exposing=true
     cloth.classList.add('closed')
   },210)
 }
 get('.back').onclick=exit
 proof.onclick=expose
 bulb.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||review)return
   bulb.setPointerCapture(e.pointerId)
   expose()
 }
 // A partial squeeze lets the rubber spring back without tripping the shutter.
 bulb.onlostpointercapture=()=>{if(squeeze)dismiss()}
 bulb.onclick=e=>{if(e.detail===0)expose()}
 bulb.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat)expose()}
 function begin(e,key,el){
   if(!e.isPrimary||e.button||review||view.exposing)return
   el.setPointerCapture(e.pointerId)
   drag={key,x:e.clientX,y:e.clientY,id:e.pointerId,start:{...(key==='aim'&&view.station===onshore?view.shore:view.rig)},width:el.clientWidth}
 }
 for(const el of cloth.querySelectorAll('[data-wheel]')){
   const k=el.dataset.wheel
   el.onpointerdown=e=>{
     if(e.button)return
     if(e.target.closest('i')&&e.target.tagName==='SPAN'){
       const ticks=[...el.querySelectorAll('i')]
       const index=ticks.indexOf(e.target.closest('i'))
       set(k,ticks.length===3?(index-1)*limits[k][1]:index)
     }
     begin(e,k,el)
   }
   el.onwheel=e=>{e.preventDefault();set(k,view.rig[k]-Math.sign(e.deltaY))}
   el.ondblclick=()=>set(k,initialRig[k])
   el.onkeydown=e=>{
     if(e.key.startsWith('Arrow')){
       e.preventDefault()
       set(k,view.rig[k]+(['ArrowUp','ArrowRight'].includes(e.key)?1:-1))
     }
   }
 }
 screen.oncontextmenu=e=>e.preventDefault()
 screen.onpointerdown=e=>{
   if(e.button===2){
     screen.setPointerCapture(e.pointerId)
     magnify(e)
   }else begin(e,'aim',screen)
 }
 screen.onlostpointercapture=lift
 cloth.onpointermove=e=>{
   if(!loupe.hidden){magnify(e);return}
   if(!drag||drag.id!==e.pointerId)return
   const {key:k,start,width}=drag
   const dx=(e.clientX-drag.x)/width,dy=(e.clientY-drag.y)/width
   if(k==='aim'){
     const aim=view.station===onshore?view.shore:view.rig
     aim.yaw=(start.yaw+dx*75)%360
     const limit=view.station===onshore?88:80
     aim.pitch=clamp(start.pitch-dy*75,-limit,limit)
   }else set(k,start[k]+(dx-dy)*(limits[k][1]-limits[k][0])*.7)
 }
 cloth.onlostpointercapture=()=>drag=null
 return {
   expose,
   escape(){if(!review&&!view.exposing&&!squeeze)return false;dismiss();return true},
   show(active){
     if(active===document.body.classList.contains('photograph'))return
     dismiss();lift();drag=null
     document.body.classList.toggle('photograph',active)
     if(active){
       displayLens()
       screen.prepend(canvas);canvas.title='Drag to aim · Scroll to focus'
       update()
     }else document.body.prepend(canvas)
   },
   move(keys,dt,pace){
     if(review||view.exposing||squeeze)return pace.stop()
     const r=view.rig
     const pos={...r,station:7}
     walkBridge(pos,keys,dt,undefined,pace)
     r.bridgeX=pos.bridgeX;r.bridgeZ=pos.bridgeZ
   },
   get busy(){return !!(review||view.exposing||squeeze)},
   get reviewing(){return review},
   capture(){
     // Copy in the same frame, before WebGL discards the drawing buffer.
     const paper=proof.querySelector('canvas')
     paper.width=canvas.width;paper.height=canvas.height
     paper.getContext('2d').drawImage(canvas,0,0)
     view.exposing=false
     review=true;proof.hidden=false
   }
 }
}
