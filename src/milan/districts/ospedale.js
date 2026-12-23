// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'ospedale/name',e,n,a,...props}. x runs forward from the front, z to its right.
// The third argument has add(draw): draw(kit) is then shown only up close.
const {sin,cos,PI,abs,floor,max,sqrt,round}=Math
const brick='#a96f52',edge='#c98f70',stone='#cdb798',pale='#e8dabf',plaster='#d9bf97',tile='#87513f',dark='#2b2826',lead='#83877f',iron='#2f3a3c',bronze='#30372f'

const gable=({b},c,x0,x1,half,y,rise,wall,z=0)=>{
  for(const s of [-1,1])b.face(c,[x0,y,z+s*(half+.4)],[x1,y,z+s*(half+.4)],[x1,y+rise,z],[x0,y+rise,z])
  for(const x of [x0+.05,x1-.05])b.face(wall,[x,y,z-half],[x,y,z+half],[x,y+rise,z])
}
// The same roof with its ridge across the church.
const cross=({b},c,x,half,z0,z1,y,rise,wall)=>{
  for(const s of [-1,1])b.face(c,[x+s*(half+.4),y,z0],[x+s*(half+.4),y,z1],[x,y+rise,z1],[x,y+rise,z0])
  for(const z of [z0+.05,z1-.05])b.face(wall,[x-half,y,z],[x+half,y,z],[x,y+rise,z])
}
const lean=({b},c,x0,x1,z0,y0,z1,y1)=>b.face(c,[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1])
const prism=({b},c,x,y,z,r,h,n,top=r,a=PI/n,cap)=>{
  const at=(i,q,v)=>[x+q*cos(a+i*2*PI/n),v,z+q*sin(a+i*2*PI/n)]
  for(let i=0;i<n;i++){
    b.face(c,at(i,r,y),at(i+1,r,y),at(i+1,top,y+h),at(i,top,y+h))
    if(cap)b.face(cap,[x,y+h,z],at(i,top,y+h),at(i+1,top,y+h))
  }
}
// Openings around a polygon, a little proud of each face.
const ring=(k,x,y,z,r,n,w,h,each=1,a=PI/n)=>{
  const d=r*cos(PI/n)+.08,l=2*r*sin(PI/n)
  for(let i=0;i<n;i++)for(let j=0;j<each;j++){
    const t=a+(i+.5)*2*PI/n,u=(j-(each-1)/2)*l/each
    const at=(s,v)=>[x+d*cos(t)-(u+s)*sin(t),v,z+d*sin(t)+(u+s)*cos(t)]
    k.b.face(dark,at(-w/2,y),at(w/2,y),at(w/2,y+h),at(0,y+h+w*.45),at(-w/2,y+h))
  }
}
const campanile=(k,x,z,size,h,c,cone)=>{
  k.slab(c,x,-1,z,size,h+1,size)
  for(const t of [.45,.72])k.slab(stone,x,h*t,z,size+.5,.5,size+.5)
  for(const s of [-1,1])for(const u of [-.22,.22]){
    k.window_(x+s*(size/2+.06),h*.72+1.4,z+u*size,size*.26,h*.17,true,false,dark)
    k.window_(x+u*size,h*.72+1.4,z+s*(size/2+.06),size*.26,h*.17,false,false,dark)
  }
  k.slab(stone,x,h,z,size+.8,.7,size+.8)
  if(cone){
    prism(k,c,x,h+.7,z,size*.42,size*.4,8,size*.42)
    prism(k,tile,x,h+.7+size*.4,z,size*.46,size*.95,8,.1)
  }else k.pyramid(tile,x,h+.7,z,size*.74,size*.36)
  k.b.rod(iron,.08,[x,h+size*.3,z],[x,h+(cone?size*1.35+3:size*.36+3),z])
}
// Two orders of pilasters under a pediment, set before a wall w wide.
const front_=(k,w,h,rise)=>{
  const {b,slab,window_}=k
  slab(stone,-.1,-1,0,.8,h+1.6,w)
  b.face(stone,[-.5,h+.6,-w/2],[-.5,h+.6,w/2],[-.5,h+rise+1.2,0])
  for(const z of [-.46,-.22,.22,.46])slab(pale,-.5,0,z*w,.5,h,.8)
  for(const y of [h*.54,h+.2])slab(pale,-.4,y,0,1,.6,w+.4)
  window_(-.95,h*.64,0,2,h*.24,true,false,dark)
}

