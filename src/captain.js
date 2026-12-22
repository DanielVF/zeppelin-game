import {cabAltitude} from './cab.js'
import {Check,X,createElement} from 'lucide'
import './captain.css'
import {engineBound} from './flightControls.js'

const gauges=[
 ['Speed','km/h','speed',0,120,s=>s.speed*3.6,s=>s.speedTarget],
 ['Direction','°','order',0,360,s=>s.heading,s=>s.freeHelm?null:s.target],
 ['Altitude','m','course',20,3000,cabAltitude,s=>s.bindings?.elevator?null:s.height]
]
const degrees=x=>String((Math.round(x)%360+360)%360).padStart(3,'0')+'°'
const icon=s=>createElement(s,{class:'lucide'}).outerHTML
function scale(full){
 const count=full?72:60
 return Array.from({length:full?count:count+1},(_,i)=>{
   const major=i%(full?9:5)===0
   return `<path transform="rotate(${full?i*5:i*4.5-135} 80 80)" d="M80 13v${major?10:5}" stroke-width="${major?2:1}"/>`
 }).join('')
}
export function captainPanel(view,act){
 const root=document.createElement('section')
 root.id='bridge'
 document.querySelector('#sky').after(root)
 root.innerHTML=`<div id="lenses"></div>
 <div id="bearing"></div>
 <button id="binoculars" hidden aria-label="Pick up binoculars" aria-pressed="false"><span>Binoculars · 5×</span></button>
 <button id="lower" hidden>Lower binoculars</button>
 <div id="gauges"></div>`
 const find=q=>root.querySelector(q)
 const bearing=find('#bearing'),pickup=find('#binoculars'),lower=find('#lower')
 function optics(active){
   view.binoculars=active
   root.classList.toggle('magnified',active)
   pickup.setAttribute('aria-pressed',String(active))
   if(active||view.sky||view.station!==1)pickup.hidden=true
   lower.hidden=!active
 }
 pickup.onclick=()=>optics(true)
 lower.onclick=()=>optics(false)
 function place({min,max}){
   const left=Math.max(-1,min.x),right=Math.min(1,max.x)
   const top=Math.min(1,max.y),bottom=Math.max(-1,min.y)
   pickup.hidden=left>=right||bottom>=top
   if(!pickup.hidden)Object.assign(pickup.style,{
     left:(1+left)*50+'%',top:(1-top)*50+'%',
     width:(right-left)*50+'%',height:(top-bottom)*50+'%'
   })
 }
 let cancel=()=>{}
 const render=gauges.map(([label,unit,type,min,max,current,target])=>{
   const full=type==='order',box=document.createElement('div')
   box.innerHTML=`<button class="instrument" title="Order ${label.toLowerCase()}" aria-label="Order ${label.toLowerCase()}">
   <svg viewBox="0 0 160 160"><g stroke="#d4c7ab">${scale(full)}</g>
   <path class="actual" fill="#fff9df" d="M77 25L80 9L83 25L80 31Z"/>
   <path class="goal" fill="#ffb441" d="M73 5H87L80 15Z"/>
   <text y="54">${label}</text><text class="reading" y="90"></text><text class="target" y="117"></text></svg></button>
   <form hidden><label>${label} · ${unit}<input required type="number" min="${min}" max="${max}" step="1"></label>
   <div><button title="Send order">${icon(Check)}</button><button type="button" title="Cancel">${icon(X)}</button></div></form>`
   find('#gauges').append(box)
   const [button,form]=box.children,input=form.querySelector('input')
   const actual=box.querySelector('.actual'),goal=box.querySelector('.goal')
   const reading=box.querySelector('.reading'),mark=box.querySelector('.target')
   for(const text of [reading,mark,box.querySelector('text')])text.setAttribute('x',80)
   let initial
   button.onclick=()=>{
     cancel()
     form.hidden=false;button.hidden=true
     input.value=initial;input.focus();input.select()
     cancel=()=>{form.hidden=true;button.hidden=false;cancel=()=>{}}
   }
   form.lastElementChild.lastElementChild.onclick=()=>cancel()
   input.onkeydown=e=>{if(e.key==='Escape')cancel()}
   form.onsubmit=e=>{e.preventDefault();act(type,input.valueAsNumber);cancel()}
   const angle=n=>full?n:270*Math.max(0,Math.min(1,n/max))-135
   const format=n=>full?degrees(n):Math.round(n)+' '+unit
   return (s,enabled)=>{
     const value=current(s),order=target(s)
     initial=Math.max(min,Math.min(max,Math.round(order??value)))
     if(type==='speed'&&engineBound(s.bindings,-1)||type==='order'&&s.bindings?.rudder||type==='course'&&s.bindings?.elevator){
       enabled=false
       if(!form.hidden)cancel()
     }
     button.disabled=!enabled
     form.querySelector('button').disabled=!enabled
     actual.setAttribute('transform',`rotate(${angle(value)} 80 80)`)
     goal.style.display=order==null?'none':''
     goal.setAttribute('transform',`rotate(${angle(order)} 80 80)`)
     reading.textContent=format(value)
     mark.textContent=order==null?'Manual':'▾ '+format(order)
   }
 })
 return {place,sight(heading){
   const value=degrees(heading)
   if(bearing.textContent!==value)bearing.textContent=value
 },toggle:()=>optics(!view.binoculars),reset(){
   cancel();optics(false)
 },update(s,enabled){
   if(view.station===1)render.forEach(draw=>draw(s,enabled&&!s.paused&&!s.end&&s.mooring===null))
 }}
}
