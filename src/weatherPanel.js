import {views} from './weatherScenes/views.js'
import {conditions} from './conditions.js'
import golden from '../scenery-previews/golden-after.jpg'
import alpine from '../scenery-previews/alpine-after.jpg'
import squall from '../scenery-previews/squall-after.jpg'
const photos={golden,alpine,squall}
import './weatherPanel.css'
import {kinds,parameters,environment,presets,layer,scenario,validWeather,interpolate} from './weather.js'
import {milanStarts} from './milan.js'
import {lakes,tracks,region,landmarks} from './terrain.js'

const names={
 seed:'Seed',haze:'Haze',temperature:'Air °C',dew:'Dew point °C',lake:'Lake °C',wetness:'Wet ground',
 stability:'Stability',solar:'Heating',inversion:'Inversion m',base:'Base m',top:'Top m',
 coverage:'Coverage',visibility:'Sight range m',scale:'Patch size m',softness:'Soft edge m',
 variation:'Relief m',detail:'Turbulence',wind:'Wind response',growth:'Growth',decay:'Decay',
 rain:'Rain',east:'East m',north:'North m',radius:'Radius m'
}
const titles={deck:'Cloud deck',fog:'Ground fog',ridge:'Mountain cap',cumulus:'Cumulus',rain:'Rain curtain'}
const slot='lario.weather.v1'
const locationKeys=['east','north','radius']
const rows=(keys,ranges)=>keys.map(k=>{
 const [min,max,step]=ranges[k]
 return `<div class="wx-control"><label for="wx-${k}">${names[k]}</label>
 <input type="range" aria-label="${names[k]}" data-key="${k}" min="${min}" max="${max}" step="${step}">
 <input type="number" id="wx-${k}" data-key="${k}" min="${min}" max="${max}" step="any"></div>`
}).join('')

const scale=480/(region.north-region.south),top=region.north*scale
const left=320-(region.east+region.west)*scale/2
const places=['Como','Lecco','Bellagio','Colico'].map(name=>landmarks.find(t=>t.name===name))
places.push({...milanStarts[1],name:'Milano'})
function map(canvas,l){
 const ctx=canvas.getContext('2d')
 ctx.setTransform(1,0,0,1,0,0)
 ctx.clearRect(0,0,640,480)
 ctx.setTransform(scale,0,0,-scale,left,top)
 ctx.fillStyle='#335052'
 ctx.fillRect(region.west,region.south,region.east-region.west,region.north-region.south)
 function trace(points){
  ctx.beginPath()
  for(const [e,n] of points)ctx.lineTo(e,n)
 }
 ctx.fillStyle='#497b95'
 for(const rings of lakes)for(const ring of rings){trace(ring);ctx.fill()}
 ctx.strokeStyle='#ffe6afaa'
 ctx.lineWidth=150
 for(const track of tracks){trace(track);ctx.stroke()}
 ctx.setTransform(1,0,0,1,0,0)
 ctx.font='500 23px Barlow, sans-serif'
 ctx.fillStyle='#f7efd8'
 for(const {name,east,north} of places){
  const x=left+east*scale,y=top-north*scale
  ctx.fillRect(x-2,y-2,4,4)
  ctx.textAlign=east<0?'right':'left'
  ctx.fillText(name,x+Math.sign(east)*7,y+6)
 }
 if(!l.radius)return
 ctx.fillStyle='#ffd07533'
 ctx.strokeStyle='#ffcf7f'
 ctx.lineWidth=3
 ctx.beginPath()
 ctx.arc(left+l.east*scale,top-l.north*scale,l.radius*scale,0,Math.PI*2)
 ctx.fill()
 ctx.stroke()
 ctx.fillStyle='#ffd075'
 ctx.fillRect(left-4+l.east*scale,top-4-l.north*scale,8,8)
}

