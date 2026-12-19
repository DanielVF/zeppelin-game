import './campaign.css'
import {createElement,Map,Mail,CalendarDays,ArrowLeft,Sunrise,Sunset} from 'lucide'
import {conditions} from './conditions.js'
import {terrainHeight} from './terrain.js'
import {letters,heavy,handling,transfer,mail,piles,nearest,week} from './dispatch.js'


const icon=shape=>createElement(shape,{class:'lucide'}).outerHTML
const ship=document.querySelector('.brand svg').outerHTML
const ornament=`<div class="emboss">${ship}</div><i class="corner"></i><i class="corner"></i><i class="corner"></i><i class="corner"></i>`
const key='zeppelin.post.v1'
const route=m=>m.from+' → '+m.to
const button=(action,text,cls='',extra='')=>`<button class="${cls}" data-do="${action}" ${extra}>${text}</button>`
const dateLabel=date=>new Date(date+'T12:00Z').toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'})
const hour=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')
const minute=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5))
const events=['08:00 · Como silk market','14:00 · Bellagio regatta','11:00 · Lecco fair','17:00 · Varenna concert','09:00 · Dongo mail boat','15:00 · Colico parade','20:00 · Lenno lanterns']
const forecasts=['Mist until 08:30','Fresh lake breeze','Light rain at noon','Calm, high cloud','Low cloud north','Clear after dawn','Gusts at dusk']
const statuses={new:'Unfiled',kept:'Kept',promised:'Promised',aboard:'On board',done:'Delivered',declined:'Declined'}
function load(){
 try{return JSON.parse(localStorage.getItem(key))||{items:mail(),pile:'I'}}catch{return {items:mail(),pile:'I'}}
}
function envelope(m,loose=false,depth=0){
 const [cargo,sender]=letters(m)
 return button('read',`<i class="postage">✦<br>ITALIA</i><i class="cancel">COMO</i>
 <small>${m.kind==='wire'?'ϟ Telegramma':sender}</small>
 <b>${cargo}</b><span>${route(m)}</span>${m.status==='new'?'':`<em>${statuses[m.status]}</em>`}`,
 'envelope '+m.kind+(depth?' clipped':''),`${depth?'inert':''} data-id="${m.id}" data-drag="letter" style="--fan:${-depth*4}px;--angle:${[-5,4,-3,6][m.id%4]}deg;${loose?'left:'+m.x+'%;top:'+m.y+'%':''}"`)
}
function slip(m){
 const [cargo,sender,body]=letters(m)
 return `<small>№ ${100+m.id} &nbsp; · &nbsp; ${statuses[m.status]}</small>
 <h1>${m.kind==='wire'?'ϟ Telegramma':cargo}</h1>
 <div class="message ${m.kind}">${m.kind==='wire'?cargo+' • '+body:'Dear Captain,<br>'+body}<br>— ${sender}</div>
 <div class="itinerary"><div><small>Pick up</small><b>${m.from}</b></div>
 <div><small>Drop off</small><b>${m.to}</b></div></div><p><strong>${handling(m)}</strong></p>`
}
const planLabel=m=>m.plan?dateLabel(m.plan.date)+' · '+hour(m.plan.minutes):''
function folded(m){
 const title=letters(m)[0]+' · '+route(m)+' · '+planLabel(m)+' · Pile '+m.place
 return button('read',m.place,'folded '+m.kind,`data-drag="letter" data-id="${m.id}" aria-label="${title}" title="${title}"`)
}
function pins(items,date){
 const notes=items.filter(m=>m.plan?.date===date&&m.status==='promised').sort((a,b)=>a.plan.minutes-b.plan.minutes)
 // Fan nearby notes so each has an exposed edge, including near midnight.
 let last=-1
 return notes.map((m,i)=>{
  const spacing=Math.min(6,92/notes.length)
  last=Math.min(96-(notes.length-i-1)*spacing,Math.max(4,m.plan.minutes/14.4,last+spacing))
  return `<div class="pin" style="left:${last}%">${folded(m)}</div>`
 }).join('')
}
function timetable(days,day,minutes,pile,guest,items){
 return `<div class="folio planner"><div class="planHead"><h1>Flight almanac</h1>
 <span>Local time · Sample events & weather</span>
 <div data-drag="ship" title="Drag onto the time scale">${ship}</div></div>
 <div class="almanac"><small>Date</small><small>${icon(Sunrise)} Dawn &nbsp; ${icon(Sunset)} Dusk</small><small>Moon</small>
 <div class="ticks">${['00','06','12','18','24'].map(t=>'<span>'+t+'</span>').join('')}</div><small>Town diary</small><small>Weather</small>
 ${days.map(({date,dawn,dusk,moon},i)=>`
 <b>${dateLabel(date)}</b><span>${dawn} &nbsp; / &nbsp; ${dusk}</span><span title="${moon.phase}">${moon.phase} · ${Math.round(moon.fraction*100)}%</span>
 <div data-day="${i}" style="--dawn:${minute(dawn)/14.4}%;--dusk:${minute(dusk)/14.4}%">
 <button data-do="time" aria-label="Select time on ${date}"></button>
 ${pins(items,date)}
 ${day===i?`<i data-drag="ship" style="left:${minutes/14.4}%;--offset:${38-76*minutes/1440}px">${ship}</i>`:''}</div>
 <span>${events[i]}</span><span>${forecasts[i]}</span>`).join('')}</div>
 <div class="planFoot">Drag the airship or click a time &nbsp; · &nbsp; Pile ${pile}
 <input aria-label="Departure time" type="time" value="${hour(minutes)}">
 ${button('fly',guest?'Host sets departure':'Resume flight · '+dateLabel(days[day].date)+' '+hour(minutes),'seal',guest?'disabled':'')}</div></div>`
}

