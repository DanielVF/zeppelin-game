// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'romana/name',e,n,a,...props}. The third argument has add(draw), shown only up close.
const {sin,cos,PI}=Math
const stone='#c9b797',pale='#dccaa8',band='#a8977a',plaster='#d0b184',tile='#87513f',dark='#2b2826',iron='#3b3a38',wood='#6e4634'

const hip=({b},c,x,z,l,w,y,rise)=>{
  const u=l/2+.4,v=w/2+.4,r=Math.max(0,u-v),t=Math.max(0,v-u)
  for(const s of [-1,1]){
    b.face(c,[x-u,y,z+s*v],[x+u,y,z+s*v],[x+r,y+rise,z+s*t],[x-r,y+rise,z+s*t])
    b.face(c,[x+s*u,y,z-v],[x+s*u,y,z+v],[x+s*r,y+rise,z+t],[x+s*r,y+rise,z-t])
  }
}
const gable=({b},c,x0,x1,half,y,rise,wall)=>{
  for(const s of [-1,1])b.face(c,[x0,y,s*(half+.4)],[x1,y,s*(half+.4)],[x1,y+rise,0],[x0,y+rise,0])
  for(const x of [x0+.05,x1-.05])b.face(wall,[x,y,-half],[x,y,half],[x,y+rise,0])
}

// Porta Romana, 1596. The road runs through along x, the front spans z.
function arch(k,props,near){
  const {b,slab,window_}=k,d=3.2,o=2.5,spring=6.4,top=12.4
  for(const s of [-1,1]){
    slab(stone,0,-1,s*4.75,d*2,top+1,4.5)
    // Rusticated columns in pairs on both fronts.
    for(const f of [-1,1])for(const z of [3.4,6.2]){
      slab(pale,f*(d+.45),0,s*z,1.1,1.6,1.3)
      k.drum(stone,f*(d+.4),1.6,s*z,.5,8.6,10)
      for(let y=2.1;y<9.6;y+=1.5)slab(band,f*(d+.4),y,s*z,1.14,.72,1.14)
      slab(pale,f*(d+.4),10.2,s*z,1.3,.5,1.3)
    }
    // Guard rooms and toll offices against each flank.
    slab(plaster,0,-1,s*10.75,8.6,6.6,7.4)
    slab(pale,0,5.4,s*10.75,9.1,.5,7.9)
    hip(k,tile,0,s*10.75,8.6,7.4,5.9,1.9)
    for(const f of [-1,1])for(const z of [8.9,10.75,12.6])window_(f*4.34,z===10.75?.1:1.4,s*z,1.1,z===10.75?2.9:1.9,true,z===10.75)
  }
  // Barrel of the arch, and the wall above it on both fronts.
  const n=12,at=i=>[-o*cos(i*PI/n),spring+o*sin(i*PI/n)]
  for(let i=0;i<n;i++){
    const [z,y]=at(i),[v,w]=at(i+1)
    b.face(band,[-d,y,z],[d,y,z],[d,w,v],[-d,w,v])
    for(const f of [-1,1])b.face(i%2?stone:pale,[f*d,y,z],[f*d,w,v],[f*d,top,v],[f*d,top,z])
  }
  slab(stone,0,top-.2,0,d*2,.2,5.2)
  // Entablature, attic with its tablet, and end balls.
  slab(pale,0,10.7,0,d*2+2.2,.6,14.4)
  slab(band,0,11.3,0,d*2+1.5,.9,14.1)
  slab(pale,0,12.2,0,d*2+2.6,.6,14.8)
  slab(stone,0,12.8,0,d*2-.8,2.5,8.4)
  slab(pale,0,15.3,0,d*2,.5,9)
  for(const f of [-1,1]){
    slab(pale,f*(d-.35),13.2,0,.2,1.7,5.4)
    for(const s of [-1,1]){
      slab(stone,f*(d-.6),12.8,s*6,1,1.3,1)
      k.drum(pale,f*(d-.6),14.1,s*6,.5,.9,8,.15)
    }
  }
}

