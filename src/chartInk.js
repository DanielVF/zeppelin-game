import {clamp} from './math.js'

// Pencil work on the shared chart, kept as plain numbers in chart units so it
// can pass between crew members safely and be drawn on paper or on the wall.
const limit=5000,maxMarks=200,maxSize=100000
const round=x=>Math.round(x*100)/100
const near=x=>Number.isFinite(x)&&Math.abs(x)<=limit
const fields={dividers:['a','b','x','y','z'],bearing:['a','b','x','y','z'],angle:['a','b','x','y'],time:['a','b','z']}
export const pencilPoints=400

export function restoreMark(m){
 if(!m||!Number.isSafeInteger(m.id))return
 const {id,kind}=m
 if(kind==='pencil'){
   const {points}=m
   if(!Array.isArray(points)||points.length<4||points.length%2||points.length>2*pencilPoints||!points.every(near))return
   return {id,kind,points:points.map(round)}
 }
 if(!Object.hasOwn(fields,kind)||!fields[kind].every(k=>near(m[k])))return
 const mark={id,kind}
 for(const k of fields[kind])mark[k]=k==='z'?clamp(m.z,.35,4):round(m[k])
 if(kind==='time'){
   if(!/^\d\dh\d\d$/.test(m.text))return
   mark.text=m.text
 }
 return mark
}

// Pan, zoom and the width of paper in the navigator's window.
export function restoreView(v){
 if(!Array.isArray(v)||v.length!==4||!v.every(near))return
 const [x,y,zoom,width]=v
 return [round(x),round(y),clamp(zoom,.35,4),clamp(round(width),100,2000)]
}

// The host's copy of the chart. `marks` is replaced whenever it changes.
export function chartTable(){
 let marks=[],view=null
 return {
   get marks(){return marks},
   get view(){return view},
   turn(){view=null},
   command(c){
     if(c.type==='chartView')view=restoreView(c.view)??view
     else if(c.type==='erase')marks=marks.filter(m=>m.id!==c.id)
     else if(c.type==='ink'){
       const mark=restoreMark(c.mark)
       if(!mark||marks.some(m=>m.id===mark.id))return
       marks=[...marks,mark].slice(-maxMarks)
       while(JSON.stringify(marks).length>maxSize)marks=marks.slice(1)
     }
   }
 }
}

const lettering='fill="#202638" stroke="#fff1d0" stroke-width="2.5" paint-order="stroke" font-family="Barlow Condensed, sans-serif"'
const bearing=value=>String(Math.round(value)%360).padStart(3,'0')+'°'

// SVG for one mark. `scale` is chart units per metre.
export function inkMarkup(m,scale,drawing=false){
 const {a,b,x,y,z}=m
 if(m.kind==='pencil'){
   const pairs=[]
   for(let i=0;i<m.points.length;i+=2)pairs.push(m.points[i]+' '+m.points[i+1])
   return `<path d="M${pairs.join('L')}"/>`
 }
 if(m.kind==='angle')return `<path d="M${a} ${b}L${x} ${y}"/>`
 if(m.kind==='time')return `<g transform="translate(${a} ${b}) scale(${1/z})">
   <circle r="1.6" fill="#283247" pointer-events="all"/><text x="5" y="-6" font-size="10" ${lettering}>${m.text}</text></g>`
 const dx=x-a,dy=y-b
 if(m.kind==='dividers'){
   const radius=Math.hypot(dx,dy),metres=radius/scale
   const distance=metres<1000?Math.round(metres)+' m':(metres/1000).toFixed(2)+' km'
   return `<circle cx="${a}" cy="${b}" r="${radius}"/>
     <circle cx="${a}" cy="${b}" r="${1/z}" fill="currentColor"/>
     ${drawing?`<path d="M${a} ${b}L${x} ${y}" stroke-dasharray="3 2"/>`:''}
     <text x="${x+4/z}" y="${y-4/z}" font-size="${9/z}" ${lettering}>${distance}</text>`
 }
 // Chart north is up. Keep the lettering upright even on westbound lines.
 const degrees=(Math.atan2(dx,-dy)*180/Math.PI+360)%360,length=Math.hypot(dx,dy)*z
 return `<path d="M${a} ${b}L${x} ${y}"/>
   <g transform="translate(${a} ${b}) rotate(${degrees-90}) scale(${1/z})">
     <circle r="1.7" fill="#283247"/>
     <path d="M${length} 0l-6 -3v6Z" fill="#283247"/>
     <text transform="translate(${length/2} 0) rotate(${dx<0?180:0})" y="${length<36?-5:3.3}"
       text-anchor="middle" font-size="10" ${lettering}>${bearing(degrees)}</text>
   </g>`
}
