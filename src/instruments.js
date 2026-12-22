import {cabAltitude} from './cab.js'
import './navigation.css'

const series=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const metal=`<defs>
<linearGradient id="gold"><stop stop-color="#673909"/><stop offset=".23" stop-color="#eac575"/><stop offset=".4" stop-color="#fff1bd"/><stop offset=".66" stop-color="#c28d36"/><stop offset="1" stop-color="#664017"/></linearGradient>
<linearGradient id="steel"><stop stop-color="#333"/><stop offset=".4" stop-color="#fff"/><stop offset="1" stop-color="#686359"/></linearGradient>
<linearGradient id="rubber" x2="0" y2="1"><stop stop-color="#fff1cb"/><stop offset=".7" stop-color="#dec8a0"/><stop offset=".75" stop-color="#ae8a65"/><stop offset="1" stop-color="#82674a"/></linearGradient></defs>`
const icons={
 Pan:`<g transform="rotate(180 40 40)"><path d="M27 68Q21 63 10 40Q8 31 16 34L25 44L19 16Q19 9 26 12L34 36L31 8Q34 1 39 7L43 34L46 10Q50 4 54 11L53 35L60 19Q66 15 68 22L62 52Q61 62 54 68Z" stroke="#452a13" stroke-width="2" fill="url(#rubber)"/><path d="M25 64H56V76H25Z" fill="url(#gold)" stroke="#412916"/><path d="M26 45Q38 46 39 57M33 41L51 38" fill="none" stroke="#99744c" stroke-width="2"/></g>`,
 Pencil:`<g transform="rotate(42 40 40)"><path fill="#ecd2a0" d="M34 60l6 19 6-19"/><path fill="#27201a" d="M38 72l2 7 2-7"/><path fill="#d0871f" d="M34 12h12v50H34z"/><path fill="#ffcf58" d="M35 12h4v51h-4z"/><path fill="#863d0d" d="M43 12h3v51h-3z"/><rect x="34" y="1" width="12" height="11" rx="3" fill="#cc7966"/><path fill="url(#gold)" d="M33 8h14v9H33z"/></g>`,
 Timestamp:`<rect x="33" y="2" width="14" height="12" rx="3" fill="url(#gold)"/>
 <circle cx="40" cy="44" r="34" fill="url(#gold)"/><circle cx="40" cy="44" r="28" fill="#ffefcc" stroke="#513819"/>
 ${series(12,i=>`<path transform="rotate(${i*30} 40 44)" d="M40 18v5" stroke="#392c21" stroke-width="3"/>`)}
 <path d="M29 33L40 44L56 28" fill="none" stroke="#302218" stroke-width="5" stroke-linecap="round"/>
 <path d="M36 38L52 64" stroke="#a52c1a" stroke-width="2"/>`,
 Eraser:`<g transform="rotate(-35 40 40)"><rect x="12" y="26" width="56" height="28" rx="6" fill="url(#rubber)"/><path fill="#b44c38" d="M17 26h16v28H17q-5 0-5-6V32q0-6 5-6"/><path fill="#fca385" d="M17 27h16v3H14"/><path fill="#713028" d="M12 46h21v8H17q-5 0-5-8"/></g>`,
 Dividers:`<path d="M37 4h6v16h-6z" fill="url(#gold)"/>`+[-1,1].map(s=>`<g transform="rotate(${s*21} 40 17)"><path d="M36 17h8l-2 42-2 21-3-21z" fill="url(#steel)"/><path d="M35 17h10l-2 36h-6z" fill="url(#gold)"/></g>`).join('')+`<circle cx="40" cy="17" r="9" fill="url(#gold)" stroke="#503114"/><circle cx="40" cy="17" r="4" fill="#513719"/><path d="M37 19l6-4" stroke="tan"/>`,
 Bearing:`<g transform="rotate(-42 40 40)"><rect x="2" y="28" width="76" height="24" rx="2" fill="url(#gold)" stroke="#683c15"/>
 ${series(19,i=>`<path d="M${4+i*4} 29v${i%3?5:10}" stroke="#402510" stroke-width="1.5"/>`)}
 <path d="M9 45H70m-6-4 6 4-6 4" stroke="#7b2919" stroke-width="2" fill="none"/></g>`,
 Angle:`<g transform="rotate(-27 40 40)"><path d="M4 58a36 36 0 1 1 72 0v5H4ZM15 52h50a25 25 0 0 0-50 0" fill="url(#gold)" fill-rule="evenodd"/>${series(19,i=>`<path transform="rotate(${i*10-90} 40 58)" d="M40 23v${i%3?4:8}" stroke="#312516"/>`)}<path d="M8 58H72" stroke="#563613"/></g>`
}
const glasses=`<svg viewBox="0 0 80 80"><path d="M20 34H60" stroke="url(#gold)" stroke-width="14"/>${[-1,1].map(s=>`<g transform="translate(${40+15*s} 18) rotate(${-10*s})"><rect x="-10" y="-8" width="20" height="20" rx="4" fill="url(#gold)"/><path fill="#24201b" stroke="#cbae70" d="M-11 5h22l6 38h-34Z"/><ellipse cy="42" rx="17" ry="10" fill="#173339" stroke="url(#gold)" stroke-width="5"/><ellipse cx="-4" cy="40" rx="7" ry="3" fill="#96bbbe"/></g>`).join('')}</svg>`

