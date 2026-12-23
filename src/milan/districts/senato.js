// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'senato/name',e,n,a,...props}. The third argument has add(draw): draw(kit) is then shown only up close.
import {models as brera} from './brera.js'
const {sin,cos,PI,max,round,sign}=Math
const trim='#ead9bd',stone='#dccbad',shade='#cdbb9b',bronze='#3a453b',granite='#b9aa98',iron='#2f3a3c'

// Two tiers of open arcades around a court of w by d metres.
function arcade({slab,window_},{w,d,top}){
  const deep=.75,low=top*.46,high=top-low-1.9
  for(const [span,off,side] of [[w,d/2,false],[w,-d/2,false],[d,w/2,true],[d,-w/2,true]]){
    const n=max(3,round(span/3.7)),step=span/n,s=sign(off),face=off-s*deep
    const put=(c,u,y,wide,h,t=deep)=>side?slab(c,off-s*t/2,y,u,t,h,wide):slab(c,u,y,off-s*t/2,wide,h,t)
    for(const [y,h] of [[0,low],[low+1,high]]){
      put(stone,0,y+h,span,1,1)
      put(shade,0,y+h-1.2,span,1.2)
      for(let i=0;i<=n;i++)put(trim,-span/2+i*step,y,.85,h-1)
      for(let i=0;i<n;i++){
        const u=-span/2+(i+.5)*step
        if(side)window_(face+s*.35,y+.2,u,step-1,h-1.5,true,false)
        else window_(u,y+.2,face+s*.35,step-1,h-1.5,false,false)
      }
    }
    put(trim,0,top,span,.6,.95)
  }
}

// Centre of a palace front. x runs along the street, the street lies toward -z.
function loggia(k){
  const {b,slab,drum,window_}=k
  slab(stone,0,-.5,-.7,17,7.6,1.9)
  for(const x of [-5,0,5])window_(x,.1,-1.72,3,5.8,false,false)
  slab(trim,0,7.1,-1,17.8,.7,2.6)
  slab('#e6d6b8',0,7.8,-.1,16.6,10.4,.5)
  for(const x of [-7.3,-2.5,2.5,7.3]){
    slab(trim,x,7.8,-1.3,1.3,.6,1.3)
    drum('#efe3cb',x,8.4,-1.3,.52,8.8,10,.45)
    slab(trim,x,17.2,-1.3,1.4,.6,1.4)
  }
  for(const x of [-4.9,0,4.9])window_(x,8.3,-.4,2.1,5.6,false,false)
  slab(trim,0,17.8,-.9,17.4,1.9,2.4)
  slab(trim,0,19.7,-1,18.4,.5,3)
  // Low pediment, closed behind.
  b.face(trim,[-9.2,20.2,-2.4],[9.2,20.2,-2.4],[0,24.2,-2.4])
  b.face(trim,[9.2,20.2,.6],[-9.2,20.2,.6],[0,24.2,.6])
  for(const s of [-1,1])b.face('#8d5a46',[s*9.4,20.15,-2.6],[s*9.4,20.15,.7],[0,24.4,.7],[0,24.4,-2.6])
}

const figure=({b,blob},y,tall=1)=>{
  for(const z of [-.28,.28])b.rod(bronze,.24*tall,[0,y,z*tall],[0,y+1.7*tall,z*.6*tall])
  blob(bronze,0,y+2.45*tall,0,.44*tall,.9*tall,.58*tall)
  blob(bronze,0,y+3.65*tall,0,.27*tall,.34*tall,.27*tall)
  b.rod(bronze,.14*tall,[0,y+2.9*tall,.45*tall],[.3*tall,y+1.9*tall,.95*tall])
  b.rod(bronze,.14*tall,[0,y+2.9*tall,-.45*tall],[.6*tall,y+2.3*tall,-.75*tall])
}

