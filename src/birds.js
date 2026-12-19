import * as T from 'three'
import {noise,terrainHeight} from './terrain.js'
import {thermalAt,windAt,wrapAngle} from './wind.js'

const {sin,cos,atan2,hypot,abs,min,max,PI}=Math
const clamp=(v,a=0,b=1)=>max(a,min(b,v))
const speed=10, radius=31
const distance=(b,s)=>hypot(b.e-s.east,b.n-s.north,b.h-s.alt)

// Headings clockwise from north. Sample neighbouring air to steer towards
// stronger lift without knowing the locations or lifetimes of thermal sources.
export function steer(b,time,mission,air,ground=terrainHeight,wind=windAt,thermal=thermalAt){
 const {e,n,h,yaw}=b
 const flow=wind(e,n,h,time,mission,air)
 b.flow=flow
 const dx=ground(e+45,n)-ground(e-45,n),dn=ground(e,n+45)-ground(e,n-45)
 const clearance=h-ground(e,n)
 const ahead=h-ground(e+65*sin(yaw),n+65*cos(yaw))
 b.escape=min(clearance,ahead)<37
 if(b.escape){
  b.mode='glide'
  b.target=atan2(-dx,-dn)
  return
 }
 const up=(x,y)=>thermal(x,y,h,time,mission,air).up
 const lift=up(e,n)
 if(lift>.65&&flow.up>.55){
  b.mode='thermal'
  b.until=time+4
 }
 if(b.mode==='thermal'&&time<b.until){
  const ex=up(e+25,n)-up(e-25,n),ny=up(e,n+25)-up(e,n-25)
  // Tighten on the outbound half of the circle and open up on the way in.
  const inward=ex*sin(yaw)+ny*cos(yaw)
  b.turn=b.sign*speed/radius*clamp(1-.65*inward,.5,1.45)
  return
 }
 if(clearance<320&&hypot(dx,dn)>7&&flow.up>.45){
  b.mode='ridge'
  const tangent=atan2(dn,-dx)
  if(b.reverseAt==null||time>b.reverseAt){
   b.leg=b.reverseAt==null?(cos(tangent-yaw)>0?1:-1):-b.leg
   b.reverseAt=time+18+6*b.phase
  }
  // Crab into the wind to hold a contour across the slope.
  const scale=b.leg*speed/hypot(dx,dn)
  b.target=atan2(dn*scale-flow.east,-dx*scale-flow.north)
  return
 }
 b.reverseAt=null
 b.mode='glide'
 let best=-Infinity
 for(const angle of [0,-.62,.62]){
  const axis=yaw+angle,x=e+80*sin(axis),y=n+80*cos(axis)
  const score=wind(x,y,h,time,mission,air).up-abs(angle)*.37-max(0,55+ground(x,y)-h)
  if(score>best){best=score;b.target=axis}
 }
}

export function advance(b,dt){
 const turn=b.mode==='thermal'?b.turn:clamp(wrapAngle(b.target-b.yaw),-.51,.51)
 b.bank+=(Math.atan(turn*speed/9.81)-b.bank)*(1-Math.exp(-4*dt))
 b.yaw+=Math.tan(b.bank)*9.81/speed*dt
 b.e+=(sin(b.yaw)*speed+b.flow.east)*dt
 b.n+=(cos(b.yaw)*speed+b.flow.north)*dt
 b.h+=(b.flow.up-.58-.36*abs(b.bank)+(b.escape?3:0))*dt
}

// One encounter at a time. Prefer actual lift ahead of the ship, with a
// crossing glide over open water when no lift is available.
function encounter(s,air,seed){
 const heading=s.heading*PI/180
 let site,score=-Infinity
 for(let i=0;i<60;i++){
  const side=noise(seed,i)-.5
  const bearing=heading+Math.sign(side)*(.26+.7*abs(side)),d=190+noise(seed+1,i)*225
  const e=s.east+d*sin(bearing),n=s.north+d*cos(bearing)
  const eye=s.alt-11
  const h=max(terrainHeight(e,n)+84,eye+noise(seed+2,i)*78-44)
  const lift=thermalAt(e,n,h,s.time,s.mission,air).up
  // Extra probes only search for narrow thermal cores.
  if(i>=12&&lift<=.65)continue
  const flow=windAt(e,n,h,s.time,s.mission,air)
  const value=flow.up+max(0,lift)-abs(h-eye)/100-d/700
  if(value>score){score=value;site={e,n,h,lift,bearing}}
 }
 const sign=site.bearing>heading?-1:1
 const count=site.lift>.65?2+Number(noise(seed,17)>.7):1
 return Array.from({length:count},(_,i)=>({
  e:site.e+i*12,n:site.n-i*9,h:site.h+i*18,sign,phase:noise(seed,i+30),
  yaw:heading+sign*1.05+i*2,bank:0,mode:'glide',next:s.time,born:s.time
 }))
}

