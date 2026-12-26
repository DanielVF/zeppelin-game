import * as T from 'three'
import {cabAltitude} from './cab.js'
import {cabin} from './cabinMaterials.js'
import {builder,roundedRect,sheet,vec} from './cabinParts.js'
import {printed} from './cabinShader.js'
import {clickPad} from './cabinBatch.js'

// The two clockwork recorders in the front corners. Barographs of the time
// hung by their corners from springs, clear of the engines' vibration.
const {aluminium,nickel,black,steel,ivory}=cabin
const interval=10,halfHour=1800,kelvin=273.15
const mean=list=>list.reduce((a,b)=>a+b,0)/list.length

// What the pens have written on this flight, in this browser.
export function flightLog(){
 const rows=[]
 let flight
 return {rows,add(s){
   const last=rows.at(-1)
   if(s.flightId!==flight||s.time<last?.time){
     flight=s.flightId
     rows.length=0
   }else if(last&&s.time-last.time<interval)return
   rows.push({time:s.time,height:cabAltitude(s),air:s.temperature-kelvin,gas:mean(s.gasTemp)-kelvin})
   while(s.time-rows[0].time>halfHour+interval)rows.shift()
 }}
}

// Rule the paper to fit the trace, in steps that are easy to read.
export function heightScale(rows){
 const top=Math.max(0,...rows.map(r=>r.height))
 const step=[50,100,200,500,1000].find(n=>n*6>=top*1.04)??2000
 return {low:0,step,count:6}
}
export function warmthScale(rows){
 const all=rows.flatMap(r=>[r.air,r.gas]),low=Math.min(...all),high=Math.max(...all)
 const step=[2,5,10].find(n=>Math.floor((low-1)/n)*n+n*6>=high+1)??20
 return {low:Math.floor((low-1)/step)*step,step,count:6}
}

const kinds=[
 {title:'BAROGRAPH · METRES',scale:heightScale,pens:[['height','#a3281a']],x:-1.98,z:-1.02,turn:.72,
   hint:'Barograph · Altitude over the last half hour'},
 {title:'THERMOGRAPH · °C',scale:warmthScale,pens:[['air','#23418c','AIR'],['gas','#a3281a','GAS']],x:2,z:-1.04,turn:-.75,
   hint:'Thermograph · Air and gas temperature over the last half hour'}
]
const y=.36,width=.2,height=.15,depth=.11,top=.155
export const recorders=kinds.map(({x,z,turn})=>({at:[x,y,z],turn}))

const W=640,H=400,left=74,right=596,head=56,foot=352
const lettering='"Barlow Condensed","Arial Narrow",sans-serif'
// The pen stands still near the right edge while the drum carries the paper
// away from it.
export function drawChart(c,{title,scale,pens},rows){
 c.fillStyle='#efe5c8';c.fillRect(0,0,W,H)
 const now=rows.at(-1)?.time??0,across=t=>right-(now-t)/halfHour*(right-left)
 c.textBaseline='middle';c.lineCap=c.lineJoin='round'
 c.font='600 25px '+lettering;c.textAlign='center'
 for(let t=Math.ceil((now-halfHour)/300)*300;t<=now;t+=300){
   const x=across(t),hour=t%1800===0
   c.fillStyle=hour?'#7d9a86':'#b9c4a9';c.fillRect(x-(hour?1.5:.75),head,hour?3:1.5,foot-head)
   if(t>=0&&x>left+18&&x<right-10){c.fillStyle='#58604f';c.fillText(Math.round(t/60)+'′',x,foot+24)}
 }
 const {low,step,count}=rows.length?scale(rows):{low:0,step:100,count:6}
 const up=v=>foot-(v-low)/(step*count)*(foot-head)
 c.textAlign='right'
 for(let i=0;i<=count;i++){
   const at=foot-i*(foot-head)/count
   c.fillStyle=i%2?'#b9c4a9':'#7d9a86';c.fillRect(left,at-1,right-left,i%2?1.5:2.5)
   if(i%2===0){c.fillStyle='#3b4238';c.font='600 30px '+lettering;c.fillText(low+i*step,left-9,at)}
 }
 c.textAlign='left';c.fillStyle='#3b4238';c.font='600 28px '+lettering;c.fillText(title,left,29)
 c.textAlign='right'
 pens.forEach(([key,ink,name],i)=>{
   if(name){c.fillStyle=ink;c.fillText(name,right-(pens.length-1-i)*62,29)}
   if(!rows.length)return
   c.save();c.beginPath();c.rect(left,head-4,right-left+12,foot-head+8);c.clip()
   c.strokeStyle=c.fillStyle=ink;c.lineWidth=4;c.beginPath()
   for(const r of rows)c.lineTo(across(r.time),up(r[key]))
   c.stroke();c.beginPath();c.arc(right,up(rows.at(-1)[key]),6,0,7);c.fill()
   c.restore()
 })
}

