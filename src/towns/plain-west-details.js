import plans from './plain-west.js'
import {objectDetails} from './compact.js'

const {PI,sin,cos}=Math
const SIDES=[0,PI/2,PI,-PI/2]
const white='#efe7d6', stone='#d2c6b0', pale='#e6dcc6', grey='#b3a996', brick='#a55f43', tile='#a85a3e'
const dark='#3a3f41', wood='#5b4432', verdigris='#79aa98', lead='#4d5254'
const range=n=>Array.from({length:n},(_,i)=>i)

// Look out from an axis at distance r. a is 0 for the front and PI/2 for the +x side, u moves sideways.
const on=([x,z],r,a,u=0)=>[x+r*sin(a)+u*cos(a),z-r*cos(a)+u*sin(a)]

function pane({b},c,axis,r,a,u,y,w,h,shape){
  const at=(du,dy)=>{const [x,z]=on(axis,r,a,u+du);return [x,y+dy,z]}
  const round=(n,sweep,rise,ry)=>range(n+1).map(i=>at(w/2*cos(sweep*i/n),rise+ry*sin(sweep*i/n)))
  if(shape==='diamond')b.face(c,at(0,0),at(w/2,h/2),at(0,h),at(-w/2,h/2))
  else if(shape==='disc')b.face(c,...round(10,2*PI,h/2,h/2).slice(1))
  else if(shape==='arch')b.face(c,at(-w/2,0),at(w/2,0),...round(5,PI,h-w/2,w/2))
  else b.face(c,at(-w/2,0),at(w/2,0),at(w/2,h),at(-w/2,h))
}
function rib({b},c,axis,r,a,u,y,w,h,d){
  const [x,z]=on(axis,r,a,u)
  b.box(c,x,y+h/2,z,w,h,d,-a)
}
// Rows of openings with an optional surround, on one face.
function openings(kit,axis,r,a,us,y,w,h,{shape,frame,fill=dark}={}){
  for(const u of us){
    if(frame)pane(kit,frame,axis,r+.09,a,u,y-.25,w+.6,h+.55,shape)
    pane(kit,fill,axis,r+.18,a,u,y,w,h,shape)
  }
}
// Solid of n flat sides facing the axes. Rings are [distance to a face, height] from the bottom up.
function loft({b},c,[x,z],n,rings){
  const corner=([r,y],i)=>{
    const a=(i+.5)*2*PI/n,R=r/cos(PI/n)
    return [x+R*sin(a),y,z-R*cos(a)]
  }
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
    const [p,q]=[rings[j-1],rings[j]]
    b.face(c,corner(p,i),corner(p,i+1),...(q[0]?[corner(q,i+1)]:[]),corner(q,i))
  }
  if(rings.at(-1)[0])b.face(c,...range(n).map(i=>corner(rings.at(-1),i)))
}
// Block under a ridge roof. The ridge runs inwards, or across if turned.
function gabled({b,slab},foot,wall,roof,x,z,w,l,eaves,rise,turned){
  const at=(u,y,v)=>turned?[x+v,y,z+u]:[x+u,y,z+v]
  eaves+=.1
  slab(wall,x,foot,z,turned?l:w,eaves-foot,turned?w:l)
  const e=.6,drop=rise*e/(w/2),L=l/2
  for(const s of [-1,1]){
    b.face(wall,at(-w/2,eaves,s*L),at(w/2,eaves,s*L),at(0,eaves+rise,s*L))
    b.face(roof,at(s*(w/2+e),eaves-drop,-L-.3),at(s*(w/2+e),eaves-drop,L+.3),at(0,eaves+rise,L+.3),at(0,eaves+rise,-L-.3))
  }
}
// Lower block against a nave, with a roof falling from the inner to the outer edge.
function aisle({b,slab},foot,wall,roof,x,s,inner,outer,z0,z1,low,high){
  const top=low+(high-low)*.6/(outer-inner+.6)
  slab(wall,x+s*(inner+outer)/2,foot,(z0+z1)/2,outer-inner,top-foot,z1-z0)
  const i=x+s*inner,o=x+s*outer
  for(const z of [z0,z1])b.face(wall,[i,top,z],[o,top,z],[i,high,z])
  b.face(roof,[i,high,z0-.2],[i,high,z1+.2],[o+s*.6,low,z1+.2],[o+s*.6,low,z0-.2])
}
function tympan({b},field,trim,x,y,z,w,h,d){
  const l=x-w/2-.4,r=x+w/2+.4,f=z-.35
  for(const e of [z,z+d])b.face(trim,[l,y,e],[r,y,e],[x,y+h+.2,e])
  b.face(field,[x-w*.36,y+h*.12,z-.1],[x+w*.36,y+h*.12,z-.1],[x,y+h*.8,z-.1])
  b.face(trim,[l,y,f],[x,y+h+.2,f],[x,y+h+.2,z+d],[l,y,z+d])
  b.face(trim,[r,y,f],[x,y+h+.2,f],[x,y+h+.2,z+d],[r,y,z+d])
}
// Baroque shoulder that sweeps down from the upper order to the lower one.
function sweep({b},c,x,s,x0,x1,y0,y1,z,d){
  const p=range(6).map(i=>[x+s*(x0+(x1-x0)*i/5),y0+(y1-y0)*(1-i/5)**2])
  for(let i=1;i<6;i++){
    const [[k,m],[u,v]]=[p[i-1],p[i]]
    for(const e of [z,z+d])b.face(c,[k,y0-.1,e],[u,y0-.1,e],[u,v,e],[k,m,e])
    b.face(c,[k,m,z],[u,v,z],[u,v,z+d],[k,m,z+d])
  }
}
// Flight in front of a porch, for sites where the ground falls away from the door.
const steps=({slab},c,foot,z,w,top)=>range(4).forEach(i=>slab(c,0,foot,z-.35-i*.55,w,top-.4*(i+1)-foot,.7))
function vane({b,gold},x,y,z,h){
  b.box(gold,x,y+h/2,z,.24,h,.24)
  b.box(gold,x,y+h*.68,z,h*.42,.22,.22)
}
const statue=(kit,x,y,z,h=2.6,c=pale)=>loft(kit,c,[x,z],5,[[.5,y],[.3,y+h*.45],[.45,y+h*.72],[0,y+h]])
const spike=(kit,x,y,z,r,h,c=stone)=>loft(kit,c,[x,z],4,[[r,y],[r*1.15,y+h*.38],[0,y+h]])
const column=(kit,x,y,z,r,h,c=stone)=>{
  loft(kit,c,[x,z],7,[[r,y],[r*.86,y+h]])
  kit.slab(c,x,y+h-.45,z,r*2.6,.45,r*2.6)
}
const square=({slab},c,[x,z],w,y0,y1)=>slab(c,x,y0,z,w,y1-y0,w)
function clock(kit,axis,r,y,d,face='#f3efe2'){
  for(const a of SIDES){
    pane(kit,face,axis,r+.1,a,0,y-d/2,d,d,'disc')
    pane(kit,dark,axis,r+.2,a,0,y,.18,d*.4)
    pane(kit,dark,axis,r+.2,a,d*.12,y-.09,d*.24,.18)
  }
}
const corners=(x,z,r)=>[[x-r,z-r],[x+r,z-r],[x+r,z+r],[x-r,z+r]]

// Busto Arsizio

