// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'ambrogio/name',e,n,a,...props}. The third argument has add(draw): draw(kit) is then shown only up close.
const {sin,cos,PI,abs,hypot,atan2}=Math
const brick='#a96f52',stone='#cdb798',pale='#e3d3b6',plaster='#d5b48a',tile='#87513f',dark='#2b2826',lead='#83877f'

const gable=({b},c,x0,x1,half,y,rise,wall)=>{
  for(const s of [-1,1])b.face(c,[x0,y,s*(half+.4)],[x1,y,s*(half+.4)],[x1,y+rise,0],[x0,y+rise,0])
  for(const x of [x0+.05,x1-.05])b.face(wall,[x,y,-half],[x,y,half],[x,y+rise,0])
}
// Roof sloping from a high wall at z0 to a low eave at z1.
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
const campanile=(k,x,z,size,h,c,stages)=>{
  k.slab(c,x,-1,z,size,h+1,size)
  for(const v of stages){
    k.slab(stone,x,v,z,size+.5,.5,size+.5)
    for(const s of [-1,1]){
      for(const u of [-.22,.22]){
        k.window_(x+s*(size/2+.06),v+1.4,z+u*size,size*.26,4,true,false,dark)
        k.window_(x+u*size,v+1.4,z+s*(size/2+.06),size*.26,4,false,false,dark)
      }
    }
  }
  k.slab(stone,x,h,z,size+.8,.7,size+.8)
  k.pyramid(tile,x,h+.7,z,size*.74,size*.36)
}

// Origin: centre of the church front. x runs to the apse, the atrium lies behind.
function ambrogio(k,props,near){
  const {b,slab,window_}=k
  // Atrium: four arcaded ranges around the open court.
  for(const s of [-1,1]){
    slab(brick,-22,-1,s*14.3,44,9.4,.8)
    slab(brick,-22,-1,s*8.2,44,8,.7)
    lean(k,tile,-44,0,s*15,10.4,s*7.6,7.1)
    lean(k,tile,-44,0,s*15,10.4,s*15.4,8.3)
    for(let i=0;i<6;i++)window_(-37.5+i*6.6,.2,s*7.8,4.6,5.6,false,false,dark)
  }
  slab(brick,-44,-1,0,.9,9.4,29)
  slab(brick,-37.4,-1,0,.7,8,16)
  b.face(tile,[-44.6,10.4,-15],[-44.6,10.4,15],[-37,7.1,8],[-37,7.1,-8])
  for(const z of [-4.6,0,4.6])window_(-37,.2,z,3.4,5.4,true,false,dark)
  window_(-44.5,.2,0,4,6,true,false,dark)
  // Hut-shaped front: three arches below, five stepped arches in the loggia.
  const half=15,eave=12.6,top=21
  b.face(brick,[0,-1,-half],[0,-1,half],[0,eave,half],[0,top,0],[0,eave,-half])
  for(const s of [-1,1])b.rod(stone,.35,[-.1,eave,s*half],[-.1,top,0])
  for(const [z,w,h] of [[0,4.6,7.4],[-6.4,4,6.4],[6.4,4,6.4]])window_(-.12,.2,z,w,h,true,false,dark)
  slab(stone,-.1,8.5,0,.6,.45,half*2)
  for(const [z,w,h] of [[0,4.4,8.6],[-5.2,3.6,6.8],[5.2,3.6,6.8],[-10,3.2,4.6],[10,3.2,4.6]])window_(-.12,9.2,z,w,h,true,false,dark)
  // Nave and aisles share one broad roof. Side chapels stand lower.
  slab(brick,27,-1,0,54,eave+1,half*2-1)
  gable(k,tile,0,54,half,eave,top-eave,brick)
  for(const s of [-1,1]){
    slab(plaster,31,-1,s*18.5,46,9.6,8)
    lean(k,tile,8,54,s*14.4,11.2,s*22.9,8.6)
    for(let i=0;i<5;i++)window_(13+i*9,9.6,s*(half-.42),1.7,2.4,false,false,dark)
  }
  // Octagonal lantern tower with two arcaded galleries.
  prism(k,brick,43,13,0,9.2,14,8,9.2,PI/8)
  ring(k,43,18.2,0,9.2,8,1.4,1.6,3)
  ring(k,43,22.4,0,9.2,8,1.1,2.2,4)
  prism(k,stone,43,26.6,0,9.7,.7,8,9.7,PI/8)
  prism(k,tile,43,27.3,0,9.7,6,8,.9,PI/8)
  slab(stone,43,33,0,1.4,2.4,1.4)
  // Choir and three round apses.
  slab(brick,57,-1,0,7,15.5,16)
  gable(k,tile,53.5,60.5,8,14.5,3.2,brick)
  for(const [z,r,h] of [[0,7,13.2],[-11.5,3.6,9],[11.5,3.6,9]]){
    const x=z?54:60.4
    prism(k,brick,x,-1,z,r,h+1,14,r,0)
    prism(k,tile,x,h,z,r+.4,r*.42,14,.1,0)
    if(!z)ring(k,x,9.4,z,r,14,1,1.8,1,0)
  }
  // The older, plainer tower of the monks stands south. The canons' is taller.
  campanile(k,4.5,19,7.6,27,'#9c6850',[19.5])
  campanile(k,4.5,-19,7.4,40,brick,[14,20.5,27,33.5])
  near.add(({b,slab})=>{
    for(const s of [-1,1])for(let i=0;i<7;i++)slab(stone,-40.8+i*6.6,0,s*7.7,.9,4.2,.9)
    for(const s of [-1,1])for(let i=0;i<9;i++)slab(stone,4+i*6,eave-.8,s*(half-.3),.8,.7,.6)
  })
}