export function campaign(chart,state,mode,act,release){
 const root=document.createElement('dialog'),log=document.createElement('aside')
 root.id='bureau';log.id='flightNotes';log.hidden=true
 document.body.append(root,log)
 const data=load(),items=data.items
 const get=id=>items.find(m=>m.id===Number(id))
 const at=place=>items.filter(m=>m.place===place)
 const active=m=>['promised','aboard'].includes(m.status)
 const tab=document.querySelector('#logbook')
 let page,opened,point,now,days,day,minutes,pausedHere,drag
 const automatic=m=>m.trip||m.status==='aboard'
 function save(){
  try{localStorage.setItem(key,JSON.stringify(data))}catch{}
  tab.hidden=!items.some(active)
  tab.textContent='Notes · '+items.filter(m=>m.status==='aboard').length
  if(tab.hidden)log.hidden=true
  if(!log.hidden)log.innerHTML=button('hide','×','hide')+`<small>Captain’s notes · ${items.filter(m=>m.status==='aboard').length} on board</small>
  ${items.filter(active).sort((a,b)=>Number(!!b.trip)-Number(!!a.trip)).map(m=>`
  <details ${m.trip||m.status==='aboard'?'open':''}><summary>${letters(m)[0]} · ${statuses[m.status]}${m.trip?' · This flight':''}<br>${route(m)}</summary>
  <p>${letters(m)[2]}</p>Pick up · ${m.from}<br>Drop off · ${m.to}<p>${handling(m)}</p><output data-id="${m.id}"></output><br>
  ${automatic(m)?(heavy(m)?'Automatic mooring':'Automatic rope transfer'):button('aboard',heavy(m)?'Land & moor to pick up':'Pick up','',`data-id="${m.id}"`)}</details>`).join('')}`
  updateNotes()
 }
 function updateNotes(){
  const s=state()
  if(log.hidden||!s)return
  const ground=terrainHeight(s.east,s.north)
  for(const output of log.querySelectorAll('output')){
   const m=get(output.dataset.id)
   const reason=transfer(m,s,ground)
   const b=output.parentElement.querySelector('button')
   if(b)b.disabled=!!reason
   const message=reason||(heavy(m)?'Ready to moor':'Ready to transfer')
   if(output.textContent!==message)output.textContent=message
  }
 }
 function exchange(m){
  m.status=m.status==='aboard'?'done':'aboard'
  delete m.plan
  if(m.status==='done')m.place='out'
  return (m.status==='done'?'Delivered':'Picked up')+' · '+letters(m)[0]
 }
 let lastTransfer=-Infinity
 root.ropeProgress=t=>Math.max(0,Math.min(1,(t-lastTransfer)/1200,(3000-t+lastTransfer)/1200))
 root.updateTransfers=()=>{
  const s=state()
  if(root.open||!s||tab.hidden)return
  const ground=terrainHeight(s.east,s.north)
  const ready=items.filter(m=>active(m)&&automatic(m)&&!transfer(m,s,ground))
  if(!ready.length)return updateNotes()
  lastTransfer=performance.now()
  root.receipt=ready.map(exchange).join(' · ')
  save()
 }
 tab.onclick=()=>{log.hidden=!log.hidden;save()}
 log.onclick=e=>{
  const b=e.target.closest('button[data-do]')
  if(!b)return
  if(b.dataset.do==='hide')log.hidden=true
  else{
   updateNotes()
   if(b.disabled)return
   const m=get(b.dataset.id)
   if(m.status!=='promised')return
   lastTransfer=performance.now()
   root.receipt=exchange(m)
   save()
  }
 }
 function stack(place){
  const top=at(place).slice(-4)
  return top.map((m,i)=>envelope(m,false,top.length-i-1)).join('')
 }
 function desk(){
  const tray=(place,title)=>`<div class="tray" data-drop="${place}">${stack(place)}
  ${button(place,title+' · '+at(place).length,'plate')}</div>`
  return `<div class="trays">${tray('in','Inbox')}${tray('out','Outbox')}</div>
  <div class="mat">${ornament}<div class="loose" data-drop="desk">${at('desk').map(m=>envelope(m,true)).join('')}</div>
  <div class="stacks">${piles.map(p=>`<div class="stack ${p===data.pile?'chosen':''}" data-drop="${p}">
  ${stack(p)}${button('pile','Pile '+p+' · '+at(p).length,'',`data-pile="${p}"`)}</div>`).join('')}</div></div>
  <div class="postLedger folio"><small>Lake Como &nbsp; · &nbsp; Air post</small><h1>Captain’s ledger</h1>
  ${['desk',...piles].map(place=>`<small>${place==='desk'?'On the desk':'Pile '+place+(place===data.pile?' · next flight':'')}</small>
  ${at(place).map(m=>button('read',`<b>${letters(m)[0]}</b>${route(m)}<i>${statuses[m.status]}${m.plan?' · '+planLabel(m):''}</i>`,'entry',`data-id="${m.id}"`)).join('')||'<p>—</p>'}`).join('')}
  ${button('post','Collect new mail','',at('in').length?'disabled':'')}</div>`
 }
 function detail(m){
  const locked=['done','declined','aboard'].includes(m.status)
  return `<div class="shade"><div class="folio letter" role="dialog" aria-label="Correspondence">${button('close','×','hide')}${slip(m)}
  ${m.plan?`<p>${planLabel(m)} · Pile ${m.place} ${button('unpin','Remove from timeline')}</p>`:''}
  ${locked?'':`<p>${active(m)?'You gave your word. Assign this request to a flight.':'Accept to promise delivery, even if you fly another day.'}</p>
  <div>${active(m)?'':button('decline','Decline')+button('keep','Keep')+button('accept','Accept · Promise','seal')}</div>
  <hr> ${active(m)?'Move to':'Promise & file in'} &nbsp; ${piles.map(p=>button('file','Pile '+p,'',`data-pile="${p}"`)).join('')}`}</div></div>`
 }
 const pages=['Chart','Desk','Timeline']
 root.innerHTML=`<div class="bureauBar"></div><div class="panorama">
  <div class="workspace Chart navigation"></div>
  <div class="workspace Desk"></div>
  <div class="workspace Timeline"></div>
  <div class="edges"></div></div><div class="bureauFoot"></div>`
 const panel=name=>root.querySelector('.'+name)
 function render(){
  const air=conditions(now)
  root.style.setProperty('--nightfall',1-air.daylight)
  panel('bureauBar').innerHTML=`<div>${ship}<b>Air post</b></div>
  ${[['Chart',Map],['Desk',Mail],['Timeline',CalendarDays]].map(([name,shape])=>button(name,icon(shape)+name,page===name?'selected':'')).join('')}
  ${button('exit',icon(ArrowLeft)+' Flight')}`
  const index=pages.indexOf(page)
  for(const [i,name] of pages.entries()){
   const area=panel(name)
   area.inert=i!==index
   area.style.setProperty('--step',i-index)
  }
  panel('Desk').innerHTML=desk()
  panel('Timeline').innerHTML=timetable(days,day,minutes,data.pile,mode()==='guest',items)
  panel('edges').innerHTML=[-1,1].map(dir=>{
   const name=pages[index+dir]
   return name?button(name,`<span>${dir<0?'‹':'›'}<b>${name}</b></span>`,'edge '+(dir<0?'left':'right'),`aria-label="Go to ${name}"`):''
  }).join('')
  panel('bureauFoot').innerHTML=`<b>${nearest(point)[0]} vicinity &nbsp; · &nbsp; ${dateLabel(air.date)} &nbsp; ${air.clock.slice(0,5)}</b>
  ${page==='Desk'?'Drag to a pile or Timeline to promise delivery':page==='Chart'?'Red ring · Zeppelin &nbsp; · &nbsp; Drag with Dividers to measure':'Pile '+data.pile+' · '+at(data.pile).length+' promises'}
  <div>${piles.map(p=>button('pile',p,'',`data-pile="${p}" aria-pressed="${p===data.pile}"`)).join('')}</div>`
  panel('shade')?.remove()
  for(const el of root.children)el.inert=!!opened
  if(opened){
   root.insertAdjacentHTML('beforeend',detail(opened))
   root.querySelector('.hide').focus()
  }
 }
 function findSpace(m){
  const loose=panel('loose').getBoundingClientRect()
  const paper=root.querySelector('.tray [data-id="'+m.id+'"]').getBoundingClientRect()
  const occupied=[...root.querySelectorAll('.loose .envelope')].map(el=>el.getBoundingClientRect())
  // Prefer an empty spot, then the least-covered one on a crowded blotter.
  let best=Infinity
  for(let y=12;y+paper.height<=loose.height;y+=20){
   for(let x=18;x+paper.width<=loose.width;x+=20){
    const left=loose.left+x,top=loose.top+y
    const overlap=occupied.reduce((sum,r)=>sum+
     Math.max(0,Math.min(left+paper.width,r.right)-Math.max(left,r.left))*
     Math.max(0,Math.min(top+paper.height,r.bottom)-Math.max(top,r.top)),0)
    if(overlap<best){
     best=overlap;m.x=x*100/loose.width;m.y=y*100/loose.height
     if(!best)return
    }
   }
  }
 }
 function move(m,place){
  if(piles.includes(place)){m.status='promised';data.pile=place}
  if(place==='desk'&&m.place==='in'&&opened)findSpace(m)
  if(!piles.includes(place))delete m.plan
  if(place==='out')m.status='declined'
  m.place=place
  items.splice(items.indexOf(m),1);items.push(m)
  opened=null;save();render()
 }
 function dropMinutes(el,x){
  const box=el.getBoundingClientRect()
  if(x<box.left||x>box.right)return minutes
  return Math.max(0,Math.min(1425,Math.round((x-box.left)/box.width*96)*15))
 }
 function selectTime(el,x,m){
  day=Number(el.dataset.day)
  minutes=dropMinutes(el,x)
  if(m)return schedule(m)
  render()
 }
 function schedule(m){
  m.plan={date:days[day].date,minutes}
  return move(m,piles.includes(m.place)?m.place:data.pile)
 }
 root.onchange=e=>{if(e.target.type==='time'&&e.target.value){minutes=minute(e.target.value);render()}}
 root.onclick=e=>{
  const b=e.target.closest('button[data-do]')
  if(!b||opened&&!b.closest('.letter'))return
  const {do:action,id,pile}=b.dataset
  switch(action){
   case 'exit':return root.close()
   case 'read':opened=get(id);break
   case 'close':opened=null;break
   case 'in':case 'out':opened=at(action).at(-1);break
   case 'post':items.push(...mail(items.length));break
   case 'pile':data.pile=pile;break
   case 'file':return move(opened,pile)
   case 'keep':opened.status='kept';return move(opened,'desk')
   case 'accept':opened.status='promised';return move(opened,'desk')
   case 'decline':return move(opened,'out')
   case 'unpin':delete opened.plan;opened=null;break
   case 'time':return selectTime(b.parentElement,e.detail?e.clientX:b.getBoundingClientRect().left+b.offsetWidth/2)
   case 'fly':
    if(mode()==='guest')return
    for(const m of items)m.trip=m.place===data.pile||m.status==='aboard'
    act('clock',days[day].at(hour(minutes)))
    if(!pausedHere&&state().paused)act('pause')
    root.close();log.hidden=false;return save()
   default:page=action
  }
  save();render()
 }
 function dropTarget(e){
  const hit=document.elementFromPoint(e.clientX,e.clientY)
  // Outside the hour scale, a day row keeps the selected time.
  if(drag.m&&page==='Timeline'&&hit?.closest('.almanac')){
   return [...root.querySelectorAll('[data-day]')].find(el=>{
    const r=el.getBoundingClientRect()
    return e.clientY>=r.top&&e.clientY<r.bottom
   })
  }
  const target=hit?.closest(drag.m?'[data-drop],[data-day],[data-do=Timeline],[data-do=Desk]':'[data-day]')
  if(!target||drag.m&&active(drag.m)&&['out','in'].includes(target.dataset.drop))return null
  return target
 }
 function endDrag(){
  root.classList.remove('carrying')
  drag?.target?.classList.remove('landing')
  drag?.node.classList.remove('lifting')
  drag?.ghost?.remove()
  drag=null
 }
 root.onpointerdown=e=>{
  const node=e.target.closest('[data-drag]')
  if(!node||e.button!==0||opened||drag)return
  const m=get(node.dataset.id)
  if(m?.place==='out'||m?.status==='aboard')return
  const rect=node.getBoundingClientRect()
  // A rotated sheet's bounding box shares its centre with the unrotated paper.
  drag={node,m,id:e.pointerId,x:e.clientX,y:e.clientY,width:node.offsetWidth,height:node.offsetHeight,
   dx:rect.left+rect.width/2-e.clientX,dy:rect.top+rect.height/2-e.clientY}
  node.setPointerCapture(e.pointerId)
 }
 root.onpointermove=e=>{
  if(drag?.id!==e.pointerId)return
  const {node,x,y,m}=drag
  if(!drag.ghost&&Math.hypot(e.clientX-x,e.clientY-y)<5)return
  if(!drag.ghost){
   // The source panel can slide away and re-render during this gesture.
   root.setPointerCapture(e.pointerId)
   const ghost=drag.ghost=node.cloneNode(true)
   ghost.classList.add('ghost')
   ghost.inert=true
   ghost.style.width=drag.width+'px'
   ghost.style.height=drag.height+'px'
   node.classList.add('lifting')
   root.append(ghost)
   if(m)root.classList.add('carrying')
  }
  const target=dropTarget(e)
  if(drag.target!==target){
   drag.target?.classList.remove('landing')
   drag.target=target
   target?.classList.add('landing')
  }
  const next=target?.dataset.do
  if(next&&next!==page){
   page=next
   drag.crossed=true
   render()
   const sheet=root.querySelector(`.Desk .envelope[data-id="${m.id}"]`)
   if(sheet&&node.classList.contains('folded')){
    drag.ghost.remove()
    drag.ghost=sheet.cloneNode(true)
    drag.ghost.classList.remove('clipped')
    drag.ghost.classList.add('ghost')
    drag.ghost.inert=true
    root.append(drag.ghost)
    drag.width=sheet.offsetWidth;drag.height=sheet.offsetHeight
    drag.dx=0;drag.dy=0
   }
   root.querySelectorAll(`.workspace [data-drag=letter][data-id="${m.id}"]`).forEach(el=>el.classList.add('lifting'))
  }
  const {ghost,dx,dy,width,height}=drag
  const compact=m&&page==='Timeline'
  ghost.classList.toggle('compact',!!compact)
  if(compact&&target?.hasAttribute('data-day')){
   ghost.dataset.time=hour(dropMinutes(target,e.clientX))
  }else delete ghost.dataset.time
  ghost.style.left=(e.clientX+(m&&!compact?dx-width/2:0))+'px'
  ghost.style.top=(e.clientY+(m&&!compact?dy-height/2:0))+'px'
 }
 root.onpointercancel=e=>{if(drag?.id===e.pointerId){endDrag();render()}}
 root.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return
  const {ghost,m,dx,dy,width,height,crossed}=drag
  const target=ghost&&dropTarget(e)
  endDrag()
  if(!ghost)return
  if(target?.hasAttribute('data-day'))return selectTime(target,e.clientX,m)
  if(!m)return render()
  if(target?.dataset.do==='Timeline'){page='Timeline';return schedule(m)}
  if(page==='Timeline'&&(crossed&&e.clientX>=root.clientWidth-panel('edge').offsetWidth))return schedule(m)
  const place=target?.dataset.drop
  if(!place)return render()
  if(place==='desk'){
   const r=target.getBoundingClientRect()
   const position=(centre,size,extent)=>100*Math.max(8,Math.min(extent-size-8,centre-size/2))/extent
   m.x=position(e.clientX+dx-r.left,width,r.width)
   m.y=position(e.clientY+dy-r.top,height,r.height)
  }
  move(m,place)
 }
 root.oncancel=e=>{if(drag){e.preventDefault();endDrag();render()}else if(opened){e.preventDefault();opened=null;render()}}
 root.onclose=()=>{endDrag();chart.mount(null);if(pausedHere&&mode()==='solo')act('pause')}
 document.querySelector('#campaign').onclick=()=>{
  const s=state()
  if(!s)return
  release();log.hidden=true
  pausedHere=mode()==='solo'&&!s.paused
  if(pausedHere)act('pause')
  now=s.worldTime;point=['',s.east,s.north];days=week(now)
  day=0;minutes=minute(conditions(now).clock)
  page='Desk';opened=null;render()
  chart.mount(panel('Chart'))
  chart(s,false)
  root.showModal()
 }
 save()
 return root
}
