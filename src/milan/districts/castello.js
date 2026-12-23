// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'castello/name',e,n,a,...props}. The third argument has add(draw): draw(kit) is then shown only up close.
import {styles} from '../material.js'

const {sin,cos,PI,hypot,atan2,round,max}=Math
const brick='#b4704f',dark='#94583f',pale='#d9b795',stone='#cdc2ad',white='#e9e2d3',tile='#8b5742',iron='#46504f',bronze='#30372f',void_='#2a2522'

// Four walls and a roof between two corners. x along, z across.
function range(k,x0,z0,x1,z1,h,{style=0,color=brick,roof=tile,rise=3.4,bay=4.2,low=0}={}){
  const p=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
  for(let i=0;i<4;i++)k.b.wall(color,p[i],p[(i+1)%4],low-(low?0:1),h,h,style,bay,h,low)
  if(roof){
    k.slab(roof,(x0+x1)/2,h-.25,(z0+z1)/2,x1-x0+1.2,.3,z1-z0+1.2)
    k.hip(roof,(x0+x1)/2,h,(z0+z1)/2,x1-x0+1.2,z1-z0+1.2,rise)
  }
}
function merlons({slab},x0,z0,x1,z1,y,color=brick,step=3.1){
  const l=hypot(x1-x0,z1-z0),n=max(1,round(l/step)),a=-atan2(z1-z0,x1-x0)
  for(let i=0;i<n;i++){const t=(i+.5)/n;slab(color,x0+(x1-x0)*t,y,z0+(z1-z0)*t,1.6,1.9,.7,a)}
}
const crown=(k,x,z,half,y,color=brick)=>{
  k.slab(pale,x,y-1.1,z,half*2+1.2,1.1,half*2+1.2)
  k.slab(color,x,y,z,half*2+1.2,.7,half*2+1.2)
  const h=half+.25
  for(const [a,b,c,d] of [[-h,-h,h,-h],[h,-h,h,h],[h,h,-h,h],[-h,h,-h,-h]])merlons(k,x+a,z+b,x+c,z+d,y+.7,color,2.7)
}

// Origin: centre of the square. The city front faces +z, the park -z.
function castle(k,_,{add}){
  const {b,slab,drum,hip,pyramid,window_}=k
  slab('#a99b83',0,.12,30,170,.12,92)
  // City front: curtain, ranges behind it and the gate stump.
  range(k,-88,72,-10,88,14.5,{style:styles.house,rise:4})
  range(k,10,72,88,88,14.5,{style:styles.house,rise:4})
  for(const s of [-1,1]){
    slab(brick,s*49,0,88.8,80,16.6,1.8)
    slab(pale,s*49,15.2,89.2,80,1,2)
    merlons(k,s*10,89.2,s*88,89.2,16.6)
    // Torrioni. Diamond-dressed serizzo, with the upper stage still missing.
    drum('#a59c8c',s*98,0,86,14.4,1.4,20)
    drum('#b7ad9a',s*98,1.4,86,13.8,19.6,20,13.2)
    drum(pale,s*98,21,86,14,1.1,20)
    drum(dark,s*98,22.1,86,13.6,2.6,20)
    for(let i=0;i<14;i++){const a=(i+.5)*2*PI/14;slab(brick,s*98+13*cos(a),24.7,86+13*sin(a),1.8,1.8,.8,-a+PI/2)}
    // Side curtains run back to the ducal courts.
    range(k,s>0?86:-101,-20,s>0?101:-86,74,13.5,{style:s<0?styles.house:0,rise:3.2})
    merlons(k,s*101.3,-20,s*101.3,74,13.4)
  }
  slab(brick,0,0,80,20,12.5,19)
  window_(0,0,89.8,5.6,9,false,true,void_)
  window_(0,0,70.2,5.6,9,false,true,void_)
  slab(pale,0,12.5,80,21,.9,20)
  slab(brick,-4,13.4,80,10,4.2,13)
  // Scaffold poles about the gate, as rebuilding was prepared.
  add(k=>{
    for(const x of [-11,-5.5,0,5.5,11])for(const z of [69,91.5])k.b.rod('#8d7a58',.13,[x,0,z],[x,23,z])
    for(const y of [6,11,16,21])for(const z of [69,91.5])k.b.rod('#8d7a58',.1,[-11.5,y,z],[11.5,y,z])
    for(let i=0;i<12;i++)for(const s of [-1,1])k.window_(s*(17+i*5.8),7,89.95,1.3,3,false,true,void_)
    for(const s of [-1,1])for(let i=0;i<9;i++){const a=(i+.5)*PI/9*1.5-PI*.25;k.slab(void_,s*(98+13.45*cos(a)),13,86+13.45*sin(a),1.2,2.2,.5,s*(-a+PI/2))}
  })
  // Cross wall between the parade court and the ducal half.
  slab(brick,4,0,-17,58,15,3)
  merlons(k,-25,-16,33,-16,15)
  // Rocchetta, a closed square with a tall arcaded court.
  const w={style:styles.palace,rise:3.6,bay:4.6}
  range(k,-101,-88,-31,-75,18.5,w)
  range(k,-101,-31,-31,-18,18.5,w)
  range(k,-101,-75,-88,-31,18.5,w)
  range(k,-44,-75,-31,-31,18.5,w)
  // Corte Ducale: three wings about an open court, loggia toward the park.
  range(k,-18,-88,101,-74,17.5,w)
  range(k,87,-74,101,-18,17.5,w)
  range(k,34,-31,87,-18,17,w)
  range(k,-18,-74,-6,-31,15.5,w)
  merlons(k,-101,-88.8,101,-88.8,17.8)
  slab(brick,-24.5,0,-81,13,15,3)
  // Square towers on the park corners and the Torre di Bona at the hinge.
  for(const s of [-1,1]){
    slab(brick,s*94,0,-82,18,27,18)
    crown(k,s*94,-82,9,27)
    hip(tile,s*94,27.8,-82,15,15,4.5)
  }
  slab(brick,-26,0,-20,9.4,35.5,9.4)
  crown(k,-26,-20,4.7,35.5)
  hip(tile,-26,36.3,-20,8,8,3)
  // Porta del Barco in the park front.
  slab(brick,-24.5,0,-85,11,20,8)
  crown(k,-24.5,-85,5,20)
  window_(-24.5,0,-89.2,4,7,false,true,void_)
  add(k=>{
    for(const s of [-1,1])for(const y of [10,18.5])for(const u of [-4.5,0,4.5]){
      k.window_(s*94+u,y,-91.15,1.5,3,false,true,void_)
      k.window_(s*103.15,y,-82+u,1.5,3,true,true,void_)
    }
    for(const y of [9,17,26,31])for(const f of [[0,4.8,false],[4.8,0,true]])k.window_(-26+f[0],y,-20+f[1],1.3,2.6,f[2],true,void_)
  })
}