// Parish church. nave is the half width of the raised nave when there are aisles.
function church(k,{l,w,h,nave,apses=1,tower,cone,front,porch}){
  const {b,slab,window_}=k,wall=front?plaster:brick,half=nave??w/2,rise=half*.5,low=h*.62
  const x=apses?l-half*.8:l
  if(nave){
    slab(wall,x/2,-1,0,x,low+1,w)
    for(const s of [-1,1])lean(k,tile,0,x,s*half,low+2.6,s*(w/2+.4),low)
  }
  slab(wall,x/2,-1,0,x,h+1,half*2)
  gable(k,tile,0,x,half,h,rise,wall)
  for(const s of [-1,1])for(let i=0;i<floor(x/6.5);i++){
    window_(4+i*6.5,h-(nave?2.9:4.4),s*(half+.06),1.5,nave?2:3,false,false,dark)
    if(nave)window_(4+i*6.5,low*.4,s*(w/2+.06),1.5,3,false,false,dark)
    if(!front)slab(edge,.8+i*6.5,-1,s*w/2,.9,(nave?low:h)+.6,.7)
  }
  for(const [z,r,t] of [[0,half*.8,h*.8],[(w/2+half)/2,(w/2-half)*.42,h*.5],[-(w/2+half)/2,(w/2-half)*.42,h*.5]].slice(0,nave&&apses===3?3:apses?1:0)){
    prism(k,wall,x,-1,z,r,t+1,12,r,0)
    prism(k,tile,x,t,z,r+.3,r*.4,12,.1,0)
  }
  if(front){
    front_(k,half*2+.4,h,rise)
    if(nave)for(const s of [-1,1]){
      slab(stone,-.1,-1,s*(half+w/2)/2,.7,low+1.6,w/2-half)
      window_(-.55,.2,s*(half+w/2)/2,1.7,3.6,true,false,dark)
    }
  }else{
    // Brick gable with pale coping and a round window.
    for(const s of [-1,1])b.rod(edge,.35,[-.1,h,s*half],[-.1,h+rise+.4,0])
    b.face(dark,...Array.from({length:12},(_,i)=>[-.1,h*.72+1.6*cos(i*PI/6),1.6*sin(i*PI/6)]))
    if(nave)for(const s of [-1,1])window_(-.1,.2,s*(half+w/2)/2,1.7,3.6,true,false,dark)
  }
  if(porch){
    slab(stone,-2,5.6,0,4,1.2,w*.9)
    lean(k,tile,-4.3,0,-w*.46,6.8,w*.46,6.8)
    for(let i=0;i<=5;i++)slab(stone,-3.7,0,(i/5-.5)*w*.86,.7,5.6,.7)
  }
  window_(-1,.2,0,2.4,4.8,true,false,dark)
  if(tower)campanile(k,...tower,front?plaster:brick,cone)
}

// Trivulzio chapel first, then the cross-shaped basilica, its lantern and the choir.
function nazaro(k){
  const {b,slab,window_}=k
  slab(plaster,9.5,-1,0,19,19,20)
  slab(stone,9.5,17.4,0,20,.8,21)
  for(const z of [-9.6,-5,5,9.6])slab(pale,-.15,0,z,.5,17.4,1)
  slab(pale,-.1,8.4,0,.8,.7,20)
  window_(-.2,.2,0,3,6,true,false,dark)
  for(const z of [-7.2,7.2])window_(-.1,10,z,1.8,4,true,false,dark)
  k.hip(tile,9.5,18.2,0,19.8,20.8,1.6)
  prism(k,plaster,9.5,18,0,9.6,6.5,8,9.6)
  ring(k,9.5,19.4,0,9.6,8,1.3,2.8,2)
  prism(k,stone,9.5,24.3,0,10.1,.7,8,10.1,PI/8,stone)
  prism(k,tile,9.5,25,0,9.9,4,8,.8)
  slab(stone,9.5,28.6,0,1.2,1.8,1.2)
  // Nave, broad transept arms and the choir.
  slab(brick,46,-1,0,54,16.5,14)
  gable(k,tile,19,73,7,15.5,3.8,brick)
  slab(brick,47,-1,0,14,16,42)
  cross(k,tile,47,7,-21,21,15,3.8,brick)
  for(const s of [-1,1]){
    window_(47,5,s*21.1,2.4,6.5,false,false,dark)
    for(const x of [24,31,60,67])window_(x,7,s*7.1,1.6,4.6,false,false,dark)
    slab(brick,30,-1,s*10,18,8.5,6)
    lean(k,tile,21,39,s*7,10.4,s*13.4,7.6)
    slab(brick,62,-1,s*11,14,8,8)
    lean(k,tile,55,69,s*7,9.6,s*15.4,7)
  }
  prism(k,brick,73,-1,0,5.8,13,12,5.8,0)
  prism(k,tile,73,12,0,6.2,2.8,12,.1,0)
  prism(k,brick,47,14,0,7.6,11,8)
  ring(k,47,20.4,0,7.6,8,1,2,3)
  prism(k,stone,47,24.6,0,8,.5,8,8)
  prism(k,tile,47,25.1,0,8,4,8,.7)
  slab(stone,47,28.8,0,1,2,1)
  campanile(k,65,-10.5,5.2,30,brick)
}