function sanctuary(kit,foot){
  const {slab}=kit,c=[6.3,0],bell=[-12.3,-2.2]
  slab(white,6.3,foot,0,17.7,13.2-foot,18.6)
  slab(grey,6.3,foot,0,18.2,1.7-foot,19.1)
  slab(brick,6.3,11.6,0,18,.8,18.9)
  slab(stone,6.3,12.5,0,19,.9,19.9)
  for(const a of SIDES){
    const r=a%PI?8.95:9.4
    for(const u of [-8.1,-3.2,3.2,8.1])rib(kit,pale,c,r,a,u,1.7,1.2,9.9,.4)
    openings(kit,c,r-.05,a,[-5.7,5.7],4.6,1.4,1.4,{shape:'disc',frame:brick})
    // Matching portals open to the south and west.
    if(a===0||a===PI/2){
      rib(kit,stone,c,r,a,0,0,4.6,6.6,.7)
      pane(kit,pale,c,r+.45,a,0,3.6,3.4,2.6,'arch')
      pane(kit,dark,c,r+.45,a,0,.1,1.9,3.5)
      openings(kit,c,r-.05,a,[0],7.6,2,2,{shape:'disc',frame:stone})
    }
  }
  slab(white,-4.85,foot,2.2,4.8,8.4-foot,11.9)
  slab(brick,-4.85,8.4,2.2,5.3,.5,12.4)
  openings(kit,[-4.85,2.2],5.95,0,[0],5.4,1.5,1.5,{shape:'disc',frame:brick})
  pane(kit,dark,[-4.85,2.2],6.05,0,0,1.4,1.1,3)
  // Octagon with an open gallery of four arches on each side.
  loft(kit,pale,c,8,[[8.2,13.2],[8.2,14.2],[7.7,14.3],[7.7,18.5],[8.3,18.8],[8.3,19.3]])
  for(const k of range(8)){
    const a=k*PI/4
    for(const j of range(4))pane(kit,'#a8967c',c,7.8,a,(j-1.5)*1.5,14.4,1.2,3.6,'arch')
    const [x,z]=on(c,8.5,a+PI/8)
    spike(kit,x,19.2,z,.45,4.2)
    pane(kit,dark,c,1.62,a,0,23.4,.7,2.5,'arch')
  }
  loft(kit,verdigris,c,8,[[7.8,19.3],[6.8,20.9],[5,22.1],[2.2,22.9]])
  loft(kit,stone,c,8,[[2.2,22.6],[1.5,23.2],[1.5,26.3],[1.95,26.5],[1.95,26.9]])
  loft(kit,verdigris,c,8,[[1.7,26.9],[1.3,27.8],[.7,28.3]])
  loft(kit,stone,c,6,[[.65,28.2],[.55,29.6],[.85,29.8],[0,31.6]])
  vane(kit,6.3,31.2,0,2.4)

  // From 1887 to 1939 the old brick shaft was hidden under stucco cut like stone blocks.
  const stucco='#d8cbb2'
  square(kit,grey,bell,6.2,foot,2.2)
  square(kit,stucco,bell,5.4,2.2,18.2)
  for(let y=4.4;y<17.6;y+=2.2)square(kit,'#bcae95',bell,5.6,y,y+.16)
  square(kit,stone,bell,6.6,18.2,19)
  square(kit,stucco,bell,5.1,19,23.2)
  clock(kit,bell,2.55,21.1,2.9)
  square(kit,stone,bell,5.7,23.2,23.8)
  square(kit,stucco,bell,4.9,23.8,28.4)
  square(kit,stone,bell,5.8,28.4,29)
  square(kit,stucco,bell,3,29,33.2)
  square(kit,stone,bell,3.7,33.2,33.6)
  for(const a of SIDES){
    for(const u of [-.85,.85])pane(kit,dark,bell,2.55,a,u,24.5,1.35,3.4,'arch')
    pane(kit,dark,bell,1.6,a,0,29.8,1.2,2.8,'arch')
    rib(kit,stone,bell,2.65,a,0,29,5.4,.9,.2)
  }
  for(const [x,z] of corners(...bell,2.65)){
    spike(kit,x,29,z,.2,2.2)
    spike(kit,x,23.8,z,.35,3)
  }
  loft(kit,verdigris,bell,8,[[1.5,33.6],[1.25,34.8],[.4,35.5]])
  vane(kit,-12.3,35.4,-2.2,3.4)
}

function basilica(kit,foot){
  const {slab,hip}=kit,F=-26.5,cream='#ead7ab',front=[0,F]
  const cross=[0,6.5],bell=[-14.6,17.4]
  slab(cream,0,foot,F+16,23.6,9.6-foot,30)
  hip(0,9.6,F+16,23.6,30,1.6,tile)
  gabled(kit,foot,cream,tile,0,F+13,13,24,18.2,2.6)
  for(const s of [-1,1])openings(kit,[0,F+13],6.5,s*PI/2,[-6,0,6],13,2.4,2.8,{frame:pale})
  // Front of 1609 to 1701, in two orders.
  slab(pale,0,foot,F+1,24.6,10-foot,2)
  slab(stone,0,9.3,F+1,25.8,1,2.8)
  slab(pale,0,10.3,F+1,25,1.1,2)
  slab(pale,0,11.4,F+1.4,14,7.6,2.2)
  slab(stone,0,18.6,F+1.4,15.2,.9,3)
  tympan(kit,pale,stone,0,19.5,F+.1,14.6,3.2,2.6)
  for(const s of [-1,1]){
    for(const u of [11.6,10.2,7.2,5.8])rib(kit,white,front,.1,0,s*u,0,.9,9.3,.5)
    for(const u of [6.2,4.6])rib(kit,white,front,-.2,0,s*u,11.4,.8,7.2,.6)
    column(kit,s*2.9,0,F-.6,.6,8.9,'#cfab98')
    column(kit,s*2.7,11.4,F,.45,7.2)
    openings(kit,front,.02,0,[s*8.6],0,1.8,3.6,{frame:stone})
    pane(kit,stone,front,.1,0,s*8.6,6,1.9,2)
    pane(kit,'#b8a98e',front,-.2,0,s*4,13,1.1,3,'arch')
    spike(kit,s*11.4,11.4,F+1,.65,6.4)
    spike(kit,s*7,19.5,F+1.2,.5,5.4)
    statue(kit,s*5.2,20.3,F+.9)
    statue(kit,s*2.7,21.4,F+.9)
  }
  statue(kit,0,22.8,F+.9,3)
  slab(stone,0,8.9,F-.7,7.4,1.3,1.4)
  tympan(kit,pale,stone,0,10.2,F-1.2,7.4,1.7,1.6)
  openings(kit,front,.02,0,[0],0,2.6,5.4,{frame:stone})
  openings(kit,front,-.25,0,[0],12.6,2.8,4.2,{shape:'disc',frame:white})
  // Transept, choir and the leaded dome.
  slab(cream,0,foot,6.5,28,18-foot,13)
  slab(stone,0,17.4,6.5,28.6,.7,13.6)
  hip(0,18,6.5,28,13,3,tile)
  for(const s of [-1,1]){
    slab(cream,s*16,foot,5.5,5,9-foot,12)
    hip(s*16,9,5.5,5,12,1.3,tile)
    openings(kit,cross,14,s*PI/2,[0],11.4,3.4,4,{shape:'arch',frame:stone})
  }
  slab(cream,0,foot,17,12,16.5-foot,9)
  hip(0,16.5,17,12,9,2.4,tile)
  loft(kit,cream,[0,21],10,[[6,foot],[6,13]])
  loft(kit,tile,[0,21],10,[[6.5,13],[0,16]])
  loft(kit,cream,cross,12,[[6.7,18],[6.7,22.4],[7.2,22.8],[7.2,23.3]])
  for(const k of range(8))pane(kit,dark,cross,7,k*PI/4,0,20.2,1.5,1.9)
  loft(kit,lead,cross,12,[[6.8,23.3],[6.5,25.6],[5.3,27.9],[3.2,29.6],[1.5,30.3]])
  loft(kit,stone,cross,8,[[1.4,30.2],[1.3,33],[1.8,33.2],[1,34.3],[.3,35.8]])
  for(const k of range(8))pane(kit,dark,cross,1.4,k*PI/4,0,30.8,.6,2,'arch')
  vane(kit,0,35.6,6.5,2.8)
  // Domed chapel on the south side.
  slab(cream,-14.6,foot,-9.5,6,7.4-foot,7)
  slab(stone,-14.6,7.4,-9.5,6.6,.6,7.6)
  loft(kit,verdigris,[-14.6,-9.5],8,[[2.8,8],[2.2,9.4],[.6,10.2]])
  loft(kit,stone,[-14.6,-9.5],6,[[.5,10.1],[.5,11.4],[0,12.6]])

  // Brick bell tower of 1400 to 1418.
  square(kit,'#bd7d48',bell,7.2,foot,38)
  for(const y of [8,14.5,21,27,37.2])square(kit,'#8d4d35',bell,7.5,y,y+.4)
  for(const a of SIDES){
    for(const y of [10.4,16.9,23.4])pane(kit,dark,bell,3.7,a,0,y,.75,2.1,'arch')
    pane(kit,'#f3efe2',bell,3.7,a,0,28.4,3.5,3.5)
    pane(kit,dark,bell,3.8,a,0,30,.2,1.5)
    pane(kit,dark,bell,3.8,a,.5,30,1.1,.2)
    pane(kit,dark,bell,3.7,a,0,32.7,3.4,4,'arch')
    rib(kit,stone,bell,3.75,a,0,32.7,.35,2.8,.25)
  }
  square(kit,'#6f4a3a',bell,8.2,38,38.6)
  loft(kit,'#9c5a40',bell,12,[[2.9,38.6],[.25,49.6]])
  vane(kit,...[bell[0],49.4,bell[1]],3)
}

