// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'monumentale/name',e,n,a,...props}. The third argument has add(draw), shown only up close.
import {styles} from '../material.js'

const {sin,cos,PI}=Math
const pale='#e2d9c6',band='#8d6f62',stone='#cbbda3',plaster='#d2b88c',tile='#87513f',lead='#83877f',dark='#2b2826'

const gable=({b},c,roof,x,y,z,w,d,h)=>{
  const l=x-w/2,r=x+w/2,f=z+d/2,k=z-d/2
  for(const v of [f,k])b.face(c,[l,y,v],[r,y,v],[x,y+h,v])
  b.face(roof,[l-.3,y,f+.3],[x,y+h+.15,f+.3],[x,y+h+.15,k-.3],[l-.3,y,k-.3])
  b.face(roof,[r+.3,y,f+.3],[x,y+h+.15,f+.3],[x,y+h+.15,k-.3],[r+.3,y,k-.3])
}
// Pale wall with the dark courses that mark all of Maciachini's front.
const striped=({slab},x,y,z,w,h,d,step=2.4,a=0)=>{
  slab(pale,x,y,z,w,h,d,a)
  for(let v=y+step;v<y+h-.5;v+=step)slab(band,x,v,z,w+.14,.42,d+.14,a)
}
const pinnacle=({slab,pyramid},x,y,z,s=1)=>{
  slab(pale,x,y,z,1.3*s,3.2*s,1.3*s);slab(band,x,y+3.2*s,z,1.6*s,.35*s,1.6*s);pyramid(pale,x,y+3.5*s,z,1.05*s,2.8*s)
}

// Cimitero Monumentale: the Famedio with its stair, two galleries and their wings.
// Origin: centre of the Famedio. x runs along the front, +z faces the city.
function famedio(k,_,near){
  const {b,slab,drum,window_,pyramid}=k
  // A gallery between two points: an open arcade under a flat terrace.
  const gallery=(x0,z0,x1,z1,h=9)=>{
    const p=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]]
    for(let i=0;i<4;i++)b.wall(pale,p[i],p[(i+1)%4],-1,h,h,styles.portico,4.6,h,0)
    slab(stone,(x0+x1)/2,h-.1,(z0+z1)/2,x1-x0+.8,.5,z1-z0+.8)
    for(const y of [5.6,7.4])slab(band,(x0+x1)/2,y,(z0+z1)/2,x1-x0+.12,.35,z1-z0+.12)
    near?.add(k=>{
      // Terrace balustrade.
      for(const z of [z0,z1])k.slab(pale,(x0+x1)/2,h+.4,z,x1-x0+.4,.9,.25)
      for(const x of [x0,x1])k.slab(pale,x,h+.4,(z0+z1)/2,.25,.9,z1-z0+.4)
    })
  }
  for(const s of [-1,1]){
    const g=(a,z0,c,z1,h)=>gallery(Math.min(s*a,s*c),z0,Math.max(s*a,s*c),z1,h)
    g(19,-14,113,-2)
    g(50.5,-2,63.5,71);g(113.5,-49,126.5,43)
    g(126.5,-48,190,-37);g(185,-120,196,-48)
    // Raised pavilions close each wing.
    for(const [x,z] of [[57,66],[120,38],[120,-43],[190.5,-43],[193,-114]]){
      striped(k,s*x,0,z,13,13.5,12)
      slab(stone,s*x,13.5,z,14,.6,13);gable(k,pale,lead,s*x,14.1,z,12.6,12,3)
      for(const u of [-1,1])for(const v of [-1,1])pinnacle(k,s*x+u*5.9,14.1,z+v*5.4,.8)
      near?.add(k=>{
        for(const f of [-1,1]){k.window_(s*x,1,z+f*6.1,3.6,7,false,true,dark);k.window_(s*x+f*6.6,1,z,3.4,7,true,true,dark)}
      })
    }
  }
  // Broad stair up to the hall.
  for(let i=0;i<8;i++)slab(stone,0,-.5,24-i*1.1,24-i*.5,.5+(i+1)*.52,2.4)
  slab(stone,0,-.5,0,40,4.7,34)
  // Greek cross under an octagonal lantern tower.
  striped(k,0,4.2,0,22,21,22);striped(k,0,4.2,0,35,14.5,12.5);striped(k,0,4.2,0,12.5,14.5,33)
  for(const s of [-1,1]){
    gable(k,pale,lead,0,18.7,s*13.6,12.5,5.6,5.2)
    b.face(pale,[s*17.5,18.7,-6.2],[s*17.5,18.7,6.2],[s*17.5,23.9,0])
    for(const v of [-1,1])b.face(lead,[s*17.8,18.7,v*6.5],[s*10.8,18.7,v*6.5],[s*10.8,24,0],[s*17.8,24,0])
    for(const t of [-1,1]){
      striped(k,s*10.4,4.2,t*10.4,4.4,25,4.4);pinnacle(k,s*10.4,29.2,t*10.4,1.5)
      pinnacle(k,s*6,18.7,t*16.2);pinnacle(k,s*17.1,18.7,t*6)
    }
  }
  slab(stone,0,25.2,0,23,.7,23)
  drum(pale,0,25.9,0,8.4,7.6,8);drum(band,0,28,0,8.5,.45,8);drum(band,0,30.6,0,8.5,.45,8)
  drum(stone,0,33.5,0,9,.7,8);drum(lead,0,34.2,0,8.4,6.4,8,2);drum(pale,0,40.4,0,1.7,2.6,8);drum(lead,0,43,0,1.9,3,8,.05)
  near?.add(k=>{
    for(const s of [-1,1]){
      k.window_(0,s>0?4.2:7,s*16.6,s>0?4.6:3,s>0?9:7,false,true,dark)
      k.window_(s*17.6,7,0,3.4,8,true,true,dark)
      for(const x of [-4.4,4.4])k.window_(x,7,s*16.6,1.5,5.5,false,true,dark)
      k.window_(0,15.4,s*16.6,2.6,2.6,false,false,dark)
      for(const [a,c] of [[0,s*7.85],[s*7.85,0]])k.window_(a,27.6,c,2,4.4,!!a,true,dark)
    }
  })
}

