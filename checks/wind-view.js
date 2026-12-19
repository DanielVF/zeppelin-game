import {windAt} from '../src/wind.js'
import {terrainHeight,waterLevel} from '../src/terrain.js'
import {windAir,scenario} from '../src/weather.js'
import {conditions} from '../src/conditions.js'

const $=id=>document.getElementById(id)
const sites=[[-6000,-2100],[3200,5400],[9800,-7000],[2200,8300],[-9600,2700],[5700,15800]]
const speed=[[16,41,66],[22,138,144],[243,206,104],[252,103,77]],lift=[[56,135,237],[24,47,55],[255,151,81]]
function color(stops,t){
 const z=Math.max(0,Math.min(1,t))*(stops.length-1),i=Math.min(stops.length-2,Math.floor(z))
 return 'rgb('+stops[i].map((x,k)=>Math.round(x+(z-i)*(stops[i+1][k]-x))).join(',')+')'
}
let x=540,y=252,run
function line(ctx,a,b,c,d){
 ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(c,d);ctx.stroke()
}
function render(){
 const [e,n]=sites[$('reach').selectedIndex],h=+$('height').value,t=+$('time').value
 const [hour,min]=$('hour').value.split(':').map(Number)
 if(!Number.isFinite(min))return
 const worldStart=Date.UTC(2026,6,15,hour-2,min),worldTime=worldStart+t*1000
 const weather=$('weather').value
 const air=windAir({time:t,worldStart,worldTime,mission:0,weather:weather?scenario(weather):null})
 $('clock').textContent=conditions(worldTime).clock
 $('level').textContent=h+' m'
 $('elapsed').textContent=t+' s'
 const east=i=>e+(i-540)*10,north=j=>n+(252-j)*10
 const wind=(i,j,z)=>windAt(east(i),north(j),z,t,0,air)
 const w=wind(x,y,h)
 $('readout').textContent=terrainHeight(east(x),north(y))>h?'Below terrain':
  'E '+east(x)+' m · N '+north(y)+' m   /   '+(Math.hypot(w.east,w.north)*3.6).toFixed(1)+' km/h   /   vertical '+(w.up*3.6).toFixed(1)+' km/h'
 for(const section of [false,true]){
  const canvas=$(section?'profile':'map'),ctx=canvas.getContext('2d')
  const stride=section?8:6
  for(let i=0;i<canvas.width;i+=stride)for(let j=0;j<canvas.height;j+=stride){
   const a=i+stride/2,b=section?y:j+stride/2,z=section?(240-j-stride/2)*10:h
   const ground=terrainHeight(east(a),north(b))
   if(ground>z)ctx.fillStyle=color([[55,68,72],[142,148,144]],ground/2100)
   else{
    const v=wind(a,b,z)
    ctx.fillStyle=section?color(lift,.5+v.up*3.6/16):color(speed,Math.hypot(v.east,v.north)*3.6/45)
   }
   ctx.fillRect(i,j,stride,stride)
   if(!section&&ground<=z&&waterLevel(east(a),north(b))==null){
    ctx.fillStyle='#efd3a333';ctx.fillRect(i,j,stride,stride)
   }
  }
  ctx.strokeStyle='#ffffff27'
  for(let i=40;i<1080;i+=100)line(ctx,i,0,i,canvas.height)
  for(let j=section?40:52;j<canvas.height;j+=section?50:100)line(ctx,0,j,1080,j)
  ctx.strokeStyle='#ffedb3';ctx.setLineDash([5,4])
  const row=section?240-h/10:y
  line(ctx,0,row,1080,row);line(ctx,x,0,x,canvas.height);ctx.setLineDash([])
  if(section)continue
  for(let i=18;i<1080;i+=36)for(let j=18;j<504;j+=36){
   if(terrainHeight(east(i),north(j))>h)continue
   const v=wind(i,j,h),length=Math.min(14,Math.hypot(v.east,v.north)*1.5)
   if(length<1)continue
   ctx.save();ctx.translate(i,j);ctx.rotate(Math.atan2(-v.north,v.east))
   ctx.strokeStyle='#f2ffff';ctx.shadowColor='#08171f';ctx.shadowBlur=3;ctx.lineWidth=1.6
   line(ctx,-length,0,length,0);line(ctx,length-4,-3,length,0);line(ctx,length-4,3,length,0)
   ctx.restore()
  }
 }
}
$('map').onclick=event=>{
 const rect=$('map').getBoundingClientRect()
 x=Math.round((event.clientX-rect.left)*1080/rect.width)
 y=Math.round((event.clientY-rect.top)*504/rect.height)
 render()
}
$('play').onclick=()=>{
 if(run){clearInterval(run);run=null}
 else run=setInterval(()=>{$('time').value=(+$('time').value+5)%1805;render()},350)
 $('play').textContent=run?'Pause':'Play'
}
document.querySelector('form').oninput=render
render()