// Legnano

function magno(kit,foot){
  const {slab,hip}=kit,F=-19.4,raw='#b28c6c',course='#9c7053',front=[0,F]
  const middle=[0,-2],bell=[-13,-12.6]
  // Bare brick front as it stood until 1911, without the later pediments and end bay.
  for(const s of [-1,1]){
    aisle(kit,foot,raw,tile,0,s,4.6,9.7,F,-9,8.6,12)
    for(const u of [9.1,5.3])rib(kit,course,front,.02,0,s*u,0,1,8.4,.4)
    rib(kit,course,front,.05,0,s*7.2,8.1,5.2,.5,.5)
    pane(kit,dark,front,.1,0,s*7.2,0,1.7,3.2)
    openings(kit,front,0,0,[s*7.2],5.6,1.3,1.3,{shape:'disc',frame:course})
    rib(kit,course,front,.3,0,s*4.1,0,1.1,14.4,.5)
  }
  slab(raw,0,foot,F+5,9.4,16-foot,10.6)
  slab('#d9c7a6',0,14.5,F-.3,9,.8,.3)
  slab(course,0,15.4,F+5,10,.7,11.2)
  hip(0,16.1,F+6.6,8.4,7.4,1.3,tile)
  slab(raw,0,16.1,F+.4,9.6,.8,1)
  for(const s of [-1,1])slab(course,s*4.3,16.1,F+.3,1.2,1.5,1.2)
  rib(kit,course,front,.4,0,0,8.2,9.6,.5,.5)
  openings(kit,front,.32,0,[0],10.2,2.3,2.3,{shape:'disc',frame:course})
  pane(kit,'#d9c7a6',front,.42,0,0,13,3.4,1.2)
  openings(kit,front,.32,0,[0],0,2.2,4.2,{frame:'#cbb591'})
  tympan(kit,raw,course,0,4.9,F-.8,4,.9,.6)
  // Cross arms rise between low corner chapels.
  slab(raw,0,foot,-1.5,25,10.4-foot,19)
  hip(0,10.4,-1.5,25,19,2,tile)
  for(const [w,l,z] of [[27,11,-2],[11,24,0]]){
    slab(raw,0,foot,z,w,15-foot,l)
    slab(course,0,14.4,z,w+.5,.6,l+.5)
    hip(0,15,z,w,l,2,tile)
  }
  slab(raw,0,foot,13,18,9.8-foot,12)
  hip(0,9.8,13,18,12,2,tile)
  slab(raw,0,foot,14.2,10,14.4-foot,10)
  hip(0,14.4,14.2,10,10,2.2,tile)
  slab(raw,14.8,foot,-2.5,4.6,9-foot,14)
  hip(14.8,9,-2.5,4.6,14,1.2,tile)
  slab(raw,-14.8,foot,4,4.6,9-foot,11)
  hip(-14.8,9,4,4.6,11,1.2,tile)
  for(const s of [-1,1]){
    openings(kit,[0,-2],13.5,s*PI/2,[0],10.6,2.8,2.8,{shape:'disc',frame:course})
    openings(kit,[0,-2],17.1,s*PI/2,s>0?[-4,2]:[4,8],4.5,1.6,1.6,{shape:'disc',frame:course})
  }
  openings(kit,[0,14.2],5,PI,[0],10.2,2.8,2.4,{shape:'arch',frame:course})
  for(const s of [-1,1])openings(kit,[0,13],6,PI,[s*7],5,1.6,1.6,{shape:'disc',frame:course})
  // Plastered octagon with seventeenth century window frames.
  loft(kit,raw,middle,8,[[9.7,13],[9.7,16.8]])
  loft(kit,'#dccdb0',middle,8,[[9.2,16.8],[9.2,22.2]])
  loft(kit,course,middle,8,[[9.7,22.1],[9.7,22.7]])
  for(const k of range(8)){
    const a=k*PI/4
    for(const s of [-1,1])rib(kit,'#c5a988',middle,9.2,a,s*3.35,16.8,.8,5.3,.4)
    pane(kit,'#c5a988',middle,9.3,a,0,18.9,2.3,2.5)
    pane(kit,'#e6dac0',middle,9.38,a,0,19,1.7,2)
    pane(kit,dark,middle,9.3,a,0,17,1.5,1.5,'disc')
    pane(kit,dark,middle,1.68,a,0,26,.75,3.1)
  }
  loft(kit,tile,middle,8,[[10.2,22.6],[1.7,25.8]])
  loft(kit,'#d9c9aa',middle,8,[[1.6,25.4],[1.6,29.6],[2.1,29.8],[2.1,30.1]])
  loft(kit,verdigris,middle,8,[[1.9,30.1],[1.6,31.2],[.8,32.1],[.2,32.8]])
  vane(kit,0,32.6,-2,3)

  // Bell tower of 1752 to 1791. The clock hung lower than it does now.
  const red='#ba8558'
  square(kit,grey,bell,8.8,foot,1.4)
  square(kit,red,bell,8,1.4,29)
  square(kit,red,bell,7.5,29,41)
  for(const [y,w,h] of [[4,8.5,.4],[16.2,8.9,.9],[20.2,8.5,.4],[29,9,1],[34.2,8.1,.45]])square(kit,course,bell,w,y,y+h)
  for(const a of SIDES){
    for(const s of [-1,1]){
      rib(kit,'#cc9868',bell,4,a,s*3,1.4,1.5,27.6,.4)
      rib(kit,'#cc9868',bell,3.75,a,s*2.8,30,1.4,11,.4)
    }
    pane(kit,course,bell,4.1,a,0,15,3.6,1.4,'disc')
    pane(kit,course,bell,4.1,a,0,27.4,3.6,1.8,'disc')
    pane(kit,dark,bell,3.85,a,0,34.7,3,5.4,'arch')
    rib(kit,pale,bell,3.9,a,0,34.7,3,.9,.2)
  }
  clock(kit,bell,4.02,24.6,3)
  hip(bell[0],41,bell[1],9.2,9.2,1.4,'#6d5547')
  slab(red,bell[0],42.2,bell[1],1,1.2,1)
  vane(kit,bell[0],43.4,bell[1],2.8)
}