// Cremation temple of 1876: a low hall with a Doric porch at each end, chimneys at the sides.
function tempio(k,_,near){
  const {slab,drum,window_}=k
  slab(stone,0,-.5,0,20.6,1.7,37.6)
  slab(pale,0,1.2,0,15,8,27)
  slab(stone,0,9.2,0,16.2,.8,36);gable(k,pale,lead,0,10,0,16,36,3)
  for(const s of [-1,1]){
    for(const x of [-6.6,-2.3,2.3,6.6])drum(pale,x,1.2,s*16.6,.62,8,10,.5)
    slab(stone,s*8.2,1.2,-6,2.4,5.4,8)
    window_(0,1.2,s*13.6,2.6,5,false,false,dark)
    near?.add(({window_})=>{for(const z of [2,7])window_(s*7.56,4,z,1.4,3,true,false,dark)})
  }
  slab('#7b4a3a',0,10,-7,1.7,8,1.7);slab(stone,0,18,-7,2.1,.4,2.1)
}

// A handful of family monuments. s picks the mixture. Drawn only nearby.
function tombe(k,{s=0},near){
  near?.add(({slab,pyramid,blob,drum})=>{
    const white='#ddd6c8',grey='#a7a196',bronze='#3c4840'
    for(let i=0;i<9;i++){
      const x=(i%3-1)*4.6+((i*5+s*3)%4-1.5)*.35,z=((i/3|0)-1)*4.4+((i*7+s)%4-1.5)*.3,r=(i*i*3+s*5+i)%7,c=r%2?white:grey
      slab(c,x,-.2,z,2,.55,2.7)
      if(r===0){slab(c,x,.35,z,1.7,3.1,2.1);pyramid(c,x,3.45,z,1.5,1.2)}
      else if(r===1){slab(c,x,.35,z,.9,1.3,.9);pyramid(c,x,1.65,z,.5,3.4)}
      else if(r===2){slab(c,x,.35,z,1.1,1.5,1.1);blob(bronze,x,2.6,z,.35,.85,.35)}
      else if(r===3){slab(c,x,.35,z-.8,.22,2.2,.22);slab(c,x,1.75,z-.8,1.1,.22,.22)}
      else if(r===4){slab(c,x,.35,z-.9,1.5,1.7,.3)}
      else if(r===5){drum(c,x,.35,z,.42,2.1,8,.34);slab(c,x,2.45,z,.8,.2,.8)}
      else slab(c,x,.35,z,1.1,.7,2)
    }
  })
}

