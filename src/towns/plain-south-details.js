import plans from './plain-south.js'
import {objectDetails} from './compact.js'

const {sin,cos,PI,SQRT1_2,max,min}=Math
const brick='#ce9067',oldBrick='#b07853',marble='#f1e8d6',plaster='#dfd0ae',grey='#b9ae9a'
const tile='#b36a4d',oldTile='#9f5e47',dark='#2f3233',wood='#5f4130',verdigris='#5d9484'

// A wall as a function: u runs along it, y up, and o stands proud of it.
// turn is 0 for the front and PI/2 for the +x side.
const wall=(x,z,turn,d)=>(u,y,o=0)=>
  [x+cos(turn)*u+sin(turn)*(d+o),y,z+sin(turn)*u-cos(turn)*(d+o)]
const sides=(x,z,w,l)=>[wall(x,z,0,l/2),wall(x,z,PI/2,w/2),wall(x,z,PI,l/2),wall(x,z,-PI/2,w/2)]
const row=(n,step,draw)=>{for(let i=0;i<n;i++)draw((i-(n-1)/2)*step,i)}

function tools(kit,foot){
  const {b}=kit
  const quad=(f,c,u,y,w,h,o=.1)=>b.face(c,f(u-w/2,y,o),f(u+w/2,y,o),f(u+w/2,y+h,o),f(u-w/2,y+h,o))
  // An arched opening. A positive point makes it a pointed one.
  function bow(f,c,u,y,w,h,o=.1,point=0){
    const r=w/2,rise=min(h,r+point),s=y+h-rise,m=point?.64:SQRT1_2
    b.face(c,f(u-r,y,o),f(u+r,y,o),f(u+r,s,o),f(u+m*r,s+.72*rise,o),f(u,y+h,o),f(u-m*r,s+.72*rise,o),f(u-r,s,o))
  }
  function disc(f,c,u,y,r,o=.1,n=12){
    b.face(c,...Array.from({length:n},(_,i)=>f(u+r*cos(2*PI*i/n),y+r*sin(2*PI*i/n),o)))
  }
  // Corbel tables read as a row of teeth. y may rise from y0 to y1 under a gable.
  function teeth(f,c,u0,u1,y0,y1,h,n,o=.12){
    const at=t=>[u0+(u1-u0)*t,y0+(y1-y0)*t]
    for(let i=0;i<n;i++){
      const [p,q]=at(i/n),[r,s]=at((i+1)/n),[m,t]=at((i+.5)/n)
      b.face(c,f(p,q,o),f(r,s,o),f(m,t-h,o))
    }
  }
  const block=(c,x,z,w,l,top,base=foot)=>kit.slab(c,x,base,z,w,top-base,l)
  // Regular prism, frustum or pyramid. a is half the width across the flats.
  function prism(c,x,y,z,a,h,n=8,a2=a,cap=c){
    const k=cos(PI/n),at=(i,r,v)=>[x+r/k*sin((2*i+1)*PI/n),v,z+r/k*cos((2*i+1)*PI/n)]
    for(let i=0;i<n;i++){
      if(a2)b.face(c,at(i,a,y),at(i+1,a,y),at(i+1,a2,y+h),at(i,a2,y+h))
      else b.face(c,at(i,a,y),at(i+1,a,y),[x,y+h,z])
    }
    if(a2)b.face(cap,...Array.from({length:n},(_,i)=>at(i,a2,y+h)))
  }
  // Saddle roof with its two end triangles. The ridge runs in z, or in x if across.
  function gable(c,x,z,w,l,y,h,roof=tile,across=false,over=.6){
    const p=(u,v,t)=>across?[x+v,t,z+u]:[x+u,t,z+v],a=w/2+over,e=y-over*h/(w/2),d=l/2+over
    for(const s of [-1,1]){
      b.face(roof,p(s*a,-d,e),p(0,-d,y+h),p(0,d,y+h),p(s*a,d,e))
      b.face(c,p(-w/2,s*l/2,y),p(w/2,s*l/2,y),p(0,s*l/2,y+h))
    }
  }
  // Lean-to over a box: height ya along x0 (or z0) and yb along the far side.
  function lean(c,x0,x1,z0,z1,ya,yb,roof=tile,inZ=false){
    const lo=min(ya,yb),q=(x,z)=>inZ?(z===z0?ya:yb):(x===x0?ya:yb)
    block(c,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,lo)
    const r=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
    b.face(roof,...r.map(([x,z])=>[x,q(x,z)+.12,z]))
    for(let i=0;i<4;i++){
      const [s,t]=[r[i],r[(i+1)%4]],p=q(...s),v=q(...t)
      if(max(p,v)>lo)b.face(c,[s[0],lo,s[1]],[t[0],lo,t[1]],[t[0],v+.1,t[1]],[s[0],p+.1,s[1]])
    }
  }
  // Four ranges round a court under one mitred roof.
  function ring(c,x,z,w,l,depth,y,h,roof=tile,base=foot){
    for(const s of [-1,1]){
      block(c,x,z+s*(l-depth)/2,w,depth,y,base)
      block(c,x+s*(w-depth)/2,z,depth,l-2*depth,y,base)
    }
    const at=(i,k,v)=>[x+[-1,1,1,-1][i%4]*(w/2-k),v,z+[-1,-1,1,1][i%4]*(l/2-k)]
    for(let i=0;i<4;i++){
      b.face(roof,at(i,-.7,y-.2),at(i+1,-.7,y-.2),at(i+1,depth/2,y+h),at(i,depth/2,y+h))
      b.face(roof,at(i,depth/2,y+h),at(i+1,depth/2,y+h),at(i+1,depth+.7,y-.2),at(i,depth+.7,y-.2))
    }
  }
  // A concave scroll wall from the upper storey down to the outer edge.
  function volute(f,c,u0,y1,u1,y0,o=0,r=.7){
    const curve=Array.from({length:6},(_,i)=>{
      const t=i/5*PI/2
      return f(u1+(u0-u1)*(1-cos(t)),y0+(y1-y0)*(1-sin(PI/2-t)),o)
    })
    b.face(c,f(u0,y0,o),...curve)
    if(r)for(const d of [-.1,.1])disc(f,marble,u1+(u0-u1)*.2,y0+r,r,o+d,8)
  }
  const statue=(x,y,z,h=2.4,c=grey)=>{
    prism(c,x,y,z,h*.17,h*.8,4,h*.12)
    prism(c,x,y+h*.8,z,h*.08,h*.2,4,h*.06)
  }
  function cross(x,y,z,h=2){
    for(const f of [wall(x,z,0,0),wall(x,z,PI/2,0)]){
      quad(f,kit.iron,0,y,.2,h,0)
      quad(f,kit.iron,0,y+h*.6,h*.55,.2,0)
    }
  }
  // Square bell tower: string courses, one opening a side in the belfry, low tiled roof.
  function belltower(c,x,z,w,top,{belfry=5,open=w*.42,trim=c,bands=[],roof=1.6,cap=tile}={}){
    block(c,x,z,w,w,top)
    for(const y of [top-belfry-.5,...bands])kit.slab(trim,x,y,z,w+.4,.4,w+.4)
    kit.slab(trim,x,top-.5,z,w+.8,.6,w+.8)
    for(const f of sides(x,z,w,w))bow(f,dark,0,top-belfry+.5,open,belfry-1.4)
    prism(cap,x,top+.1,z,w/2+.8,roof,4,0)
  }
  return {quad,bow,disc,teeth,block,prism,gable,lean,ring,volute,statue,cross,belltower}
}