// Origin: centre of the dome. x runs from the columns toward the Vetra.
function lorenzo(k,props,near){
  const {b,slab,dome,drum}=k
  slab(brick,0,-1,0,35,19,35)
  // Four shallow conches with their own half roofs.
  for(const [x,z] of [[18,0],[-15,0],[0,18],[0,-18]]){
    prism(k,brick,x,-1,z,12.2,15.5,16,12.2,0)
    prism(k,tile,x,14.5,z,12.7,4.4,16,4,0,'#87513f')
    ring(k,x,8.6,z,12.2,16,1.5,2.6,1,0)
  }
  b.face(tile,[-17.5,18,-17.5],[17.5,18,-17.5],[17.5,18,17.5],[-17.5,18,17.5])
  // Unequal remains of the four corner towers.
  for(const [x,z,h] of [[-18,-18,31],[-18,18,33],[18,-18,30],[18,18,32]]){
    slab(brick,x,-1,z,7.6,h+1,7.6)
    slab(stone,x,h,z,8.3,.6,8.3)
    k.pyramid(tile,x,h+.6,z,5.6,2.4)
    for(const s of [-1,1]){
      k.window_(x+s*3.85,h-7,z,1.8,4,true,false,dark)
      k.window_(x,h-7,z+s*3.85,1.8,4,false,false,dark)
    }
  }
  // Late sixteenth-century octagonal drum and the largest dome in the city.
  prism(k,plaster,0,18,0,16.2,13.5,8,16.2,PI/8)
  ring(k,0,22.5,0,16.2,8,2.4,4.2,3)
  prism(k,stone,0,31.5,0,16.9,1,8,16.9,PI/8,stone)
  for(let i=0;i<8;i++){
    const a=PI/8+i*PI/4
    slab(stone,16.1*cos(a),18,16.1*sin(a),1.7,14,1.7,-a)
  }
  const shell=[[15.6,32.5],[14.9,36],[12.9,39.6],[9.6,42.6],[5.4,44.7],[2.6,45.4]]
  for(let j=1;j<shell.length;j++)prism(k,j%2?lead:'#7a7f78',0,shell[j-1][1],0,shell[j-1][0],shell[j][1]-shell[j-1][1],8,shell[j][0],PI/8)
  drum(stone,0,45.2,0,2.4,4.2,8)
  ring(k,0,46,0,2.4,8,.8,2)
  drum(lead,0,49.4,0,2.8,2.4,8,.1)
  b.rod('#3a3f3c',.08,[0,51.6,0],[0,54,0])
  // Chapels of Sant'Aquilino, San Sisto and Sant'Ippolito.
  for(const [x,z,r,h] of [[0,35,9.4,12.5],[0,-31,6.4,10],[31,0,6.4,9.5]]){
    prism(k,brick,x,-1,z,r,h+1,8,r,PI/8)
    ring(k,x,h-3.2,z,r,8,1.1,1.8,2)
    prism(k,tile,x,h,z,r+.5,r*.42,8,1,PI/8)
    drum(stone,x,h+r*.4,z,.9,1.8,8)
    slab(brick,x*.8,-1,z*.8,x?9:7,8.5,x?7:9)
  }
  // Three-arched entrance porch toward the court.
  slab(pale,-27,-1,0,5,11,20)
  slab(stone,-27,10,0,5.8,.8,21)
  for(const z of [-6.2,0,6.2])k.window_(-29.56,.2,z,3.8,7.4,true,false,dark)
}

