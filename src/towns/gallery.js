import {createThumbnailRenderer} from './thumbnail.js'

const get=selector=>document.querySelector(selector)
const search=get('input'),[town,type]=document.querySelectorAll('select')
const grid=get('section'),status=get('output'),dialog=get('dialog')
const preview=get('dialog canvas'),rotate=get('dialog input')
const worker=new Worker(new URL('./catalog.worker.js',import.meta.url),{type:'module'})
const pageSize=30
const normalize=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}|['’]/gu,'')
let entries,render
const visible=new IntersectionObserver(changes=>{
  for(const {target,isIntersecting} of changes){
    if(!isIntersecting||!target.isConnected)continue
    visible.unobserve(target)
    render(target.entry,target)
  }
},{rootMargin:'160px'})
worker.onerror=()=>status.textContent='Unable to load the town models. Reload to try again.'
worker.onmessage=({data})=>{
  try{render=createThumbnailRenderer()}
  catch{status.textContent='WebGL 2 is required to display the models.';return}
  entries=data
  for(const name of [...new Set(entries.map(e=>e.town))].sort((a,b)=>a.localeCompare(b,'it')))
    town.add(new Option(name,name))
  for(const entry of entries)
    entry.key=normalize([entry.name,entry.town,entry.type,entry.source,entry.keywords].join(' '))
  const params=new URLSearchParams(location.search)
  search.value=params.get('q')??search.value
  for(const [key,select] of [['town',town],['type',type]]){
    if([...select.options].some(o=>o.value===params.get(key)))select.value=params.get(key)
  }
  show(Number(params.get('page'))||1)
}

function show(page=1){
  if(!entries)return
  visible.disconnect()
  const terms=normalize(search.value.trim()).split(/\s+/)
  const matches=entries.filter(e=>(!town.value||town.value===e.town)&&(!type.value||type.value===e.type)
    &&terms.every(term=>e.key.includes(term)))
  const pages=Math.ceil(matches.length/pageSize)
  page=Math.max(1,Math.min(pages,Math.floor(page)))
  const params=new URLSearchParams()
  if(search.value)params.set('q',search.value)
  if(town.value)params.set('town',town.value)
  if(type.value)params.set('type',type.value)
  if(page>1)params.set('page',page)
  history.replaceState(null,'',location.pathname+(params.size?'?'+params:''))
  status.textContent=matches.length?matches.length.toLocaleString()+' '+(matches.length===1?'result':'results'):'No matches. Try another name or reset the filters.'
  for(const bar of document.querySelectorAll('.pages')){
    bar.replaceChildren()
    if(pages<2)continue
    function step(delta,label){
      const button=document.createElement('button')
      button.textContent=delta<0?'←':'→'
      button.setAttribute('aria-label',label)
      button.disabled=page+delta<1||page+delta>pages
      button.onclick=()=>{show(page+delta);window.scrollTo(0,0)}
      return button
    }
    bar.append(step(-1,'Previous page'),page+' / '+pages,step(1,'Next page'))
  }
  grid.replaceChildren()
  for(const entry of matches.slice((page-1)*pageSize,page*pageSize)){
    const card=get('template').content.firstElementChild.cloneNode(true)
    card.querySelector('b').textContent=entry.name
    card.querySelector('small').textContent=entry.town+' · '+entry.type
    card.onclick=()=>inspect(entry)
    grid.append(card)
    const canvas=card.querySelector('canvas')
    canvas.entry=entry
    visible.observe(canvas)
  }

}

function inspect(entry){
  get('#title').textContent=entry.name
  get('code').textContent=entry.source
  get('#survey').href='/towns.html?town='+encodeURIComponent(entry.town)
  rotate.value=0
  rotate.oninput=()=>render(entry,preview,Number(rotate.value)*Math.PI/180)
  const dimensions=render(entry,preview)
  get('dialog p').textContent=entry.town+' · Width × height × depth · '+dimensions
  const save=get('#save')
  save.download=entry.town+' - '+entry.name+'.png'
  save.onclick=()=>save.href=preview.toDataURL()
  dialog.showModal()
}
get('.close').onclick=()=>dialog.close()
get('form').onsubmit=e=>e.preventDefault()
get('form').oninput=()=>show()
get('form').onreset=()=>queueMicrotask(()=>show())