function castle(kit,foot){
  const {slab,hip,tree}=kit,F=-25,old='#bc8355',worn='#cb9767',keep=[0,F+4.6]
  const roundTower=(x,z)=>{
    loft(kit,old,[x,z],12,[[3.5,foot],[2.85,4.2],[2.85,12]])
    for(const k of range(6))pane(kit,dark,[x,z],2.95,k*PI/3,0,9.5,1,2.4)
    loft(kit,tile,[x,z],12,[[3.6,11.9],[0,13.6]])
  }
  // Curtain wall of about 1446. The two southern towers were already gone.
  for(const s of [-1,1]){
    slab(old,s*20.5,foot,F,31,5.2-foot,1.4)
    slab(old,s*36,foot,0,1.4,5.2-foot,50)
    roundTower(s*36,F)
    roundTower(s*36,25)
  }
  slab(old,0,foot,25,72,4-foot,1.4)
  // Gate keep with its merlons built up under the roof.
  slab(old,0,foot,keep[1],11,14.4-foot,15.4)
  slab(dark,0,14.4,keep[1],10.2,2.6,14.6)
  for(const s of [-1,1]){
    for(const z of [-7,-4.4,-1.7,1,3.7,7])slab(old,s*5,14.4,keep[1]+z,1,2.6,Math.abs(z)>6?1.4:1.3)
    for(const x of [-1.7,1.7])slab(old,x,14.4,keep[1]+s*7.2,1.6,2.6,1)
    pane(kit,dark,keep,7.78,0,s*1.7,6,.6,5.2)
    openings(kit,keep,5.5,s*PI/2,[-3,3],9.6,.8,1.6)
  }
  hip(0,17,keep[1],11,15.4,1.9,tile)
  pane(kit,worn,keep,7.8,0,0,0,4.6,5.4,'arch')
  pane(kit,dark,keep,7.9,0,0,0,3.6,4.6,'arch')
  pane(kit,white,keep,7.8,0,0,8.6,1.4,1.7)
  pane(kit,dark,keep,7.8,PI,0,0,3.6,4.6,'arch')
  openings(kit,keep,7.7,PI,[0],8,2,3.4,{frame:white})
  kit.chimney(3,17.4,keep[1]+4,2.6,worn)
  // Plastered chapel of San Giorgio beside the keep.
  slab(white,-10.5,foot,-17,8,7-foot,9)
  hip(-10.5,7,-17,8,9,1.6,tile)
  for(const s of [-1,1])rib(kit,pale,[-10.5,-17],4.55,PI,s*3.4,0,1,6.6,.3)
  openings(kit,[-10.5,-17],4.5,PI,[0],4.2,2.8,1.7,{shape:'disc',frame:pale})
  pane(kit,wood,[-10.5,-17],4.62,PI,0,0,1.6,3)
  // Living quarters along the river side.
  for(const [z,l,h,c] of [[-14,16,9,worn],[-.5,11,11,old],[14.5,19,9.6,'#d9c3a0']]){
    slab(c,-30,foot,z,8.4,h-foot,l)
    hip(-30,h,z,8.4,l,2.2,tile)
    const n=Math.floor(l/4),us=range(n).map(i=>(i-(n-1)/2)*3.8)
    for(const s of [-1,1])for(const y of [1.2,5.6])openings(kit,[-30,z],4.2,s*PI/2,us,y,1.3,2.1)
  }
  kit.chimney(-30,12,-2,2.8,worn)
  // Cattle sheds and the farm range of 1883.
  gabled(kit,foot,worn,tile,30,-3,8,34,5.4,2)
  openings(kit,[30,-3],4,-PI/2,range(7).map(i=>(i-3)*4.6),0,3,4,{shape:'arch'})
  gabled(kit,foot,white,tile,6,19.5,8,38,7.4,2.2,true)
  for(const y of [1,4.6])openings(kit,[6,19.5],4,0,range(9).map(i=>(i-4)*4),y,1.2,1.9)
  tree(12,0,2,5,true)
  tree(-14,0,3,4.5,true)
  tree(17,0,-10,4)
}

// Castano Primo

function zenone(kit,foot){
  const {slab,hip}=kit,X=3.6,F=-24,plaster='#e8cd96',old='#b98f6d',front=[X,F],bell=[-13.2,-2.6]
  gabled(kit,foot,old,tile,X,F+20,13,38,14.6,3)
  for(const s of [-1,1]){
    aisle(kit,foot,old,tile,X,s,6.5,12.6,F+1.5,F+38,8.2,11)
    for(const z of [-10,2,10]){
      slab(plaster,X+s*12.2,foot,z,3.4,6-foot,6.5)
      hip(X+s*12.2,6,z,3.4,6.5,1,tile)
    }
    for(const u of [-11,-4,3,10])openings(kit,[X,-4],6.5,s*PI/2,[s*u],11.7,1.8,2)
  }
  slab(old,X,foot,F+42,11,13.6-foot,8)
  hip(X,13.6,F+42,11,8,2.2,tile)
  loft(kit,old,[X,F+44],10,[[4.8,foot],[4.8,10.6]])
  loft(kit,tile,[X,F+44],10,[[5.3,10.6],[0,13]])
  // Two-order front after Gallioni’s design of 1760.
  slab(stone,X,foot,F+.9,26,11.3-foot,1.8)
  slab(grey,X,10.3,F+.8,27,1,2.6)
  slab(stone,X,11.3,F+1,13.4,7,1.6)
  slab(grey,X,18.1,F+.9,14.6,.6,2.3)
  tympan(kit,plaster,grey,X,18.7,F+.1,14,2.9,1.8)
  for(const s of [-1,1]){
    sweep(kit,stone,X,s,6.6,12.2,11.6,17,F+.4,1.2)
    for(const u of [12.2,10.9,5.8,4.5])rib(kit,'#ddd2bd',front,.05,0,s*u,0,1,10.3,.4)
    for(const u of [6,4.5])rib(kit,'#ddd2bd',front,-.15,0,s*u,11.3,.9,6.8,.4)
    pane(kit,plaster,front,.1,0,s*8.4,.8,3.4,9.2)
    openings(kit,front,.1,0,[s*8.4],5.6,1.4,2.2,{frame:stone})
    openings(kit,front,.1,0,[s*8.4],0,1.6,3,{frame:stone,fill:wood})
    pane(kit,plaster,front,-.1,0,s*2.8,11.8,1.9,6)
    spike(kit,X+s*12.6,11.3,F+1,.45,3.4)
    spike(kit,X+s*6.6,18.9,F+1,.4,2.8)
    spike(kit,X+s*5,19.4,F+1,.4,2.8)
    // Statues of saints on tall pedestals flank the steps.
    slab(stone,X+s*12.4,0,F-.1,1.2,2.6,.9)
    statue(kit,X+s*12.4,2.6,F-.1,2.6)
  }
  pane(kit,plaster,front,.1,0,0,.4,7.6,9.6)
  openings(kit,front,-.1,0,[0],12.8,2.2,3.2,{frame:stone})
  rib(kit,stone,front,.4,0,0,0,4.4,6.4,.8)
  tympan(kit,plaster,grey,X,6.4,F-1,5.4,1.3,1.2)
  pane(kit,dark,front,.9,0,0,0,2.9,5.4,'arch')
  vane(kit,X,21.6,F+1,3)

  // Bell tower, raised in 1776.
  const panel='#c79f78'
  square(kit,'#ddcdaf',bell,6.8,foot,30.2)
  square(kit,stone,bell,7.4,30.2,30.7)
  square(kit,'#ddcdaf',bell,6.2,30.7,36.2)
  square(kit,stone,bell,7.9,36.2,37.2)
  for(const a of SIDES){
    for(const [y,h] of [[9,4.6],[14.6,5],[20.4,5]])pane(kit,panel,bell,3.5,a,0,y,3.6,h)
    pane(kit,panel,bell,3.5,a,0,26.2,3.6,3.6)
    pane(kit,dark,bell,3.6,a,0,17,.35,1.2)
    pane(kit,dark,bell,3.2,a,0,31,2.5,4.4,'arch')
    rib(kit,stone,bell,3.2,a,0,31,2.5,.8,.2)
    for(const s of [-1,1])rib(kit,stone,bell,3.15,a,s*2.4,30.7,.9,5.5,.3)
  }
  clock(kit,bell,3.6,28,3)
  loft(kit,'#ddcdaf',bell,8,[[2.9,37.2],[2.7,39.2],[3.1,39.4],[3.1,39.7]])
  for(const a of SIDES)pane(kit,dark,bell,2.95,a,0,37.7,.9,.9,'disc')
  for(const [x,z] of corners(...bell,3.2))spike(kit,x,37.2,z,.25,1.7)
  loft(kit,lead,bell,8,[[3,39.7],[2.5,40.6],[1.6,41.6],[.95,43.2],[.7,44.6],[.95,44.8],[.6,45.5],[.1,46]])
  vane(kit,bell[0],45.8,bell[1],3)
}