// The front faces local east.
function medici(k){
  const {slab,drum}=k
  drum('#8f9a63',0,0,0,7.4,.35,20)
  drum('#cfc4b0',0,0,0,4.2,.7,16)
  drum(granite,0,.7,0,3.2,.6,16)
  slab(granite,0,1.3,0,2.8,3.6,2.8)
  slab(trim,0,4.9,0,3.2,.4,3.2)
  figure(k,5.3,1.05)
}

// Statesman on a granite block, with Italy writing at its foot.
function cavour(k){
  const {b,slab,blob}=k
  for(let i=0;i<3;i++)slab(granite,0,i*.35,0,7.4-i*1.1,.36,7.4-i*1.1)
  slab('#a99a8a',0,1,0,3.6,1.1,3.6)
  slab(granite,0,2.1,0,2.7,3.4,2.7)
  slab('#a99a8a',0,5.5,0,3.2,.5,3.2)
  figure(k,6,1.15)
  slab(bronze,2,1,0,1,1.1,1.3)
  blob(bronze,2.1,2.7,0,.5,.9,.55)
  blob(bronze,2.2,3.8,0,.26,.32,.26)
  b.rod(bronze,.28,[2.1,2.1,.2],[3,1.9,.3]);b.rod(bronze,.24,[3,1.9,.3],[3,1,.3])
}

// Lion on a slender column.
function leone({b,slab,drum,blob}){
  for(let i=0;i<2;i++)slab(granite,0,i*.35,0,3.4-i*.9,.36,3.4-i*.9)
  slab(stone,0,.7,0,1.6,1.9,1.6)
  drum('#cbbfa9',0,2.6,0,.48,5.6,12,.4)
  slab(stone,0,8.2,0,1.3,.6,1.3)
  blob('#c9bda6',-.1,9.4,0,.75,.42,.36)
  blob('#c9bda6',.6,9.95,0,.36,.42,.34)
  for(const z of [-.2,.2]){b.rod('#c9bda6',.13,[.45,9.3,z],[.5,8.8,z]);b.rod('#c9bda6',.17,[-.6,9.3,z],[-.55,8.8,z])}
}

// Two tall arches between banded piers. The street passes along z.
function archi({b,slab,window_},_,{add}){
  const pale='#c9c2b4',dark='#7d786f',half=2.75,spring=6.4,depth=5.2,top=11.6
  const bands=(x,w,y1)=>{for(let y=0,i=0;y<y1-.01;y+=1.1,i++)slab(i%2?dark:pale,x,y,0,w,Math.min(1.1,y1-y),depth)}
  slab(pale,0,-.6,0,19,.6,depth)
  bands(0,2.6,9.2)
  for(const s of [-1,1]){
    const x=s*4.05
    bands(s*8.1,2.6,9.2)
    // Fill beside and above each round arch.
    for(const z of [-depth/2,depth/2])for(const t of [-1,1]){
      const p=[[x+t*half,9.2,z]]
      for(let i=0;i<=8;i++)p.push([x+t*half*cos(i*PI/16),spring+half*sin(i*PI/16),z])
      b.face(pale,...p)
    }
    for(let i=0;i<12;i++){
      const at=j=>[x+half*cos(j*PI/12),spring+half*sin(j*PI/12)],[u,y]=at(i),[v,w]=at(i+1)
      b.face(dark,[u,y,-depth/2],[u,y,depth/2],[v,w,depth/2],[v,w,-depth/2])
    }
  }
  slab(pale,0,9.2,0,18.8,top-9.2,depth)
  slab(dark,0,top-.7,0,19.2,.4,depth+.4)
  for(let x=-8.7;x<9;x+=2.17)for(const z of [-1,1])slab(pale,x,top,z*(depth/2-.3),1.1,1.2,.6)
  add(k=>{
    // Tabernacle with the Virgin on the outer side.
    k.slab(trim,0,6,-depth/2-.25,1.5,2.6,.5)
    k.window_(0,6.2,-depth/2-.55,.9,2,false)
    k.slab(iron,0,5.8,-depth/2-.3,1.8,.2,.7)
  })
}

export const models={church:brera.church,arcade,loggia,medici,cavour,leone,archi}