// Chiaravalle: the church as it stood between the tower restoration of 1905
// and the removal of the seventeenth-century front from 1918.
function ciribiciaccola(t,kit,x,z){
  const {quad,bow,teeth,prism,cross}=t,n=8
  const faces=a=>Array.from({length:n},(_,i)=>wall(x,z,i*PI/4,a))
  const pinnacles=(y,a,h)=>{
    for(let i=0;i<n;i++){
      const r=a/cos(PI/n),d=(i+.5)*PI/4
      prism(marble,x+r*sin(d),y,z+r*cos(d),.32,h,4,0)
    }
  }
  const ledge=(y,a,h=.45)=>prism(oldBrick,x,y,z,a,h)
  prism(brick,x,14,z,6.3,15.6)
  for(const f of faces(6.3)){
    bow(f,oldBrick,0,20.2,3.5,4.4,.1)
    for(const s of [-1,1])bow(f,dark,s*.62,20.8,1,2.9,.26)
    quad(f,marble,0,20.8,.2,2.2,.34)
    teeth(f,marble,-2.5,2.5,25.4,25.4,.55,5)
    row(4,1.15,u=>bow(f,dark,u,26.2,.88,2.3,.12))
    row(3,1.15,u=>quad(f,marble,u,26.2,.24,1.9,.2))
    teeth(f,marble,-2.5,2.5,29.2,29.2,.4,5)
  }
  for(const y of [25.5,29.2])ledge(y,6.55)
  pinnacles(29.6,6.1,2.1)
  prism(brick,x,29.6,z,4.3,2.7)
  prism(brick,x,32.3,z,4.6,1.7)
  for(const f of faces(4.3)){
    for(const s of [-1,1])bow(f,dark,s*.55,29.9,.86,1.9)
    quad(f,marble,0,29.9,.2,1.4,.18)
    teeth(f,marble,-1.7,1.7,32.25,32.25,.35,4,.14)
  }
  for(const f of faces(4.6)){
    row(3,1.05,u=>bow(f,dark,u,32.55,.6,.95))
    teeth(f,marble,-1.8,1.8,33.95,33.95,.3,4,.14)
  }
  ledge(33.8,4.85,.35)
  pinnacles(34.1,4.4,1.7)
  prism(brick,x,34.1,z,3.3,10.5)
  for(const f of faces(3.3)){
    for(const s of [-1,1])bow(f,dark,s*.52,35.9,.84,3)
    quad(f,marble,0,35.9,.2,2.4,.18)
    teeth(f,marble,-1.3,1.3,40.2,40.2,.45,4)
    row(3,.78,u=>bow(f,dark,u,41,.6,3))
    row(2,.78,u=>quad(f,marble,u,41,.2,2.7,.18))
  }
  ledge(40.2,3.5,.4)
  prism(brick,x,44.6,z,3.75,1.5)
  for(const f of faces(3.75)){
    teeth(f,marble,-1.5,1.5,45,45,.4,4)
    row(3,.9,u=>quad(f,dark,u,45.2,.5,.6))
  }
  pinnacles(46.1,3.5,1.2)
  prism('#8c4a34',x,46.1,z,2.1,7.3,8,.4)
  prism(marble,x,53.4,z,.5,1.2,8,.12)
  prism(kit.gold,x,54.4,z,.3,.5,6)
  cross(x,54.9,z,1.6)
}

function chiaravalle(kit,foot){
  const t=tools(kit,foot),{slab}=kit
  const {quad,bow,disc,teeth,block,prism,gable,lean,volute,cross,belltower}=t
  const x=3.2
  // Nave, aisles, transept with its eastern chapels, and square choir.
  block(brick,x,-7.8,12,42,15)
  gable(brick,x,-7.8,12,42,15,4.5)
  lean(brick,x+6,x+11,-29,13.2,12.6,9.6)
  lean(brick,x-11,x-6,-29,13.2,9.6,12.6)
  for(const s of [-1,1]){
    const upper=wall(x,-7.8,s*PI/2,6),lower=wall(x,-7.8,s*PI/2,11)
    row(4,10,u=>{bow(upper,dark,u,12.9,.9,1.7);if(s>0)bow(lower,dark,u,4.5,1.2,3.2)})
    teeth(upper,marble,-20.5,20.5,14.7,14.7,.6,18)
    teeth(lower,marble,-20.5,20.5,9.4,9.4,.6,18)
  }
  for(const z of [-24,-9,6])block(oldBrick,x+11.6,z,1.4,1.2,8)
  block(brick,0,18.7,42.8,11,14.2)
  gable(brick,0,18.7,11,42.8,14.2,4.3,tile,true,.4)
  lean(brick,-21.4,-2.3,24.2,28.7,11.8,9.6,tile,true)
  lean(brick,8.7,21.4,24.2,28.7,11.8,9.6,tile,true)
  block(brick,x,29.4,11,10.4,15)
  gable(brick,x,29.4,11,10.4,15,4.5)
  const east=wall(x,29.4,PI,5.2)
  row(3,2.4,u=>bow(east,dark,u,3.5,1,6.2))
  disc(east,marble,0,13,1.7);disc(east,dark,0,13,1.35,.18)
  for(const s of [-1,1])teeth(east,marble,s*5.5,0,14.9,19.3,.7,6)
  for(const s of [-1,1]){
    const end=wall(0,18.7,s*PI/2,21.4)
    row(2,4,u=>bow(end,dark,u,6,1.2,5))
    disc(end,dark,0,14.6,1)
    for(const v of [-1,1])teeth(end,marble,v*5.4,0,14.1,18.2,.7,6)
  }
  for(const u of [-17,-9,13,18])bow(wall(0,26.4,PI,2.3),dark,-u,5,1.2,3.4)
  // The polygonal chapel of San Bernardo beside the choir.
  prism(oldBrick,-17,foot,32,3.6,9-foot)
  prism(tile,-17,9,32,4,2.2,8,0)
  for(const a of [2,3,4,5])bow(wall(-17,32,a*PI/4,3.6),dark,0,4,1,3)
  ciribiciaccola(t,kit,x,18.7)

  // Portico and upper order of the old front.
  block(plaster,x,-31.9,22.2,5,9)
  const f=wall(x,0,0,34.4)
  slab(marble,x,7,-31.9,22.9,.6,5.6)
  slab(marble,x,8.8,-31.9,22.6,.3,5.4)
  for(const s of [-1,1]){
    bow(f,dark,s*8.75,0,3.1,6.2)
    quad(f,wood,s*5.5,0,1.5,4.1)
    quad(f,'#cbbb98',s*5.5,5,1.6,1.4)
    quad(f,dark,s*2.75,0,1.1,4.2)
    for(const u of [10.75,6.8,4.1])quad(f,marble,s*u,0,.7,7,.16)
    quad(f,marble,s*2,0,.5,4.5,.25)
    for(const u of [10.6,6.8,4.1])prism('#8f8a80',x+s*u,9.1,-33.9,.35,1.4,4,0)
  }
  bow(f,dark,0,0,3.4,6.4,.12)
  bow(f,wood,0,0,2,4.4,.2)
  block(plaster,x,-28.9,13.2,1.6,15.2,9)
  gable(plaster,x,-28.9,13.2,1.6,15.6,4,tile,false,.5)
  const g=wall(x,-28.9,0,.8)
  slab(marble,x,14.8,-28.9,14,.8,2.1)
  for(const s of [-1,1]){
    for(const u of [6.2,3.8])quad(g,marble,s*u,9,.7,5.8,.12)
    bow(g,grey,s*5,10.4,1.1,3)
    volute(g,plaster,s*6.6,13.6,s*10.6,9.1)
    kit.b.face(marble,g(s*7.1,15.5,.6),g(s*7.1,16,.6),g(0,20.1,.6),g(0,19.5,.6))
  }
  disc(g,marble,0,11.8,1.9,.12);disc(g,dark,0,11.8,1.45,.2)
  slab(plaster,x,19.4,-28.9,1.3,1.1,1.3)
  cross(x,20.5,-28.9,1.8)

  // Bell tower on the south aisle, the west range and the old cloister walk.
  belltower(brick,x-10.6,-22,4.7,24.6,{belfry:6,open:2.3,trim:marble,bands:[14.5],roof:1.4})
  const clock=wall(x-10.6,-22,0,2.35)
  disc(clock,marble,0,16.7,1.6);disc(clock,'#d9cfba',0,16.7,1.3,.16)
  cross(x-10.6,26,-22,1.5)
  lean('#c9ab84',-21.4,-7.9,-30,-20,4.8,8.6)
  bow(wall(-12,-25,0,5),dark,1.8,0,1.6,3.2)
  lean(brick,-11.8,-7.9,-19,13,4,6)
  row(5,6,u=>bow(wall(-9.8,-3,-PI/2,2),dark,u,.8,2.6,2.7,.1,.3))
}