function rusconi(kit,foot){
  const {slab,hip,chimney}=kit,yellow='#e2b95e',trim='#edcf88',shut='#59432f'
  const Z=14,front=[0,Z],bays=range(5).map(i=>10+i*4.1)
  slab(yellow,0,foot,Z,58,12.8-foot,14)
  slab(trim,0,12.3,Z,58.5,.5,14.5)
  hip(0,12.8,Z,58,14,3.4,'#b0553a')
  for(const a of [0,PI])for(const s of [-1,1])for(const [y,h] of [[.8,2.7],[5.4,2],[8.9,2.5]])
    openings(kit,front,7,a,(a?[2.2,6,...bays]:bays).map(u=>s*u),y,1.7,h,{frame:trim,fill:shut})
  // Double loggia: three arches below and an open gallery above.
  slab(yellow,0,foot,Z-7.6,16,13-foot,1.6)
  slab(trim,0,6.1,Z-7.7,16.4,.5,2)
  slab(trim,0,12.2,Z-7.7,16.6,.8,2.2)
  slab('#d8c7a0',0,13,Z-7.6,16,1.3,1.4)
  const loggia=[0,Z-8.4]
  pane(kit,'#4a3a29',loggia,.1,0,0,7.1,13.2,4.9)
  for(const u of [-4.2,0,4.2])pane(kit,'#5e4a30',loggia,.1,0,u,0,3.7,5.6,'arch')
  for(const u of [-6.3,-2.1,2.1,6.3])for(const [y,h] of [[0,3.8],[7.9,4.2]])column(kit,u,y,Z-8.75,.3,h)
  rib(kit,stone,loggia,.35,0,0,6.7,13.2,.9,.25)
  tympan(kit,trim,stone,0,14.3,Z-8.2,4.6,1.5,1)
  for(const [x,z] of [[-22,4],[-14,-3],[-9,-3],[9,-3],[17,3],[25,2]])chimney(x,13.6,Z+z,2.8,'#d9c9aa',1.2,1.2)
  // Lower side wings and the gated wall enclose the entrance court.
  for(const s of [-1,1]){
    slab('#d9b671',s*25,foot,-7.4,10,7.4-foot,29)
    hip(s*25,7.4,-7.4,10,29,2.1,tile)
    for(const y of [.9,4.6])openings(kit,[s*25,-7.4],5,-s*PI/2,range(6).map(i=>(i-2.5)*4.4),y,1.4,2,{frame:trim,fill:shut})
    for(const y of [.9,4.6])openings(kit,[s*25,-7.4],5,s*PI/2,range(6).map(i=>(i-2.5)*4.4),y,1.4,2,{fill:shut})
    openings(kit,[s*25,-7.4],14.5,0,[-2,2],4.6,1.4,2,{frame:trim,fill:shut})
    slab('#c9b493',s*11.8,foot,-21.4,16.6,2.8-foot,.6)
    slab(stone,s*3.4,foot,-21.4,1.1,4.4-foot,1.1)
    spike(kit,s*3.4,4.4,-21.4,.4,1.4)
  }
  for(let x=-2.6;x<=2.6;x+=.65)slab(dark,x,0,-21.4,.1,3.4,.1)
  kit.tree(13,0,-12,3.6)
  kit.tree(-13,0,-12,3.6)
}

// Cuggiono

function giorgio(kit,foot){
  const {slab,hip,b}=kit,F=-29,W=F+5,pink='#e3b99b',front=[0,W],bell=[8,23.2]
  gabled(kit,foot,pink,tile,0,W+14.5,13.6,28,15.8,2.8)
  for(const s of [-1,1]){
    aisle(kit,foot,pink,tile,0,s,6.8,10,W+.6,W+28,8.6,10.6)
    openings(kit,[0,W+14.5],6.8,s*PI/2,[-9,-3,3,9],11.6,2.4,2.4,{shape:'arch'})
    openings(kit,[0,W+14.5],10,s*PI/2,[-9,-3,3,9],4.4,1.8,2.6,{frame:pale})
  }
  // Transept bay, choir and apse.
  slab(pink,0,foot,W+35.6,23,9.6-foot,17)
  hip(0,9.6,W+35.6,23,17,1.6,tile)
  gabled(kit,foot,pink,tile,0,W+35.6,14,22,15.8,2.8,true)
  for(const s of [-1,1])openings(kit,[0,W+35.6],11.5,s*PI/2,[0],10.6,3.4,3.2,{shape:'arch',frame:pale})
  slab(pink,-1.4,foot,W+46.4,10,14.4-foot,8)
  hip(-1.4,14.4,W+46.4,10,8,2,tile)
  loft(kit,pink,[-1.4,W+50.4],10,[[4.6,foot],[4.6,11.6]])
  loft(kit,tile,[-1.4,W+50.4],10,[[5.1,11.6],[0,13.8]])
  // Bossi’s front, finished in 1845.
  slab(pink,0,foot,W+.6,20.2,9-foot,1.8)
  slab(stone,0,8.9,W+.5,21,.7,2.4)
  slab(pale,0,9.6,W+.6,20.4,1.3,1.8)
  slab(pink,0,9.6,W+.8,14.2,7,2)
  slab(stone,0,16.2,W+.7,15,.8,2.8)
  tympan(kit,pink,stone,0,17,W-.3,14.8,3.2,2.2)
  for(const y of [1.6,3.2,4.8,6.4,8])for(const s of [-1,1])rib(kit,'#cfa384',front,.32,0,s*8.6,y,2.7,.1,.2)
  for(const u of [-6.4,-4.9,-2.2,2.2,4.9,6.4])column(kit,u,11.2,W-.35,.4,5.1,pale)
  openings(kit,front,.25,0,[0],11.4,2.9,4.2,{shape:'arch',frame:pale})
  for(const s of [-1,1]){
    pane(kit,'#a98a72',front,.35,0,s*3.6,11.6,.9,2.4,'arch')
    pane(kit,pale,front,.35,0,s*3.6,14.6,1.6,.8)
    openings(kit,front,.35,0,[s*4.4],0,1.7,3.6,{frame:stone,fill:wood})
    for(const u of [8,9,10])statue(kit,s*u*.98,10.9,W+.6,2.2)
    statue(kit,s*6.6,17.2,W+.2,2.8)
    statue(kit,s*6.4,11.3,F+1.2,2.5)
  }
  statue(kit,0,20.4,W+.2,3.2)
  openings(kit,front,.35,0,[0],0,2.4,5,{frame:stone})
  // Ionic porch.
  slab(grey,0,foot,F+2.9,15.6,.25-foot,5)
  steps(kit,grey,foot,F+.4,15.6,.25)
  for(const u of [-6.6,-2.4,2.4,6.6])column(kit,u,.2,F+1.3,.62,8.2,'#d9d0c0')
  slab(pale,0,8.4,F+3,14.8,1.6,4.6)
  slab(stone,0,10,F+2.9,15.8,.4,5.4)
  slab(pale,0,10.4,F+3,14.4,.9,4.4)
  b.box('#b99a58',0,13.1,F+1.2,.25,3.6,.25)
  b.box('#b99a58',0,13.9,F+1.2,1.8,.25,.25)

  // Bell tower with its stepped onion cap, 65 metres to the cross.
  const red='#c08656',cap='#5a4a40'
  square(kit,red,bell,6.2,foot,41)
  for(const y of [12,22,32])square(kit,'#94573e',bell,6.6,y,y+.5)
  for(const a of SIDES){
    for(const y of [16,26])pane(kit,dark,bell,3.2,a,0,y,.7,2,'arch')
    pane(kit,pale,bell,3.2,a,0,35.4,4,4.6)
    pane(kit,dark,bell,2.95,a,0,43.2,3,5.4,'arch')
    rib(kit,dark,bell,3,a,0,42.6,3,1,.12)
    for(const s of [-1,1])rib(kit,white,bell,2.85,a,s*2.3,42,1,7.6,.4)
  }
  clock(kit,bell,3.2,37.7,3.4)
  square(kit,stone,bell,7.4,41,42)
  square(kit,'#ead2aa',bell,5.6,42,49.6)
  square(kit,stone,bell,7.4,49.6,50.7)
  loft(kit,red,bell,8,[[2.4,50.7],[2.4,52]])
  loft(kit,cap,bell,8,[[2.6,51.8],[3,52.5],[2.9,53.3],[2.1,54.3],[1.7,55.6],[1.95,56.1],[1.5,56.9],[1.1,58.2],[1.2,58.9],[.6,59.8],[.25,61]])
  loft(kit,cap,bell,6,[[.2,60.9],[.55,61.4],[.2,61.9]])
  vane(kit,bell[0],61.8,bell[1],3.2)
}