function spring(from,to,r=.0075,turns=9){
 const line=to.clone().sub(from),length=line.length()
 const turn=new T.Quaternion().setFromUnitVectors(vec(0,1,0),line.clone().divideScalar(length))
 const points=Array.from({length:turns*8+1},(_,i)=>{
   const t=i/(turns*8),a=t*turns*Math.PI*2
   return vec(r*Math.cos(a),length*(.12+.76*t),r*Math.sin(a)).applyQuaternion(turn).add(from)
 })
 return new T.TubeGeometry(new T.CatmullRomCurve3([from,...points,to]),turns*10,.0011,3)
}

// Returns the pointer's targets, and an update that writes up the charts.
export function createRecorders(room,log={rows:[]}){
 const updates=[],targets=kinds.map((kind,i)=>{
   const g=new T.Group(),build=builder(),w=width,h=height,d=depth
   g.position.set(kind.x,y,kind.z);g.rotation.y=kind.turn
   g.userData={recorder:i,hint:kind.hint}
   build.box(black,0,0,0,w,h,d)
   build.add(nickel,sheet(roundedRect(new T.Shape(),-w/2+.006,-h/2+.006,w-.012,h-.012,.012),
     [roundedRect(new T.Path(),-w/2+.013,-h/2+.013,w-.026,h-.026,.008)],.003).translate(0,0,d/2))
   // It burns low until someone steps up to read the chart.
   // A shaded lamp no bigger than a thimble, over the middle of the drum.
   build.add(black,new T.CylinderGeometry(.011,.011,.05,16,1,false,-Math.PI/2,Math.PI).rotateZ(Math.PI/2).translate(0,h/2-.008,d/2+.014))
   build.add(ivory,new T.CylinderGeometry(.0085,.0085,.044,12,1,true,-Math.PI/2,Math.PI).rotateZ(Math.PI/2).translate(0,h/2-.009,d/2+.014))
   for(const sx of [-1,1])for(const sz of [-1,1]){
     const corner=vec(sx*(w/2-.01),0,sz*(d/2-.01))
     build.add(steel,spring(corner.clone().setY(h/2),vec(sx*(w/2+.012),top,sz*(d/2+.004))))
     build.add(steel,spring(corner.clone().setY(-h/2),vec(sx*(w/2+.012),-top,sz*(d/2+.004))))
   }
   for(const end of [-1,1]){
     for(const sx of [-1,1])build.bar(aluminium,vec(sx*(w/2+.012),end*top,-.2),vec(sx*(w/2+.012),end*top,d/2+.012),.014,.004,vec(0,1,0))
     build.bar(aluminium,vec(-w/2-.02,end*top,d/2+.005),vec(w/2+.02,end*top,d/2+.005),.012,.004,vec(0,1,0))
   }
   build.finish(g)
   const canvas=document.createElement('canvas')
   canvas.width=W;canvas.height=H
   const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
   const paper=new T.Mesh(new T.PlaneGeometry(w-.024,h-.024),printed('chart',map,[.34,.98,.15,.08]))
   paper.position.z=d/2+.0012
   g.add(paper,clickPad(w+.06,2*top,d));room.add(g)
   let drawn
   updates.push(()=>{
     const last=log.rows.at(-1)
     if(drawn===last)return
     drawn=last
     drawChart(c,kind,log.rows)
     map.needsUpdate=true
   })
   drawChart(c,kind,log.rows)
   return g
 })
 return {targets,update(){for(const update of updates)update()}}
}