function gatehouse(kit,foot){
  const t=tools(kit,foot),{slab,b,chimney}=kit
  const {quad,bow,disc,block,gable,lean,volute}=t
  const white='#e6decb',x=4,front=-21
  for(const s of [-1,1]){
    block(white,x+s*8.25,front+5,8.5,10,10)
    slab(marble,x+s*8.6,9.8,front+5,9,.8,11.4)
    gable(white,x+s*8.4,front+5,10.4,8.6,10.6,1.7,tile,true,.5)
  }
  block(white,x,front+4.9,8.1,10.2,13.2)
  slab(marble,x,12.9,front+4.9,9.4,.7,11.6)
  gable(white,x,front+5.2,8.4,10,13.6,1.2,tile,false,.5)
  const f=wall(x,0,0,-front)
  const arc=Array.from({length:7},(_,i)=>f(2.5*cos(PI*i/6),13.2+1.6*sin(PI*i/6),.35))
  b.face(marble,...arc)
  for(const s of [-1,1])volute(f,white,s*4,13,s*5.8,10.6,.1,0)
  bow(f,'#cfc5ae',0,11,1.9,1.7,.35)
  b.face(marble,f(-3.3,5.2,.9),f(3.3,5.2,.9),f(0,7.5,.9))
  for(const s of [-1,1]){
    b.face(grey,f(s*3.5,5.2,1.1),f(0,7.7,1.1),f(0,7.7,0),f(s*3.5,5.2,0))
    slab(marble,x+s*2.55,0,front-.4,1.1,5.2,.9)
    quad(f,dark,s*2.6,8.1,1.1,2)
    quad(f,wood,s*8.4,0,1.5,3.1,.16)
    quad(f,marble,s*8.4,0,2,3.5,.1)
    bow(f,marble,s*8.4,3.7,3,1.5,.5)
    quad(f,marble,s*8.4,5.8,2,2.7,.1);quad(f,'#d2c8b2',s*8.4,6.1,1.5,2.1,.18)
  }
  bow(f,marble,0,0,4.2,6,.95)
  bow(f,dark,0,0,3.4,5.4,1.05)
  bow(wall(x,front+5,PI,5),dark,0,0,3.4,5.4)
  bow(f,'#cfc5ae',0,7.8,1.9,1.7,.35)
  // The guest range runs back to the church. The first San Bernardo is opposite.
  block('#cbb48e',-3.5,5.5,10,33,7.4)
  gable('#cbb48e',-3.5,5.5,10,33,7.4,2.9)
  for(const s of [-1,1])row(7,4.5,u=>{
    const face=wall(-3.5,5.5,s*PI/2,5)
    quad(face,'#4b5148',u,4.5,1.2,1.8);quad(face,dark,u,.8,1.2,2)
  })
  chimney(-3,9.2,0,2.6,brick,.9,.9);chimney(-4,9.2,13,2.6,brick,.9,.9)
  lean('#d5c5a4',-13.9,-8.5,-20,-9,3.8,5.4)
  quad(wall(-11.2,-14.5,0,5.5),wood,0,0,1.4,2.4)
  block(brick,12,-5,6.4,11,6)
  gable(brick,12,-5,6.4,11,6,2.6)
  const chapel=wall(12,-5,PI,5.5)
  bow(chapel,marble,0,0,2,3.5);bow(chapel,dark,0,0,1.4,3,.18);disc(chapel,dark,0,5.6,.6)
  row(3,3,u=>bow(wall(12,-5,PI/2,3.2),dark,u,2,.8,2.4,.1,.3))
}

// Opera
function aiuto(kit,foot){
  const {quad,bow,block,prism,gable,lean,cross}=tools(kit,foot),{slab,b}=kit
  const cream='#e6dfc4',trim='#d3cbb4',nave=[0,-3.5,10.6,20]
  block(cream,...nave,14.6)
  gable(cream,...nave,14.6,2.7)
  lean(cream,-8.4,-5.3,-13.2,6,8,9.6)
  lean(cream,5.3,8.4,-13.2,6,9.6,8)
  const f=wall(0,0,0,13.5)
  slab(trim,0,14,-13.4,11.6,.7,1)
  b.face(trim,f(-5.9,14.7,.4),f(5.9,14.7,.4),f(0,17.7,.4))
  b.face(cream,f(-4.5,14.9,.5),f(4.5,14.9,.5),f(0,17.1,.5))
  for(const s of [-1,1]){
    slab(trim,s*4.6,0,-13.6,1.3,14,.35)
    slab(trim,s*2.9,0,-13.6,.5,14,.3)
    slab(trim,s*6.9,7.8,-13.25,3.2,.5,.4)
    const high=wall(0,-3.5,s*PI/2,5.3),low=wall(0,-3.5,s*PI/2,8.4)
    row(3,6.2,u=>bow(high,dark,u,11,2.6,1.4))
    row(2,8,u=>bow(low,dark,u,3.6,1.1,2.4))
    quad(low,trim,0,7.6,19.4,.5,.12)
  }
  quad(f,trim,0,9.4,3.2,3.4,.12);quad(f,dark,0,9.7,2.6,2.8,.2)
  // Porch on two columns.
  block(cream,0,-15.2,4.8,3.4,7.4,4.2)
  gable(cream,0,-15.2,4.8,3.4,7.4,1.1,tile,false,.35)
  for(const s of [-1,1])prism(grey,s*2,foot,-16.5,.26,4.3-foot,8)
  bow(wall(0,0,0,16.9),dark,0,4.2,3.2,1.5)
  quad(f,wood,0,0,2,3.6)
  slab(grey,0,foot,-15.3,5.4,.2-foot,3.4)
  // Round choir and low sacristies.
  prism(cream,0,foot,9.5,4.6,9.2-foot,12)
  prism(tile,0,9.2,9.5,5,2.2,12,0)
  quad(wall(0,9.5,PI,4.6),dark,0,5.8,1.3,2)
  lean(cream,-9,-4.6,7,15,4.4,5.4)
  lean(cream,4,8.6,11.5,16,5,4)
  // Viewed from the square, the bell tower is behind the right aisle.
  const x=-7.1,z=8.2
  block(cream,x,z,3.9,3.9,22.4)
  for(const y of [16.4,21.9])slab(trim,x,y,z,4.9,.6,4.9)
  for(const face of sides(x,z,3.9,3.9)){
    bow(face,dark,0,17.3,1.9,3.9)
    for(const y of [2,6.6,11.4])quad(face,'#efe9d2',0,y,2.6,3.8)
  }
  prism(cream,x,22.5,z,1.8,1.1)
  prism(verdigris,x,23.6,z,1.6,1,8,2)
  prism(verdigris,x,24.6,z,2,1.2,8,.7)
  prism(verdigris,x,25.8,z,.55,1.1,8,.5)
  prism(verdigris,x,26.9,z,.95,.8,8,.15)
  prism(kit.iron,x,27.6,z,.35,.6,6)
  cross(x,28.2,z,2)
  cross(0,17.4,-13.5,1.6)
  cross(0,8.5,-16.8,1)
}

