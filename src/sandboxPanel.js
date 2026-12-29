import {milanStarts} from './milan.js'
import {cabAltitude} from './cab.js'
import {landmarks,home,region} from './terrain.js'
import {conditions,periods,preset,seasonForDate,seasons} from './conditions.js'
import {presets,scenario} from './weather.js'
import {minimumAltitude,validPreset} from './sandbox.js'

const storageKey='lario.sandbox.v1'
const places=[{name:'Argegno · over water',east:home[0],north:home[1]},
 ...milanStarts, ...landmarks.slice().sort((a,b)=>a.name.localeCompare(b.name))]
const fields=[
 ['east','East · m',region.west,region.east],['north','North · m',region.south,region.north],
 ['alt','Altitude · m',20,3000],['heading','Heading · °',0,359],['speed','Speed · km/h',0,120]
]

export function sandboxPanel(state,modal,launch,briefing,editWeather,{silver,setSilver}){
 const air=conditions(state.worldTime)
 modal('Sandbox',`
 <div class="row"><select id="library" aria-label="Sandbox presets">
 <option value="">Free flight</option>
 <optgroup label="Built-in · with objectives">
 <option value="1">Morning Dispatch</option><option value="2">The Windward Shore</option><option value="3">Race the Train</option>
<option value="4">Through the Pass</option>
 </optgroup><optgroup id="savedFlights" label="My presets"></optgroup></select>
 <button id="removeFlight" hidden>Delete</button></div>
 <form id="setup">
 <fieldset class="flightClock">
 <legend>Season &amp; time</legend>
 <label>Season<select id="flightSeason"><option value="">Use date</option>${seasons.map((n,i)=>'<option value="'+i+'">'+n+'</option>').join('')}</select></label>
 <label>Time of day<select id="flightTime"><option value="live">Live</option><option value="">Custom</option>${periods.map(t=>'<option>'+t+'</option>').join('')}</select></label>
 <label>Local date<input id="flightDate" required type="date" min="1901-01-01" max="2198-12-31"></label>
 <label>Local time<input id="wallTime" type="time" required></label>
 </fieldset>
 <fieldset class="flightGrid">
 <legend>Starting position &amp; speed · <a href="./milan.html" target="_blank" rel="noopener">Milan survey ↗</a></legend>
 <label>Jump to<select id="place"><option value="">Coordinates</option></select></label>
 ${fields.map(([id,title,min,max])=>`<label>${title}<input name="${id}" type="number" required min="${min}" max="${max}"></label>`).join('')}
 <p id="clearance"></p>
 </fieldset>
 <div class="flightWeather">
 <label for="skyPreset">Weather preset</label>
 <div class="row"><select id="skyPreset"><option value="">Current</option></select>
 <button type="button" id="designSky">Edit live weather</button></div>
 </div>
 <fieldset class="flightShip">
 <legend>Airship</legend>
 <label><input id="silverHull" type="checkbox"${silver?' checked':''}> Silver-doped hull</label>
 <p>Changes at once, in this browser only.</p>
 </fieldset>
 <div class="row"><input id="flightName" placeholder="Preset name" aria-label="Preset name" maxlength="48"><button id="storeFlight" type="button">Save</button></div>
 <p role="status" id="savedStatus"></p>
 <div class="row"><p>Jump starts a fresh flight for everyone without objectives.</p><button class="gold">Jump & fly</button></div>
 </form>`)
 const get=id=>document.getElementById(id)
 const form=get('setup'),library=get('library'),place=get('place'),sky=get('skyPreset')
 const date=get('flightDate'),time=get('flightTime'),name=get('flightName'),status=get('savedStatus')
 const wall=get('wallTime'),season=get('flightSeason')
 const locations=state.waypoint?[{name:'Chart waypoint',east:Math.round(state.waypoint[0]),north:Math.round(state.waypoint[1])},...places]:places
 const input=k=>form.elements.namedItem(k)
 let saved=new Map(),weather=state.weather,clock=state.worldTime
 try{
   saved=new Map(JSON.parse(localStorage.getItem(storageKey)||'[]').filter(([n,p])=>typeof n==='string'&&validPreset(p)))
 }catch{status.textContent='Could not read saved presets.'}
 function refresh(){
   get('savedFlights').replaceChildren(...Array.from(saved.keys(),n=>new Option(n,'@'+n)))
 }
 refresh()
 locations.forEach(({name},i)=>place.add(new Option(name,i)))
 for(const [id,[title]] of Object.entries(presets))sky.add(new Option(title,id))
 function read(){
   return Object.fromEntries(fields.map(([k])=>[k,input(k).valueAsNumber]))
 }
 function clearance(raise=false){
   const start=read()
   if(!['east','north','heading'].every(k=>input(k).validity.valid))return
   const min=minimumAltitude(start)
   input('alt').min=min
   if(raise&&start.alt<min)input('alt').value=Math.min(3000,min+150)
   get('clearance').textContent='Lake level is zero · Minimum altitude '+min+' m'
 }
 function showDateSeason(){
   season.value=''
   season.options[0].textContent=date.value?seasons[seasonForDate(date.value)]+' · Auto':'Use date'
 }
 function fill(p){
   for(const [k] of fields)input(k).value=Math.round(p.start[k])
   place.selectedIndex=1+locations.findIndex(l=>l.east===p.start.east&&l.north===p.start.north)
   clock=p.clock??state.worldTime
   date.value=conditions(clock).date
   showDateSeason()
   wall.value=conditions(clock).clock.slice(0,5)
   time.value=p.clock===null?'live':''
   weather=p.weather
   sky.value=''
   sky.options[0].textContent=library.value?'Saved weather':'Current'
   clearance(true)
 }
 const current={start:{east:state.east,north:state.north,alt:cabAltitude(state),heading:state.heading%360,speed:Math.max(0,state.speedTarget??state.speed*3.6)},clock:state.worldStart===null?null:state.worldTime,weather:state.weather}
 current.start.heading=Math.round(current.start.heading)%360
 fill(current)
 place.onchange=()=>{
   if(place.value==='')return
   const p=locations[place.value]
   input('east').value=p.east
   input('north').value=p.north
   if(p.heading!=null){
     input('heading').value=p.heading
     input('alt').value=p.alt
   }
   clearance(true)
 }
 form.oninput=e=>{
   if(['east','north'].includes(e.target.name))place.value=''
   if(e.target===date)showDateSeason()
   if(e.target===wall||e.target===date&&time.value==='live')time.value=''
   status.textContent=''
   clearance()
 }
 function previewTime(){
   if(time.value==='live'){
     date.value=air.date
     showDateSeason()
     wall.value=air.clock.slice(0,5)
   }else if(time.value&&date.validity.valid){
     wall.value=conditions(preset(clock,'',time.value,date.value)).clock.slice(0,5)
   }
 }
 time.onchange=date.onchange=previewTime
 season.onchange=()=>{
   if(!season.value)return showDateSeason()
   season.options[0].textContent='Use date'
   if(time.value==='live')time.value=''
   date.value=conditions(preset(clock,season.value,'')).date
   previewTime()
 }
 library.onchange=()=>{
   if(Number(library.value))return briefing(+library.value)
   name.value=library.value.slice(1)
   get('removeFlight').hidden=!library.value
   status.textContent=''
   fill(saved.get(name.value)??current)
 }
 function config(){
   return {start:read(),clock:time.value==='live'?null:preset(clock,'',time.value||wall.value,date.value),
     weather:sky.value?scenario(sky.value):weather}
 }
 function persist(next,key){
   try{localStorage.setItem(storageKey,JSON.stringify([...next]))}
   catch{status.textContent='Browser storage unavailable.';return}
   saved=next
   refresh()
   library.value=key
   library.onchange()
   status.textContent=key?'Preset saved in this browser.':'Preset deleted.'
 }
 get('storeFlight').onclick=()=>{
   if(!form.reportValidity())return
   const key=name.value.trim()
   if(!key){status.textContent='Enter a preset name.';name.focus();return}
   if(saved.has(key)&&!confirm('Replace “'+key+'”?'))return
   persist(new Map(saved).set(key,config()),'@'+key)
 }
 get('removeFlight').onclick=()=>{
   const key=library.value.slice(1)
   if(!confirm('Delete “'+key+'”?'))return
   const next=new Map(saved)
   next.delete(key)
   persist(next,'')
 }
 get('designSky').onclick=editWeather
 get('silverHull').onchange=e=>setSilver(e.target.checked)
 form.onsubmit=e=>{
   e.preventDefault()
   const p=config()
   if(validPreset(p))launch(p)
   else status.textContent='Check your position, altitude and conditions.'
 }
}