// Origin: centre of the oval, x along its length, +z the Pulvinare side.
function arena(k,{a=139,b:half=82},{add}){
  const {b,slab,window_}=k,n=64
  const at=(t,d)=>[(a-d)*cos(t),(half-d)*sin(t)]
  const steps=[[0,7.6],[2.6,7.6]]
  for(let i=0;i<7;i++)steps.push([2.6+i*2,6.7-i*.85],[4.6+i*2,6.7-i*.85])
  steps.push([17,0])
  for(let i=0;i<n;i++){
    const s=i*2*PI/n,t=(i+1)*2*PI/n,p=at(s,0),q=at(t,0)
    
    b.wall('#c3a582',p,q,-1,7.6,7.6,styles.blind,4,7.6,0)
    // Grassed bank and stone seating, drawn as stepped rings.
    for(let j=1;j<steps.length;j++){
      const [d,h]=steps[j-1],[e,g]=steps[j],u=at(s,d),v=at(t,d),x=at(t,e),y=at(s,e)
      b.face(h===g?(j<3?'#b9ad93':j%4?'#a7a07f':'#8f9468'):'#c9bfa9',[u[0],h,u[1]],[v[0],h,v[1]],[x[0],g,x[1]],[y[0],g,y[1]])
    }
  }
  // Pulvinare: Corinthian loggia over the arena on the south-west side.
  slab(white,0,0,half-5,37,2.4,21)
  b.wall(white,[-17,half-13],[17,half-13],2.4,14,14,styles.portico,4.6,14,2.4)
  b.wall(white,[-17,half+4],[17,half+4],0,14,14,styles.palace,4.6,14,0)
  for(const s of [-1,1])b.wall(white,[s*17,half-13],[s*17,half+4],0,14,14,styles.palace,4.6,14,0)
  slab(white,0,13.6,half-4.5,36,1.1,19)
  k.hip(tile,0,14.7,half-4.5,35,18,3)
  for(let i=0;i<8;i++)b.rod(white,.5,[-15.75+i*4.5,2.4,half-15],[-15.75+i*4.5,12.6,half-15])
  slab(white,0,12.6,half-14.4,34,1.2,3)
  // Triumphal gate at the south-east end, stalls at the other.
  const end=(s,w,h)=>{
    slab(white,s*(a-8),0,0,18,h,w)
    window_(s*(a+1.1),0,0,w*.34,h*.72,true,false,void_)
    window_(s*(a-17.1),0,0,w*.34,h*.72,true,false,void_)
    slab(white,s*(a-8),h,0,19,.8,w+1)
  }
  end(1,17,12)
  const f=a+1.2
  b.face(white,[f,12.8,-9],[f,12.8,9],[f,16,0])
  b.face(white,[f-18,12.8,-9],[f-18,12.8,9],[f-18,16,0])
  b.face(stone,[f,12.8,-9],[f-18,12.8,-9],[f-18,16,0],[f,16,0])
  b.face(stone,[f,12.8,9],[f-18,12.8,9],[f-18,16,0],[f,16,0])
  end(-1,46,9.5)
  for(const s of [-1,1]){slab(white,-a+8,0,s*27,14,13,9);k.hip(tile,-a+8,13,s*27,15,10,2)}
  slab(white,0,0,-half+7,13,9.5,15)
  window_(0,0,-half-.6,4.4,6.5,false,false,void_)
  add(k=>{for(const s of [-1,1])for(const z of [-7,-3.8,3.8,7])k.b.rod(white,.6,[a+1.9,0,z],[a+1.9,11.6,z])})
}