function mirasole(kit,foot){
  const {quad,bow,disc,teeth,block,prism,gable,lean,cross,belltower}=tools(kit,foot),{chimney,tree}=kit
  const wash='#e4dac0'
  const windows=(face,n,step,skip=-1)=>row(n,step,(u,i)=>{
    if(i===skip)return
    quad(face,'#4a4136',u,4.6,1.1,1.7);quad(face,dark,u,1,1.1,1.9)
  })
  // Gate range with its tower. The road passes under the arch.
  block(wash,-1,-20.6,56,7.6,6.6)
  gable(wash,-1,-20.6,7.6,56,6.6,2.2,tile,true)
  windows(wall(-1,-20.6,0,3.8),12,4.4,8)
  windows(wall(-1,-20.6,PI,3.8),12,4.4,3)
  const gx=14
  block(brick,gx,-20.8,8,8.2,16)
  prism(tile,gx,15.9,-20.8,4.9,2.3,4,0)
  for(const [i,f] of sides(gx,-20.8,8,8.2).entries()){
    row(3,2.1,u=>bow(f,dark,u,13.2,.7,1.4))
    row(2,3.6,u=>bow(f,dark,u,9.4,.7,1.4))
    if(i%2===0)bow(f,oldBrick,0,0,4.8,8)
    if(i%2===0)bow(f,dark,0,0,4,7.5,.2)
  }
  for(const x of [-24,-14,-4,6,23])chimney(x,8.2,-20,1.9,wash,1,1)
  // Main house at the back of the court, with a small porch.
  block(wash,8,15.5,42,11,8.4)
  gable(wash,8,15.5,11,42,8.4,3,tile,true)
  windows(wall(8,15.5,0,5.5),10,4)
  windows(wall(8,15.5,PI,5.5),10,4)
  lean(wash,5,11,6.4,10,3.4,4.2,tile,true)
  bow(wall(8,0,0,-6.4),dark,0,0,3,3)
  for(const x of [-6,6,18])chimney(x,10.4,15.5,2,brick,1,1)
  // Low cloister behind the church and a barn that closes the court.
  lean(wash,-37,-13.5,8.5,22,6,7.2,tile,true)
  block('#c9a987',34,-2,8,30,5.4)
  gable('#c9a987',34,-2,8,30,5.4,2.4)
  row(7,4,u=>bow(wall(34,-2,-PI/2,4),dark,u,0,2.8,3.8))
  // Church, its brick front turned to the court.
  const z=1,cx=-24.5
  block('#b98a68',cx+1.5,z,23,10.8,10.6)
  gable('#b98a68',cx+1.5,z,10.8,23,10.6,3.5,tile,true,.4)
  const f=wall(cx+1.5,z,PI/2,11.5)
  for(const s of [-1,1]){
    teeth(f,oldBrick,s*5.4,0,10.7,14.1,.7,10)
    bow(f,dark,s*1.5,10.4,.7,1.3)
    block(brick,cx+13.2,z+s*5,.9,1.3,11.4)
    prism(oldBrick,cx+13.2,11.4,z+s*5,.35,1.4,6,.15)
    row(4,5,u=>bow(wall(cx+1.5,z,PI/2+s*PI/2,5.4),dark,u,4,.9,4,.1,.4))
  }
  bow(f,marble,0,10.8,.9,1.7)
  disc(f,oldBrick,0,7.8,1.6);disc(f,dark,0,7.8,1.15,.2)
  quad(f,marble,0,0,4.2,5.3);bow(f,oldBrick,0,0,3.1,4.9,.18);quad(f,wood,0,0,2.2,4.2,.26)
  prism(oldBrick,cx+12.8,13.9,z,.35,2,6,.15)
  block(brick,-36,z,4,8,9)
  gable(brick,-36,z,8,4,9,2.4,tile,true,.4)
  // Campanile on the choir, seen to the right of the front.
  const tx=-34,tz=-7.4
  belltower(brick,tx,tz,5.8,25.6,{belfry:5.4,open:.1,trim:oldBrick,bands:[8,12,16],roof:1.7})
  for(const face of sides(tx,tz,5.8,5.8)){
    for(const s of [-1,1]){
      bow(face,dark,s*.8,20.8,1.2,3.3,.12,.3)
      quad(face,oldBrick,s*2.6,0,.5,20,.12)
    }
    quad(face,marble,0,20.8,.2,2.4,.2)
    bow(face,dark,0,17,.9,1.9)
    for(const y of [16,12,8])teeth(face,marble,-2.3,2.3,y,y,.5,6)
  }
  cross(tx,27.2,tz,1.8)
  tree(24,0,0,3.4)
}