// Neoclassical toll house. Origin at its middle, long side along x.
function casello(k){
  const {b,slab,window_}=k,l=12.6,w=9.6
  slab(plaster,0,-1,0,l,7.4,w)
  slab(band,0,-1,0,l+.3,1.7,w+.3)
  slab(pale,0,6.3,0,l+.9,.6,w+.9)
  hip(k,tile,0,0,l,w,6.9,2)
  for(const s of [-1,1]){
    for(const x of [-4.2,-1.4,1.4,4.2]){slab(pale,x-1.4+(x>0?2.8:0),.7,s*(w/2+.06),.5,5.6,.24);window_(x,1.3,s*(w/2+.05),1.2,3.1,false,true)}
    for(const z of [-2.8,0,2.8])window_(s*(l/2+.05),z?1.3:.1,z,1.2,z?3.1:4.1,true,true)
  }
}

// Single-nave church. Origin at the middle of the front, x runs to the choir.
function chiesa(k,{l=30,w=14,h=12,t=24}){
  const {b,slab,window_}=k,v=w/2,nave=l*.76
  slab(plaster,nave/2+.4,-1,0,nave-.8,h+1,w-2)
  gable(k,tile,0,nave,v-1,h,w*.24,plaster)
  slab(plaster,nave+(l-nave)/2,-1,0,l-nave,h*.8+1,w*.66)
  hip(k,tile,nave+(l-nave)/2,0,l-nave,w*.66,h*.8,w*.14)
  // Front with four pilasters, a cornice and a pediment.
  slab(pale,.3,-1,0,.8,h+2.2,w)
  for(const z of [-.46,-.2,.2,.46])slab(stone,-.25,0,z*w,.5,h+.4,w*.07)
  slab(stone,-.1,h+.4,0,1.6,.7,w+.6)
  for(const x of [-.35,.75])b.face(pale,[x,h+1.1,-v],[x,h+1.1,v],[x,h+1.1+w*.24,0])
  for(const s of [-1,1])b.face(tile,[-.6,h+1.1,s*(v+.2)],[.9,h+1.1,s*(v+.2)],[.9,h+1.3+w*.24,0],[-.6,h+1.3+w*.24,0])
  window_(-.18,.1,0,w*.14,h*.32,true,true)
  window_(-.18,h*.55,0,w*.15,h*.24,true,true)
  const n=Math.max(2,Math.round(nave/6.5))
  for(const s of [-1,1])for(let i=0;i<n;i++){
    const x=nave*(i+.6)/n
    slab(pale,x+nave*.42/n,-1,s*(v-.8),.7,h+.6,.6)
    window_(x,h*.55,s*(v-.95),1.4,h*.24,false,true)
  }
  // Bell tower by the choir.
  const q=Math.max(2.4,w*.21),x=nave-q/2,z=-(v-q/2)
  slab(plaster,x,-1,z,q,t*.8+1,q)
  slab(pale,x,t*.8,z,q+.5,.5,q+.5)
  slab(pale,x,t*.55,z,q+.4,.4,q+.4)
  hip(k,tile,x,z,q,q,t*.8+.5,t*.12)
  for(const s of [-1,1]){window_(x+s*(q/2+.05),t*.62,z,q*.36,t*.13,true,true);window_(x,t*.62,z+s*(q/2+.05),q*.36,t*.13,false,true)}
}

// A string of n standing goods wagons along x: covered vans, open trucks and coal.
function wagons({b,slab},{n=8,s=0},near){
  for(let i=0;i<n;i++){
    const r=(s*7+i*i*5+i*3)%11,x=i*8.6+4.1
    if(r===4)continue
    slab(iron,x,.55,0,7.6,.5,2.3)
    for(const u of [-2.2,2.2])slab(dark,x+u,.05,0,1,1,1.75)
    if(r%3===0){
      slab(r?'#7a4a38':'#8b8474',x,1.05,0,7.2,2.15,2.6)
      for(const v of [-1,1])b.face('#5d5b57',[x-3.7,3.2,v*1.42],[x+3.7,3.2,v*1.42],[x+3.7,3.62,0],[x-3.7,3.62,0])
    }else{
      slab(r%2?wood:'#5b564f',x,1.05,0,7,1.05,2.6)
      if(r%3===1)slab('#26231f',x,2.1,0,6.4,.35,2)
      else slab('#a58a5e',x,2.1,0,5.6,.8,2.1)
    }
  }
}
export const models={arch,casello,chiesa,wagons}