// Origin: centre of the passage. Long side along x. Bronze sestiga on top.
function arch(k,_,{add}){
  const {b,slab,blob}=k,m='#ece7dc',s2='#d8d1c2'
  slab(s2,0,0,0,27,.9,15.5)
  for(const s of [-1,1]){
    slab(m,s*10.4,.9,0,3.6,14.6,11.6)
    slab(m,s*4.7,.9,0,2.4,14.6,11.6)
    slab(m,s*7.4,8.6,0,3.2,6.9,11.6)
    for(const z of [-1,1])for(const x of [4.6,10.6]){
      slab(s2,s*x,.9,z*7,1.9,2.8,1.9)
      b.rod(m,.72,[s*x,3.7,z*7],[s*x,14.4,z*7])
      slab(m,s*x,14.4,z*7,1.8,1.1,1.8)
    }
    slab(s2,s*11.2,20.9,0,1.8,1.3,9)
  }
  // Rounded crown of the main passage, 14 m high.
  for(const z of [-5.8,5.8])for(const s of [-1,1]){
    const p=[[s*3.5,15.5,z]]
    for(let i=0;i<=6;i++)p.push([s*3.5*cos(i*PI/12),10.6+3.5*sin(i*PI/12),z])
    b.face(m,...p)
  }
  slab(m,0,14.1,0,7.4,1.4,11.6)
  slab(m,0,15.5,0,25,2,15.4)
  slab(m,0,17.5,0,22.5,4,10.5)
  slab(s2,0,21.5,0,24,.7,12)
  // Peace drives six horses. Four riders stand at the corners.
  slab(bronze,0,22.2,-1.5,2,1.3,2.6)
  blob(bronze,0,25,-1.5,.55,1.7,.55)
  b.rod(bronze,.12,[.4,25.4,-1.5],[1.6,27,-1.2])
  for(const x of [-3.4,-2,-.7,.7,2,3.4]){
    blob(bronze,x,24.1,1.9,.42,.62,1.35)
    blob(bronze,x,25.2,3.2,.26,.7,.4)
    b.rod(bronze,.13,[x,24,2.8],[x,22.2,3.1])
    b.rod(bronze,.13,[x,24,.9],[x,22.2,.7])
  }
  for(const s of [-1,1])for(const z of [-1,1]){
    const x=s*10.4,w=z*4.4
    blob(bronze,x,24.2,w,1.25,.6,.45)
    blob(bronze,x+s,25.2,w,.4,.65,.3)
    blob(bronze,x,25.3,w,.3,.8,.3)
    b.rod(bronze,.14,[x+.7,24,w],[x+.7,22.2,w]);b.rod(bronze,.14,[x-.7,24,w],[x-.7,22.2,w])
  }
  add(k=>{for(const z of [-5.95,5.95])for(const s of [-1,1])k.window_(s*7.5,.95,z,2.6,6.8,false,false,'#5a5048')})
}

// Neoclassical toll house, porticoed toward the arch.
function casello(k){
  range(k,-9,-7,9,7,9.6,{style:styles.civic,color:'#e2d8c4',rise:2,roof:'#96705c'})
  k.slab('#efe8da',0,9.2,0,19.4,.8,15.4)
  for(const z of [-7.6,7.6]){
    for(const x of [-6,-2,2,6])k.b.rod('#efe8da',.5,[x,0,z],[x,8.4,z])
    k.slab('#efe8da',0,8.4,z,14.6,.9,1.6)
  }
}