// Local nose points down -Z. The wing folds over a pale underside, with
// separate tapered primaries extending beyond the wrist.
function raptor(){
 const root=new T.Group(),wings=[]
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true})
 function mesh(parent,build){
  const positions=[],colors=[]
  function face(color,...points){
   const c=new T.Color(color)
   for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]]){
    positions.push(...p);colors.push(c.r,c.g,c.b)
   }
  }
  build(face)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.computeVertexNormals()
  parent.add(new T.Mesh(geometry,material))
 }
 const dark=0x342821,brown=0x654533,buff=0xc59c70
 for(const side of [-1,1]){
  const wing=new T.Group()
  wings.push(wing)
  root.add(wing)
  mesh(wing,face=>{
   let previous
   for(const [x,y,front,back] of [[.025,0,-.09,.18],[.29,.01,-.145,.19],[.55,.035,-.18,.125],[.71,.012,-.125,.09]]){
    const section=[[side*x,y,front],[side*x,y+.035,front+.105],[side*x,y,back],[side*x,y-.016,back-.082]]
    if(previous)for(let j=0;j<4;j++){
     const k=(j+1)%4
     face([brown,0x503827,dark,x>.6?brown:buff][j],previous[j],section[j],section[k],previous[k])
    }
    previous=section
   }
   for(let j=0;j<6;j++){
    const z=-.135+j*.041,tip=side*(.94-.012*(j-2)**2)
    face(dark,[side*.68,.01,z],[tip,.012+j*.003,z+.02+j*.016],
      [tip-side*.025,.014+j*.003,z+.042+j*.016],[side*.68,.01,z+.05])
   }
  })
 }
 mesh(root,face=>{
  let prev
  for(const [z,r,y] of [[-.335,0,-.012],[-.275,.052,.014],[-.2,.061,.015],[-.06,.09,0],[.16,.055,0],[.26,0,0]]){
   const ring=Array.from({length:8},(_,j)=>[r*cos(j*PI/4),y+r*sin(j*PI/4),z])
   if(prev)for(let j=0;j<8;j++){
    const k=(j+1)%8
    face(z<-.25?0xaa813c:j<4?brown:0x997253,prev[j],prev[k],ring[k],ring[j])
   }
   prev=ring
  }
 })
 const tail=new T.Group()
 root.add(tail)
 tail.position.z=.13
 mesh(tail,face=>{
  for(let j=-4;j<4;j++){
   const point=(k,r)=>[sin(k*.134)*r,.008*abs(k),cos(k*.134)*r]
   face(j%2?brown:0x563e31,[0,0,0],point(j,.24),point(j+1,.24))
   face(dark,point(j,.24),point(j,.295),point(j+1,.295),point(j+1,.24))
  }
 })
 return {root,pose(b,t,opacity){
  root.position.set(b.e,b.h,-b.n)
  const phase=t+23*b.phase,beat=b.escape||phase%37<.85?sin(phase*15)*.42:0
  const rock=clamp(b.flow.up,-2,2)*.025*sin(phase*5)
  root.rotation.set(b.escape?.23:-.055,-b.yaw,-b.bank+rock,'YXZ')
  wings[0].rotation.z=-.122-beat+.025*sin(phase*3)+rock
  wings[1].rotation.z=.122+beat-.025*sin(phase*3)+rock
  tail.rotation.y=b.bank*.32
  material.opacity=opacity
 }}
}

export function addBirds(scene){
 const models=[],step=.25
 let birds=[],last,mission,next=0,seed=12
 return (s,air)=>{
  const t=s.time
  if(s.mission!==mission||t<last||t-last>5){
   birds=[];mission=s.mission;last=t;next=t;seed=12
  }
  if(!birds.length&&t>=next&&air.darkness<.95){
   birds=encounter(s,air,seed++)
   next=t+65+noise(seed,84)*65
  }
  for(const model of models)model.root.visible=false
  birds=birds.filter((b,i)=>{
   let now=max(last,b.born)
   while(now<t||!b.flow){
    if(now>=b.next){
     steer(b,now,mission,air)
     b.next=now+.5
    }
    const dt=min(step,t-now)
    advance(b,dt)
    now+=dt
   }
   const range=distance(b,s),clearance=b.h-terrainHeight(b.e,b.n)
   if(range>880||clearance<14||air.darkness>=.99)return false
   if(!models[i]){
    models[i]=raptor()
    scene.add(models[i].root)
   }
   const model=models[i]
   model.root.visible=true
   model.pose(b,t,min(clamp((t-b.born)/2),clamp((880-range)/230),clamp((clearance-14)/25),1-air.darkness))
   return true
  })
  last=t
 }
}