// Sixteen Corinthian columns along z, with the wider arched middle bay.
function columns(k){
  const {b,slab,drum}=k,marble='#d8cfbd',worn='#c4b8a3'
  const z=[]
  for(let i=0;i<8;i++)z.push(3+i*3.7,-3-i*3.7)
  for(const v of z){
    slab(worn,0,-.3,v,1.7,1.5,1.7)
    drum(marble,0,1.2,v,.62,7,10,.52)
    slab(marble,0,8.1,v,1.45,1,1.45)
  }
  for(const s of [-1,1])slab(worn,0,9.1,s*16,1.5,1.7,27.4)
  // Brick arch across the middle.
  const at=(j,r)=>[r*cos(j*PI/8),9.4+r*sin(j*PI/8)]
  for(let j=0;j<8;j++)for(const x of [-.6,.6]){
    const [a,c]=at(j,2.5),[e,f]=at(j+1,2.5),[g,h]=at(j+1,3.6),[i,l]=at(j,3.6)
    b.face(brick,[x,c,a],[x,f,e],[x,h,g],[x,l,i])
  }
  for(let j=0;j<8;j++){
    const [a,c]=at(j,3.6),[e,f]=at(j+1,3.6)
    b.face(brick,[-.6,c,a],[.6,c,a],[.6,f,e],[-.6,f,e])
  }
}

// Plain parish church. Origin: middle of the front, x toward the altar.
function church(k,{l,w,h,apses=1,dome=0,tower,front}){
  const {b,slab,window_}=k,rise=w*.24,wall=front?plaster:brick,x=apses===3?l-4:l-w*.2
  const nave=apses===3?w*.27:w/2
  if(apses===3){
    // Basilica with low aisles and a raised nave.
    slab(wall,x/2,-1,0,x,h*.62+1,w)
    for(const s of [-1,1])lean(k,tile,0,x,s*nave,h*.62+2.4,s*(w/2+.4),h*.62)
  }
  slab(wall,x/2,-1,0,x,h+1,nave*2)
  gable(k,tile,0,x,nave,h,apses===3?nave*.5:rise,wall)
  for(const s of [-1,1])for(let i=0;i<Math.floor(x/6.5);i++)window_(4+i*6.5,h-4,s*(nave+.06),1.6,2.6,false,false,dark)
  const ends=apses===3?[[0,nave*.85,h*.8],[w*.38,w*.11,h*.5],[-w*.38,w*.11,h*.5]]:[[0,w*.28,h*.8]]
  for(const [z,r,t] of ends){
    prism(k,wall,x,-1,z,r,t+1,12,r,0)
    prism(k,tile,x,t,z,r+.3,r*.4,12,.1,0)
  }
  if(front){
    slab(stone,-.1,-1,0,.8,h+1.6,w)
    b.face(stone,[-.5,h+.6,-w/2],[-.5,h+.6,w/2],[-.5,h+rise+1.2,0])
    for(const z of [-.44,-.2,.2,.44])slab(pale,-.5,0,z*w,.5,h,.8)
    for(const y of [h*.54,h+.2])slab(pale,-.4,y,0,1,.6,w+.4)
    window_(-.95,h*.64,0,2,3.4,true,false,dark)
  }
  window_(-.7,.2,0,2.4,4.4,true,false,dark)
  if(dome){
    const u=x*.68
    prism(k,plaster,u,h-1,0,dome,6+rise,8,dome,PI/8)
    ring(k,u,h+rise+.8,0,dome,8,1.1,2)
    prism(k,tile,u,h+rise+5,0,dome+.5,dome*.5,8,.8,PI/8)
    slab(stone,u,h+rise+5+dome*.45,0,1.1,2.2,1.1)
  }
  if(tower)campanile(k,tower[0],tower[1],tower[2],tower[3],brick,[tower[3]-6])
}

// Broken pediment above the centre of the Litta front. z faces the Corso.
function crest({b,slab}){
  slab(pale,0,20.6,0,17,1,1.6)
  b.face(pale,[-8.5,21.6,.7],[8.5,21.6,.7],[4,25.2,.7],[0,26.6,.7],[-4,25.2,.7])
  b.face(pale,[-8.5,21.6,-.5],[8.5,21.6,-.5],[4,25.2,-.5],[0,26.6,-.5],[-4,25.2,-.5])
  for(const s of [-1,1])b.face(stone,[s*8.5,21.6,.7],[s*4,25.2,.7],[s*4,25.2,-.5],[s*8.5,21.6,-.5])
  for(const x of [-6,6])slab(stone,x,21.6,1,1,2.6,1)
}
function auditorium(k){
  prism(k,'#d9c39c',0,14,0,15,9,16,15,0)
  ring(k,0,19,0,15,16,1.6,2)
  prism(k,stone,0,22.6,0,15.6,.8,16,15.6,0)
  prism(k,lead,0,23.4,0,15.4,4,16,8,0)
  prism(k,lead,0,27.4,0,8,1.6,16,1.6,0,lead)
}
function statue({slab,blob}){
  slab(stone,0,0,0,4.4,.6,4.4)
  slab(pale,0,.6,0,2.2,3.4,2.2)
  blob('#30372f',0,5.2,0,.6,1.4,.5)
  blob('#30372f',0,6.8,0,.32,.36,.32)
}
export const models={ambrogio,lorenzo,columns,church,crest,auditorium,statue}