function annoni(kit,foot){
  const {slab,hip,chimney}=kit,yellow='#e6c069',trim='#d5c6a4',shut='#7d899b',Z=17
  const front=[0,Z],bays=range(9).map(i=>[-15.6,-11.8,-8,-3.9,0,3.9,8,11.8,15.6][i])
  slab(yellow,0,foot,Z,36.4,17-foot,16)
  slab(pale,0,foot,Z,36.7,1-foot,16.3)
  for(const y of [8.6,9.8])slab(trim,0,y,Z,36.8,.3,16.4)
  slab(trim,0,16.3,Z,37.4,.7,17)
  hip(0,17,Z,36.4,16,3,tile)
  const outer=bays.filter(u=>Math.abs(u)>5)
  for(const a of [0,PI]){
    openings(kit,front,8,a,outer,2,1.5,3,{frame:trim,fill:shut})
    openings(kit,front,8,a,outer,6.4,1.3,1.3,{frame:trim,fill:shut})
    openings(kit,front,8,a,bays,10.3,1.6,2.8,{frame:trim,fill:shut})
    openings(kit,front,8,a,bays,14.3,1.3,1.4,{frame:trim,fill:shut})
  }
  for(const s of [-1,1])for(const [y,h] of [[2,3],[6.4,1.3],[10.3,2.8],[14.3,1.4]])
    openings(kit,front,18.2,s*PI/2,s>0?[4,0,-4].slice(y<9?2:0):[-4,0,4].slice(y<9?2:0),y,1.5,h,{frame:trim,fill:shut})
  // Granite entrance with four Doric supports.
  slab(stone,0,8.1,Z-8.2,13.4,.9,1)
  pane(kit,'#33302c',front,8.1,0,0,1,11.6,7.2)
  for(const u of [-6,-2.1,2.1,6])column(kit,u,1,Z-8.45,.5,7.1)
  for(const i of range(3))slab(stone,0,foot,Z-9-i*.5,12.6,1-i*.33-foot,1.4)
  for(const s of [-1,1])statue(kit,s*7.1,0,Z-9.6,2)
  // Garden terrace.
  openings(kit,front,8,PI,[-3.9,0,3.9],.8,1.7,4,{frame:trim,fill:shut})
  slab(stone,0,foot,Z+8.9,13,.8-foot,2)
  for(const [x,z] of [[-10,-3],[-3,-4],[3,2],[8,-3],[13,3]])chimney(x,18.4,Z+z,2.8,yellow,1.2,1.2)
  // Two-storey service wings run forward on both sides of the court.
  for(const s of [-1,1]){
    slab(yellow,s*22.4,foot,-5,8.6,7.6-foot,42)
    hip(s*22.4,7.6,-5,8.6,42,2.2,tile)
    for(const y of [1.1,4.8]){
      openings(kit,[s*22.4,-5],4.3,-s*PI/2,range(9).map(i=>(i-4)*4.4).filter(u=>y>4||Math.abs(u)>1),y,1.3,1.9,{fill:shut})
      openings(kit,[s*22.4,-5],4.3,s*PI/2,range(9).map(i=>(i-4)*4.4),y,1.3,1.9,{fill:shut})
      openings(kit,[s*22.4,-5],21,0,[-1.8,1.8],y,1.3,1.9,{fill:shut})
    }
    pane(kit,dark,[s*22.4,-5],4.45,-s*PI/2,0,0,3,3.7,'arch')
    chimney(s*22.4,8.6,-12,2.4,yellow,1.1,1.1)
    chimney(s*22.4,8.6,4,2.4,yellow,1.1,1.1)
    column(kit,s*3.4,0,-25,.6,4)
    loft(kit,stone,[s*3.4,-25],6,[[.3,4],[.6,4.6],[.3,5.2]])
    slab(pale,s*11,foot,-25,14.4,.8-foot,.5)
    slab(dark,s*11,2.7,-25,14.4,.12,.12)
    for(let x=4.6;x<18;x+=1)slab(dark,s*x,.8,-25,.1,2.2,.1)
  }
  loft(kit,stone,[0,-3],14,[[3.4,-.2],[3.4,.55]])
  loft(kit,'#6c8a86',[0,-3],14,[[2.8,.5],[2.8,.65]])
}

// Magenta