// San Giuliano Milanese
function giuliano(kit,foot){
  const {quad,bow,disc,block,prism,gable,lean,volute,cross}=tools(kit,foot),{slab,b}=kit
  const pink='#ddd2ca',trim='#c3b5ab',cream='#e7d49b',front=-18
  const side='#cbb79c'
  block(side,0,-1,9,33,12)
  gable(side,0,-1,9,33,12,2.8)
  lean(side,-7,-4.5,-17,12,6.6,8.6)
  lean(side,4.5,7,-17,12,8.6,6.6)
  for(const s of [-1,1]){
    row(4,7,u=>bow(wall(0,-3,s*PI/2,4.5),dark,u,9.4,1.6,1.7))
    row(4,7,u=>bow(wall(0,-3,s*PI/2,7),dark,u,3,1.2,2.2))
  }
  prism(side,0,foot,14.5,3.9,9.6-foot,10)
  prism(tile,0,9.6,14.5,4.3,1.8,10,0)
  // Curved late baroque front in two orders.
  block(pink,0,front+.6,14.6,1.6,8)
  block(pink,0,front+.4,7.8,1.8,15.2,8)
  const f=wall(0,0,0,-front+.2),g=wall(0,0,0,-front+.5)
  slab(trim,0,7.7,front+.5,15.4,.8,2.2)
  slab(trim,0,8.5,front+.6,14.4,1,1.4)
  slab(trim,0,14.6,front+.4,9,.5,2.6)
  for(const s of [-1,1]){
    for(const u of [6.6,3.4,2.5])slab(trim,s*u,0,front-.35,.7,7.7,.6)
    for(const u of [3.3,2.4])slab(trim,s*u,9.5,front-.55,.6,5.2,.5)
    slab(trim,s*3,14.9,front+.3,2.2,.7,2.9)
    volute(f,pink,s*3.9,13.2,s*7,9.4,-.3)
    disc(f,trim,s*5,5.2,.9);disc(f,cream,s*5,5.2,.6,.18)
    quad(f,trim,s*5,.6,1.5,3)
  }
  bow(g,trim,0,9.9,2.8,4.4);bow(g,cream,0,10.2,2.1,3.8,.2)
  bow(f,trim,0,0,4,7.2,.2);bow(f,cream,0,3.8,2.6,2.8,.3)
  quad(f,wood,0,0,2.1,3.8,.3)
  // Broken crest over the middle bay.
  const crest=[[-2.6,14.9],[2.6,14.9],[2,16.9],[1.1,17.6],[0,17.9],[-1.1,17.6],[-2,16.9]]
  for(const o of [.2,-1])b.face(pink,...crest.map(([u,y])=>f(u,y,o)))
  for(let i=1;i<crest.length;i++){
    const p=crest[i],q=crest[(i+1)%crest.length]
    b.face(trim,f(...p,.35),f(...q,.35),f(...q,-1),f(...p,-1))
  }
  cross(0,17.9,front,1.6)
  slab(grey,0,foot,front-.6,15.6,.4-foot,1.2)
  // The bell tower rises behind the left half of the front.
  const x=5.2,z=-13.8
  block(pink,x,z,4,4,27)
  for(const y of [21.6,26.4])slab(trim,x,y,z,4.7,.5,4.7)
  slab(trim,x,26.9,z,5.2,.4,5.2)
  prism('#6f6a63',x,27.3,z,2.6,.9,4,0)
  for(const face of sides(x,z,4,4)){
    bow(face,dark,0,22.6,1.7,3.2)
    quad(face,'#efe9e2',0,22.2,2,.8,.2)
    quad(face,'#efe9e2',0,10,2.7,8)
    quad(face,'#4d3a30',0,18.8,1.8,1.8,.18)
  }
  cross(x,28.2,z,1.5)
}

function viboldone(kit,foot){
  const {quad,bow,disc,teeth,block,prism,gable,lean,cross}=tools(kit,foot),{slab,b,chimney}=kit
  const x=-7,front=-6,mid=8
  block(brick,x,mid,8,28,12.4)
  gable(brick,x,mid,8,28,12.4,3)
  lean(brick,x-8,x-4,front+1,mid+8,7.4,10.4)
  lean(brick,x+4,x+8,front+1,mid+8,10.4,7.4)
  for(const s of [-1,1])row(4,5,u=>{
    bow(wall(x,4,s*PI/2,8),dark,u,3,1,3,.1,.3)
    disc(wall(x,4,s*PI/2,4),dark,u,11.2,.5,.1,8)
  })
  // The front stands free above the aisles, so sky shows in the outer windows.
  block(brick,x,front,17,1.2,14)
  gable(brick,x,front,17,1.2,14,5,oldTile,false,.35)
  const f=wall(x,front,0,.6),back=wall(x,front,PI,.6)
  for(const s of [-1,1]){
    prism(oldBrick,x+s*3.5,foot,front-.6,.75,17-foot,10)
    prism(tile,x+s*3.5,17,front-.6,.85,.6,10,0)
    slab(oldBrick,x+s*8,foot,front-.4,1.2,14-foot,1)
    prism(oldBrick,x+s*8,14.4,front,.45,1.7,8)
    teeth(f,marble,s*7.4,s*4.4,14.2,15.9,.75,6)
    teeth(f,marble,s*2.7,0,17,18.5,.75,5)
    bow(f,oldBrick,s*5.8,11,2.9,3.7)
    for(const face of [f,back]){
      const u=face===f?s*5.8:-s*5.8
      for(const v of [-.45,.45])bow(face,'#b3cad6',u+v,11.2,.75,2.5,.18,.25)
    }
    quad(f,marble,s*5.8,11.2,.16,2,.26)
    bow(f,oldBrick,s*5.8,3.6,1.8,3.9,.1,.4);bow(f,dark,s*5.8,3.8,1.1,3.3,.18,.4)
    b.face(oldBrick,f(s*5.8-1,7.4,.14),f(s*5.8+1,7.4,.14),f(s*5.8,10,.14))
    bow(f,marble,s*2.4,4.5,.7,1.8,.14)
  }
  bow(f,oldBrick,0,13.6,2.6,3.9)
  for(const v of [-.5,.5])bow(f,dark,v,13.9,.8,2.7,.18,.25)
  quad(f,marble,0,13.9,.16,2.2,.26)
  disc(f,marble,0,10.3,2.5,.14,18);disc(f,dark,0,10.3,1.75,.22,18)
  bow(f,marble,0,0,4.4,7,.16);bow(f,'#c9beab',0,4.2,2.8,2.2,.24)
  quad(f,wood,0,0,2.4,4.1,.24)
  prism(oldBrick,x,18.9,front,.5,1.8,8);prism(marble,x,20.7,front,.6,.9,8,.2)
  // Deeper eastern bays carry the tower with its conical spire.
  block(brick,x,18,20.6,8,8.6)
  gable(brick,x,18,8,20.6,8.6,2.8,tile,true)
  block(brick,x,23.6,8,4,9.4)
  gable(brick,x,23.6,8,4,9.4,2.4)
  row(2,2,u=>bow(wall(x,23.6,PI,2),dark,u,3.6,.8,2.4))
  const tz=17
  block(brick,x,tz,7,7,30,8)
  slab(oldBrick,x,21.8,tz,7.4,.5,7.4)
  slab(oldBrick,x,29.6,tz,7.6,.7,7.6)
  for(const face of sides(x,tz,7,7)){
    row(3,1.7,u=>{bow(face,dark,u,23.4,1.25,3.2);disc(face,marble,u,28.2,.55,.12,8)})
    row(4,1.7,u=>quad(face,marble,u,23.4,.25,2.5,.2))
    teeth(face,marble,-3.4,3.4,29.6,29.6,.5,9)
    teeth(face,marble,-3.4,3.4,21.8,21.8,.5,9)
    bow(face,dark,0,16.5,.9,2)
  }
  prism('#98523c',x,30.3,tz,2.9,13,12,.12)
  cross(x,43.2,tz,2)
  // The old brick house in front, on the left.
  block('#bd8557',10,-14.5,14,21,9)
  kit.hip(10,9.2,-14.5,14,21,3,tile)
  const windows=(face,n)=>row(n,3.7,u=>{quad(face,dark,u,5.6,1.2,2);quad(face,dark,u,1.2,1.2,2)})
  sides(10,-14.5,14,21).forEach((face,i)=>windows(face,i%2?5:3))
  chimney(7,10.5,-12,3,brick,1,1);chimney(13,10.5,-18,3,brick,1,1)
}