// Toll lodge of Porta Volta. A square block with rusticated corners. +z is the front.
function casello(k,_,near){
  const {slab,hip}=k
  slab(plaster,0,-.5,0,14,11,13);slab(stone,0,-.5,0,14.4,1.6,13.4)
  for(const s of [-1,1])for(const t of [-1,1])slab(stone,s*6.6,-.5,t*6.1,1.2,10.6,1.2)
  slab(stone,0,5.2,0,14.4,.4,13.4);slab(stone,0,10.1,0,15.2,.7,14.2);hip(tile,0,10.8,0,15,14,2.2)
  near?.add(({window_})=>{
    for(const f of [-1,1])for(const u of [-3.6,0,3.6]){
      window_(u,u?1.4:0,f*6.56,u?1.4:2,u?2.7:4,false,false,dark);window_(u,6.2,f*6.56,1.3,2.5,false,false,dark)
      window_(f*7.06,1.4,u,1.4,2.7,true,false,dark);window_(f*7.06,6.2,u,1.3,2.5,true,false,dark)
    }
  })
}

// Porta Garibaldi, 1826: one arch with paired columns between two small lodges.
function garibaldi(k,_,near){
  const {b,slab,drum,hip}=k,n=10,r=2.9,top=10.8
  for(const s of [-1,1])slab(stone,s*5.9,-.5,0,5.8,top+.5,7.6)
  for(let i=0;i<n;i++){
    const at=(j,z)=>[-r*cos(j*PI/n),5.6+r*sin(j*PI/n),z],p=at(i,-3.8),q=at(i+1,-3.8),u=at(i,3.8),v=at(i+1,3.8)
    b.face(stone,p,q,v,u);b.face(stone,p,q,[q[0],top,-3.8],[p[0],top,-3.8]);b.face(stone,u,v,[v[0],top,3.8],[u[0],top,3.8])
  }
  for(const f of [-1,1])for(const s of [-1,1])for(const x of [4,7.4]){
    slab(pale,s*x,-.4,f*4.3,1.3,1.4,1.3);drum(pale,s*x,1,f*4.3,.5,7.6,10,.42);slab(pale,s*x,8.6,f*4.3,1.2,.4,1.2)
  }
  slab(pale,0,9,0,18,1,9.8);slab(stone,0,10,0,17,2.6,8);slab(pale,0,12.6,0,18,.5,9)
  slab(stone,0,13.1,0,9,1.6,5);slab(pale,0,14.7,0,9.6,.3,5.6)
  for(const s of [-1,1]){
    slab(plaster,s*17.5,-.5,0,10.4,8.6,11.4);slab(stone,s*17.5,-.5,0,10.7,1.4,11.7);slab(stone,s*17.5,7.6,0,11,.5,12);hip(tile,s*17.5,8.1,0,11,12,1.9)
    near?.add(({window_})=>{
      for(const f of [-1,1])for(const u of [-3,0,3]){window_(s*17.5+u,1.2,f*5.76,1.2,2.6,false,false,dark);window_(s*17.5+u,5.2,f*5.76,1,1.4,false,false,dark)}
    })
  }
}
export const models={famedio,tempio,tombe,casello,garibaldi}