// Octagonal nave under a drum, with the taller ossuary chapel to the right.
function bernardino(k){
  const {slab,window_}=k
  slab(plaster,14,-1,0,28,15,19)
  for(const z of [-9,-4.6,4.6,9])slab(pale,-.1,0,z,.5,13.6,.9)
  slab(pale,-.1,7.4,0,.8,.6,19.4)
  slab(pale,14,13.6,0,28.8,.8,19.8)
  window_(-.3,.2,0,2.6,5,true,false,dark)
  for(const z of [-7,0,7])window_(-.2,9,z,1.6,3,true,false,dark)
  k.hip(tile,14,14.4,0,28.6,19.8,2.6)
  prism(k,plaster,13,14,0,9,8,8)
  ring(k,13,16.4,0,9,8,1.7,3.2,1)
  prism(k,pale,13,22,0,9.5,.7,8,9.5,PI/8,pale)
  prism(k,tile,13,22.7,0,9.3,4.2,8,1)
  prism(k,pale,13,26.6,0,1.1,2.4,8,1.1)
  prism(k,lead,13,29,0,1.3,1.4,8,.1)
  slab(plaster,30,-1,0,5,13,10)
  gable(k,tile,28,32.6,5,12,2,plaster)
  slab(plaster,9,-1,10.6,11,14,4.4)
  prism(k,tile,9,13,10,5.2,3,8,.6)
}

// Banded front of 1892 with one tall arch between low wings.
function sinagoga(k){
  const {b,slab,window_}=k,cream='#dcc59c',blue='#5d7f92'
  slab(cream,16,-1,0,32,16,13)
  slab(cream,16,-1,0,32,9.5,21)
  for(const s of [-1,1]){
    lean(k,tile,0,32,s*6.5,10.6,s*10.9,8.4)
    for(let i=0;i<4;i++){
      window_(5+i*7,10.6,s*6.6,1.8,3,false,false,dark)
      window_(5+i*7,2.6,s*10.6,1.6,4,false,false,dark)
    }
  }
  gable(k,tile,.5,32,6.5,15,3.2,cream)
  slab(cream,-.2,-1,0,1.4,19.6,13.6)
  slab(pale,-.3,18.4,0,1.9,.8,14.4)
  for(const s of [-1,1]){
    slab(pale,-.4,-1,s*6.6,1.8,20.4,1.5)
    slab(cream,-.1,-1,s*9,1.1,11,4)
    window_(-.75,1,s*9,1.3,4.6,true,false,dark)
  }
  for(let i=0;i<5;i++)slab(blue,-.5,2+i*3.1,0,1,.4,12)
  window_(-1.05,4.6,0,7.6,12,true,false,blue)
  window_(-1.15,5.4,0,5.6,9.6,true,false,dark)
  window_(-1.2,.2,0,2.4,3.6,true,false,dark)
  prism(k,cream,32,-1,0,5.5,13,12,5.5,0)
  prism(k,tile,32,12,0,5.9,2.4,12,.1,0)
  b.rod(pale,.3,[-.2,19,-6],[-.2,19,6])
}

// Auditorium and stage under one tall gabled roof.
function carcano(k){
  const {slab,window_}=k
  slab(plaster,24.5,-1,0,49,18,28)
  gable(k,tile,0,49,14,17,5.5,plaster)
  slab(plaster,38,16,0,15,6.5,20)
  gable(k,tile,30.5,45.5,10,22.5,3,plaster)
  slab(pale,24.5,16.4,0,49.6,.7,28.8)
  for(const s of [-1,1])for(let i=0;i<7;i++)window_(4+i*6.8,11,s*14.1,1.7,3,false,false,dark)
  for(const z of [-8,0,8]){window_(-.1,.2,z,2.6,5,true,false,dark);window_(-.1,9,z,1.8,3.6,true,false,dark)}
}

