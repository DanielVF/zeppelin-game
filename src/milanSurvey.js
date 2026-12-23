import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-600.css'
import {Vector3} from 'three'
import {createWorld} from './world.js'
import {start} from './simulation.js'
import {scenario} from './weather.js'
import {checkpoint} from './checkpoint.js'
import {terrainHeight,region} from './terrain.js'
import {windAt} from './wind.js'
import {atlas,controls,districts,layers} from './milanAtlas.js'
import {milanStarts} from './milan.js'
import views from './milan/views.json'
import {loadRange} from './milan/stream.js'

const get=id=>document.getElementById(id)
const canvas=document.querySelector('canvas'),view=get('view'),info=get('info')
const presets={
  overview:['City · north up',-2583,-53252,5750,90,0],
  duomo:['Duomo · low oblique',-2053.59,-53446.02,145,21,307],
  north:['Centrale · approach',-1579,-51790,600,18,180],
  south:['Southern goods yard',-1487,-55480,420,25,0],
  canal:['Darsena · canal view',-3100,-54730,230,24,65],
  seam:['Former southern edge',-1600,-45100,800,30,180],
  lake:['Argegno · lake check',-6250,-260,480,22,165]
}
Object.assign(presets,{
  'trial-duomo':['Trial 1 · Duomo to Mercanti',-2190,-53440,330,38,40],
  'trial-venezia':['Trial 2 · Porta Venezia',-1290,-52400,420,42,315],
  'trial-north':['Trial 3 · north rail approach',-1600,-51390,330,32,200],
  'plan-duomo':['Trial 1 · plan check',-2215,-53415,640,90,0],
  'plan-venezia':['Trial 2 · plan check',-1310,-52370,820,90,0],
  'plan-north':['Trial 3 · plan check',-1590,-51480,900,90,0],
  'all-trials':['All three trials',-1750,-52350,1450,38,185],
  approach:['North approach · smoke',-1520,-51330,300,17,190],
  far:['North approach · distant plume',-1520,-51330,760,13,190]
},views.presets)
// Solved from fixed points in each photograph. Eye height is
// in metres above the local pavement, with the vertical field and lens shift.
const {photos}=views
for(const [id,p] of Object.entries(photos))presets[id]=[p.name,p.toward[0],p.toward[1],60,20,0]
for(const {id,properties:{name,focus}} of districts)presets[id]=[id+' · '+name,...focus,1450,90,0]
for(const [key,[name]] of Object.entries(presets))view.add(new Option(name,key))

const params=new URLSearchParams(location.search)
for(const [id,name,color] of layers){
  const label=document.createElement('label')
  label.innerHTML=`<input type="checkbox" id="${id}" checked><i style="background:${color}"></i>${name}`
  get('layers').append(label)
}
const toggles=[...document.querySelectorAll('[type=checkbox]')]
for(const id of (params.get('off')||'').split(','))if(toggles.includes(get(id)))get(id).checked=false
get('opacity').value=params.get('opacity')??.95

const epoch=Date.UTC(2026,5,15,10)
const place=get('place')
for(const {name,alt} of milanStarts)place.add(new Option(name.split('· ')[1]+' · '+alt+' m'))
place.onchange=()=>{
  const {name,...spawn}=milanStarts[place.selectedIndex]
  const flight=start(0,0,{...spawn,speed:76})
  Object.assign(flight,{worldStart:epoch,weather:scenario('clear')})
  get('fly').href='./?atlas=milan'+checkpoint(flight,{station:6,external:true,yaw:-81,pitch:-22,zoom:1})
}
place.onchange()

const labels=[]
function mark(text,[x,n],layer){
  const el=document.createElement('span')
  el.className=layer==='areas'?'area':''
  el.textContent=text
  get('labels').append(el)
  labels.push({el,layer,point:new Vector3(x,terrainHeight(x,n),-n)})
}
for(const {name,world} of controls)mark(name,world,'controls')
for(const {id,properties} of districts)mark(id,properties.focus,'areas')

const map=atlas()
let scenery
let calls,memory,triangles
function profile(info,camera){
  calls=info.render.calls
  triangles=info.render.triangles
  memory=info.memory
  const occupied=[]
  for(const {point,el,layer} of labels){
    el.hidden=true
    if(!map.uniforms.atlasAlpha.value||!get(layer).checked||camera.position.distanceTo(point)>13500)continue
    const p=point.clone().project(camera)
    if(Math.max(Math.abs(p.x),Math.abs(p.y),Math.abs(p.z))>1)continue
    const x=(1+p.x)*canvas.clientWidth/2,y=(1-p.y)*canvas.clientHeight/2
    const end=x+el.textContent.length*7+16
    if(end>canvas.clientWidth||occupied.some(box=>Math.abs(y-box.y)<22&&box.x<end&&box.end>x))continue
    occupied.push({x,y,end})
    el.style.left=x+'px'
    el.style.top=y+'px'
    el.hidden=false
  }
}