// Open iron lookout with a spiral stair, a survivor of the 1894 exhibition.
function stigler(k,_,{add}){
  const {b,slab,drum}=k,legs=[[-1,-1],[1,-1],[1,1],[-1,1]]
  const r=y=>3.7-y*.052
  slab(stone,0,0,0,9.5,1,9.5)
  for(const [x,z] of legs)b.rod(iron,.24,[x*r(0),1,z*r(0)],[x*r(35),35,z*r(35)])
  for(let y=1;y<34;y+=5.7)for(let i=0;i<4;i++){
    const [a,c]=legs[i],[d,e]=legs[(i+1)%4],u=y+5.7
    b.rod(iron,.11,[a*r(y),y,c*r(y)],[d*r(u),u,e*r(u)])
    b.rod(iron,.11,[d*r(y),y,e*r(y)],[a*r(u),u,c*r(u)])
    b.rod(iron,.13,[a*r(u),u,c*r(u)],[d*r(u),u,e*r(u)])
  }
  b.rod(iron,.45,[0,1,0],[0,35,0])
  for(const y of [18,35]){slab('#6b6a5d',0,y,0,y>20?7.4:6.6,.3,y>20?7.4:6.6)}
  drum('#7b6a58',0,35.3,0,2.1,2.7,8)
  drum('#5d625c',0,38,0,3,2,8,.2)
  b.rod(iron,.08,[0,40,0],[0,45,0])
  add(k=>{for(let i=0;i<70;i++){const a=i*.62;k.b.rod(iron,.07,[.4*cos(a),1+i*.48,.4*sin(a)],[1.7*cos(a),1+i*.48,1.7*sin(a)])}})
}

// Mound with a café pavilion.
function montagnola(k){
  const {b,slab,blob}=k,n=20,rows=[[36,-.2],[30,2],[22,5],[14,6.8],[10,7]]
  for(let i=0;i<n;i++)for(let j=1;j<rows.length;j++){
    const at=(q,[r,h])=>{const t=q*2*PI/n,w=1+.07*sin(t*3);return [r*w*cos(t),h,r*w*sin(t)]}
    b.face(j===4?'#b8a681':'#58763b',at(i,rows[j-1]),at(i+1,rows[j-1]),at(i+1,rows[j]),at(i,rows[j]))
  }
  b.face('#b8a681',...Array.from({length:n},(_,i)=>[10.7*cos(i*2*PI/n),7,10.7*sin(i*2*PI/n)]))
  range(k,-7,-5,7,5,12.5,{style:styles.civic,color:'#d8c09a',rise:2.6,low:7,bay:3.4})
  slab('#e6d9bd',0,12.2,0,15,.5,11)
  range(k,-2.6,-2.6,2.6,2.6,16.5,{color:'#d8c09a',rise:2.4,low:12})
  for(let i=0;i<16;i++){
    const a=i*2.4,r=17+(i*7%14),h=r<22?5.6-(r-17)*.3:3.6-(r-22)*.22,s=2.1+(i%4)*.35
    b.rod('#5c4a38',.22,[r*cos(a),h-.5,r*sin(a)],[r*cos(a),h+3,r*sin(a)])
    blob(['#4c6f35','#44652f','#557338'][i%3],r*cos(a),h+4.6,r*sin(a),s,s*1.15,s)
  }
}

// Equestrian bronze on a tall granite block. The rider faces -x before turning.
function garibaldi(k){
  const {b,slab,blob}=k,granite='#c9bcae'
  for(let i=0;i<3;i++)slab(granite,0,i*.45,0,13-i*1.8,.45,10-i*1.8)
  slab(granite,0,1.35,0,7.4,1.6,4.8)
  slab('#bdaf9f',0,2.95,0,5.8,5,3.4)
  slab(granite,0,7.95,0,6.6,.7,4.1)
  blob(bronze,0,10.7,0,1.7,.72,.62)
  blob(bronze,1.6,11.7,0,.45,.95,.34)
  blob(bronze,2.2,12.4,0,.65,.3,.26)
  for(const [x,z] of [[1.2,.35],[1.3,-.35],[-1.2,.35],[-1.1,-.35]])b.rod(bronze,.15,[x,10.4,z],[x+.1,8.65,z])
  b.rod(bronze,.15,[-1.6,10.9,0],[-2.1,9.6,0])
  blob(bronze,-.1,12,0,.46,.95,.46)
  blob(bronze,-.1,13.2,0,.28,.33,.28)
  for(const s of [-1,1]){slab(granite,s*4.4,1.35,0,2.4,1.1,3.2);blob(bronze,s*4.4,3.1,0,.9,.75,1.2)}
}

export const models={castle,arena,arch,casello,stigler,montagnola,garibaldi}
