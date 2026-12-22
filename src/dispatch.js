import {cabAltitude} from './cab.js'
import settlements from './settlements.js'
import {conditions,preset} from './conditions.js'
import {observer,moonAt} from './astronomy.js'

const lakeside='Argegno|Como|Lecco|Bellagio|Dongo|Colico|Varenna|Menaggio|Dervio|Bellano|Lenno|Brienno|Laglio|Cernobbio|Lierna|Mandello del Lario|Gravedona|Moltrasio|Lezzeno'.split('|')
export const ports=settlements.filter(([name])=>lakeside.includes(name))
export const distance=(a,b)=>Math.hypot(a[1]-b[1],a[2]-b[2])/1000
export const nearest=(point,towns=settlements)=>towns.reduce((a,b)=>distance(a,point)<distance(b,point)?a:b)
export const requests=[
 ['Silk samples','A. Moretti','Our buyer sails on Friday. Please keep the swatches flat so she can see the full pattern.'],
 ['Violin strings','Lucia Riva','We broke two strings at rehearsal last night. I hope you can reach us before the next concert.'],
 ['Glass negatives','Studio Bianchi','Carry the plates upright and keep the black wrapping intact. They are the only copies.'],
 ['Regatta pennants','Circolo Vela','Our flags went to the wrong pier. The harbour master will meet you with a blue lantern.'],
 ['Watch springs','Carlo Ferri','I have six watches on the bench waiting for these parts. Your help would be a kindness.'],
 ['Printing proofs','La Provincia','Morning edition held for corrections. Deliver direct to night editor.'],
 ['Garden seeds','Elena Villa','My sister has saved these seeds all summer. Please tuck them somewhere dry.'],
 ['Survey sheets','Ufficio Tecnico','The engineers need the new shoreline survey. Please return the brass tube with the drawings.'],
 ['Theatre costumes','Teatro Sociale','The troupe has gone ahead by steamer. Look for the parcel with red straps.'],
 ['Cast iron pump','Officina Rossi','The new pump is too heavy for the mail line. Our crane crew will meet you at the mooring.','heavy'],
 ['Marble fountain','Villa Olmo','Please land to load the stone basin. A cart will be waiting at the other end.','heavy'],
 ['Loom flywheel','Setificio Conti','The mill is idle until this flywheel arrives. Both landing crews have lifting gear.','heavy']
]
// Older ledgers stored a repeating sequence of nine light parcels.
export const letters=m=>requests[m.cargo??m.id%9]
export const heavy=m=>letters(m)[3]==='heavy'
export const handling=m=>heavy(m)?'Heavy cargo · Land and moor at both towns (15–45 m approach).':'Hover over each town below 80 m above ground. Slow to 7 km/h or less for pickup and delivery.'

export function transfer(m,s,ground){
 const town=m.status==='aboard'?m.to:m.from
 const port=ports.find(p=>p[0]===town)
 const range=distance(port,['',s.east,s.north])
 const height=cabAltitude(s)-ground
 const speed=(s.groundSpeed??Math.abs(s.speed))*3.6
 if(s.end)return 'Flight ended'
 if(range>.5)return town+' · '+range.toFixed(2)+' km away · approach within 500 m'
 if(heavy(m)){
  if(height<15||height>45)return 'Approach at 15–45 m above ground'
  if(speed>=8)return 'Slow below 8 km/h to moor'
 }else{
  if(height<=0||height>=80)return 'Hover below 80 m above ground'
  if(speed>7)return 'Slow to 7 km/h or less over '+town
 }
 if(Math.abs(s.vz)>=.5)return 'Hold altitude · vertical speed below 0.5 m/s'
 return ''
}

export const piles=['I','II','III']
export function mail(offset=0){
 const pick=list=>list[Math.floor(Math.random()*list.length)]
 // Interleave one heavy consignment per four letters.
 return [0,1,2,9,3,4,10,5,6,7,8,11].map((cargo,i)=>{
  const from=pick(ports),to=pick(ports.filter(p=>p!==from))
  return {id:i+offset,cargo,from:from[0],to:to[0],
   kind:['typed','script','wire'][(i+Math.floor(offset/requests.length))%3],place:!offset&&i<3?'desk':'in',status:'new',
   x:[4,36,68][i%3],y:[10,28,13][i%3]}
 })
}
export function week(now){
 const first=Date.parse(conditions(now).date+'T00:00Z')
 return Array.from({length:7},(_,i)=>{
  const date=new Date(first+i*86400000).toISOString().slice(0,10)
  const at=t=>preset(now,'',t,date)
  const time=t=>conditions(at(t)).clock.slice(0,5)
  return {date,dawn:time('Dawn'),dusk:time('Dusk'),moon:moonAt(observer(at('12:00'))),at}
 })
}