function gauge(name,unit,max){
 return `<svg class="gauge" viewBox="-60 -60 120 120" aria-label="${name}">
 ${series(51,i=>`<g transform="rotate(${i*5.4-135})"><path d="M0 -54v${i%5?4:8}" stroke="currentColor"/>${i%10?'':`<text y="-34" transform="rotate(${135-i*5.4} 0 -38)">${max*i/50}</text>`}</g>`)}
 <text y="-15">${unit}</text><text y="42">${name}</text>
 <rect x="-22" y="15" width="44" height="16" fill="#221c15" stroke="#9c824f"/><text y="27" class="value" fill="#fff2ce"></text>
 <path class="needle" d="M-2 10L0 -50L2 10Z" fill="#a52c1a"/><circle r="4" fill="url(#gold)" stroke="#5d401f"/></svg>`
}
const flightClock=`<svg class="gauge flight-clock" viewBox="-60 -60 120 120" aria-label="Lake Como local time">
 ${series(60,i=>`<path transform="rotate(${i*6})" d="M0 -55v${i%5?4:8}" stroke="currentColor" stroke-width="${i%5?1:2.5}"/>`)}
 ${series(12,i=>`<text transform="rotate(${i*30}) translate(0 -38) rotate(${-i*30})" y="5" font-size="15">${i||12}</text>`)}
 <g stroke="currentColor" stroke-linecap="round">
  <path class="hours" d="M0 5V-25" stroke-width="5"/>
  <path class="minutes" d="M0 7V-40" stroke-width="3"/>
  <path class="seconds" d="M0 11V-51" stroke="#b32b18" stroke-width="1.8"/>
 </g>
 <circle r="4" fill="url(#gold)" stroke="#5d401f"/></svg>`

export const station=`<aside class="rack"><svg width="0" height="0">${metal}</svg>
 ${Object.entries(icons).map(([name,icon])=>`<button data-tool="${name==='Pan'?'':name}" aria-pressed="false" title="${name==='Pan'?'Pan · Space-drag · Scroll to zoom':name+' · select again to pan'}"><svg viewBox="0 0 80 80">${icon}</svg>${name}</button>`).join('')}
 <button class="azimuth" title="Drag to set bearing or use arrow keys" aria-label="Set bearing"><svg viewBox="-50 -50 100 100">
 ${series(36,i=>`<path transform="rotate(${i*10})" d="M0 -47v${i%3?4:8}" stroke="#382910" stroke-width="2"/>`)}
 <path class="pointer" fill="#a02e20" d="M0 -42L7 8H-7Z"/><path fill="#35291a" d="M0 36L7 0H-7Z"/></svg><output></output></button>
 </aside>
 <div class="instruments">${gauge('AIRSPEED','km/h',150)}${gauge('ALTITUDE','m',3000)}${flightClock}</div>
 <button class="port" data-side="-1" title="Port sighting compass">${glasses}Port</button>
 <button class="starboard" data-side="1" title="Starboard sighting compass">${glasses}Starboard</button>`