function martino(kit,foot){
  const {slab,hip}=kit,F=-42.3,red='#c58755',deep='#a66941',lime='#e3d8be',front=[0,F],mid=[0,9.8]
  gabled(kit,foot,red,tile,0,-22.8,14,39,23,3.2)
  const bays=range(6).map(i=>-16.2+i*6.5)
  for(const s of [-1,1]){
    aisle(kit,foot,lime,tile,0,s,7,12.9,F+.3,-3.3,12.6,15.2)
    openings(kit,[0,-22.8],12.9,s*PI/2,bays.map(u=>s*u),8.4,3.2,2.6,{shape:'arch'})
    openings(kit,[0,-22.8],7,s*PI/2,bays.map(u=>s*u),18,3,2.2,{shape:'arch',fill:'#c9b795'})
    for(const u of [-19.4,-13,-6.5,0,6.5,13,19.2]){
      rib(kit,'#d2c4a4',[0,-22.8],12.95,s*PI/2,u,0,1,12.2,.5)
      pane(kit,deep,[0,-22.8],7.12,s*PI/2,u,15,1,7.8)
    }
  }
  // The front was left as rough brick until the stone facing of 1932 to 1959.
  slab(red,0,foot,F+.6,26.9,15-foot,1.6)
  slab(red,0,15,F+.6,14.8,8.2,1.6)
  tympan(kit,red,deep,0,23.2,F-.1,14.8,3.4,1.5)
  for(const u of [-12.7,-6.7,6.7,12.7])rib(kit,deep,front,.25,0,u,0,1.4,15,.5)
  for(const u of [-6.7,6.7])rib(kit,deep,front,.25,0,u,15,1.4,8,.5)
  for(const [y,w] of [[7.4,27],[14.6,27],[22.8,15]])rib(kit,deep,front,.25,0,0,y,w,.5,.6)
  openings(kit,front,.2,0,[0],16.2,4,4,{shape:'disc',frame:deep})
  openings(kit,front,.2,0,[0],0,3.2,6,{frame:lime,fill:wood})
  openings(kit,front,.2,0,[-9.6,9.6],0,2.2,4.2,{frame:lime,fill:wood})
  openings(kit,front,.2,0,[-9.6,9.6],9,2.2,3,{shape:'arch',frame:deep})
  slab(grey,0,foot,F-.3,26,.4-foot,1.4)
  // Transept with an apse at each end, choir and sacristies.
  gabled(kit,foot,red,tile,0,9.8,15.4,31,22.4,3.2,true)
  for(const s of [-1,1]){
    loft(kit,lime,[s*16.2,9.8],12,[[5.9,foot],[5.9,12]])
    loft(kit,tile,[s*16.2,9.8],12,[[6.4,12],[0,15]])
    openings(kit,mid,15.5,s*PI/2,[0],16.2,3.4,3.4,{shape:'disc',frame:lime})
    slab(lime,s*11.5,foot,27,9,8.6-foot,17)
    hip(s*11.5,8.6,27,9,17,1.8,tile)
    openings(kit,[s*11.5,27],4.5,s*PI/2,[-5,0,5],2.6,1.6,3)
    openings(kit,[0,24],7,s*PI/2,[-1,6],15,2.4,3.6,{shape:'arch'})
  }
  gabled(kit,foot,red,tile,0,24,14,18,21,3)
  loft(kit,red,[0,33.4],12,[[6.6,foot],[6.6,17.4]])
  loft(kit,tile,[0,33.4],12,[[7.2,17.4],[0,21]])
  for(const k of [-1,0,1])openings(kit,[0,33.4],6.6,PI+k*PI/3,[0],11,1.8,4,{shape:'arch'})
  // Drum and copper roof under the gilded Redeemer.
  loft(kit,lime,mid,16,[[7.7,22],[7.7,28],[8.1,28.2],[8.1,28.6],[7.4,28.7],[7.4,35.8],[8.4,36.2],[8.4,36.6],[7.8,36.7],[7.8,38.3]])
  for(const k of range(16)){
    const a=k*PI/8
    for(const u of [-.62,.62])pane(kit,dark,mid,7.5,a,u,29.4,.95,5,'arch')
    rib(kit,white,mid,7.55,a+PI/16,0,28.7,.6,7.2,.5)
    if(k%2){
      const [x,z]=on(mid,7.8,a+PI/16)
      spike(kit,x,38.2,z,.3,2.2,lead)
    }
  }
  loft(kit,verdigris,mid,16,[[7.4,38.3],[2.6,44.6]])
  loft(kit,stone,mid,8,[[2.8,44.3],[2.8,45.6],[1.7,45.7],[1.7,49.8],[2.3,50.1],[2.3,50.5]])
  for(const k of range(8))pane(kit,dark,mid,1.8,k*PI/4,0,46,.75,3.5,'arch')
  loft(kit,verdigris,mid,8,[[2.2,50.5],[1.1,51.5],[.5,53.2]])
  statue(kit,0,53.1,9.8,4.4,kit.gold)
  slab(kit.gold,.7,55,9.8,.2,3.4,.2)
  slab(kit.gold,.7,57.4,9.8,1.5,.2,.2)
}

function ossuary(kit,foot){
  const {slab}=kit,axis=[0,0],rock='#a3987f',angera='#e0c28c',relief='#ece2c8'
  square(kit,grey,axis,13.4,foot,.3)
  square(kit,grey,axis,12.2,.3,.7)
  square(kit,rock,axis,10,.7,5.6)
  for(const y of [1.9,3.1,4.3])square(kit,'#8b816a',axis,10.2,y,y+.14)
  square(kit,'#d3a37f',axis,10.3,5.6,6)
  square(kit,angera,axis,9.4,6,7.2)
  square(kit,angera,axis,8.7,7.2,8.4)
  square(kit,'#d3a37f',axis,8.9,8.4,8.7)
  // Tapering obelisk with the same reliefs on its four sides.
  const r=y=>4-(y-8.7)*1.15/22.6
  loft(kit,angera,axis,4,[[4,8.7],[r(31.3),31.3]])
  loft(kit,'#d3a37f',axis,4,[[3.05,31.3],[3.05,31.7]])
  for(const [i,y] of range(4).map(i=>[i,31.7+i*.8]))loft(kit,relief,axis,4,[[2.9-i*.72,y],[2.45-i*.72,y+.8]])
  const slanted=(c,a,y0,y1,w0,w1,d)=>{
    const at=(u,y)=>{const [x,z]=on(axis,r(y)+d,a,u);return [x,y,z]}
    kit.b.face(c,at(-w0/2,y0),at(w0/2,y0),at(w1/2,y1),at(-w1/2,y1))
  }
  for(const a of SIDES){
    for(const s of [-1,1]){
      const strip=(u0,u1,y)=>{const [x,z]=on(axis,r(y)+.12,a,s*u0),[p,q]=on(axis,r(y)+.12,a,s*u1);return [[x,y,z],[p,y,q]]}
      const [p,q]=strip(3.4,3.95,8.8),[k,m]=strip(2.35,2.85,31.2)
      kit.b.face('#edd39f',p,q,m,k)
    }
    slanted(relief,a,12,15.4,6.4,6,.12)
    slanted('#c8b994',a,12.6,14.8,4,3.4,.2)
    slanted(relief,a,20.6,22.8,5.4,5.2,.12)
    for(const u of [-1.9,-.95,0,.95,1.9])pane(kit,'#a99a78',axis,r(21.4)+.2,a,u,21.6,.6,.6,'disc')
    pane(kit,'#f3ead2',axis,r(27)+.14,a,0,26.2,1.6,1.6)
    pane(kit,'#f3ead2',axis,r(27)+.18,a,0,25.85,2.3,2.3,'diamond')
    pane(kit,dark,axis,r(27)+.28,a,0,26.5,1,1,'disc')
    pane(kit,dark,axis,4.12,a,0,9.4,2.4,1.2)
    rib(kit,'#b9c4a8',axis,5,a,0,.7,2.4,3.6,.4)
    pane(kit,dark,axis,5.3,a,0,.7,1.4,2.9)
    slab(grey,...(a%PI?[Math.sign(a)*6,foot,0,1.4,.6-foot,3.6]:[0,foot,a?6:-6,3.6,.6-foot,1.4]))
  }
}

// Trecate