// Peschiera Borromeo
function cosma(kit,foot){
  const {quad,bow,disc,block,prism,gable,cross}=tools(kit,foot),{slab,b}=kit
  const cream='#ebe2c6',trim='#a9a493',front=-14
  block(cream,1,-1.5,8.8,25,9.8)
  gable(cream,1,-1.5,8.8,25,9.8,2.7)
  const f=wall(1,0,0,-front)
  slab(trim,1,9.5,front,9.6,.5,.8)
  for(const s of [-1,1]){
    b.face(trim,f(s*4.9,9.9,.45),f(s*4.9,10.4,.45),f(0,13.1,.45),f(0,12.5,.45))
    quad(f,'#ded4b7',s*4,0,.8,9.5,.12)
    quad(f,trim,s*2.6,7,1.6,1.6);disc(f,dark,s*2.6,7.8,.55,.18)
  }
  disc(f,trim,0,10.9,.75);disc(f,cream,0,10.9,.5,.18)
  quad(f,trim,0,5.9,8.8,.4)
  quad(f,trim,0,6.3,1.7,2.4);bow(f,cream,0,6.3,1.2,2.8,.18)
  slab(trim,1,5.2,front-.5,3.6,.5,1.2)
  slab(cream,1,3.6,front-.35,3,1.6,.9)
  bow(wall(1,0,0,-front+.8),trim,0,3.6,2.2,1.2)
  for(const s of [-1,1])prism(trim,1+s*1.25,foot,front-.5,.25,3.6-foot,8)
  quad(f,wood,0,0,1.6,3.4)
  // Side chapels, round choir.
  block(cream,1,3,17,6,5.6)
  gable(cream,1,3,6,17,5.6,1.8,tile,true)
  prism(cream,1,foot,11,3.7,7.6-foot,10)
  prism(tile,1,7.6,11,4.1,1.8,10,0)
  for(const s of [-1,1])row(3,5.5,u=>bow(wall(1,-4,s*PI/2,4.4),dark,u,6.6,1.6,1.5))
  cross(1,12.5,front,1.5)
  // Unplastered bell tower flush with the front.
  const x=-6.3,z=-11,w=5.8
  block(oldBrick,x,z,w,w,29.4)
  for(const [i,face] of sides(x,z,w,w).entries()){
    for(const y of [2.4,8.2,14,19.6]){
      quad(face,'#7f4331',0,y-.35,w,.3,.12)
      quad(face,brick,0,y+.6,w-1.6,4.1);quad(face,dark,0,y+1.6,.35,1.4,.18)
    }
    bow(face,dark,0,25.4,2.3,3.4)
    if(i===1||i===2){quad(face,plaster,0,20.6,2.8,3,.28);disc(face,'#7d5f4a',0,22.1,1.2,.38)}
  }
  slab('#7f4331',x,24.9,z,w+.4,.35,w+.4)
  prism('#5c3f31',x,29.2,z,w/2+1,.35,4)
  prism(tile,x,29.5,z,w/2+1.1,1.5,4,0)
}

function borromeo(kit,foot){
  const {quad,bow,block,prism,ring}=tools(kit,foot),{slab,b,chimney}=kit
  const water='#3f5746',y=2.4
  // The ground is level, so the island is raised instead of the moat being sunk.
  const moat=(x0,x1,z0,z1)=>b.face(water,[x0,.35,z0],[x1,.35,z0],[x1,.35,z1],[x0,.35,z1])
  moat(-32,32,-28.5,-20);moat(-32,32,20,28.5);moat(-32,-25,-20,20);moat(25,32,-20,20)
  for(const s of [-1,1]){
    block(oldBrick,0,s*29,65,.9,1.5)
    block(oldBrick,s*32,0,.9,57,1.5)
    for(const t of [-1,1]){
      prism(oldBrick,s*26,foot,t*21,5,1-foot,12,4.7)
      prism(brick,s*26,1,t*21,4.7,5.2,12,4.2,'#8b7f5a')
    }
  }
  block(brick,0,0,52,42,y)
  slab('#8f9a5c',0,y,0,51,.15,41)
  ring(brick,0,2,46,36,9.5,y+8,2.9)
  // The west range is still plastered.
  const west=wall(0,2,PI/2,23)
  quad(west,'#d8b06a',0,y+.2,36,7.6,.03)
  const windows=(face,n,step,skip)=>row(n,step,(u,i)=>{
    if(skip?.(u))return
    quad(face,dark,u,y+5,1.3,1.9,.12);quad(face,dark,u,y+1,1.3,2,.12)
  })
  windows(wall(0,2,0,18),9,5,u=>Math.abs(u)<5)
  windows(wall(0,2,PI,18),9,5)
  windows(west,7,5);windows(wall(0,2,-PI/2,23),7,5)
  for(const s of [-1,1])bow(wall(0,2,0,18),oldBrick,s*12.5,y+4.6,2.1,2.9,.18)
  for(const [f,n] of [[wall(0,2-8.5,PI,0),6],[wall(0,2+8.5,0,0),6],[wall(-13.5,2,PI/2,0),4],[wall(13.5,2,-PI/2,0),4]])
    row(n,4,u=>{bow(f,dark,u,y+.2,2.8,3.4,.1,.3);quad(f,dark,u,y+5,1.1,1.8)})
  for(const [x,z] of [[-18,-11],[-14,-11],[-8,-11],[14,-11],[18,-11],[-18,-4],[-18,6],[18,0],[18,9],[-6,15],[8,15]])
    chimney(x,y+9.6,z,2.6,brick,.9,.9)
  // Gate tower, with the slots of the old drawbridge.
  const tz=-19.4,w=8.8
  block(brick,0,tz,w,w,28)
  slab('#6b4836',0,27.8,tz,w+1.8,.3,w+1.8)
  prism(tile,0,28.1,tz,w/2+1.1,2.2,4,0)
  for(const [i,f] of sides(0,tz,w,w).entries()){
    row(3,2.3,u=>bow(f,dark,u,25,1.1,1.6))
    for(const v of [21.2,16.6])quad(f,dark,0,v,1.5,2.4)
    if(i%2)quad(f,dark,0,12,1.5,2.4)
  }
  const f=wall(0,tz,0,w/2)
  bow(f,marble,0,y,4.6,5.5);bow(f,dark,0,y,3.9,5,.18)
  for(const s of [-1,1])quad(f,dark,s*2.1,y+6.6,.45,5.6)
  bow(f,marble,0,y+8.4,1.9,2.4)
  // Bridge over the moat.
  slab('#b99d7c',0,y-.7,-26.8,4.6,.8,6)
  slab('#b99d7c',0,foot,-29,4.6,y-.7-foot,1.8)
  for(const s of [-1,1])slab(oldBrick,s*2.2,y,-26.8,.4,1,6)
}

