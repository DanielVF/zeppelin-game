import {start,step,operate,gondolaPosition} from '../src/simulation.js'
import {destination,tracks} from '../src/terrain.js'

export function fly(mission,route,divert=false,worldStart=null){
 const s=start(mission,route)
 if(worldStart!=null){
   s.worldStart=s.worldTime=worldStart
   s.speedTarget=Math.round(s.speed*3.6)
 }
 const cmd=(k,type,value=0)=>operate(s,k,{type,value,index:-1})
 if(divert)cmd(1,'divert')
 const d=destination(s),path=tracks[mission-1]
 const stops=divert?[...path.slice(1,3),[2050,4250]]:path.slice(1,-1)
 for(let t=0;t<1600&&!s.end;t++){
  if(t===0||mission===2&&t===40){
    cmd(5,'sight',0);cmd(5,'sight',1)
  }
  const g=gondolaPosition(s),dn=d.north-g.north,de=d.east-g.east
  const range=Math.hypot(de,dn)
  if(range<5600&&s.height!==30)cmd(1,'course',30)
  if(stops.length&&Math.hypot(stops[0][0]-s.east,stops[0][1]-s.north)<450)stops.shift()
  if(t>0&&t%2===0&&range>220){
   const [x,y]=stops[0]??[d.east,d.north]
   const dt=Math.hypot(x-s.east,y-s.north)/21
   const course=Math.atan2((x-s.east)/dt-s.wind.east,(y-s.north)/dt-s.wind.north)
   cmd(2,'target',course*180/Math.PI)
  }
  // The clocked pilot anticipates roughly 20 seconds of headwind while
  // coasting. Leave the original unclocked practice exercise unchanged.
  const drift=worldStart!=null&&s.wind?(s.wind.east*de+s.wind.north*dn)/Math.max(1,range):0
  if(range<(divert?330:268)+20*Math.min(0,drift))cmd(4,'power',0)
  if(s.stable>=3)cmd(1,'deliver')
  for(let i=0;i<30;i++){
    if(worldStart!=null)s.worldTime=worldStart+Math.round(s.time*1000)
    step(s,1/30)
  }
 }
 return s
}