// Burial church inside the Rotonda: four equal arms, filled corners and a broad octagon.
function besana(k){
  const {slab,window_}=k
  prism(k,brick,0,-1,0,25.5,9,8,25.5,0)
  prism(k,tile,0,8,0,26,3.6,8,12,0)
  slab(brick,0,-1,0,50,14,16)
  slab(brick,0,-1,0,16,14,50)
  gable(k,tile,-25,25,8,13,3.6,brick)
  cross(k,tile,0,8,-25,25,13,3.6,brick)
  for(const s of [-1,1])for(const u of [-4.6,0,4.6]){
    window_(s*25.1,u?2:.2,u,u?1.5:2.4,u?4:5.6,true,false,dark)
    window_(u,u?2:.2,s*25.1,u?1.5:2.4,u?4:5.6,false,false,dark)
  }
  prism(k,brick,0,13,0,11.4,9,8)
  ring(k,0,16.8,0,11.4,8,1.6,2.8,2)
  prism(k,stone,0,21.6,0,11.9,.6,8,11.9)
  prism(k,tile,0,22.2,0,11.8,4.4,8,1.3)
  prism(k,stone,0,26.4,0,1.4,2,8,1.4)
  prism(k,tile,0,28.4,0,1.7,1.2,8,.1)
}
// Eight lobes around it: plain brick outside, open arches toward the green.
function portico(k){
  const {b}=k,n=128
  const reach=t=>{
    let r=0
    for(let j=0;j<8;j++){
      const [d,q]=j%2?[36,22]:[30,33],f=t-j*PI/4,h=q*q-(d*sin(f))**2
      if(h>0)r=max(r,d*cos(f)+sqrt(h))
    }
    return r
  }
  const at=(i,off,y)=>{const t=i*2*PI/n,r=reach(t)-off;return [r*cos(t),y,-r*sin(t)]}
  for(let i=0;i<n;i++){
    b.face(brick,at(i,.2,-1),at(i+1,.2,-1),at(i+1,.2,5.6),at(i,.2,5.6))
    b.face(brick,at(i,6.2,3.9),at(i+1,6.2,3.9),at(i+1,6.2,5.2),at(i,6.2,5.2))
    b.face(tile,at(i,0,5.5),at(i+1,0,5.5),at(i+1,3.2,7.4),at(i,3.2,7.4))
    b.face(tile,at(i,6.5,5),at(i+1,6.5,5),at(i+1,3.2,7.4),at(i,3.2,7.4))
    b.rod(stone,.3,at(i,6.2,0),at(i,6.2,4))
  }
}

// String courses, gate and gable for the long hospital front. x runs along the
// street and local -z faces it. The wall itself is an ordinary block.
function fronte({b,slab,window_},_,near){
  const l=284,clay='#9c5a42'
  for(const y of [7.4,8.6,16.2])slab(y===8.6?pale:clay,0,y,-.25,l,.55,.7)
  // The central gate of the 1620s.
  slab(plaster,0,-1,-.5,25,18.6,1.6)
  for(const x of [-12,-7.5,-3.4,3.4,7.5,12]){slab(pale,x,0,-1.5,1,8.6,.7);slab(pale,x,9.4,-1.5,.9,7.2,.6)}
  for(const y of [8.6,16.8])slab(pale,0,y,-1.4,26,.8,1.4)
  b.face(pale,[-13,17.6,-1.6],[13,17.6,-1.6],[0,22,-1.6])
  b.face(tile,[-13,17.6,-1.6],[0,22,-1.6],[0,22,6],[-13,17.6,6])
  b.face(tile,[13,17.6,-1.6],[0,22,-1.6],[0,22,6],[13,17.6,6])
  window_(0,.2,-1.4,4,7.2,false,false,dark)
  window_(0,10,-1.4,2.8,5,false,false,dark)
  near?.add(({slab,window_})=>{
    // Blind arches below, pointed windows above.
    for(const s of [-1,1])for(let i=0;i<26;i++){
      const x=s*(17+i*4.8)
      slab(pale,x+s*2.4,0,-.3,.5,6.4,.7)
      window_(x,9.6,-.4,3.2,5.6,false,true,clay)
      window_(x,10,-.5,2.2,4.6,false,true,dark)
    }
  })
}
// Two tiers of arches just inside a court w along x and d deep.
function cortile({slab,window_},{w,d}){
  const bay=4.3
  for(const [span,off,side] of [[w,d/2,false],[w,-d/2,false],[d,w/2,true],[d,-w/2,true]]){
    const n=round(span/bay),step=span/n,s=Math.sign(off),face=off-s*.8
    const put=(c,u,y,wide,h,t=.8)=>side?slab(c,off-s*t/2,y,u,t,h,wide):slab(c,u,y,off-s*t/2,wide,h,t)
    for(const [y,h] of [[0,7.4],[8.2,6.4]]){
      put(plaster,0,y,span,h+.8,.7)
      put(pale,0,y+h,span,.8,1)
      for(let i=0;i<=n;i++)put(pale,-span/2+i*step,y,.6,h,.95)
      for(let i=0;i<n;i++){
        const u=-span/2+(i+.5)*step
        if(side)window_(face,y+.2,u,step-1.2,h-1.2,true,false,dark)
        else window_(u,y+.2,face,step-1.2,h-1.2,false,false,dark)
      }
    }
  }
}
function lanterna(k,{r=7}){
  prism(k,'#b9785a',0,14,0,r,11,8)
  ring(k,0,21,0,r,8,1.3,2.4)
  prism(k,stone,0,24.6,0,r+.5,.6,8,r+.5)
  prism(k,tile,0,25.2,0,r+.4,r*.45,8,.7)
  k.slab(stone,0,25+r*.44,0,1,2,1)
}