// Paullo
function pratello(kit,foot){
  const {quad,bow,disc,block,prism,gable,statue,cross,belltower}=tools(kit,foot),{slab,b,chimney}=kit
  const cream='#ecdfb8',ochre='#d39a56',x=3,front=-12
  block(cream,x,-4.5,6.5,15,5.4)
  gable(cream,x,-4.5,6.5,15,5.4,2.1,tile,false,.7)
  const f=wall(x,0,0,-front)
  for(const s of [-1,1]){
    block(brick,x+s*3.4,front+.2,1,1.1,6)
    slab(marble,x+s*3.4,6,front+.2,1.3,.3,1.4)
    b.face(ochre,f(s*3.9,5,.7),f(s*3.9,5.5,.7),f(0,8,.7),f(0,7.4,.7))
    prism(grey,x+s*1.25,foot,front-.7,.24,3-foot,8)
    statue(x+s*1.2,3.9,front-.5,1.7,marble)
    const flank=wall(x,-4.5,s*PI/2,3.25)
    row(3,5,u=>quad(flank,ochre,u,0,.5,5.2))
    row(2,5,u=>bow(flank,dark,s*u,2.6,.9,1.5))
  }
  statue(x+3.4,6.3,front+.2,1.9)
  slab(ochre,x,3,front-.6,3.4,.6,1.3)
  slab(marble,x,3.6,front-.5,3,.4,.8)
  quad(f,grey,0,0,1.9,2.9);quad(f,wood,0,0,1.4,2.5,.18)
  disc(f,ochre,0,5.5,.75);disc(f,'#77756e',0,5.5,.55,.18)
  cross(x,7.6,front-.3,1.7)
  // Wider choir, the round dome of 1749 under a tiled roof, and its lantern.
  block(cream,x,7,9.4,8,6.2)
  kit.hip(x,6.4,7,9.4,8,1.7,tile)
  for(const s of [-1,1])row(2,3.6,u=>bow(wall(x,7,s*PI/2,4.7),dark,u,3.2,.9,1.7))
  const dz=5
  prism(cream,x,6,dz,3.1,3.3,16)
  for(let i=0;i<8;i++)bow(wall(x,dz,i*PI/4,3.12),dark,0,7.2,.8,1.3)
  prism(tile,x,9.2,dz,3.5,1.3,16,.9)
  prism(cream,x,10.4,dz,.9,1.7,10)
  for(let i=0;i<4;i++)bow(wall(x,dz,i*PI/2,.92),dark,0,10.8,.4,1)
  prism(tile,x,12.1,dz,1.2,.7,10,0)
  cross(x,12.7,dz,1)
  const tx=x+1.6,tz=9.4
  belltower(cream,tx,tz,2.9,16.6,{belfry:4.2,open:1.1,trim:ochre,bands:[8.2],roof:1.1})
  for(const face of sides(tx,tz,2.9,2.9)){
    for(const s of [-1,1])quad(face,ochre,s*1.2,0,.5,16)
    bow(face,dark,0,10,.6,.6)
  }
  cross(tx,17.6,tz,1.3)
  // The warden’s house leans against the right side.
  block('#e8dcc0',-5,-6,9.4,8,5.6)
  gable('#e8dcc0',-5,-6,8,9.4,5.6,1.7,tile,true)
  row(2,3.8,u=>{const h=wall(-5,-6,0,4);quad(h,wood,u,3.4,1.1,1.5);quad(h,wood,u,.3,1.1,2)})
  row(2,3.8,u=>{const h=wall(-5,-6,PI,4);quad(h,wood,u,3.4,1.1,1.5);quad(h,wood,u,.6,1.1,1.6)})
  chimney(-6,6.8,-6,1.6,brick,.8,.8)
}

function municipio(kit,foot){
  const {quad,bow,teeth,block}=tools(kit,foot),{slab,hip,chimney}=kit
  const red='#bc7a51',z=2.5,w=26,l=15
  block('#d9d0bd',0,z,w+.3,l+.3,1.1)
  block(red,0,z,w,l,9.4,1)
  hip(0,9.6,z,w+1,l+1,2.7,oldTile)
  const band=face=>span=>{
    quad(face,marble,0,5.2,span,.45,.12)
    teeth(face,oldBrick,-span/2,span/2,5.2,5.2,.4,Math.round(span/.9))
  }
  const upper=(face,u)=>{
    bow(face,oldBrick,u,6.1,1.9,2.6);bow(face,marble,u,6.1,1.6,2.4,.16);bow(face,'#b9a980',u,6.2,1.1,2.1,.22)
  }
  const triple=(face,u)=>{
    bow(face,marble,u,1.5,3.7,3.5,.14);bow(face,oldBrick,u,1.6,3.2,3.1,.2)
    row(3,.95,v=>bow(face,'#d8ccae',u+v,1.6,.8,2,.28))
  }
  // White stone quoins at every corner.
  const quoins=(face,u)=>{for(let y=1.2;y<9;y+=1)quad(face,marble,u,y,y%2<1?.8:1.2,.5,.14)}
  const f=wall(0,z,0,l/2)
  band(f)(w)
  for(const s of [-1,1])quoins(f,s*12.5)
  triple(f,9);upper(f,9);triple(f,-10);upper(f,-10);upper(f,4.8)
  bow(f,marble,4.8,1.1,2.9,3.6,.14);bow(f,dark,4.8,1.1,2.4,3.3,.2)
  quoins(f,6.6)
  for(const s of [-1,1]){
    const side=wall(0,z,s*PI/2,w/2)
    band(side)(l)
    row(3,4.2,u=>{upper(side,u);bow(side,marble,u,1.6,1.6,2.9,.14);bow(side,'#d8ccae',u,1.7,1.1,2.5,.22)})
    for(const v of [-1,1])quoins(side,v*7)
  }
  const back=wall(0,z,PI,l/2)
  band(back)(w)
  row(6,4.1,u=>{upper(back,u);quad(back,'#d8ccae',u,1.6,1.1,2.3)})
  // Entrance porch with an open loggia above.
  const px=-2.6,pz=-7
  block(marble,px,pz,6,4.4,3)
  block(red,px,pz,6,4.4,9.4,3)
  hip(px,9.6,pz+.6,7,5.6,1.7,oldTile)
  for(const [i,face] of sides(px,pz,6,4.4).entries()){
    if(i===2)continue
    const a=i?2.7:3.4
    bow(face,marble,0,1,a+.7,3.9,.12);bow(face,dark,0,1,a,3.5,.2)
    quad(face,marble,0,5.2,i?4.4:6,.45,.14)
    bow(face,marble,0,5.7,a+.6,3.5,.12);bow(face,dark,0,5.7,a,3.2,.2)
    quad(face,marble,0,5.7,a,.9,.3)
  }
  for(let i=0;i<4;i++)slab(grey,px,foot,pz-3.2+i*.35,6.4,.25*(i+1)-foot,.4)
  chimney(8,10.8,z,2.4,brick,1,1);chimney(-7,10.8,z+2,2.4,brick,1,1)
}

