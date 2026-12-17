import {start} from '../simulation.js'
import {landmarks} from '../terrain.js'
import {createWorld} from '../world.js'
import {townViews} from './views.js'

const select=document.querySelector('select'),nav=document.querySelector('nav')
const zoom=document.querySelector('input'),output=document.querySelector('output')
const url=new URL(location.href)
const labels={viaduct:'Viaduct',rail:'Station',night:'Night train',water:'Water level',gondola:'Gondola',aerial:'Aerial',villa:'Villa Olmo',church:'Church',basilica:'Basilica',hotel:'Hotel',arcades:'Arcades'}
const sites=new Map(landmarks.map(site=>[site.name,site]))
for(const name of [...sites.keys()].sort())select.add(new Option(name,name))
const initial=url.searchParams.get('town')
select.value=sites.has(initial)?initial:'Como'
const draw=createWorld(document.querySelector('canvas'),{preview:true})
const state=start()
let views,current=url.searchParams.get('view')||'water'
function render(){
  const {east,north,alt,target,time=state.time,worldTime=state.worldTime}=views[current]
  draw({...state,east,north,alt,time,worldTime},{target,zoom:Number(zoom.value),external:false})
  output.textContent=[select.value,Math.round(east)+' E',Math.round(north)+' N',Math.round(alt)+' m above lake',Number(zoom.value).toFixed(2)+'×'].join(' · ')
  url.searchParams.set('town',select.value)
  url.searchParams.set('view',current)
  url.searchParams.set('zoom',zoom.value)
  history.replaceState(null,'',url)
}
function choose(key,initialZoom){
  current=key
  for(const button of nav.children)button.setAttribute('aria-pressed',button.value===key)
  zoom.value=initialZoom||views[key].zoom
  render()
}
function loadTown(initialZoom){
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