const state={...start(0),worldTime:epoch,weather:{...scenario('clear'),haze:.22}}
const rad=Math.PI/180
let x,n,draw,queued=false,range=loadRange
// The regional model gives Milan a light breeze that never reverses. These
// uniform test winds affect survey smoke only.
const testWinds={west:{east:6,north:0,up:0},east:{east:-6,north:0,up:0}}
const smokeWind=(...at)=>testWinds[get('wind').value]??windAt(...at)
if(params.has('wind'))get('wind').value=params.get('wind')
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
function preset(){
  const [,e,y,h,a,b]=presets[view.value]
  x=e
  n=y
  get('height').value=Math.log(h)
  get('angle').value=a
  get('heading').value=b
}
view.value=Object.hasOwn(presets,params.get('view'))?params.get('view'):'overview'
preset()
if(params.has('x')&&params.has('n')&&Number.isFinite(+params.get('x'))&&Number.isFinite(+params.get('n'))){
  x=+params.get('x')
  n=+params.get('n')
}
for(const id of ['height','angle','heading','hour'])if(params.has(id))get(id).value=params.get(id)
function refresh(){
  if(!queued)requestAnimationFrame(render)
  queued=true
}
function render(){
  queued=false
  const h=Math.round(Math.exp(+get('height').value))
  const photo=photos[view.value]
  canvas.style.width=photo?`min(100%,${photo.aspect*100}dvh)`:''
  state.worldTime=state.worldStart=Date.UTC(2026,5,15,+get('hour').value)
  const angle=+get('angle').value,bearing=+get('heading').value
  const distance=angle===90?0:Math.min(10500,h/Math.tan(angle*rad))
  x=clamp(x,region.west,region.east)
  n=clamp(n,region.south,region.north)
  const ground=terrainHeight(x,n)
  const east=x-Math.sin(bearing*rad)*distance,north=n-Math.cos(bearing*rad)*distance
  const alt=Math.max(terrainHeight(east,north)+20,ground+h)
  get('agl').value=Math.round(alt-ground)+' m'
  get('tilt').value=Math.round(Math.atan2(alt-ground,distance)/rad)+'°'
  get('bearing').value=bearing+'°'
  const active=layers.map(([id])=>id).filter(id=>get(id).checked)
  map.uniforms.atlasAlpha.value=get('overlay').checked?+get('opacity').value:0
  map.paint(active,h>3000?1.35:h>900?.8:.45)
  draw??=createWorld(canvas,{preview:true,getOverlay:()=>map.uniforms,profile,smokeWind,onScenery(city,smoke){
    scenery=city
    city.perFrame=city.budget=city.parallel=Infinity
    // One slow frame for a whole batch of tiles.
    city.onChange=()=>city.loading||refresh()
    get('wind').onchange=()=>smoke.reset()
    smoke.reset()
    refresh()
  }})
  if(scenery)scenery.range=range
  scenery?.setVisible(get('scenery').checked)
  const begin=performance.now()
  if(photo){
    const [e,m,h]=photo.eye,[u,v]=photo.toward,alt=terrainHeight(e,m)+h
    draw({...state,east:e,north:m,alt},{target:[u,alt,-v],fov:photo.fov,shift:photo.shift})
  }else draw({...state,east,north,alt},{target:[x,ground,-n],overhead:angle===90?bearing:undefined})
  const gl=canvas.getContext('webgl2')
  gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('Survey rendering failed')
  const ms=Math.round(performance.now()-begin)
  info.textContent=`Focus  E ${x.toFixed(1)}  N ${n.toFixed(1)} · ${(ground+198).toFixed(1)} m ASL · ${ground.toFixed(1)} m lake\n${ms} ms · ${calls} calls · ${memory.geometries} geometries · ${memory.textures} textures${scenery?.pending?` · ${scenery.pending} tiles loading`:''}`
  const off=toggles.filter(el=>!el.checked).map(el=>el.id)
  const query=new URLSearchParams({view:view.value,x:x.toFixed(2),n:n.toFixed(2)})
  for(const id of ['height','angle','heading','opacity','hour'])query.set(id,get(id).value)
  if(get('wind').value)query.set('wind',get('wind').value)
  if(off.length)query.set('off',off.join(','))
  history.replaceState(null,'','?'+query)
  canvas.dataset.scenery=scenery&&!scenery.pending?'ready':'loading'
  if(scenery?.waiting)refresh()
  canvas.dataset.profile=JSON.stringify({ms,calls,triangles,...memory,trials:scenery?.trials.map(t=>({name:t.name,...t.stats})),tiles:scenery?.tiles})
  canvas.dataset.frame=String(Number(canvas.dataset.frame||0)+1)
}
// One whole camera in metres and degrees, for scripts/milan-shots.mjs.
// A named view supplies whatever is not given.
globalThis.survey={
  presets:()=>Object.fromEntries(Object.entries(presets).map(([k,[name,east,north,height,angle,heading]])=>
    [k,{name,east,north,height,angle,heading,photo:k in photos}])),
  show(v){
    view.value=v.view??'overview'
    preset()
    x=v.east??x
    n=v.north??n
    if(v.height!=null)get('height').value=Math.log(v.height)
    for(const id of ['angle','heading'])if(v[id]!=null)get(id).value=v[id]
    get('hour').value=v.hour??10
    get('wind').value=v.wind??''
    get('opacity').value=v.opacity??.95
    range=v.range??loadRange
    for(const el of toggles)el.checked=!(v.off??[]).includes(el.id)
    refresh()
  }
}
document.querySelector('aside').oninput=e=>{
  if(e.target===view)preset()
  refresh()
}
canvas.onwheel=e=>{
  e.preventDefault()
  get('height').value=+get('height').value+Math.sign(e.deltaY)*.13
  refresh()
}
canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
canvas.onpointermove=e=>{
  if(!canvas.hasPointerCapture(e.pointerId))return
  const theta=+get('heading').value*rad
  const scale=1.086*Math.exp(+get('height').value)/canvas.clientHeight
  const dx=-e.movementX*scale,dy=e.movementY*scale
  x+=dx*Math.cos(theta)+dy*Math.sin(theta)
  n+=dy*Math.cos(theta)-dx*Math.sin(theta)
  refresh()
}
window.onkeydown=e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(e.key.toLowerCase()==='m')get('overlay').click()
  if(e.key.toLowerCase()==='h'){
    const panel=document.querySelector('aside')
    panel.hidden=info.hidden=!panel.hidden
  }
}
new ResizeObserver(refresh).observe(canvas)
refresh()