// Pandino
function margherita(kit,foot){
  const {quad,bow,disc,block,prism,gable,lean,statue,cross}=tools(kit,foot),{slab,b}=kit
  const yellow='#ecd58f',stone='#d5d3c0',grey2='#c9c4b4',front=-20.6
  block(grey2,0,-1,16,36,16.6)
  gable(grey2,0,-1,16,36,16.6,4)
  lean(grey2,-13,-8,-18,17,10.6,12.6)
  lean(grey2,8,13,-18,17,12.6,10.6)
  for(const s of [-1,1]){
    row(4,8,u=>bow(wall(0,-1,s*PI/2,8),dark,u,13.4,2.4,1.9))
    row(4,8,u=>quad(wall(0,-1,s*PI/2,13),dark,u,6,1.4,2.4))
    quad(wall(0,-1,s*PI/2,8),stone,0,16,36,.5,.12)
  }
  // Temple front on eight half columns.
  block(yellow,0,front+1.6,26,3.2,13.4)
  gable(yellow,0,front+1.6,27,3.2,13.8,5.4,oldTile,false,.5)
  const f=wall(0,0,0,-front)
  slab(stone,0,11.2,front+1.5,26.8,.7,4)
  slab(stone,0,13.2,front+1.4,28,.7,4.6)
  for(const s of [-1,1]){
    b.face(stone,f(s*14,13.8,.9),f(s*14,14.6,.9),f(0,19.9,.9),f(0,19,.9))
    for(const u of [12.4,8.7,5.4,2.9]){
      prism(stone,s*u,.6,front-.2,.52,9.2,10,.45)
      prism(marble,s*u,9.8,front-.2,.5,1.4,8,.8)
    }
    for(const u of [10.6,4.15]){
      bow(f,marble,s*u,4.6,1.7,3.4);bow(f,'#b8b49f',s*u,4.8,1.2,2.9,.18)
      statue(s*u,4.9,front-.3,2,marble)
    }
    bow(f,stone,s*7,4.8,1.6,3);bow(f,'#8a6a32',s*7,5,1.1,2.6,.18)
    quad(f,'#4b4a41',s*7,.6,1.5,2.7)
    statue(s*13,14.9,front+1.2,3,'#7d7768')
  }
  bow(f,marble,0,.6,4,7.6);bow(f,'#8a6a32',0,5.4,3,2.3,.2);quad(f,wood,0,.6,2.3,4.4,.2)
  for(const s of [-1,1])prism(grey,s*1.5,.6,front-.5,.3,4.6,8)
  slab(marble,0,5.1,front-.4,4,.5,1)
  statue(0,19.6,front+.8,3.2,'#7d7768')
  for(let i=0;i<3;i++)slab(grey,0,foot,front-.2-i*.4,27.5+i*.8,.6-i*.2-foot,1.6)
  // Round choir and the bell tower on the south side.
  prism(grey2,0,foot,17.2,5.6,12.6-foot,14)
  prism(tile,0,12.6,17.2,6,2.4,14,0)
  block(grey2,-10.5,9.5,5.4,9,13)
  const x=-10.4,z=9.4,w=4.8
  block(grey2,x,z,w,w,29)
  for(const y of [21.6,27.6])slab(stone,x,y,z,w+.8,.5,w+.8)
  for(const face of sides(x,z,w,w)){
    bow(face,dark,0,22.6,1.8,3.6)
    bow(face,stone,0,27.2,2.9,2.6,.45);disc(face,marble,0,28.3,.95,.55);disc(face,'#59564c',0,28.3,.75,.62,8)
  }
  prism(grey2,x,29,z,1.9,1.6)
  prism(verdigris,x,30.6,z,1.9,1,8,1.45);prism(verdigris,x,31.6,z,1.45,.7,8,.3)
  cross(x,32.3,z,2.2)
}

function pandino(kit,foot){
  const {quad,bow,teeth,block,prism,ring}=tools(kit,foot),{slab,b,chimney}=kit
  const red='#bc8153',seam='#8e5a3c',z=0
  // Square of ranges round the arcaded court.
  ring(red,0,z,60,60,11.5,12.4,3.4)
  slab('#b7a98c',0,foot,z,37,.15-foot,37)
  const pair=(f,u,y,h=2.6)=>{
    bow(f,seam,u,y-.2,2.1,h+.9,.1,.5)
    for(const v of [-.45,.45])bow(f,dark,u+v,y,.72,h,.18,.25)
    quad(f,marble,u,y,.16,h-.7,.26)
  }
  sides(0,z,60,60).forEach((f,i)=>{
    quad(f,seam,0,6.5,60,.3)
    teeth(f,seam,-30,30,6.5,6.5,.5,28)
    row(8,5.2,(u,k)=>{
      if(i%2===0&&Math.abs(u)<5&&(k===3||k===4))return
      pair(f,u,8);bow(f,dark,u,3.2,1.1,1.9)
    })
  })
  // Pointed arcade below, a loggia on square piers above.
  for(const f of [wall(0,z-18.5,PI,0),wall(18.5,z,-PI/2,0),wall(0,z+18.5,0,0),wall(-18.5,z,PI/2,0)]){
    quad(f,'#d8c39b',0,0,37,7.2,.06)
    row(8,4.55,u=>bow(f,dark,u,0,3.3,4.7,.14,.5))
    quad(f,dark,0,7.4,36.6,4.4,.08)
    row(9,4.55,u=>quad(f,'#d9cdb4',u,7.2,.6,4.8,.2))
    teeth(f,seam,-18.4,18.4,7.3,7.3,.5,16)
  }
  // Two towers keep their full height. The other two were cut down to the ranges.
  for(const s of [-1,1]){
    const tx=-26.4,tz=z+s*26.4,w=11.4
    block(red,tx,tz,w,w,25)
    prism(tile,tx,24.9,tz,w/2+1,2.8,4,0)
    const ends=s<0?0:2
    sides(tx,tz,w,w).forEach((f,i)=>{
      for(const y of [6.6,13,19.6,22.2]){
        quad(f,seam,0,y,w,.28)
        if(y>13)teeth(f,seam,-w/2,w/2,y,y,.5,8)
      }
      if(i===3||i===ends){
        pair(f,0,8)
        row(2,4,u=>bow(f,dark,u,3,1.1,1.9))
      }
      pair(f,0,14.4)
      row(7,1.35,u=>quad(f,dark,u,20.1,.55,.95))
      row(5,2.2,u=>quad(f,dark,u,23.2,.95,1.4))
    })
    const sx=26.4
    block(red,sx,tz,w,w,12.2)
    for(const i of [1,ends]){
      const f=sides(sx,tz,w,w)[i]
      quad(f,seam,0,6.5,w,.28);pair(f,0,8);bow(f,dark,-2.4,3,1.1,1.9)
    }
    prism(tile,sx,12.2,tz,w/2+.8,3.2,4,0)
  }
  // Gate blocks in the south and north fronts, corbelled out under a roof.
  for(const s of [-1,1]){
    const gx=-3,gz=z+s*32,w=10.4,l=7
    block(red,gx,gz,w,l,8)
    b.face(red,[gx-w/2-.8,11,gz-l/2-.8],[gx+w/2+.8,11,gz-l/2-.8],[gx+w/2+.8,11,gz+l/2+.8],[gx-w/2-.8,11,gz+l/2+.8])
    slab(red,gx,8,gz,w,3,l)
    slab(red,gx,11,gz,w+1.6,2.3,l+1.6)
    prism(tile,gx,13.2,gz,w/2+1.4,2.4,4,0)
    sides(gx,gz,w+1.6,l+1.6).forEach((f,i)=>{
      if(i===(s<0?2:0))return
      const n=i%2?5:7
      // Tapered corbels, dark between.
      row(n,i%2?1.55:1.6,u=>{
        b.face(red,f(u-.45,11,0),f(u+.45,11,0),f(u+.25,8,-.78),f(u-.25,8,-.78))
        quad(f,dark,u,11.6,.8,1.2)
      })
      quad(f,seam,0,11,i%2?l+1.6:w+1.6,.28)
    })
    const f=wall(gx,gz,s<0?0:PI,l/2)
    quad(f,seam,0,7.6,w,.3)
    bow(f,seam,0,0,4.2,5.6);bow(f,dark,0,0,3.4,5.1,.18)
    quad(f,'#ded0b2',0,5.9,2.6,1.6,.12)
    bow(f,dark,s*3.6,0,1,2.6)
  }
  for(const [x,cz] of [[-24,-10],[24,14],[-10,-24],[12,-24],[10,29]])chimney(x,14,cz+1,2.6,red,1,1)
}

export default objectDetails(plans,{
  'Chiaravalle Milanese':{church:chiaravalle,other:gatehouse},
  'Opera':{church:aiuto,other:mirasole},
  'San Giuliano Milanese':{church:giuliano,other:viboldone},
  'Peschiera Borromeo':{church:cosma,other:borromeo},
  'Paullo':{church:pratello,other:municipio},
  'Pandino':{church:margherita,other:pandino},
})
