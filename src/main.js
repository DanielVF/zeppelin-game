import {cabAltitude} from './cab.js'
import {engineBound,axisNames} from './flightControls.js'
import {gamepadControls} from './gamepad.js'
import {campaign} from './campaign.js'
import {sandboxPanel} from './sandboxPanel.js'
import {enginePower,enginePresets} from './bridgeStations.js'
import {walkBridge,stationExits} from './bridgeWalk.js'
import {captainPanel} from './captain.js'
import {interpolate} from './weather.js'
import {openWeather} from './weatherPanel.js'
import {moonAt,observer} from './astronomy.js'
import {conditions,preset,seasons,periods} from './conditions.js'
import {altitudeControls,bindAltitude,panelSize,wheelAngle} from './altitude.js'
import {gondolaPosition,routes} from './simulation.js'
import {checkpoint,restore} from './checkpoint.js'
import {raceDuration} from './railways.js'
import {destination,departure,havens} from './terrain.js'
import './ui.css'
import {frameMeter} from './frameMeter.js'
import {createWorld} from './world'
import {createNetwork} from './network'
import {initChart} from './chart'
import {createElement,Clock3,Users,Pause,Play,CircleHelp,Flag,X,ShipWheel,MoveVertical,Cog,Map,Shield,Camera,ClipboardList,Gauge,Mountain,Navigation,Fuel,Eye,SlidersHorizontal} from 'lucide'
const $=s=>document.querySelector(s)
function icon(shape){return createElement(shape,{class:'lucide'}).outerHTML}
document.querySelectorAll('i[data-icon]').forEach(i=>i.outerHTML=icon({Clock3,Users,Pause,CircleHelp,Flag,X}[i.dataset.icon]))
const names=['Observer','Captain','Helm','Altitude','Engineering','Navigation','Exterior']
const canvas=$('#sky'),dialog=$('dialog'),controls=$('#controls')
const walking=new Set()
const entrance={bridgeX:0,bridgeZ:4.02,yaw:0,pitch:-5,zoom:1}
const view={...entrance,station:1,external:false}
let returnPose=entrance,pickStation,gesture
const chart=initChart($('#chart'),send,view)
let state,prev,stamp,worker,net,mode='solo',code='',status='',lastPanel='',lastRadio='',manual=0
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
const desk=campaign(chart,()=>state,()=>mode,act,()=>{walking.clear();releaseAxis()})
function saveFlight(){
 if(!state||mode==='guest')return
 const hash=checkpoint(state,view)
 if(hash!==location.hash)history.replaceState(history.state,'',hash)
}
function solo(saved){
 if(saved)Object.assign(view,saved.view)
 else view.station=1
 if(view.station===1||view.station===6)view.external=view.station===6
 mode='solo';code='';status=''
 worker=new Worker(new URL('./host.worker.js',import.meta.url),{type:'module'})
 worker.onmessage=e=>{
  const changed=!state||JSON.stringify(state.weather)!==JSON.stringify(e.data.weather)||state.worldStart!==e.data.worldStart||state.mission!==e.data.mission||state.paused!==e.data.paused||state.end!==e.data.end||
    Math.floor(state.time)!==Math.floor(e.data.time)||state.time>e.data.time
  receive(e.data)
  if(changed||state.paused||state.end)saveFlight()
  if(mode==='host')net.broadcast(e.data)
 }
 host('host',{type:'join',name:'Host',saved})
}
function connect(){
 return createNetwork({
   onState:s=>{if(mode==='guest')receive(s)},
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
 if(stationBound()||(view.station===2&&generation!==me()?.gen)){
   releaseAxis()
   if(gesture?.item?.wheel)gesture=null
 }
 if(prev&&prev.mission!==s.mission){
   dialog.close()
   resetView()
 }
 if(!prev||Math.abs(prev.east-s.east)>100||Math.abs(prev.north-s.north)>100||prev.mission!==s.mission||prev.time>s.time||s.time-prev.time>.5)prev=s
 update()
}
const meter=frameMeter($('#fps'),$('#timings'))
let draw,lastFrame,noWebGL=false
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
  if(view.station===1&&!view.sky){
   walkBridge(view,walking,seconds)
   if(view.binoculars)bridge.sight(s.heading+view.yaw)
  }
  if(view.side)chart.sight(s.heading)
  if(!desk.open&&canvas.clientWidth&&(view.station!==5||view.side)){
   if(!draw){
     try { draw=createWorld(canvas,{placeGlasses:bridge.place,bindPicker:pick=>pickStation=pick}) }
     catch(error){
       console.error(error)
       modal('3D view unavailable','<p>Enable WebGL2 and hardware acceleration, then reload the page. Station controls remain available.</p>')
       noWebGL=true;lastPanel=''
       draw=()=>{}
     }
   }
   s.mailRope=desk.ropeProgress(t)
   if(meter.active)meter.frame(draw,s,view)
   else draw(s,view)
  }else if(meter.active)meter.frame()
 }
 requestAnimationFrame(render)
}
const pad=(n,w=2)=>String(Math.floor(n)).padStart(w,'0')
const deg=x=>pad(Math.round(x)%360,3)+'°'
const escape=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
function text(sel,v){const el=$(sel);if(el&&el.textContent!==String(v))el.textContent=v}
function resetView(){walking.clear();chart.leave();bridge.reset();view.sky=false;Object.assign(view,view.station===1?entrance:{bridgeX:0,bridgeZ:0,yaw:0,pitch:0,zoom:1})}
function select(k){
 if(view.station===5&&k===1)returnPose={...returnPose,yaw:stationExits[5].yaw}
 if(view.station===1&&!view.sky){
   const {bridgeX,bridgeZ,yaw,pitch,zoom}=view
   returnPose={bridgeX,bridgeZ,yaw,pitch,zoom}
 }
 releaseAxis()
 gesture=null;canvas.style.cursor='';canvas.title=''
 view.station=k;view.external=k===6;resetView()
 if(k===1)Object.assign(view,returnPose)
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
$('nav').innerHTML=[Shield,ShipWheel,MoveVertical,Cog,Map,Camera].map((sym,i)=>`<button>${icon(sym)}${names[i+1]}<kbd>${i+1}</kbd></button>`).join('')
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>select(i+1))
$('#stats').innerHTML=[['Airspeed','km/h',Gauge],['Altitude','m',Mountain],['Heading','',Navigation],['Fuel','%',Fuel]].map(([label,unit,sym],i)=>`<div class="stat"><small>${icon(sym)}${label}</small><b id="s${i}"></b><em>${unit}</em></div>`).join('')
$('#compass').innerHTML=`<svg viewBox="0 0 144 144"><circle cx="72" cy="72" r="68" fill="#10212dda" stroke="#fff3ce" stroke-width="1.5"/><circle cx="72" cy="72" r="64" fill="none" stroke="#edc37b" stroke-width=".8"/>
<g id="dial">${Array.from({length:72},(_,i)=>`<path transform="rotate(${i*5} 72 72)" d="M72 11v${i%3?4:9}" stroke="#ffe3ac" stroke-width="${i%3?1:1.7}"/>`).join('')}
${[...'NESW'].map((d,i)=>`<text x="72" y="36" transform="rotate(${90*i} 72 72)" text-anchor="middle" fill="${i?'#fff6dd':'#ffc56c'}" font-family="Barlow Condensed" font-size="17" font-weight="700">${d}</text>`).join('')}</g>
<path d="M72 39L82 77L72 71L62 77Z" fill="#f5bc62"/><path d="M72 39V71L62 77Z" fill="#ffefbe"/><path d="M64 80L72 75L80 80L72 105Z" fill="#e8eee8"/></svg><div id="wind"></div>`
function panel(){
 const k=view.station,disabled=!owns()
 $('#disconnect').hidden=k<2||k>5
 // Keep keyboard and mouse controls available when the cabin cannot render.
 const fallback=(k===2||k===4)&&(noWebGL||!canvas.clientWidth)
 controls.hidden=k!==3&&!fallback
 document.body.classList.toggle('captain',k===1)
 document.body.classList.toggle('exterior',k===6)
 document.body.classList.toggle('altitude',k===3)
 document.body.classList.toggle('navigation',k===5)
 chart.show(desk.open||k===5&&!view.side)
 $('#objective').hidden=k!==1
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i+1===k))
 $('#camera').innerHTML=icon(Camera)+(view.external?'Exterior':'Gondola')
 $('#primary').innerHTML=disabled?icon(Eye)+'Take control':k===1?icon(ClipboardList)+'Orders':icon(SlidersHorizontal)+'Station'
 if(controls.hidden){controls.replaceChildren();return}
 controls.innerHTML=k===3?altitudeControls():'<span class="eyebrow">'+(disabled?'Observing':'At controls')+'</span><h2>'+names[k]+'</h2>'+
 (k===4?'<div class="row">'+enginePresets.map(({id,label})=>`<button id="${id}">${label}</button>`).join('')+'</div>'+['All engines' ,'Port 1','Port 2','Starboard 1','Starboard 2'].map((name,i)=>`<label class="row">${name}<span id="power${i}"></span></label><input type="range" aria-label="${name}" data-engine="${i-1}" min="-100" max="100">`).join(''):
 `<p id="trend"></p><p id="airflow"></p><div class="row"><button id="minus">−5°</button><b id="hold"></b><button id="plus">+5°</button></div><p>A / D to steer · 0 to centre.</p>`+
 '<button id="assist"></button>')
 controls.querySelectorAll('button,input').forEach(el=>el.disabled=disabled)
 if(k===4)for(const {id,value} of enginePresets){
   $('#'+id).onclick=()=>send({type:'power',index:-1,value})
 }
 if(k===4)controls.querySelectorAll('input').forEach(el=>el.oninput=()=>send({type:'power',index:+el.dataset.engine,value:+el.value}))
 else if(k===2){
   for(const id of ['minus','plus','assist'])$('#'+id).onclick=()=>helmCommand(id)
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
 if($('#skyReport'))text('#skyReport',s.weather?.layers.length?s.weather.layers.map(layer=>{
  const l=interpolate(layer,s.time)
  return l.kind+' · '+Math.round(l.base)+'–'+Math.round(l.top)+' m'
 }).join(' / '):'Clear air')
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
   text('#wind','Wind from '+from+'\n'+Math.hypot(east,north).toFixed(1)+' m/s')
 }
 const dock=destination(s)
 const picker=$('#mission')
 picker.disabled=mode==='guest'
 if(Number(picker.value)!==s.mission)picker.value=s.mission
 const title=picker.selectedOptions[0].textContent
 if(document.title!=='Zeppelin · '+title)document.title='Zeppelin · '+title
 $('#sandbox').disabled=mode==='guest'
 text('#missionNumber',s.mission?'Sandbox · Preset 0'+s.mission:'Sandbox')
 $('#brief').title=s.mission?'Preset briefing':'Sandbox settings'
 $('#brief .track').hidden=!s.mission
 const origin=departure(s.mission)
 const lead=s.time<raceDuration?Math.max(1,Math.round(raceDuration-s.time)):0
 const raceTask=lead>0?'Train reaches Como in '+pad(lead/60)+':'+pad(lead%60):'Train arrived · Moor at Como'
 text('#brief .route',!s.mission?'Lake Como · '+air.date:s.mission===3?'Lomazzo → Como':s.mission===1?'Argegno → Como':s.divert?'Divert to '+dock.name+' with cargo':'Argegno → Mandello del Lario')
 text('#tasks',!s.mission?(mode==='guest'?'Host controls settings':'Jump, conditions & presets →'):s.mission===3?raceTask:s.mission===1?(s.north>-7500?'Fly south along the lake':'Turn southwest toward Como'):s.divert?'Partial recovery · '+dock.name:s.corrected?'Drift corrected · Recover at Mandello del Lario':s.drift?'Adjust heading or altitude':s.fix?'Take a second fix after 30 s':'Navigation · Take two fixes')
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
   text('#assist',s.freeHelm?'Hold heading':'Release hold')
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
   if(el!==document.activeElement)el.value=value
   text('#power'+i,(value<0?'Astern ':value>0?'Ahead ':'')+Math.abs(value)+'%'+(i?' · '+Math.round(s.temp[i-1])+'°C':''))
 })
 if(k===4)for(const {id} of enginePresets)$('#'+id).disabled=!owns()||engineBound(s.bindings,-1)
 desk.updateTransfers()
 if(k===5||desk.open)chart(s,!desk.open&&owns())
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
 const notice=mode==='guest'&&!net.connected?status:s.end|| (s.mooring!==null?'Lowering ropes…':desk.ropeProgress(performance.now())?desk.receipt:s.paused?'Flight paused':altitude<20?'Low altitude':'')
 if($('#notice').dataset.msg!==notice){
  $('#notice').dataset.msg=notice;$('#notice').hidden=!notice
  $('#notice').innerHTML=escape(notice)
  if(s.end){
    if(s.mission===2)$('#notice').innerHTML+='<small>'+report(s)+'</small>'
    if(mode!=='guest'){
      if(s.mission===1&&s.mooring===1)$('#notice').innerHTML+='<button class="gold" data-action="brief2">Preset 02 →</button>'
      $('#notice').innerHTML+='<button data-action="restart">Fly again</button>'
      if(s.mission===2)$('#notice').innerHTML+='<button data-action="brief2">Choose route</button>'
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
 if(actName==='brief2')return windwardBrief()
 if(actName==='launch'){
   const {mission,route}=e.target.closest('button').dataset
   send({type:'mission',value:Number(mission),route:Number(route)})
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
 ${state.mission?`<h3>${port(state)}</h3><p id="arrival"></p><button id="deliver" data-action="deliver">${state.mission===3?'Lower ropes & finish':state.divert?'Moor with cargo':'Lower ropes & deliver'}</button>`:''}
 ${state.mission===2?`<div class="row">${state.divert?'':`<select id="haven" aria-label="Diversion pier">${havens.map((h,i)=>'<option value="'+i+'">'+h.name+'</option>').join('')}</select>`}
 <button data-action="divert">${state.divert?'Return to Mandello del Lario':'Divert with cargo'}</button></div>`:''} <button data-action="release">Release station</button>`)
 $('#course').onclick=()=>{act('order',+$('#hd').value);dialog.close()}
 $('#height').onclick=()=>{act('course',+$('#al').value);dialog.close()}
}
$('#help').onclick=()=>{
 modal('Flight handbook','<h3>Look around</h3><p>Drag the scene to look around, scroll to zoom and double-click to reset. V switches cameras. At Captain, click a gauge to order speed, direction or altitude. White indicates actual and gold indicates target. Manual engine changes cancel speed hold. Use WASD to walk around the Captain’s Gondola. Click the port elevator panel, forward helm, motor console against the right wall or aft navigation door from anywhere. Press Escape or click Disconnect to stand beside that station in Captain mode. Drag the helm horizontally to steer. Drag the ivory master lever to set all four engines, or adjust each motor separately. The master shows average power. Walk up to a window and drag upward to look down. Click the binoculars on the rail for 5× magnification and a bearing.</p><h3>Navigation table</h3><p>Select a tool and drag on the chart. Choose Pan to move the chart or click to plot a waypoint. Space-drag, Shift-drag or middle-drag pans with any tool. Scroll to zoom at the pointer. Select Timestamp and click a point to record the flight time above it (14h05). The red hand on the clock counts seconds. The eraser removes a whole mark. Drag the Bearing straightedge between two points to mark the direction clockwise from north. Spin the dial or use its arrow keys for one-degree changes. Angle draws along that bearing or its reciprocal.</p><p>Open Port or Starboard and drag to aim. Click to transfer the sight bearing to the dial. Click Chart table to return to the map. Escape returns to the cabin. For mission fixes, select a landmark and press Sight.</p><h3>Fly the ship</h3><p>Use 1–6 to change stations. A / D steer at Helm. At Altitude, drag the wheel vertically or use W / S to adjust the elevator. It holds the selected angle until you change it. Press 0° to centre. Kapitän toggles between following the captain’s altitude and keeping the wheel fixed. Moving the wheel takes manual control. Changing stations leaves the setting alone. A new altitude order turns Kapitän back on. A valve or ballast lever immediately releases one increment. Alle Zellen vents all cells evenly. Beide drops equal ballast from both tanks. Releases are permanent. At Engineering, pull a lever below the centre mark for reverse. All stop cuts power and lets the ship coast. At Helm, click the centre plate above the gauges to toggle heading hold. Click −5° or +5° to change the target. Drag the wheel or use A / D to set the rudder. It stays at that angle when you let go or switch stations. Press 0 to centre it. A new heading order immediately restores heading hold. Allow room for the ship to swing and settle.</p><h3>Read the air</h3><p>Slip is sideways motion through the air, positive to starboard. Angle of attack (AoA) measures the nose against the oncoming airflow. Rising air increases it even with a level nose. At low speed a short burst of ahead power blows air over the tail and gives the controls more bite.</p><h3>Share a flight</h3><p>Open Crew to host or join. Each player can select any station. Views are independent. Station controls are shared. Under Crew, press a gamepad or joystick button or enable the webcam for stripe tracking. Choose an axis and check Rudder, Elevator, Engines left or Engines right to take exclusive control from any station. A checked axis blocks orders and automatic hold. The host or anyone at Captain can release it under Crew. Each engine axis controls one pair. Either one locks the master lever and presets. Releasing an axis stops its pair. The last release restores speed hold if it was active and nobody adjusted the other pair manually. P pauses on the host.</p>'+(mode==='guest'?'':'<p>The URL saves your flight every second. Reloading resumes solo and disconnects any crew.</p><button id="reload" class="gold">Save & reload</button> ')+'<button data-action="restart" '+(mode==='guest'?'disabled':'')+'>Restart flight</button>')
 if($('#reload'))$('#reload').onclick=()=>{saveFlight();location.reload()}
}
const port=s=>destination(s).name
function report(s){
 const ballast=s.ballast[0]+s.ballast[1]
 return [s.drift?'Wind logged':'No wind log',ballast+' kg ballast'+(ballast<2000?' · Below reserve':''),s.hot?'Above 90°C':'Engines cool'].join(' · ')
}
function windwardBrief(){
 const flying=state.mission===2&&!state.end
 modal('The Windward Shore',`
 <span class="eyebrow">Preset 02 · 22 km via Bellagio</span>
 <p>Carry 60 kg of machine parts to the Mandello del Lario maintenance pier. The extra weight costs lift. Keep 2,000 kg of ballast in reserve and engines below 90°C.</p>
 <h3>Wind forecast</h3>
 <p>Fly northeast along the lake from Argegno. Round the tip of Bellagio before turning south past Lierna to Mandello. The upper breeze pushes north, so allow extra time on the return leg south.</p>
 <h3>Log the drift</h3>
 <p>Near Argegno, sight two different landmarks in Navigation. Repeat after at least 30 seconds. Check the drift estimate and change heading or altitude for full credit.</p>
 <h3>Recovery</h3>
 <p>From 600 m, start down to 30 m about 6 km out. Aim just west of the ring while braking. Let the wind carry the front gondola over the pier. Hold 15–45 m, below 8 km/h and ±0.5 m/s for 3 seconds. Lower ropes in Orders. For partial recovery, choose a blue diamond from the diversion list in Orders.</p>
 ${flying?'<p>'+routes[state.route].name+' · '+report(state)+'</p>':''}
 ${mode==='guest'?'<p>The host selects the route.</p>':`<h3>${flying?'Restart on a route':'Choose a starting route'}</h3>
 <p>Starting a route replaces the current flight for everyone.</p>
 ${routes.map((r,i)=>`<button class="plan" data-action="launch" data-mission="2" data-route="${i}">${r.name}<span>${r.height} m · ${deg(r.target)}</span></button>`).join('')}
 ${state.mission===2?'<button data-action="launch" data-mission="1" data-route="0">Start Preset 01</button>':''}`}`)
}
$('#mission').onchange=e=>{
 const id=Number(e.target.value)
 e.target.value=state.mission
 e.target.blur()
 briefing(id)
}
$('#brief').onclick=()=>briefing(state.mission)
$('#sandbox').onclick=()=>briefing(0)
function briefing(id){
 if(!id){
   if(mode==='guest')return $('#conditions').click()
   return sandboxPanel(state,modal,p=>{act('sandbox',p);dialog.close()},briefing,designWeather)
 }
 if(id===2)return windwardBrief()
 const launch=mode!=='guest'&&state.mission!==id?
   `<p>Starting this preset replaces the current flight for everyone.</p>
    <button class="gold" data-action="launch" data-mission="${id}" data-route="0">${id===3?'Start race':'Start Preset 01'}</button>`:''
 if(id===3)return modal('Race the Train',`
   <span class="eyebrow">Preset 03 · Lomazzo → Como</span>
   <p>The steam train left Lomazzo two minutes ago. You have about ${Math.round(raceDuration/60)} minutes to beat it to Como.</p>
   <h3>Across the hills</h3>
   <p>The ship will climb to 400 m. Fly north toward Como, about 13.7 km on a heading of 013°. Watch for drift and stay above the last ridge. Slow down before descending into the bay.</p>
   <h3>Finish at Como pier</h3>
   <p>Hold the front gondola over the white ring at 15–45 m, below 8 km/h and ±0.5 m/s vertically for three seconds. Lower ropes in Captain’s orders before the train reaches Como station.</p>${launch}`)
 modal('Morning Dispatch','<span class="eyebrow">Lake Como · Preset 01</span><p>Deliver the sealed dispatch from Argegno to Como, 16.5 km along the lake.</p><h3>Plan your route</h3><p>Open Navigation (5). Fly south along the lake past Brienno. Bend southwest at Laglio, then follow the water past Cernobbio to Como.</p><h3>Navigation exercise</h3><p>Take bearings on two different nearby landmarks within 30 seconds. Use a wide angle between them for a good fix.</p><h3>Arrival</h3><p>Center the front gondola over the white ring on the red and white pier in Como bay. Cut power about 280 m out at cruising speed. Use Back 25% to brake, then All stop. Hold 15–45 m over the dock, below 8 km/h over ground and within ±0.5 m/s vertically for three seconds. Open Captain’s orders to lower ropes and deliver.</p>'+(launch||'<button class="gold" data-action="brief2">Preset 02 · The Windward Shore →</button>'))
}
$('#crew').onclick=()=>{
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
    if(guest){await net.join(room,name);worker.terminate();worker=null;mode='guest';code=room;act('claim',view.station);dialog.close()}
    else{code=await net.host();mode='host';$('#crew').click()}
   }catch(e){net.close();text('#status',e.message);if($('#host'))$('#host').disabled=$('#join').disabled=false}
 }
 $('#host').onclick=()=>open(false);$('#join').onclick=()=>open(true)
}
function lunarView(ms){
 const {phase,fraction,direction:[x,y,z]}=moonAt(observer(ms,state.east,state.north))
 const bearing=Math.atan2(x,-z)*180/Math.PI
 const altitude=Math.asin(y)*180/Math.PI
 const position=altitude>0?deg((bearing+360)%360)+' · '+Math.round(altitude)+'° up':'Below horizon'
 return {bearing,altitude,label:phase+' · '+Math.round(fraction*100)+'% · '+position}
}
function designWeather(){
 dialog.close()
 openWeather(state,w=>{if(mode!=='guest')act('weather',w)},t=>{if(mode!=='guest')act('clock',t)})
}
$('#conditions').onclick=()=>{
 if(!state)return
 modal('Time and season',`
 <span class="eyebrow">Lake Como · Italy</span>
 <p id="localDate"></p>
 <p>Flight time <span id="elapsed"></span></p>
 <p id="moon"></p>
 ${view.station!==3&&view.station!==5?'<div class="row"><button id="stargaze">Look at stars</button><button id="lookMoon">Look toward Moon</button></div>':''}
 ${mode==='guest'?'<p>The host sets the clock for everyone.</p>':`
 <div class="row">
 <label>Season<select id="yearSeason"><option value="">Use date</option>${seasons.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('')}</select></label>
 <label>Time of day<select id="period"><option value="">Keep time</option>${periods.map(name=>'<option>'+name+'</option>').join('')}</select></label>
 </div>
 <label>Local date<input id="skyDate" type="date" required min="1901-01-01" max="2198-12-31" value="${conditions(state.worldTime).date}"></label>
 <p id="phasePreview"></p>
 <p>Custom time pauses with the flight. Live time follows the host’s clock in Italy.</p>
 <div class="row"><button class="gold" id="applyTime">Apply to flight</button><button id="liveTime">Use live time</button></div>`}
 <h3>Weather</h3>
 <p id="skyReport"></p>
 ${mode==='guest'?'':'<button id="editWeather" class="gold">Design weather</button>'}
 <h3>Lake breezes</h3>
 <p>Expect the Tivano from the northeast in the morning and the Breva from the south in the afternoon. The Breva is strongest in the warmer months. Watch for air descending from the slopes at dusk.</p>`)
 update()
 const current=lunarView(state.worldTime)
 text('#moon',current.label)
 if($('#lookMoon')){
   const skyYaw=bearing=>(bearing-state.heading+540)%360-180
   $('#stargaze').onclick=()=>{
     if(view.station===6)select(1)
     view.sky=true
     bridge.reset()
     view.external=false
     view.yaw=skyYaw(180)
     view.pitch=47.74-state.pitch
     view.zoom=.72
     dialog.close()
     update()
   }
   $('#lookMoon').hidden=current.altitude<=0
   $('#lookMoon').onclick=()=>{
     const moon=lunarView(state.worldTime)
     if(view.station===6)select(1)
     view.sky=true
     bridge.reset()
     view.external=false
     view.yaw=skyYaw(moon.bearing)
     view.pitch=moon.altitude-state.pitch+7.74
     view.zoom=3
     dialog.close()
     update()
   }
 }
 if(mode==='guest')return
 $('#editWeather').onclick=designWeather
 const date=$('#skyDate'),season=$('#yearSeason'),period=$('#period')
 const chosen=()=>preset(state.worldTime,'',period.value,date.value)
 function preview(){
   $('#applyTime').disabled=!date.validity.valid
   text('#phasePreview',date.validity.valid?'Selected · '+lunarView(chosen()).label:'Choose a valid date.')
 }
 season.onchange=()=>{
   date.value=conditions(preset(state.worldTime,season.value,period.value)).date
   preview()
 }
 date.oninput=()=>{season.value='';preview()}
 period.onchange=preview
 $('#applyTime').onclick=()=>{
   act('clock',chosen())
   dialog.close()
 }
 $('#liveTime').onclick=()=>{act('clock',null);dialog.close()}
}
$('#pause').onclick=()=>act('pause')
$('#camera').onclick=()=>{if(view.station===3)return;if([1,6].includes(view.station))return select(view.station===1?6:1);view.external=!view.external;resetView();update()}
function helmCommand(id){
 if(id==='assist')act('free',state.freeHelm?0:1)
 else act('target',state.target+(id==='plus'?5:-5))
}
function hit(e){
 if(!pickStation||view.sky||view.external||view.binoculars||![1,2,4].includes(view.station))return
 const rect=canvas.getBoundingClientRect()
 const item=pickStation(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height)
 if(view.station===1)return item
 if(!owns()||item?.station!==view.station)return
 if((item.wheel||item.helm)&&state.bindings?.rudder)return
 if((item.engine!=null||item.preset)&&engineBound(state.bindings,item.engine??-1))return
 if(item.wheel||item.helm||item.engine!=null||item.preset)return item
}
function seated(){return !view.external&&!view.sky&&[2,4].includes(view.station)}
canvas.onpointerdown=e=>{
 if(view.station===3||!e.isPrimary||e.button!==0)return
 const item=hit(e)
 canvas.title=''
 gesture={item,x:e.clientX,y:e.clientY,id:e.pointerId,start:item?.wheel?(state.freeHelm?state.rudder*26:state.rudderAngle):item?.engine!=null?enginePower(state,item.engine):0}
 canvas.setPointerCapture(e.pointerId)
}
canvas.onpointermove=e=>{
 if(!gesture){
   const item=hit(e)
   const button=view.station===1||item?.preset||item?.helm
   canvas.style.cursor=item?(button?'pointer':item.wheel?'ew-resize':'ns-resize'):seated()?'default':''
   if(!item)canvas.title=''
   else if(view.station===1)canvas.title=names[item.station]+' · '+item.station
   else if(item.helm)canvas.title=item.helm==='assist'?(state.freeHelm?'Hold heading':'Release hold'):'Adjust heading by 5°'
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
canvas.onlostpointercapture=canvas.onpointerup=e=>{
 if(gesture?.id!==e.pointerId)return
 const {item,drag}=gesture
 gesture=null
 if(!item||drag||e.type!=='pointerup')return
 const end=hit(e)
 if(view.station===1&&end?.station===item.station)select(item.station)
 else if(view.station===2&&item.helm&&end?.helm===item.helm)helmCommand(item.helm)
 else if(view.station===4&&item.preset&&end?.preset===item.preset)send({type:'power',index:-1,value:item.preset.value})
}
canvas.ondblclick=resetView
canvas.onwheel=e=>{if(view.station!==3&&!seated())view.zoom=Math.max(.65,Math.min(3,view.zoom*Math.exp(-e.deltaY*.001)))}
onkeydown=e=>{
 if(desk.open||dialog.open||e.repeat||e.defaultPrevented)return
 if(e.key==='Escape'){
   if(view.station!==1)leaveStation()
   else if(view.binoculars)bridge.toggle()
   return
 }
 if(e.target.matches('input:not([type=range]),select'))return
 const key=e.key.toLowerCase()
 if(/^[1-6]$/.test(key))select(+key)
 if(key==='f'&&!e.ctrlKey&&!e.metaKey&&!e.altKey)$('#fps').click()
 if(key==='p')$('#pause').click()
 if(view.station===1&&!view.sky&&['w','a','s','d'].includes(key))walking.add(key)
 if(key==='b'&&view.station===1&&!view.sky)bridge.toggle()
 if(key==='v'&&view.station!==5)$('#camera').click()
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
onblur=()=>{gesture=null;walking.clear();releaseAxis()}
document.addEventListener('focusin',e=>{
 if(dialog.open||e.target.matches('input,select'))walking.clear()
})
document.onvisibilitychange=()=>{if(document.hidden&&mode!=='guest'&&state&&!state.paused)act('pause')}
const showWindward=location.hash==='#mission-2'
solo(restore(location.hash))
if(showWindward)worker.addEventListener('message',windwardBrief,{once:true})
requestAnimationFrame(render)
