import {start,step,operate,gondolaPosition} from '../src/simulation.js'
import {destination,tracks} from '../src/terrain.js'

export function fly(mission,route,divert=false){
 const s=start(mission,route)
 const cmd=(k,type,value=0)=>operate(s,k,{type,value,index:-1})
 if(divert)cmd(1,'divert')
 const d=destination(s),path=tracks[route]
 for(let t=0;t<1050&&!s.end;t++){
  if((mission===1&&t===0)||(mission===2&&[130,180].includes(t))){
    cmd(5,'sight',0);cmd(5,'sight',1)
  }
  const g=gondolaPosition(s),dn=d.north-g.north
  if(dn<5600)cmd(3,'height',30)
  if(t>0&&t%5===0&&dn>230){
   let course
   if(s.north<10100){
     const n=s.north+530,i=path.findIndex(p=>p[1]>=n)
     const [x,y]=path[i], [a,b]=path[i-1]??[0,-2600]
     const e=a+(x-a)*(n-b)/(y-b)
     course=Math.atan2((e-s.east)/25-s.wind.east,21)
   }else{
     const de=dn>1250?-s.east:d.east-g.east-(s.divert||mission===1?0:55)
     course=Math.atan2(de/Math.max(10,Math.min(45,dn/21))-s.wind.east,21)
   }
   cmd(2,'target',course*180/Math.PI)
  }
  if(dn<(mission===1?208:235))cmd(4,'power',0)
  if(s.stable>=3)cmd(1,'deliver')
  for(let i=0;i<30;i++)step(s,1/30)
 }
 return s
}