export function instruments(element,view,choose,show){
 const dial=element.querySelector('.azimuth')
 const gauges=element.querySelectorAll('.gauge:not(.flight-clock)')
 const hours=element.querySelector('.flight-clock .hours')
 const minutes=element.querySelector('.flight-clock .minutes')
 const seconds=element.querySelector('.flight-clock .seconds')
 let angle=0
 function set(value){
  angle=(Math.round(value)+360)%360
  dial.querySelector('svg').style.transform='rotate('+angle+'deg)'
  dial.querySelector('output').textContent=String(angle).padStart(3,'0')+'°'
  choose('Angle')
 }
 set(0)
 choose('')
 function spin(e){
  const r=dial.querySelector('svg').getBoundingClientRect()
  const x=e.clientX-r.x-r.width/2,y=e.clientY-r.y-r.height/2
  if(Math.hypot(x,y)>4)set(Math.atan2(x,-y)*180/Math.PI)
 }
 dial.onpointerdown=e=>{dial.setPointerCapture(e.pointerId);spin(e)}
 dial.onpointermove=e=>{if(dial.hasPointerCapture(e.pointerId))spin(e)}
 dial.onkeydown=e=>{
  if(e.key.startsWith('Arrow'))set(angle+(['ArrowLeft','ArrowDown'].includes(e.key)?-1:1))
 }
 dial.onwheel=e=>{e.preventDefault();set(angle-Math.sign(e.deltaY))}
 const scope=document.createElement('section')
 scope.id='sighting'
 scope.hidden=true
 scope.innerHTML=`<button class="return">‹ Chart table</button><div class="reticle"></div>
 <div class="binnacle"><div class="strip"><div>${series(721,i=>`<i>${i%10?'':(i+180)%360}</i>`)}</div></div><div class="angles">Bearing <strong></strong> Elevation <output></output></div><span></span></div>`
 document.body.append(scope)
 const strip=scope.querySelector('.strip div')
 const elevation=scope.querySelector("output")
 const caption=scope.querySelector('span')
 let drag,reading,locked
 function enter(side){
  drag=null
  locked=false
  view.side=side
  view.yaw=side*36
  view.pitch=0
  view.zoom=1
  scope.hidden=!side
  show(!side&&view.station===5)
  document.body.classList.toggle('sighting',!!side)
 }
 element.querySelectorAll('[data-side]').forEach(b=>b.onclick=()=>enter(+b.dataset.side))
 scope.querySelector('button').onclick=()=>enter(0)
 scope.onpointerdown=e=>{
  if(e.target!==scope||e.button!==0)return
  scope.setPointerCapture(e.pointerId)
  drag={x:e.clientX,y:e.clientY,yaw:view.yaw,pitch:view.pitch,id:e.pointerId}
 }
 scope.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const dx=drag.x-e.clientX,dy=e.clientY-drag.y
  if(!drag.moved&&Math.hypot(dx,dy)<4)return
  drag.moved=true
  view.yaw=view.side*Math.max(0,Math.min(210,view.side*(drag.yaw+dx*.18/view.zoom)))
  view.pitch=Math.max(-78,Math.min(65,drag.pitch+dy*.16/view.zoom))
 }
 scope.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  if(!drag.moved&&reading!=null){set(reading);locked=true}
  drag=null
 }
 scope.onpointercancel=()=>{drag=null}
 scope.onwheel=e=>view.zoom=Math.min(3,Math.max(1,view.zoom*Math.exp(-e.deltaY*.001)))
 return {
  get angle(){return angle},
  leave(){if(view.side)enter(0)},
  sight(heading){
   reading=(heading+view.yaw+360)%360
   strip.style.transform='translateX('+(-8*(180+reading))+'px)'
   scope.querySelector('strong').textContent=String(Math.round(reading)%360).padStart(3,'0')+'°'
   elevation.textContent=(view.pitch>0?"+":"")+view.pitch.toFixed(1)+"°"
   caption.textContent=(view.side<0?'Port':'Starboard')+' · '+(locked?'Dial set to '+angle+'°':'Drag to aim · Click to set dial')
  },
  update(state,localHour){
   const t=Math.round(localHour*3600)
   hours.setAttribute('transform',`rotate(${t%43200/120})`)
   minutes.setAttribute('transform',`rotate(${t%3600/10})`)
   seconds.setAttribute('transform',`rotate(${t%60*6})`)
   gauges.forEach((g,i)=>{
    const v=Math.round(i?cabAltitude(state):state.speed*3.6)
    g.querySelector('.value').textContent=v
    g.querySelector('.needle').setAttribute('transform','rotate('+(270*Math.min(1,Math.max(0,v/(i?3000:150)))-135)+')')
   })
  }
 }
}