export function openWeather(state,apply,setClock){
 document.getElementById('weatherPanel')?.remove()
 const box=document.createElement('aside')
 box.id='weatherPanel'
 box.setAttribute('aria-label','Weather designer')
 box.innerHTML=`
 <div class="wx-line"><strong class="eyebrow">Weather designer</strong>
 <button id="wx-fold" aria-expanded="true">Fold</button><button id="wx-close">Close</button></div>
 <div id="wx-body">
 <select id="wx-presets" aria-label="Weather preset"><option value="" disabled>Current weather</option></select>
 <section id="wx-photo" hidden>
 <img alt=""><div class="wx-line"><small></small><button id="wx-match">Match clock</button></div>
 </section>
 <div class="wx-line"><input id="wx-name" placeholder="Local preset name" aria-label="Local preset name" maxlength="40"><button id="wx-save">Save</button><button id="wx-delete">Delete</button></div>
 <small id="wx-message" role="status">Edits apply live for the whole crew.</small>
 <details id="wx-air"><summary>Atmosphere</summary>${rows(Object.keys(environment),environment)}</details>
 <div class="wx-line"><select id="wx-layer" aria-label="Layer"></select><button id="wx-add">+ Layer</button><button id="wx-remove">Remove</button></div>
 <div id="wx-editor">
 <select id="wx-kind" aria-label="Layer type"></select>
 <details open><summary>Timeline · seconds from departure</summary>
 <div class="wx-line"><select id="wx-frame" aria-label="Edit keyframe"></select><button id="wx-drop">Remove key</button></div>
 <div class="wx-line"><input id="wx-at" type="number" min="1" max="86400" aria-label="New keyframe time"><button id="wx-key">+ Keyframe</button></div>
 <small>Changes between keys blend gradually.</small></details>
 ${rows(['base','top','coverage','visibility','rain'],parameters)}
 <details><summary>Shape &amp; motion</summary>${rows(['scale','softness','variation','detail','wind','growth','decay'],parameters)}</details>
 <details><summary>Geographic extent</summary>
 <small>Click to centre or drag a radius. Zero covers the entire region.</small>
 <canvas width="640" height="480" aria-label="Lake Como and Milan weather region"></canvas>
 ${rows(locationKeys,parameters)}</details>
 </div></div>`
 document.body.append(box)
 const get=id=>box.querySelector('#wx-'+id)
 const note=text=>get('message').textContent=text
 const canvas=box.querySelector('canvas')
 let weather=structuredClone(state.weather??scenario()),index=0,frame=0
 let saves=new Map()
 try{
  for(const [name,value] of JSON.parse(localStorage.getItem(slot)??'[]'))
   if(typeof name==='string'&&validWeather(value))saves.set(name,value)
 }catch{note('Local presets unavailable.')}
 const menu=get('presets')
 function photo(id){
  const section=get('photo')
  section.hidden=!Object.hasOwn(views,id)
  if(section.hidden)return
  const {time,eye}=views[id],{date,clock}=conditions(time)
  section.querySelector('img').src=photos[id]
  section.querySelector('img').alt=presets[id][0]
  section.querySelector('small').textContent=date+' · '+clock.slice(0,5)+' · '+eye[2]+' m'
  get('match').onclick=()=>{
   setClock(time)
   note('Crew clock set to the photo. Flight position and elapsed time are unchanged.')
  }
 }
 function options(){
  photo(null)
  menu.length=1
  for(const [id,[title]] of Object.entries(presets))menu.add(new Option(title,id))
  for(const name of saves.keys())menu.add(new Option('Saved · '+name,'@'+name))
  menu.value=''
 }
 options()
 const matching=Object.keys(views).find(id=>JSON.stringify(scenario(id))===JSON.stringify(weather))
 if(matching){menu.value=matching;photo(matching)}
 for(const kind of kinds)get('kind').add(new Option(titles[kind],kind))
 const current=()=>weather.layers[index]
 const values=()=>frame?interpolate(current(),current().keys[frame-1].at):current()
 const target=()=>frame?current().keys[frame-1]:current()
 function display(){
  const l=current()
  const p=l&&values()
  for(const input of box.querySelectorAll('[data-key]')){
   const k=input.dataset.key
   input.value=weather[k]??p?.[k]??''
  }
  get('rain').parentElement.hidden=l?.kind!=='rain'
  if(l)map(canvas,p)
 }
 function refresh(){
  const select=get('layer')
  select.length=0
  weather.layers.forEach((l,i)=>select.add(new Option((i+1)+' · '+titles[l.kind],i)))
  if(!select.length)select.add(new Option('No layers'))
  select.selectedIndex=index
  const l=current()
  select.disabled=get('remove').disabled=get('editor').hidden=!l
  get('add').disabled=weather.layers.length>=3
  if(l){
   get('kind').value=l.kind
   const keys=get('frame')
   keys.length=0
   keys.add(new Option('Departure',0))
   l.keys.forEach(({at},i)=>keys.add(new Option('+'+at+' s',i+1)))
   keys.selectedIndex=frame
   get('drop').disabled=!frame
   get('key').disabled=l.keys.length>=6
   get('at').value=Math.min(86400,Math.round(l.keys.at(-1)?.at??state.time??0)+300)
  }
  display()
 }
 function edit(change,rebuild=true){
  const prior=structuredClone(weather),oldFrame=frame,oldIndex=index
  change()
  if(!validWeather(weather)){
   weather=prior
   frame=oldFrame
   index=oldIndex
   note('Check key times and keep tops at least 10 m above bases.')
  }else{
   menu.value=''
   photo(null)
   note('Applied to the whole crew.')
   apply(structuredClone(weather))
  }
  if(rebuild)refresh()
  else display()
 }
 menu.onchange=()=>{
  const id=menu.value
  photo(id)
  const custom=id.startsWith('@')
  weather=custom?structuredClone(saves.get(id.slice(1))):scenario(id)
  index=frame=0
  get('name').value=custom?id.slice(1):''
  refresh()
  apply(structuredClone(weather))
  note('Preset applied to the whole crew.')
 }
 function store(remove){
  const name=get('name').value.trim()
  if(!name)return note('Enter a local preset name.')
  if(remove&&!saves.has(name))return note('Choose a saved preset to delete.')
  const next=new Map(saves)
  if(remove)next.delete(name)
  else next.set(name,structuredClone(weather))
  try{localStorage.setItem(slot,JSON.stringify([...next]))}
  catch{return note('Cannot write to local storage.')}
  saves=next
  options()
  if(!remove)menu.value='@'+name
  note(remove?'Local preset deleted.':'Saved in this browser.')
 }
 get('save').onclick=()=>store(false)
 get('delete').onclick=()=>store(true)
 get('fold').onclick=()=>{
  const hidden=get('body').hidden=!get('body').hidden
  get('fold').textContent=hidden?'Expand':'Fold'
  get('fold').setAttribute('aria-expanded',String(!hidden))
 }
 get('close').onclick=()=>box.remove()
 box.onkeydown=e=>{
  e.stopPropagation()
  if(e.key==='Escape')box.remove()
 }
 get('layer').onchange=e=>{index=+e.target.value;frame=0;refresh()}
 get('frame').onchange=e=>{frame=+e.target.value;refresh()}
 get('kind').onchange=e=>edit(()=>{
  const l=current()
  l.kind=e.target.value
  if(l.kind==='rain'&&!l.rain)l.rain=.75
 })
 get('add').onclick=()=>edit(()=>{
  index=weather.layers.length
  weather.layers.push(layer())
  frame=0
 })
 get('remove').onclick=()=>edit(()=>{
  weather.layers.splice(index,1)
  index=Math.max(0,index-1)
  frame=0
 })
 get('key').onclick=()=>edit(()=>{
  const key={at:+get('at').value}
  const keys=current().keys
  keys.push(key)
  keys.sort((a,b)=>a.at-b.at)
  frame=keys.indexOf(key)+1
 })
 get('drop').onclick=()=>edit(()=>{current().keys.splice(frame-1,1);frame--})
 for(const input of box.querySelectorAll('[data-key]')){
  const k=input.dataset.key
  input[input.type==='number'?'onchange':'oninput']=()=>{
   if(input.value==='')return display()
   edit(()=>{
    const dest=Object.hasOwn(environment,k)?weather:target()
    dest[k]=+input.value
   },false)
  }
 }
 const position=e=>{
  const rect=canvas.getBoundingClientRect()
  const snap=v=>Math.round(v/scale/50)*50
  const x=snap((e.clientX-rect.left)*640/rect.width-left)
  const n=snap(top-(e.clientY-rect.top)*480/rect.height)
  return [Math.max(region.west,Math.min(region.east,x)),Math.max(region.south,Math.min(region.north,n))]
 }
 let centre
 canvas.onpointerdown=e=>{
  canvas.setPointerCapture(e.pointerId)
  centre=position(e)
 }
 canvas.onpointermove=e=>{
  if(!centre)return
  const [x,y]=position(e),[east,north]=centre
  const radius=Math.min(40000,Math.round(Math.hypot(east-x,north-y)/50)*50)
  map(canvas,{east,north,radius})
 }
 canvas.onpointerup=e=>{
  if(!centre)return
  const [x,y]=position(e),[east,north]=centre
  const r=Math.round(Math.hypot(east-x,north-y)/50)*50
  centre=null
  edit(()=>Object.assign(target(),{east,north,radius:r<400?values().radius||3000:Math.min(40000,r)}),false)
 }
 canvas.onpointercancel=()=>{centre=null;display()}
 refresh()
}
