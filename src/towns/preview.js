import {population} from './population.js'
import {preset,seasons,periods} from '../conditions.js'
import {start} from '../simulation.js'
import {sights} from '../terrain.js'
import {createWorld} from '../world.js'
import {townViews} from './views.js'

const select=document.querySelector('select'),nav=document.querySelector('nav')
const zoom=document.querySelector('input'),output=document.querySelector('output')
const visit=document.createElement('button')
visit.textContent='Watch arrival'
nav.after(visit)
let started=null,frame
function animate(){
  drawVisit()
  frame=requestAnimationFrame(animate)
}
visit.onclick=()=>{
  cancelAnimationFrame(frame)
  started=started===null?performance.now():null
  visit.textContent=started===null?'Watch arrival':'Reset visit'
  if(started===null)render()
  else animate()
}
const url=new URL(location.href)
function lightingMenu(id,choices,initial){
  const menu=document.getElementById(id)
  for(const label of choices)menu.add(new Option(label,label.toLowerCase()))
  menu.value=url.searchParams.get(id)??initial
  if(menu.selectedIndex<0)menu.value=initial
  menu.onchange=render
  return menu
}
const season=lightingMenu('season',seasons,'summer')
const period=lightingMenu('period',periods,'afternoon')
const labels={streets:'Streets',crowd:'Crowd',viaduct:'Viaduct',rail:'Station',night:'Night train',water:'Water level',gondola:'Gondola',aerial:'Aerial',villa:'Villa Olmo',church:'Church',object:'Second object',basilica:'Basilica',hotel:'Hotel',arcades:'Arcades',court:'Court',garden:'Garden',avenue:'Avenue',park:'Park'}
const sites=new Map(sights.map(site=>[site.name,site]))
for(const name of [...sites.keys()].sort())select.add(new Option(name,name))
const initial=url.searchParams.get('town')
select.value=sites.has(initial)?initial:'Como'
const draw=createWorld(document.querySelector('canvas'),{preview:true})
const state=start()
let views,worldTime,periodChoice=period.value,current=url.searchParams.get('view')||'water'
function drawVisit(){
  const {east,north,alt,target,time=state.time}=views[current]
  draw({...state,east,north,alt,time,worldTime},{target,zoom:Number(zoom.value),external:false,visit:started===null?0:(performance.now()-started)/1000})
}
function render(){
  if(!period.disabled)periodChoice=period.value
  worldTime=preset(Date.UTC(2026,5,15),season.selectedIndex,periods[period.selectedIndex])
  drawVisit()
  const {east,north,alt}=views[current]
  output.textContent=[select.value,Math.round(east)+' E',Math.round(north)+' N',Math.round(alt)+' m above lake',Number(zoom.value).toFixed(2)+'×'].join(' · ')
  url.searchParams.set('town',select.value)
  url.searchParams.set('season',season.value)
  url.searchParams.set('period',periodChoice)
  url.searchParams.set('view',current)
  url.searchParams.set('zoom',zoom.value)
  history.replaceState(null,'',url)
}
function choose(key,initialZoom){
  current=key
  period.disabled=key==='night'
  period.value=period.disabled?'night':periodChoice
  for(const button of nav.children)button.setAttribute('aria-pressed',button.value===key)
  zoom.value=initialZoom||views[key].zoom
  render()
}
function loadTown(initialZoom){
  cancelAnimationFrame(frame)
  started=null
  visit.hidden=!population.has(select.value)
  visit.textContent='Watch arrival'
  views=townViews(sites.get(select.value))
  nav.replaceChildren()
  for(const key of Object.keys(views)){
    const button=document.createElement('button')
    button.textContent=labels[key]??key
    button.value=key
    button.onclick=()=>choose(key)
    nav.append(button)
  }
  choose(Object.hasOwn(views,current)?current:Object.keys(views)[0],initialZoom)
}
select.onchange=()=>loadTown()
zoom.oninput=render
window.onresize=render
window.onkeydown=e=>{
  if(e.key.toLowerCase()==='h')document.body.classList.toggle('clean')
}
loadTown(url.searchParams.get('zoom'))