// Seated scholar on a tall pedestal.
function beccaria({slab,blob}){
  slab(stone,0,0,0,6,.5,6)
  slab(pale,0,.5,0,4.4,.7,4.4)
  slab(pale,0,1.2,0,2.7,4,2.7)
  slab(stone,0,5.2,0,3.2,.5,3.2)
  blob('#efe6d6',0,7,0,.75,1.5,.65)
  blob('#efe6d6',0,8.9,0,.36,.45,.36)
}
// Stepped basin, two seated figures and the upper bowl.
function fontana(k){
  const {drum,slab,blob}=k,rose='#c9a08c'
  drum(stone,0,0,0,7.6,.35,20)
  drum(rose,0,.35,0,6.4,1.1,20)
  drum('#7f9a9a',0,1.46,0,5.8,.05,20)
  slab(rose,0,.4,0,2.8,2.6,2.8)
  for(const s of [-1,1]){blob(pale,s*2,2.3,0,.8,.8,.6);blob(pale,s*2,3.5,0,.32,.4,.32)}
  drum(rose,0,3,0,.7,1.7,10,.5)
  drum(rose,0,4.6,0,.6,.8,14,2.6)
  drum(rose,0,5.4,0,.45,1.3,10,.35)
  drum(rose,0,6.6,0,.4,.4,12,1.2)
}
// Granite column carrying the Redeemer.
function colonna(k){
  const {slab,drum,blob}=k,granite='#c2a496'
  slab(stone,0,0,0,6,.5,6)
  slab(stone,0,.5,0,4.6,.6,4.6)
  slab(pale,0,1.1,0,3,4,3)
  slab(stone,0,5.1,0,3.6,.5,3.6)
  drum(granite,0,5.6,0,.95,10.6,12,.78)
  slab(pale,0,16.2,0,2.3,1.1,2.3)
  blob(pale,0,18.7,0,.55,1.5,.5)
  blob(pale,0,20.4,0,.3,.36,.3)
  k.b.rod(bronze,.07,[.6,17.3,.2],[.6,21.4,.2])
}
// Two rows of canvas awnings over benches.
function banchi({b,slab},{v=1}){
  const cloth=['#e2d3b0','#c9b48c','#d8c3a0','#b98f6a','#dcd2bd']
  for(const s of [-1,1])for(let i=0;i<4;i++){
    if((i*3+s+v*5)%7===0)continue
    const x=-7+i*4.4,z=s*3.4,c=cloth[(i+v*2+(s>0?3:0))%5]
    b.face(c,[x-1.8,2.3,z-1.6],[x+1.8,2.3,z-1.6],[x+1.8,3,z],[x-1.8,3,z])
    b.face(c,[x-1.8,2.3,z+1.6],[x+1.8,2.3,z+1.6],[x+1.8,3,z],[x-1.8,3,z])
    slab('#8d7250',x,0,z,3,.9,1.5)
    for(const u of [-1.7,1.7])b.rod('#6d5a42',.06,[x+u,0,z],[x+u,3,z])
  }
}

export const models={church,nazaro,bernardino,sinagoga,carcano,besana,portico,fronte,cortile,lanterna,beccaria,fontana,colonna,banchi}
