// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'magenta/name',e,n,a,...props}. The third argument has add(draw): draw(kit) is then shown only up close.
const {sin,cos,PI}=Math
const brick='#a9684c',stone='#d3bd9b',pale='#e3d3b6',plaster='#cfae84',tile='#87513f',dark='#2b2826',lead='#83877f'

const gable=({b},c,x0,x1,half,y,rise,wall)=>{
  for(const s of [-1,1])b.face(c,[x0,y,s*(half+.4)],[x1,y,s*(half+.4)],[x1,y+rise,0],[x0,y+rise,0])
  for(const x of [x0+.05,x1-.05])b.face(wall,[x,y,-half],[x,y,half],[x,y+rise,0])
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
// Round apse with stone bands and a low half cone.
const apse=(k,x,z,r,h,wall)=>{
  prism(k,wall,x,-1,z,r,h+1,16,r,0)
  for(const v of [h*.42,h-.7])prism(k,stone,x,v,z,r+.3,.7,16,r+.3,0,stone)
  ring(k,x,h*.55,z,r,16,1.1,h*.22,1,0)
  prism(k,tile,x,h,z,r+.5,r*.42,16,.2,0)
}

// Santa Maria delle Grazie. Origin: middle of the west front, x runs to the tribune.
function grazie(k,props,near){
  const {b,slab,window_}=k,half=15.5,eave=10.5,top=20.5
  // Low Gothic nave: one broad roof over nave and aisles, chapels below it.
  slab(brick,22.5,-1,0,45,eave+1,half*2-5)
  gable(k,tile,0,46,half-2.5,eave+1,top-eave-1,brick)
  for(const s of [-1,1]){
    slab(brick,23,-1,s*(half-1.3),44,8.5,2.6)
    lean(k,tile,1,45,s*(half-2.6),9,s*(half+.4),7.4)
    for(let i=0;i<7;i++){
      const x=4+i*6.1
      window_(x,2.6,s*(half+.05),1.7,4,false,true)
      window_(x,8.6,s*(half-2.42),1.5,1.9,false,false)
      slab(stone,x+3.05,-1,s*half,.8,9,.9)
    }
  }
  b.face(brick,[-.3,-1,-half],[-.3,-1,half],[-.3,eave-1,half],[-.3,top+.8,0],[-.3,eave-1,-half])
  for(const s of [-1,1]){
    b.rod(stone,.35,[-.35,eave-1,s*half],[-.35,top+.8,0])
    for(const [z,y] of [[half-.5,eave],[9,14],[3.6,18]])slab(brick,-.5,-1,s*z,1.3,y+1,1.1)
    for(const z of [6.2,12])window_(-.45,z>10?4.2:7.2,s*z,1.3,z>10?3.4:4.4,true,true)
    k.drum(dark,-.55,11.4,s*6.2,.1,.1,8)
  }
  window_(-.45,11.6,0,2.6,3.8,true,false)
  slab(pale,-1.2,0,0,2.4,7.4,6)
  b.face(pale,[-2.4,7.4,-3.2],[-2.4,7.4,3.2],[-2.4,9.6,0])
  window_(-2.45,.2,0,2.8,5.8,true,false)
  // Bramante's tribune: a tall cube, three great apses and the choir.
  const c=56.5
  slab(brick,c,-1,0,24,25,24)
  slab(brick,72.5,-1,0,9,21,17)
  gable(k,tile,68,77.2,8.6,20,3,brick)
  apse(k,c,9.5,7.4,16,brick)
  apse(k,c,-9.5,7.4,16,brick)
  apse(k,76,0,6.6,16,brick)
  for(const y of [7,15.6,23.4]){
    slab(stone,c,y,0,24.8,.7,24.8)
    if(y<20)slab(stone,72.5,y,0,9.6,.7,17.6)
  }
  for(const s of [-1,1])for(const u of [-1,1]){
    slab(pale,c+u*11.8,-1,s*11.8,1.3,25,1.3)
    for(const v of [6.6,9.4]){
      window_(c+u*v,17.4,s*12.08,1.5,4,false,false)
      window_(c+u*12.08,17.4,s*v,1.5,4,true,false)
    }
    window_(72.5+u*2.3,9,s*8.6,1.4,4.4,false,false)
  }
  // Sixteen-sided drum with its open arcade, low tiled roof and lantern.
  b.face(tile,[c-12.2,24,-12.2],[c+12.2,24,-12.2],[c+12.2,24,12.2],[c-12.2,24,12.2])
  prism(k,brick,c,24,0,12.3,11.5,16)
  prism(k,stone,c,28.4,0,12.7,.6,16,12.7,PI/16,stone)
  ring(k,c,25.4,0,12.3,16,1.8,1.6)
  ring(k,c,29.8,0,12.3,16,1,3,3)
  prism(k,stone,c,35.4,0,13,.8,16,13,PI/16,stone)
  prism(k,tile,c,36.2,0,13,5.4,16,2,PI/16)
  prism(k,pale,c,41.4,0,1.9,3.8,8,1.9,PI/8,stone)
  ring(k,c,42,0,1.9,8,.7,2)
  prism(k,lead,c,45.2,0,2.3,2.2,8,.1,PI/8)
  b.rod('#3a3f3c',.08,[c,47,0],[c,49.4,0])
  near.add(({b,slab})=>{
    // Slim colonnettes around the drum and pilaster strips on the apses.
    for(let i=0;i<48;i++){
      const a=PI/16+i*PI/24,r=12.45
      b.rod(pale,.14,[c+r*cos(a),29.4,r*sin(a)],[c+r*cos(a),33.6,r*sin(a)])
    }
    for(const s of [-1,1])for(let i=0;i<=8;i++){
      const a=i*PI/8
      if(9.5+7.55*sin(a)>12.2)slab(pale,c+7.55*cos(a),0,s*(9.5+7.55*sin(a)),.5,15.2,.5)
    }
    slab('#c3b69f',-3,-.4,0,3,.7,14)
  })
}

// San Vittore al Corpo. Origin: middle of the front, x runs to the apse.
function vittore(k,props,near){
  const {b,slab,window_}=k,l=60,u=49
  // Unfinished brick front, wide side chapels and a tall barrel nave.
  slab(plaster,24,-1,0,48,11,34)
  for(const s of [-1,1]){
    lean(k,tile,0,48,s*9,13.6,s*17.4,9.8)
    for(let i=0;i<6;i++)window_(5+i*7.2,5,s*17.06,2,3,false,false)
    for(let i=0;i<5;i++)window_(6+i*7.4,14.8,s*9.06,2,2.6,false,false)
  }
  slab(plaster,l/2,-1,0,l,19,18)
  gable(k,tile,0,l,9,18,4.6,plaster)
  slab(plaster,u,-1,0,17,19,37)
  for(const s of [-1,1]){
    b.face(tile,[u-8.9,18,0],[u-8.9,18,s*18.9],[u,22.4,s*18.9],[u,22.4,0])
    b.face(tile,[u+8.9,18,0],[u+8.9,18,s*18.9],[u,22.4,s*18.9],[u,22.4,0])
    b.face(plaster,[u-8.5,18,s*18.5],[u+8.5,18,s*18.5],[u,22.4,s*18.5])
    window_(u,8,s*18.58,2.6,5.4,false,false)
  }
  slab(plaster,l+3,-1,0,8,17,16)
  gable(k,tile,l-1,l+7.4,8,16,3.6,plaster)
  apse(k,67.5,0,7,14,plaster)
  // Front.
  b.face(brick,[-.4,-1,-17],[-.4,-1,17],[-.4,11,17],[-.4,14,9.4],[-.4,18.6,9.4],[-.4,24,0],[-.4,18.6,-9.4],[-.4,14,-9.4],[-.4,11,-17])
  for(const z of [-16.4,-9,-4,4,9,16.4])slab(brick,-.6,-1,z,1,Math.abs(z)>10?12:19,1.3)
  slab(stone,-.6,10.6,0,1.3,.8,34)
  slab(stone,-.6,18.2,0,1.3,.7,19)
  window_(-.55,.2,0,3,6,true,false)
  for(const s of [-1,1])window_(-.55,.2,s*12.6,2,4,true,false)
  window_(-.55,12.4,0,3,4.4,true,false)
  // Octagonal drum and tiled dome over the crossing.
  prism(k,plaster,u,17,0,10,14,8,10,PI/8)
  ring(k,u,24.4,0,10,8,1.7,3.6,2)
  prism(k,stone,u,31,0,10.6,.8,8,10.6,PI/8,stone)
  prism(k,tile,u,31.8,0,10.4,3.4,8,7.4,PI/8)
  prism(k,tile,u,35.2,0,7.4,2.2,8,1.6,PI/8)
  prism(k,pale,u,37,0,1.6,3.2,8,1.6,PI/8,stone)
  ring(k,u,37.4,0,1.6,8,.6,1.8)
  prism(k,lead,u,40.2,0,2,1.8,8,.1,PI/8)
  // Plain bell tower beside the choir.
  slab(brick,62,-1,-12,6,29,6)
  slab(stone,62,28,-12,6.8,.7,6.8)
  for(const s of [-1,1]){
    window_(62+s*3.06,22,-12,1.8,4,true,false)
    window_(62,22,-12+s*3.06,1.8,4,false,false)
  }
  k.pyramid(tile,62,28.7,-12,4.5,2.4)
  near.add(({b})=>b.rod('#3a3f3c',.07,[u,41.8,0],[u,44,0]))
}

// Six cell wings around the rotunda. Origin: the rotunda, arms are [angle, length].
function prison(k,{arms}){
  const {b}=k,wall='#cdb392',w=6.8,eave=14.5,rise=3.6
  for(const [a,l] of arms){
    const at=(u,y,v)=>[u*cos(a)-v*sin(a),y,-u*sin(a)-v*cos(a)]
    for(const s of [-1,1]){
      b.face(wall,at(6,-1,s*w),at(l,-1,s*w),at(l,eave,s*w),at(6,eave,s*w))
      b.face(tile,at(0,eave,s*(w+.4)),at(l+.4,eave,s*(w+.4)),at(l+.4,eave+rise,0),at(0,eave+rise,0))
      // Three floors of small cell windows, one per four metres.
      for(let i=0;17+i*4<l-1;i++)for(const y of [2.4,6.8,11.2]){
        const u=17+i*4
        b.face(dark,at(u-.55,y,s*(w+.06)),at(u+.55,y,s*(w+.06)),at(u+.55,y+1.1,s*(w+.06)),at(u-.55,y+1.1,s*(w+.06)))
      }
    }
    b.face(wall,at(l,-1,-w),at(l,-1,w),at(l,eave,w),at(l,eave+rise,0),at(l,eave,-w))
    b.face(dark,at(l+.06,2,-1.4),at(l+.06,2,1.4),at(l+.06,11.5,1.4),at(l+.06,13,0),at(l+.06,11.5,-1.4))
  }
  prism(k,wall,0,-1,0,14.4,20,12,14.4,0)
  ring(k,0,15.4,0,14.4,12,2.2,1.8,1,0)
  prism(k,stone,0,18.8,0,14.9,.7,12,14.9,0,stone)
  prism(k,tile,0,19.5,0,14.9,4.2,12,4,0)
  prism(k,'#8a9c9c',0,23.4,0,3.8,3,12,3.8,0)
  prism(k,lead,0,26.4,0,4.4,1.8,12,.1,0)
}

// Round exercise yard cut into wedges by radial walls, a watch post in the middle.
function passeggio({b,slab},{r=16}){
  const n=16,h=2.8,wall='#c9b79a'
  const at=(q,i,y)=>[q*cos(i*2*PI/n),y,q*sin(i*2*PI/n)]
  for(let i=0;i<n;i++){
    b.face(wall,at(r,i,0),at(r,i+1,0),at(r,i+1,h),at(r,i,h))
    b.face(wall,at(4,i,0),at(4,i+1,0),at(4,i+1,h),at(4,i,h))
    b.face(tile,at(4.4,i,h),at(4.4,i+1,h),[0,h+2.2,0])
    const a=i*2*PI/n
    slab(wall,(r+4)/2*cos(a),0,(r+4)/2*sin(a),r-4,h,.35,-a)
  }
}

// Small cemetery chapel. Origin: its middle, x toward the altar.
function chapel(k){
  const {slab,window_}=k
  slab(plaster,0,-1,0,14,8,8.6)
  gable(k,tile,-7.2,7.2,4.3,7,2.6,plaster)
  apse(k,7,0,2.8,5.6,plaster)
  slab(stone,-7.1,-.2,0,.6,7.4,8.8)
  window_(-7.5,.1,0,1.8,3.6,true,false)
  slab(plaster,4,7,3.2,1.8,5,1.8)
  k.pyramid(tile,4,12,3.2,1.5,1.3)
}
export const models={grazie,vittore,prison,passeggio,chapel}
