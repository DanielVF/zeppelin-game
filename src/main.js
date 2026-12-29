import {onshore,landfall,walker} from './onshore.js'
import {gait} from './gait.js'
import {photographer} from './photographer.js'
import {cabAltitude} from './cab.js'
import {engineBound,axisNames} from './flightControls.js'
import {gamepadControls} from './gamepad.js'
import {sandboxPanel} from './sandboxPanel.js'
import {engineOrder,enginePower,enginePresets} from './bridgeStations.js'
import {walkBridge,stationExits,closeUp} from './bridgeWalk.js'
import {flightLog,recorders} from './recorders.js'
import {captainPanel} from './captain.js'
import {captainMotion} from './captainMotion.js'
import {presets} from './weather.js'
import {openWeather} from './weatherPanel.js'
import {moonAt,observer} from './astronomy.js'
import {conditions,seasons} from './conditions.js'
import {altitudeControls,bindAltitude,panelSize,wheelAngle} from './altitude.js'
import {gondolaPosition,missionPlans} from './simulation.js'
import {checkpoint,restore} from './checkpoint.js'
import {raceDuration} from './railways.js'
import {destination,departure,havens} from './terrain.js'
import './ui.css'
import {frameMeter} from './frameMeter.js'
import {createWorld} from './world'
import {createNetwork} from './network'
import {initChart} from './chart'
import {createElement,Clock3,Users,Pause,Play,Flag,X,ShipWheel,MoveVertical,Cog,Map,Shield,Camera,Footprints,ArrowUp,ClipboardList,Gauge,Mountain,Navigation,Fuel,Eye,SlidersHorizontal} from 'lucide'
const $=s=>document.querySelector(s)
function icon(shape){return createElement(shape,{class:'lucide'}).outerHTML}
document.querySelectorAll('i[data-icon]').forEach(i=>i.outerHTML=icon({Clock3,Users,Pause,Flag,X}[i.dataset.icon]))
const names=['Observer','Captain','Helm','Altitude','Engineering','Navigation','Exterior','Camera','Onshore']
const canvas=$('#sky'),dialog=$('dialog'),controls=$('#controls')
const walking=new Set(),pace=gait(),hiker=walker()
let surface
// Recent landing and boarding places on this flight.
let visited=[]
function visit({east,north}){visited=[...visited,{east,north}].slice(-12)}
function stopWalking(){
 walking.clear()
 pace.stop()
 hiker.stop()
 $('#walkStick span').style.transform=''
}
const entrance={bridgeX:0,bridgeZ:4.02,yaw:0,pitch:-5,zoom:1}
// `lamps` are the two dome lamps, dark until switched on.
const view={...entrance,station:1,external:false,lamps:[false,false]}
// The finish of the hull is a matter of taste, so each browser keeps its own.
const silverKey='lario.silver.v1'
try{view.silver=localStorage.getItem(silverKey)==='1'}catch{}
function setSilver(on){
 view.silver=on
 try{localStorage.setItem(silverKey,on?'1':'0')}catch{}
}
// `leaning` is where the captain stood before stepping up to a recorder.
let returnPose=entrance,pickStation,gesture,leaning
const log=flightLog()
const stance=()=>{const {bridgeX,bridgeZ,yaw,pitch,zoom}=view;return {bridgeX,bridgeZ,yaw,pitch,zoom}}
function stepBack(){
 if(leaning)Object.assign(view,leaning)
 leaning=view.reading=undefined
}
const chart=initChart($('#chart'),send,view)
let state,prev,stamp,worker,net,ink=[],mode='solo',code='',status='',lastPanel='',lastRadio='',manual=0
const me=()=>state?.crew[mode==='guest'?net.id:'host']
const owns=()=>me()?.station===view.station
const owner=k=>Object.values(state.crew).find(p=>p.station===k)
const host=(id,c)=>worker?.postMessage({id,c})
function send(c){
 const cmd={value:0,...c,gen:me()?.gen}
 if(mode==='guest')net.send(cmd)
 else host('host',cmd)
}
const act=(type,value=0)=>send({type,value})
const mountGamepad=gamepadControls(()=>state,me,send)
const bridge=captainPanel(view,act)
const motion=captainMotion(),reduceMotion=matchMedia('(prefers-reduced-motion: reduce)')
const photo=photographer(view,canvas,()=>setGlass(false))
function saveFlight(){
 if(!state||mode==='guest')return
 const hash=checkpoint(state,{...view,...leaning})
 if(hash!==location.hash)history.replaceState(history.state,'',hash)
}
function solo(saved,firstFlight=false){
 if(saved)Object.assign(view,saved.view)
 else {view.station=1;delete view.shore}
 if(view.station===1||view.station===6)view.external=view.station===6
 mode='solo';code='';status=''
 worker=new Worker(new URL('./host.worker.js',import.meta.url),{type:'module'})
 worker.onmessage=e=>{
  if(e.data.ink){
    ink=e.data.ink
    delete e.data.ink
    chart.ink(ink)
    if(mode==='host')net.share(ink)
  }
  const changed=!state||JSON.stringify(state.weather)!==JSON.stringify(e.data.weather)||state.worldStart!==e.data.worldStart||state.mission!==e.data.mission||state.paused!==e.data.paused||state.end!==e.data.end||
    Math.floor(state.time)!==Math.floor(e.data.time)||state.time>e.data.time
  receive(e.data)
  if(changed||state.paused||state.end)saveFlight()
  if(mode==='host')net.broadcast(e.data)
 }
 host('host',{type:'join',name:'Host',saved,firstFlight})
}
function connect(){
 return createNetwork({
   onState:s=>{if(mode==='guest')receive(s)},
   onInk:marks=>chart.ink(marks),
   onCommand:(id,c)=>{if(c&&typeof c.type==='string'&&!['join','leave'].includes(c.type))host(id,c)},
   onJoin:(id,name)=>host(id,{type:'join',name}),onLeave:id=>host(id,{type:'leave'}),
   onStatus:text=>{status=text;if(mode==='guest')update();if($('#status'))$('#status').textContent=text}
 })
}
function stationBound(){
 return view.station===2?state.bindings?.rudder:view.station===3?state.bindings?.elevator:null
}
function receive(s){
 const generation=me()?.gen
 prev=state;state=s;stamp=performance.now()
 log.add(s)
 if(stationBound()||(view.station===2&&generation!==me()?.gen)){
   releaseAxis()
   if(gesture?.item?.wheel)gesture=null
 }
 if(prev&&prev.flightId!==s.flightId){
   delete view.shore
   visited=[]
   sharedPose=undefined
 }
 if(prev&&(prev.mission!==s.mission||view.station===onshore&&prev.flightId!==s.flightId)){
   if(view.glass)setGlass(false)
   dialog.close()
   resetView()
 }
 if(!prev||Math.abs(prev.east-s.east)>100||Math.abs(prev.north-s.north)>100||prev.mission!==s.mission||prev.time>s.time||s.time-prev.time>.5)prev=s
 motion.sample(prev,s)
 update()
}
const meter=frameMeter($('#fps'),$('#timings'))
let draw,lastFrame,noWebGL=false
// Local visual aid only. Never include textures in snapshots or checkpoints.
let flightAtlas,showAtlas=new URLSearchParams(location.search).get('atlas')==='milan'
async function loadAtlas(){
 const {atlas,layers}=await import('./milanAtlas.js')
 if(flightAtlas)return
 const map=atlas()
 map.paint(layers.map(([id])=>id),.95)
 map.uniforms.atlasAlpha.value=.9
 flightAtlas=map.uniforms
}
if(showAtlas)loadAtlas()
const getOverlay=s=>showAtlas&&s.mission===0?flightAtlas:undefined
function render(t){
 const seconds=Math.min(.15,(t-(lastFrame??t))/1000)
 lastFrame=t
 if(state){
  const a=Math.min(1,Math.max(0,(t-stamp)/100)),s={...state}
  for(const k of ['east','north','alt','time','pitch','roll','rudderAngle','elevatorAngle'])s[k]=prev[k]+a*(state[k]-prev[k])
  for(const key of ['rudder','elevator']){
    if(state.bindings?.[key]&&prev.bindings?.[key]?.token===state.bindings[key].token)
      s[key]=prev[key]+a*(state[key]-prev[key])
  }
  s.heading=prev.heading+a*((state.heading-prev.heading+540)%360-180)
  if(!reduceMotion.matches)s.sway=motion.pose(view,a)
  if(view.station===1&&!view.sky){
   walkBridge(view,walking,seconds,view.rig,pace)
   if(view.binoculars)bridge.sight(s.heading+view.yaw)
  }
  if(view.station===7)photo.move(walking,seconds,pace)
  if(view.side)chart.sight(s.heading)
  const visible=!photo.reviewing&&canvas.clientWidth&&(view.station!==5||view.side)
  if(visible&&!draw){
     try {
       draw=createWorld(canvas,{getOverlay,placeGlasses:bridge.place,wallChart:chart.wall,flightLog:log,
         bindPicker:pick=>pickStation=pick,bindSurface:sample=>surface=sample})
     }
     catch(error){
       console.error(error)
       modal('3D view unavailable','<p>Enable WebGL2 and hardware acceleration, then reload the page. Station controls remain available.</p>')
       noWebGL=true;lastPanel=''
       draw=()=>{}
     }
  }
  if(view.station===onshore){
   if(!view.shore){
     view.shore=landfall(s,surface,visited)
     if(view.shore)visit(view.shore)
   }
   if(!view.shore)leaveStation()
   else if(!photo.busy)hiker.move(view.shore,walking,seconds,surface,view.glass)
  }
  if(visible){
   s.player=me()?.id
   if(meter.active)meter.frame(draw,s,view)
   else draw(s,view)
   if(view.exposing)photo.capture()
  }else if(meter.active)meter.frame()
 }
 requestAnimationFrame(render)
}
const pad=(n,w=2)=>String(Math.floor(n)).padStart(w,'0')
const deg=x=>pad(Math.round(x)%360,3)+'°'
const escape=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function text(sel,v){const el=$(sel);if(el&&el.textContent!==String(v))el.textContent=v}
function resetView(){leaning=view.reading=undefined;photo.escape();stopWalking();chart.leave();bridge.reset();view.sky=false;Object.assign(view,view.station===1?entrance:{bridgeX:0,bridgeZ:0,yaw:0,pitch:0,zoom:1})}
function setGlass(active){
 stopWalking()
 gesture=null
 canvas.style.cursor='';canvas.title=''
 view.glass=active
 photo.show(active)
}
function select(k){
 if(view.glass)setGlass(false)
 if(view.station===5&&k===1)returnPose={...returnPose,yaw:stationExits[5].yaw}
 if(view.station===1&&!view.sky){
   stepBack()
   returnPose=stance()
 }
 releaseAxis()
 gesture=null;canvas.style.cursor='';canvas.title=''
 view.station=k;view.external=k===6;resetView()
 if(k===1)Object.assign(view,returnPose)
 // Finish a line in progress while still at the chart table.
 if(k!==5)chart.show(false)
 // The previous claim may still be in flight when Escape is pressed.
 if(state&&(mode!=='guest'||net.connected))act('claim',k)
 lastPanel='';update()
}
function leaveStation(){
 const exit=stationExits[view.station]
 if(exit)returnPose={...exit,zoom:1}
 select(1)
}
$('#disconnect').onclick=leaveStation
$('#board').innerHTML=icon(ArrowUp)
$('#board').onclick=()=>{
 if(view.shore)visit(view.shore)
 delete view.shore
 leaveStation()
}
$('#shoreCamera').innerHTML=icon(Camera)+'Camera'
$('#shoreCamera').onclick=()=>{if(view.shore)setGlass(true)}
const stick=$('#walkStick')
stick.onpointerdown=e=>{
 stick.setPointerCapture(e.pointerId)
 stick.onpointermove(e)
}
stick.onpointermove=e=>{
 if(!stick.hasPointerCapture(e.pointerId))return
 const rect=stick.getBoundingClientRect()
 const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2
 const radius=Math.max(28,Math.hypot(dx,dy))
 hiker.stick.right=dx/radius
 hiker.stick.forward=-dy/radius
 stick.firstElementChild.style.transform='translate('+dx*28/radius+'px,'+dy*28/radius+'px)'
}
stick.onlostpointercapture=()=>{
 hiker.stick.right=hiker.stick.forward=0
 stick.firstElementChild.style.transform=''
}
// Publish only changed poses, at the same cadence as flight snapshots.
let sharedPose,sharedChart
setInterval(()=>{
 if(!state||view.station!==5||!owns()||(mode==='guest'&&!net.connected)){sharedChart=undefined;return}
 const pose=chart.pose(),{flightId}=state,key=JSON.stringify([flightId,pose])
 if(!pose||key===sharedChart)return
 sharedChart=key
 send({type:'chartView',flightId,view:pose})
},100)
setInterval(()=>{
 if(!state||mode==='solo'||(mode==='guest'&&!net.connected)){sharedPose=undefined;return}
 const pose=JSON.stringify(view.shore)
 if(pose===sharedPose)return
 sharedPose=pose
 send({type:'shore',flightId:state.flightId,value:view.shore??null})
},100)
const stations=[1,2,3,4,5,6,onshore]
$('nav').innerHTML=[Shield,ShipWheel,MoveVertical,Cog,Map,Eye,Footprints].map((sym,i)=>`<button>${icon(sym)}${names[stations[i]]}<kbd>${i+1}</kbd></button>`).join('')
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>select(stations[i]))
$('#stats').innerHTML=[['Airspeed','km/h',Gauge],['Altitude','m',Mountain],['Heading','',Navigation],['Fuel','%',Fuel]].map(([label,unit,sym],i)=>`<div class="stat"><small>${icon(sym)}${label}</small><b id="s${i}"></b><em>${unit}</em></div>`).join('')
$('#compass').innerHTML=`<svg viewBox="0 0 144 144"><circle cx="72" cy="72" r="68" fill="#10212dda" stroke="#fff3ce" stroke-width="1.5"/><circle cx="72" cy="72" r="64" fill="none" stroke="#edc37b" stroke-width=".8"/>
<g id="dial">${Array.from({length:72},(_,i)=>`<path transform="rotate(${i*5} 72 72)" d="M72 11v${i%3?4:9}" stroke="#ffe3ac" stroke-width="${i%3?1:1.7}"/>`).join('')}
${[...'NESW'].map((d,i)=>`<text x="72" y="36" transform="rotate(${90*i} 72 72)" text-anchor="middle" fill="${i?'#fff6dd':'#ffc56c'}" font-family="Barlow Condensed" font-size="17" font-weight="700">${d}</text>`).join('')}</g>
<path d="M72 39L82 77L72 71L62 77Z" fill="#f5bc62"/><path d="M72 39V71L62 77Z" fill="#ffefbe"/><path d="M64 80L72 75L80 80L72 105Z" fill="#e8eee8"/></svg><div id="wind"></div>`
function panel(){
 const k=view.station,disabled=!owns()
 document.body.classList.toggle('positioning',k===7)
 document.body.classList.toggle('onshore',k===onshore)
 photo.show((k===7||k===onshore)&&!!view.glass)
 $('#disconnect').hidden=k<2||k===6||k===onshore
 // Keep keyboard and mouse controls available when the cabin cannot render.
 const fallback=(k===2||k===4)&&(noWebGL||!canvas.clientWidth)
 controls.hidden=k!==3&&!fallback
 document.body.classList.toggle('captain',k===1)
 document.body.classList.toggle('exterior',k===6)
 document.body.classList.toggle('altitude',k===3)
 document.body.classList.toggle('navigation',k===5)
 chart.show(k===5&&!view.side)
 $('#objective').hidden=k!==1
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',stations[i]===(k===7?1:k)))
 $('#camera').innerHTML=icon(Camera)+(view.external?'Exterior':'Gondola')
 $('#primary').innerHTML=disabled?icon(Eye)+'Take control':k===1?icon(ClipboardList)+'Orders':icon(SlidersHorizontal)+'Station'
 if(controls.hidden){controls.replaceChildren();return}
 controls.innerHTML=k===3?altitudeControls():'<span class="eyebrow">'+(disabled?'Observing':'At controls')+'</span><h2>'+names[k]+'</h2>'+
 (k===4?'<div class="row">'+enginePresets.map(({id,label})=>`<button id="${id}">${label}</button>`).join('')+'</div>'+['All engines' ,'Port 1','Port 2','Starboard 1','Starboard 2'].map((name,i)=>`<label class="row">${name}<span id="power${i}"></span></label><input type="range" aria-label="${name}" data-engine="${i-1}" min="-100" max="100">`).join(''):
 `<p id="trend"></p><p id="airflow"></p><div class="row"><button id="minus">−5°</button><button id="centre">Centre rudder</button><button id="plus">+5°</button></div><p>Helm · <b id="hold"></b></p><p>A / D to steer · 0 to centre.</p>`)
 controls.querySelectorAll('button,input').forEach(el=>el.disabled=disabled)
 if(k===4)for(const {id,value} of enginePresets){
   $('#'+id).onclick=()=>send({type:'power',index:-1,value})
 }
 if(k===4)controls.querySelectorAll('input').forEach(el=>el.oninput=()=>send({type:'power',index:+el.dataset.engine,value:+el.value}))
 else if(k===2){
   for(const id of ['minus','plus','centre'])$('#'+id).onclick=()=>helmCommand(id)
 }else{
   positionPanel()
   bindAltitude(controls,act,()=>state)
 }
}
function positionPanel(){
 const face=controls.querySelector('.face')
 if(!face)return
 const {scale,y}=panelSize(canvas.clientWidth,canvas.clientHeight)
 Object.assign(face.style,{width:1500*scale+'px',height:950*scale+'px',top:y+'px'})
}
new ResizeObserver(positionPanel).observe(canvas)
function update(){
 if(!state)return
 const s=state,k=view.station,p=me(),crew=Object.values(s.crew)
 const panelKey=[k,owns(),owner(k)?.id,view.external].join()
 if(lastPanel!==panelKey){lastPanel=panelKey;panel()}
 bridge.update(s,owns())
 const air=conditions(s.worldTime)
 text('#clock',air.clock)
 text('#season','Como · '+seasons[air.season])
 text('#localDate',air.date+' · '+air.clock+' · '+(s.worldStart===null?'Live':'Custom'))
 text('#elapsed',[s.time/3600,s.time/60%60,s.time%60].map(x=>pad(x)).join(':'))
 text('#count',crew.length+' / 6')
 const altitude=cabAltitude(s)
 text('#s0',Math.round(s.speed*3.6));text('#s1',Math.round(altitude));text('#s2',deg(s.heading));text('#s3',Math.ceil(s.fuel/18))
 $('#dial').setAttribute('transform','rotate('+(-s.heading)+' 72 72)')
 if(s.wind){
   const {east,north}=s.wind
   const from=deg(360+Math.atan2(-east,-north)*180/Math.PI)
   const speed=Math.hypot(east,north).toFixed(1)+' m/s'
   text('#wind','Wind from '+from+'\n'+speed)
   text('#localWind','Wind from '+from+' at '+speed)
 }
 const dock=destination(s)
 const picker=$('#mission')
 picker.disabled=mode==='guest'
 const title=picker.querySelector(`option[value="${s.mission}"]`).textContent
 text('#missionTitle',title)
 if(document.title!=='Zeppelin · '+title)document.title='Zeppelin · '+title
 $('#sandbox').disabled=mode==='guest'
 text('#missionNumber',s.mission?'Sandbox · Preset 0'+s.mission:'Sandbox')
 $('#brief').title=s.mission?'Preset briefing':'Sandbox settings'
 $('#brief .track').hidden=!s.mission
 const origin=departure(s.mission)
 const lead=s.time<raceDuration?Math.max(1,Math.round(raceDuration-s.time)):0
 const raceTask=lead>0?'Train reaches Como in '+pad(lead/60)+':'+pad(lead%60):'Train arrived · Moor at Como'
 text('#brief .route',!s.mission?'Lake Como · '+air.date:s.mission===4?'Mountain pass → Varenna':s.mission===3?'Lomazzo → Como':s.mission===1?'Argegno → Como':s.divert?'Divert to '+dock.name+' with cargo':'Argegno → Mandello del Lario')
 text('#tasks',!s.mission?(mode==='guest'?'Host controls settings':'Jump, conditions & presets →'):s.mission===4?(s.east<1500?'Clear the ridges to the southeast':'Descend over water · Moor at Varenna'):s.mission===3?raceTask:s.mission===1?(s.north>-7500?'Fly south along the lake':'Turn southwest toward Como'):s.divert?'Partial recovery · '+dock.name:s.corrected?'Drift corrected · Recover at Mandello del Lario':s.drift?'Adjust heading or altitude':s.fix?'Take a second fix after 30 s':'Navigation · Take two fixes')
 const remaining=Math.hypot(dock.north-s.estimate[1],dock.east-s.estimate[0])
 const gondola=gondolaPosition(s)
 const range=!s.mission?Infinity:Math.hypot(dock.east-gondola.east,dock.north-gondola.north)
 const bearing=deg(360+Math.atan2(dock.east-gondola.east,dock.north-gondola.north)*180/Math.PI)
 const approach=s.inZone?'Over dock · '+(s.groundSpeed*3.6).toFixed(1)+' km/h':'Dock · '+Math.round(range)+' m · '+bearing
 text('#distance',!s.mission?Math.round(s.east)+' m E · '+Math.round(s.north)+' m N':s.mooring!==null?'Moored at '+port(s):s.inZone?'Over dock · Open orders':range<2000?approach:(remaining/1000).toFixed(1)+' km direct · est.')
 $('#bar').style.width=Math.max(0,100-100*remaining/Math.hypot(dock.east-origin[0],dock.north-origin[1]))+'%'
 text('#trend','Turn rate  '+s.rate.toFixed(1)+'°/s')
 text('#airflow',`Rudder ${s.rudderAngle.toFixed(1)}° · Heel ${s.roll.toFixed(1)}° · Slip ${s.slip.toFixed(1)} m/s`)
 const {rudder,elevator}=s.bindings??{}
 if($('#course')){
   $('#course').disabled=$('#hd').disabled=!!rudder
   $('#height').disabled=$('#al').disabled=!!elevator
   text('#course',rudder?'Axis':'Send')
   text('#height',elevator?'Axis':'Send')
 }
 if(k===2){
   for(const button of controls.querySelectorAll('button'))button.disabled=!owns()||!!rudder
   text('#hold',s.freeHelm?'Manual':deg(s.target))
 }else if(k===3){
   text('#angle',wheelAngle(s).toFixed(1)+'°')
   text('#captainMode',s.freePitch?'Kapitän · Aus':'Kapitän · Ein · '+Math.round(s.height)+' m')
   $('#captainMode').setAttribute('aria-pressed',String(!s.freePitch))
   text('#readings',Math.round(altitude)+' m · '+s.vz.toFixed(1)+' m/s · '+s.gas.reduce((a,b)=>a+b,0).toFixed(1)+' kg H₂')
   const locked=!owns()||s.paused||!!s.end||s.mooring!==null
   for(const button of controls.querySelectorAll('button')){
     const id=button.dataset.panel
     let empty=false
     if(Number.isInteger(+id)){
       empty=s.gas[id]<=0
       button.title='Zelle '+(+id+1)+' · '+s.gas[id].toFixed(1)+' kg · −1,2 kg'
     }else if(id==='vent')empty=s.gas.every(kg=>kg<=0)
     else if(id==='evenDrop')empty=s.ballast.some(kg=>kg<10)
     else if(id==='fore'||id==='aft')empty=s.ballast[id==='fore'?0:1]<=0
     button.disabled=locked||empty||!!elevator&&(!id||id==='wheel')
   }
 }
 controls.querySelectorAll('input').forEach((el,i)=>{
   if(k===4)el.disabled=!owns()||engineBound(s.bindings,i-1)
   const value=Math.round(enginePower(s,i-1))
   if(el!==document.activeElement)el.value=Math.round(engineOrder(s,i-1))
   text('#power'+i,(value<0?'Astern ':value>0?'Ahead ':'')+Math.abs(value)+'%'+(i?' · '+Math.round(s.temp[i-1])+'°C':''))
 })
 if(k===4&&!controls.hidden)for(const {id} of enginePresets)$('#'+id).disabled=!owns()||engineBound(s.bindings,-1)
 if(k===5)chart(s,owns())
 const assigned=[k===1||k===2?rudder&&'Rudder · '+escape(s.crew[rudder.id].name):null,
   k===1||k===3?elevator&&'Elevator · '+escape(s.crew[elevator.id].name):null].filter(Boolean)
 if(k===1||k===4)for(const key of ['enginesLeft','enginesRight']){
   const binding=s.bindings?.[key]
   if(binding)assigned.push(axisNames[key]+' · '+escape(s.crew[binding.id].name))
 }
 const msg=assigned.length?assigned.join(' / '):!owns()?'Observing · '+escape(owner(k)?.name||'Assistant'):range<2000&&k!==1?approach:s.proposal!=null&&k===1?'Course proposed · '+deg(s.proposal):''
 if(msg!==lastRadio){$('#radio').innerHTML=msg;$('#radio').hidden=!msg;lastRadio=msg}
 $('#pause').disabled=mode==='guest'
 if($('#pause').dataset.paused!==String(s.paused)){
  $('#pause').innerHTML=icon(s.paused?Play:Pause);$('#pause').dataset.paused=s.paused
  $('#pause').title=s.paused?'Resume flight (P)':'Pause flight (P)'
 }
 $('#notice').classList.toggle('moored',s.mooring!==null)
 const notice=mode==='guest'&&!net.connected?status:s.end|| (s.mooring!==null?'Lowering ropes…':s.paused?'Flight paused':altitude<20?'Low altitude':'')
 if($('#notice').dataset.msg!==notice){
  $('#notice').dataset.msg=notice;$('#notice').hidden=!notice
  $('#notice').innerHTML=escape(notice)
  if(s.end){
    if(s.mission===2)$('#notice').innerHTML+='<small>'+report(s)+'</small>'
    if(mode!=='guest'){
      if(s.mission===1&&s.mooring===1)$('#notice').innerHTML+='<button class="gold" data-action="brief2">Preset 02 →</button>'
      $('#notice').innerHTML+='<button data-action="restart">Fly again</button>'
    }
  }
 }
 const roster=$('#roster')
 if(roster){
   const html=crew.map(a=>'<p class="row">'+escape(a.name)+'<span>'+names[a.station]+'</span></p>').join('')
   if(roster.innerHTML!==html)roster.innerHTML=html
 }
 if($('#arrival')){
   text('#arrival',!s.inZone?'Bring the front gondola over the striped pier · '+Math.round(range)+' m · '+bearing:altitude<15||altitude>45?'Hold 15–45 m over the dock':s.groundSpeed>=2.22?'Slow below 8 km/h over ground':Math.abs(s.vz)>=.5?'Steady vertical speed below 0.5 m/s':s.stable<3?'Hold steady for 3 seconds':'Ready to lower ropes')
   $('#deliver').disabled=s.stable<3
 }
}
function modal(title,html){
 text('dialog h2',title);$('main').innerHTML=html;dialog.showModal();update()
}
$('#close').onclick=()=>dialog.close()
dialog.onclose=()=>{$('main').innerHTML=''}
document.onclick=e=>{
 const actName=e.target.closest('button')?.dataset.action
 if(actName==='brief2')return briefing(2)
 if(actName==='launch'){
   const {mission}=e.target.closest('button').dataset
   send({type:'mission',value:Number(mission)})
   dialog.close()
   return
 }
 if(actName){act(actName,actName==='divert'?Number($('#haven')?.value??0):0);dialog.close()}
}
$('#primary').onclick=()=>{
 if(!owns())return act('claim',view.station)
 if(view.station===3)return modal('Höhensteuerstand','<p>Die Einstellung bleibt beim Stationswechsel erhalten.</p><button data-action="release">Station freigeben</button>')
 if(view.station!==1)return modal(names[view.station],'<p>You have manual control. Release the station to let an assistant hold your settings or another crew member take over.</p><button data-action="release">Release station</button>')
 const o=state.order
 modal('Captain’s orders',`<p>${o?names[o.station]+' · '+o.value+(o.station===2?'°':' m')+(o.accepted?' · Accepted':' · Pending'):'Assistants follow orders at unattended stations.'}</p>
 <label>Heading · degrees</label><div class="row"><input type="number" id="hd" value="${state.proposal??Math.round(state.target)}"><button id="course" class="gold">Send</button></div>
 <label>Altitude · metres</label><div class="row"><input type="number" id="al" value="${Math.round(state.height)}"><button id="height" class="gold">Send</button></div>
 ${state.mission?`<h3>${port(state)}</h3><p id="arrival"></p><button id="deliver" data-action="deliver">${state.mission===4?'Lower ropes & land':state.mission===3?'Lower ropes & finish':state.divert?'Moor with cargo':'Lower ropes & deliver'}</button>`:''}
 ${state.mission===2?`<div class="row">${state.divert?'':`<select id="haven" aria-label="Diversion pier">${havens.map((h,i)=>'<option value="'+i+'">'+h.name+'</option>').join('')}</select>`}
 <button data-action="divert">${state.divert?'Return to Mandello del Lario':'Divert with cargo'}</button></div>`:''} <button data-action="release">Release station</button>`)
 $('#course').onclick=()=>{act('order',+$('#hd').value);dialog.close()}
 $('#height').onclick=()=>{act('course',+$('#al').value);dialog.close()}
}
const port=s=>destination(s).name
function report(s){
 const ballast=s.ballast[0]+s.ballast[1]
 return [s.drift?'Wind logged':'No wind log',ballast+' kg ballast'+(ballast<2000?' · Below reserve':''),s.hot?'Above 90°C':'Engines cool'].join(' · ')
}
function departureConditions(id){
 const {worldStart,sky}=missionPlans[id]
 const {season,clock}=conditions(worldStart)
 return `<p>Departure · ${seasons[season]} · ${clock.slice(0,5)} local · ${presets[sky][0]}</p>`
}
function windwardBrief(launch){
 const flying=state.mission===2&&!state.end
 const plan=missionPlans[2]
 modal('The Windward Shore',`
 <span class="eyebrow">Preset 02 · 22 km via Bellagio</span>
 ${departureConditions(2)}
 <p>Carry 60 kg of machine parts to the Mandello del Lario maintenance pier. The extra weight costs lift. Keep 2,000 kg of ballast in reserve and engines below 90°C.</p>
 <h3>Lake passage · ${plan.height} m · ${deg(plan.target)}</h3>
 <p>Fly northeast along the lake from Argegno. Round the tip of Bellagio before turning south past Lierna to Mandello. Watch for drift as you turn around the point.</p>
 <h3>Log the drift</h3>
 <p>Near Argegno, sight two different landmarks in Navigation. Repeat after at least 30 seconds. Check the drift estimate and change heading or altitude for full credit.</p>
 <h3>Recovery</h3>
 <p>Descend to 30 m as you approach Mandello. Aim just west of the ring while braking. Let the wind carry the front gondola over the pier. Hold 15–45 m, below 8 km/h and ±0.5 m/s for 3 seconds. Lower ropes in Orders. For partial recovery, choose a blue diamond from the diversion list in Orders.</p>
 ${flying?'<p>'+report(state)+'</p>':''}
 ${launch}`)
}
$('#mission').onchange=e=>{
 const id=Number(e.target.value)
 e.target.value=''
 e.target.blur()
 briefing(id)
}
$('#brief').onclick=()=>briefing(state.mission)
$('#sandbox').onclick=()=>briefing(0)
function briefing(id){
 if(!id){
   if(mode==='guest')return $('#conditions').click()
   return sandboxPanel(state,modal,p=>{act('sandbox',p);dialog.close()},briefing,designWeather,{silver:view.silver,setSilver})
 }
 const launch=mode!=='guest'&&state.mission!==id?
   `<p>Starting this preset replaces the current flight for everyone.</p>
    <button class="gold" data-action="launch" data-mission="${id}">${id===3?'Start race':'Start Preset 0'+id}</button>`:''
 if(id===2)return windwardBrief(launch)
 if(id===4)return modal('Through the Pass',`
   <span class="eyebrow">Preset 04 · Mountain pass → Varenna</span>
   ${departureConditions(id)}
   <p>Fly through the mountains northwest of Lake Como and land at Varenna on the eastern shore, 25 km away.</p>
   <h3>Cross the pass</h3>
   <p>You start at 1,533 m on heading 125° at 76 km/h. The direct line to Varenna crosses higher ground. Climb early and use Navigation (5) to check the ridges ahead.</p>
   <h3>Descend over the lake</h3>
   <p>Once clear of the mountains, turn along the lake to give yourself room to descend. Watch for low fog. Approach the striped pier from over the water.</p>
   <h3>Land at Varenna</h3>
   <p>Hold the front gondola over the ring at 15–45 m for three seconds, below 8 km/h over ground and ±0.5 m/s vertically. Open Captain’s orders and lower the ropes.</p>${launch}`)
 if(id===3)return modal('Race the Train',`
   <span class="eyebrow">Preset 03 · Lomazzo → Como</span>
   ${departureConditions(3)}
   <p>The steam train left Lomazzo two minutes ago. You have about ${Math.round(raceDuration/60)} minutes to beat it to Como.</p>
   <h3>Across the hills</h3>
   <p>The ship will climb to 400 m. Fly north toward Como, about 13.7 km on a heading of 013°. Watch for drift and stay above the last ridge. Slow down before descending into the bay.</p>
   <h3>Finish at Como pier</h3>
   <p>Hold the front gondola over the white ring at 15–45 m, below 8 km/h and ±0.5 m/s vertically for three seconds. Lower ropes in Captain’s orders before the train reaches Como station.</p>${launch}`)
 modal('Morning Dispatch','<span class="eyebrow">Lake Como · Preset 01</span>'+departureConditions(1)+'<p>Deliver the sealed dispatch from Argegno to Como, 16.5 km along the lake.</p><h3>Plan your route</h3><p>Open Navigation (5). Fly south along the lake past Brienno. Bend southwest at Laglio, then follow the water past Cernobbio to Como.</p><h3>Navigation exercise</h3><p>Take bearings on two different nearby landmarks within 30 seconds. Use a wide angle between them for a good fix.</p><h3>Arrival</h3><p>Center the front gondola over the white ring on the red and white pier in Como bay. Cut power about 280 m out at cruising speed. Use Back 25% to brake, then All stop. Hold 15–45 m over the dock, below 8 km/h over ground and within ±0.5 m/s vertically for three seconds. Open Captain’s orders to lower ropes and deliver.</p>'+(launch||'<button class="gold" data-action="brief2">Preset 02 · The Windward Shore →</button>'))
}
$('#crew').onclick=()=>{
 if(import.meta.env.MODE==='pages'){
  modal('Flight crew','<div id="roster"></div><p>Solo flight · Multiplayer requires the LAN server.</p><div id="gamepad"></div>')
  mountGamepad($('#gamepad'))
  return
 }
 modal('Flight crew',`<div id="roster"></div><h3>${mode==='host'?'Room '+code:mode==='guest'?'Connected · '+code:'Local network'}</h3>${mode==='solo'?'<button class="gold" id="host">Host this flight</button><label>Join another flight</label><input id="name" placeholder="Crew name" maxlength="20"><div class="row"><input id="code" placeholder="Room code" maxlength="8"><button id="join">Join</button></div>':'<p>Open the host’s LAN address on each computer and enter the room code under Crew.</p><button id="leave">'+(mode==='host'?'End LAN session':'Leave flight')+'</button>'}<p id="status"></p><div id="gamepad"></div>`)
 mountGamepad($('#gamepad'))
 text('#status',status)
 if(mode!=='solo'){
  $('#leave').onclick=()=>{net.close();if(mode==='guest')solo();else{mode='solo';code='';status='';for(const id of Object.keys(state.crew))if(id!=='host')host(id,{type:'leave'})}dialog.close()}
  return
 }
 async function open(guest){
   const name=$('#name').value.trim()||'Crew',room=$('#code').value.trim().toUpperCase()
   if(guest&&!room)return text('#status','Enter the room code.')
   $('#host').disabled=$('#join').disabled=true
   net=connect()
   try{
    if(guest){await net.join(room,name);delete view.shore;worker.terminate();worker=null;mode='guest';code=room;act('claim',view.station);dialog.close()}
    else{code=await net.host();mode='host';net.share(ink);$('#crew').click()}
   }catch(e){net.close();text('#status',e.message);if($('#host'))$('#host').disabled=$('#join').disabled=false}
 }
 $('#host').onclick=()=>open(false);$('#join').onclick=()=>open(true)
}
function lunarReport(ms){
 const {phase,fraction,direction:[x,y,z]}=moonAt(observer(ms,state.east,state.north))
 const bearing=Math.atan2(x,-z)*180/Math.PI
 const altitude=Math.asin(y)*180/Math.PI
 const position=altitude>0?deg((bearing+360)%360)+' · '+Math.round(altitude)+'° up':'Below horizon'
 return phase+' · '+Math.round(fraction*100)+'% · '+position
}
function designWeather(){
 dialog.close()
 openWeather(state,w=>{if(mode!=='guest')act('weather',w)},t=>{if(mode!=='guest')act('clock',t)})
}
$('#conditions').onclick=()=>{
 if(!state)return
 modal('Time and wind',`
 <span class="eyebrow">Lake Como · Italy</span>
 <p id="localDate"></p>
 <p>Flight time <span id="elapsed"></span></p>
 <p id="moon"></p>
 <h3>Lake breezes</h3>
 <p id="localWind"></p>
 <p>Expect the Tivano from the northeast in the morning and the Breva from the south in the afternoon. The Breva is strongest in the warmer months. Watch for air descending from the slopes at dusk.</p>`)
 update()
 text('#moon',lunarReport(state.worldTime))
}
$('#pause').onclick=()=>act('pause')
$('#camera').onclick=()=>{if(view.station===3||view.station===7||view.station===onshore)return;if([1,6].includes(view.station))return select(view.station===1?6:1);view.external=!view.external;resetView();update()}
function helmCommand(id){
 if(id==='centre')act('rudder',0)
 else act('nudge',id==='plus'?5:-5)
}
function hit(e){
 if(!pickStation||view.sky||view.external||view.binoculars||![1,2,4,7].includes(view.station))return
 const rect=canvas.getBoundingClientRect()
 const item=pickStation(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
 if(view.station===7)return item?.station===7?item:undefined
 if(view.station===1)return item
 if(!owns()||item?.station!==view.station)return
 if((item.wheel||item.helm)&&state.bindings?.rudder)return
 if((item.engine!=null||item.preset)&&engineBound(state.bindings,item.engine??-1))return
 if(item.wheel||item.helm||item.engine!=null||item.preset)return item
}
function seated(){return !view.external&&!view.sky&&[2,4].includes(view.station)}
canvas.onpointerdown=e=>{
 if(view.glass||view.station===3||(!e.isPrimary&&view.station!==onshore)||gesture||e.button!==0)return
 const item=hit(e)
 const aim=view.station===onshore?view.shore:view.rig
 canvas.title=''
 gesture={item,x:e.clientX,y:e.clientY,id:e.pointerId,yaw:aim?.yaw,pitch:aim?.pitch,start:item?.wheel?(state.freeHelm?state.rudder*26:state.rudderAngle):item?.engine!=null?engineOrder(state,item.engine):0}
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(view.glass)return
 if(!gesture){
   const item=hit(e)
   const button=view.station===1||view.station===7||item?.preset||item?.helm
   canvas.style.cursor=item?(button?'pointer':item.wheel?'ew-resize':'ns-resize'):seated()?'default':''
   if(!item)canvas.title=''
   else if(view.station===7)canvas.title='Look through the ground glass · Enter'
   else if(view.station===1)canvas.title=item.station===7?'Click to use the camera':item.hint??names[item.station]+' · '+item.station
   else if(item.helm)canvas.title=item.helm==='centre'?'Centre rudder':'Adjust rudder by 5°'
   else if(item.preset)canvas.title=item.preset.label
   else if(item.wheel)canvas.title='Drag left or right to steer'
   else canvas.title=item.engine===-1?'Master · Drag to set all engines':'Drag up or down to change power'
   return
 }
 if(gesture.id!==e.pointerId)return
 const {item,x,y,start}=gesture
 const dx=e.clientX-x,dy=e.clientY-y
 if(Math.hypot(dx,dy)>4)gesture.drag=true
 if(!gesture.drag)return
 if(view.station===onshore){
   if(view.shore&&gesture.yaw!=null){
     view.shore.yaw=(gesture.yaw-dx*.22)%360
     view.shore.pitch=Math.max(-88,Math.min(88,gesture.pitch+dy*.22))
   }
   return
 }
 if(view.station===7){
   view.rig.yaw=(gesture.yaw+dx*.25)%360
   view.rig.pitch=Math.max(-80,Math.min(80,gesture.pitch-dy*.18))
   return
 }
 if(seated()){
   if(item?.wheel){
     act('rudder',Math.round(start+dx/5)/26)
   }else if(item?.engine!=null){
     const value=Math.max(-100,Math.min(100,Math.round(start-dy*200/(item.fullTravel*canvas.clientHeight))))
     send({type:'power',index:item.engine,value})
   }
   return
 }
 const sensitivity=view.binoculars?.2:1
 view.yaw-=e.movementX*.25*sensitivity
 view.pitch=Math.max(view.station===1&&!view.sky?-80:-60,Math.min(view.external?48:90,view.pitch+e.movementY*.2*sensitivity))
}
// Everything in the cabin does something when clicked.
function use({station,recorder,lamp}){
 if(lamp!=null)view.lamps=view.lamps.map((on,i)=>on!==(i===lamp))
 else if(recorder!=null){
   if(leaning)return stepBack()
   // Don't coast away from the recorder.
   stopWalking()
   leaning=stance()
   Object.assign(view,closeUp(recorders[recorder]),{reading:recorder})
 }else select(station)
}
canvas.onlostpointercapture=canvas.onpointerup=e=>{
 if(gesture?.id!==e.pointerId)return
 const {item,drag}=gesture
 gesture=null
 if(!item||drag||e.type!=='pointerup')return
 const end=hit(e)
 if(view.station===7&&end?.station===7)setGlass(true)
 else if(view.station===1&&end?.hint===item.hint&&end?.station===item.station)use(item)
 else if(view.station===2&&item.helm&&end?.helm===item.helm)helmCommand(item.helm)
 else if(view.station===4&&item.preset&&end?.preset===item.preset)send({type:'power',index:-1,value:item.preset.value})
}
canvas.ondblclick=e=>{if(view.station!==7&&view.station!==onshore&&!hit(e))resetView()}
canvas.onwheel=e=>{if(view.station!==onshore&&view.station!==7&&view.station!==3&&!seated())view.zoom=Math.max(.65,Math.min(3,view.zoom*Math.exp(-e.deltaY*.001)))}
onkeydown=e=>{
 if(dialog.open||e.repeat||e.defaultPrevented)return
 if(e.key==='Escape'){
   if(view.glass){
     if(!photo.escape())setGlass(false)
     return
   }
   if(view.station!==1)leaveStation()
   else if(view.binoculars)bridge.toggle()
   else stepBack()
   return
 }
 if(e.target.matches('input:not([type=range]),select'))return
 const key=e.key.toLowerCase()
 if(/^[1-7]$/.test(key))select(stations[+key-1])
 if(key==='f'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)$('#fps').click()
 if(key==='m'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&state?.mission===0){
   showAtlas=!showAtlas
   if(showAtlas&&!flightAtlas)loadAtlas()
 }
 if(key==='p')$('#pause').click()
 if(view.station===7&&!view.glass&&key==='enter'){e.preventDefault();setGlass(true);return}
 if(view.glass&&e.code==='Space'){e.preventDefault();photo.expose()}
 if(view.station===onshore){
   if(['w','a','s','d','shift','arrowleft','arrowright','arrowup','arrowdown'].includes(key)&&
      !(view.glass&&key.startsWith('arrow'))){
     e.preventDefault()
     walking.add(key)
   }
   return
 }
 if(['w','a','s','d','b'].includes(key))stepBack()
 if((view.station===1||view.station===7)&&!view.sky&&['w','a','s','d'].includes(key))walking.add(key)
 if(key==='b'&&view.station===1&&!view.sky)bridge.toggle()
 if(key==='v'&&view.station!==5&&view.station!==7)$('#camera').click()
 if(stationBound())return
 if(owns()&&view.station===2&&key==='0'){releaseAxis();act('rudder',0)}
 if(owns()&&(view.station===2?['a','d']:view.station===3?['w','s']:[]).includes(key)){
   manual=['a','s'].includes(key)?-1:1;axis()
 }
}
function axis(){
 if(owns()&&manual&&(view.station===2||view.station===3))act('nudge',manual)
}
setInterval(()=>{if(manual)axis()},80)
function releaseAxis(){manual=0}
onkeyup=e=>{walking.delete(e.key.toLowerCase());releaseAxis()}
onblur=()=>{gesture=null;stopWalking();releaseAxis()}
document.addEventListener('focusin',e=>{
 if(dialog.open||e.target.matches('input,select'))stopWalking()
})
document.onvisibilitychange=()=>{if(document.hidden&&mode!=='guest'&&state&&!state.paused)act('pause')}
const showWindward=location.hash==='#mission-2'
const saved=restore(location.hash)
const visitKey='zeppelin.visited'
let firstFlight=!saved&&!showWindward
try{firstFlight=firstFlight&&!localStorage.getItem(visitKey)}catch{}
solo(saved,firstFlight)
worker.addEventListener('message',()=>{
 try{localStorage.setItem(visitKey,'1')}catch{}
},{once:true})
if(showWindward)worker.addEventListener('message',()=>briefing(2),{once:true})
requestAnimationFrame(render)