function assunta(kit,foot){
  const {slab,hip,b}=kit,F=-27.8,W=F+5.4,buff='#dfc89f',trim='#b58f67',front=[0,W],mid=[0,10.2]
  const bell=[8.4,W+6]
  gabled(kit,foot,buff,tile,0,W+13.5,12,26,16,2.8)
  for(const s of [-1,1]){
    aisle(kit,foot,buff,tile,0,s,6,13,W+.6,W+27,9.4,12)
    openings(kit,[0,W+13.5],13,s*PI/2,[-9,-3,3,9],5.4,2.4,2,{shape:'arch'})
    openings(kit,[0,W+13.5],6,s*PI/2,[-3,3,9].map(u=>s*u),12.9,2.2,1.9,{shape:'arch'})
  }
  // Melchioni’s front of 1826 behind its seven-arched porch.
  slab(buff,0,foot,W+.6,26.4,11.4-foot,1.6)
  slab(trim,0,11.3,W+.6,27,.5,2)
  slab(buff,0,11.4,W+.6,12.4,4.8,1.6)
  slab(trim,0,16,W+.5,13.4,.6,2.4)
  tympan(kit,buff,trim,0,16.6,W-.2,13.4,2.9,2)
  for(const s of [-1,1]){
    sweep(kit,buff,0,s,6.2,10.4,11.8,15.8,W+.1,1.2)
    pane(kit,trim,front,.32,0,s*5.7,8.8,.8,7.2)
    for(const u of [9.6,12.7])pane(kit,trim,front,.32,0,s*u,8.8,.7,2.5)
  }
  rib(kit,trim,front,.25,0,0,11.4,11,.3,.2)
  pane(kit,trim,front,.3,0,0,11.7,4.6,2.6,'arch')
  pane(kit,'#c9ab80',front,.4,0,0,11.7,3.5,2,'arch')
  openings(kit,front,.3,0,[0],0,2.6,4.6,{frame:trim,fill:wood})
  openings(kit,front,.3,0,[-10.6,-7,7,10.6],0,1.6,3.4,{fill:wood})
  slab(trim,0,19.5,W+.4,.8,.9,.8)
  vane(kit,0,20.3,W+.4,2)
  // Porch: open arches between slim granite columns, with a lean-to roof.
  const pitch=4,P=F+.6
  for(const i of range(8)){
    const x=(i-3.5)*pitch
    if(i%7)column(kit,x,0,P,.32,3.7)
    else slab(buff,x+(i?.2:-.2),foot,P,.9,3.7-foot,.9)
    if(i===7)break
    const u=x+pitch/2,rad=pitch/2-.3
    for(const k of range(6)){
      const at=j=>[u-rad*cos(PI*j/6),3.7+rad*sin(PI*j/6)]
      const [p,q]=[at(k),at(k+1)]
      b.face(buff,[p[0],p[1],P-.3],[q[0],q[1],P-.3],[q[0],5.7,P-.3],[p[0],5.7,P-.3])
    }
    slab(buff,u-pitch/2,3.7,P,.6,2,.6)
  }
  slab(trim,0,5.7,P,28.6,.9,.7)
  slab(buff,0,6.6,P,28.6,.7,.7)
  for(const s of [-1,1])slab(buff,s*14.1,foot,F+3,.5,6.6-foot,4.4)
  b.face(tile,[-14.8,7.1,F-.1],[14.8,7.1,F-.1],[14.8,8.7,W+.1],[-14.8,8.7,W+.1])
  b.face(buff,[-14.4,6.6,F+.6],[14.4,6.6,F+.6],[14.4,6.6,W],[-14.4,6.6,W])
  for(const s of [-1,1])b.face(buff,[s*14.3,6.6,F+.3],[s*14.3,7.2,F+.3],[s*14.3,8.6,W],[s*14.3,6.6,W])
  slab(grey,0,foot,F+3,29,.12-foot,5.4)
  steps(kit,grey,foot,F+.3,27,.12)
  // The wall inside the porch stays in shadow.
  pane(kit,'#a88f6b',front,.24,0,0,.1,27.6,6.4)
  // Transept, choir and dome completed by Parrocchetti in 1899 to 1901.
  gabled(kit,foot,buff,tile,0,10.2,13,38,16.4,2.8,true)
  for(const s of [-1,1]){
    openings(kit,mid,19,s*PI/2,[0],11.4,3.4,2.6,{shape:'arch'})
    for(const u of [-6,6])for(const q of [0,PI])pane(kit,trim,mid,6.62,q,s*(u+12),0,.8,15.8)
    slab(buff,s*9.5,foot,19.2,8,8.4-foot,6)
    hip(s*9.5,8.4,19.2,8,6,1.4,tile)
  }
  slab(trim,0,15.8,10.2,38.6,.5,13.6)
  slab(buff,0,foot,20,12,15.4-foot,9)
  hip(0,15.4,20,12,9,2,tile)
  loft(kit,buff,[0,24],8,[[5.4,foot],[5.4,14]])
  loft(kit,tile,[0,24],8,[[5.9,14],[0,16.4]])
  const rose='#d9b893'
  loft(kit,rose,mid,12,[[6.7,16],[6.7,20],[6.2,20.4],[6.2,27.4],[7.1,27.9],[7.1,28.3],[6.4,28.4],[6.4,29.4]])
  for(const k of range(12)){
    const a=k*PI/6
    openings(kit,mid,6.15,a,[0],21.4,1.7,4.9,{shape:'arch',frame:pale})
    rib(kit,pale,mid,6.35,a+PI/12,0,20.4,.9,7.1,.5)
  }
  loft(kit,'#a4adaf',mid,12,[[6.2,29.4],[5.9,31.6],[4.9,34],[3.3,36],[1.6,37.2]])
  loft(kit,rose,mid,8,[[1.7,37],[1.35,37.6],[1.3,41],[1.8,41.3],[1.8,41.6]])
  for(const k of range(8))pane(kit,dark,mid,1.42,k*PI/4,0,38,.6,2.7)
  loft(kit,'#a4adaf',mid,8,[[1.6,41.6],[1.2,42.6],[.4,43.1]])
  statue(kit,0,43,10.2,2.8,grey)

  // Bell tower at the front, left of the door as you approach.
  const ochre='#dcb566'
  square(kit,ochre,bell,6.6,foot,34.6)
  for(const y of [28.4,34.6])square(kit,pale,bell,7.2,y,y+.6)
  for(const a of SIDES){
    openings(kit,bell,3.3,a,[0],19.4,1.7,2.4,{shape:'arch',frame:brick})
    for(const u of [-.95,.95])openings(kit,bell,3.3,a,[u],29.8,1.4,3.6,{shape:'arch'})
  }
  for(const [x,z] of corners(...bell,3))spike(kit,x,35.2,z,.3,1.8)
  loft(kit,'#a9684f',bell,12,[[2.5,35.2],[.45,45]])
  loft(kit,kit.gold,bell,6,[[.3,45],[.55,45.5],[.2,46]])
  vane(kit,bell[0],46,bell[1],1.8)
}

function townHall(kit,foot){
  const {slab,hip,chimney}=kit,front=[0,-7.4],wall='#e4dac2',trim='#cdbf9f',shut='#7a5c45'
  slab(wall,0,foot,0,62,11.6-foot,14.6)
  slab(trim,0,5.9,0,62.4,.5,15)
  slab(trim,0,11,0,63,.7,15.6)
  hip(0,11.7,0,62,14.6,3,'#b9603f')
  // Five groups of three arches. The middle group carries the pediment.
  for(const g of range(5)){
    const x=(g-2)*12.3
    for(const s of [-1,1])rib(kit,trim,front,.05,0,x+s*5.95,0,.75,11,.5)
    for(const i of [-1,0,1]){
      const u=x+i*3.75
      pane(kit,trim,front,.05,0,u,0,3.5,5.5,'arch')
      pane(kit,'#5a5044',front,.13,0,u,0,2.9,5.1,'arch')
      openings(kit,front,0,0,[u],7.4,1.3,2.1,{frame:pale,fill:shut})
      rib(kit,trim,front,.1,0,u,9.8,2.1,.3,.4)
      openings(kit,[0,7.3],0,PI,[u],7.4,1.3,2.1,{frame:pale,fill:shut})
      openings(kit,[0,7.3],0,PI,[u],1.2,1.3,2.4,{frame:pale,fill:shut})
      if(i<1)column(kit,u+1.875,0,front[1]-.35,.3,3.7,pale)
    }
  }
  tympan(kit,wall,trim,0,11.7,front[1]-.3,13.2,3.3,6)
  pane(kit,'#f3efe2',front,.5,0,0,12.2,1.5,1.5,'disc')
  slab(stone,0,6.4,front[1]-.6,5,.25,1.3)
  rib(kit,dark,front,1.2,0,0,6.6,5,.95,.1)
  for(const s of [-1,1])for(const y of [1.6,7.4])openings(kit,[0,0],31,s*PI/2,[-4,0,4],y,1.4,2.2,{frame:pale,fill:shut})
  for(const x of [-26,-15,-9,9,18,27])chimney(x,12.8,x%2?2.5:-2,2.4,'#d9c9aa',1.1,1.1)
}

export default objectDetails(plans,{
  'Busto Arsizio':{church:sanctuary,other:basilica},
  'Legnano':{church:magno,other:castle},
  'Castano Primo':{church:zenone,other:rusconi},
  'Cuggiono':{church:giorgio,other:annoni},
  'Magenta':{church:martino,other:ossuary},
  'Trecate':{church:assunta,other:townHall},
})
