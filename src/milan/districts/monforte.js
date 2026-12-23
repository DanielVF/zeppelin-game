// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'monforte/name',e,n,a,...props}. The third argument has add(draw): draw(kit) is then shown only up close.
const {sin,cos,PI,abs}=Math
const trim='#ead9bd',glass='#2b2f31',tile='#8d5a46',granite='#b9a79a',bronze='#46523f',iron='#2f3a3c'

// Pitched roof along x with closed gables.
const gable=(b,wall,x0,x1,z,half,y,up)=>{
  for(const s of [-1,1])b.face(tile,[x0,y,z+s*(half+.5)],[x1,y,z+s*(half+.5)],[x1,y+up,z],[x0,y+up,z])
  for(const x of [x0+.2,x1-.2])b.face(wall,[x,y,z-half],[x,y,z+half],[x,y+up,z])
}
const cross=({b},x,y,z)=>{b.rod(iron,.1,[x,y,z],[x,y+2.6,z]);b.rod(iron,.08,[x,y+1.8,z-.7],[x,y+1.8,z+.7])}
// Square shaft with string courses, belfry openings and a low cone.
const belfry=({b,slab,window_,pyramid},c,[x,z,d,y,cone])=>{
  const r=d/2
  slab(c,x,-1,z,d,y+1,d)
  for(const t of [.42,.7,1])slab(trim,x,y*t-.7,z,d+.7,.7,d+.7)
  for(const s of [-1,1]){
    window_(x,y*.76,z+s*(r+.08),d*.36,y*.16,false,false)
    window_(x+s*(r+.08),y*.76,z,d*.36,y*.16,true,false)
  }
  pyramid(tile,x,y,z,d*.78,cone)
  b.rod(iron,.09,[x,y+cone,z],[x,y+cone+2.4,z])
}

// Origin: centre of the nave. The front faces local west, the choir east.
// tower is [x, z, side, shaft height, cone height].
function church(k,{length:l,width:w,nave,top,low,rise,colour,tower,apse},near){
  const {b,slab,window_,drum}=k
  const W=-l/2,body=apse?l/2-nave*.9:l/2,h=w/2
  slab(colour,(W+body)/2,-1,0,body-W,low+1,w)
  slab(colour,(W+body)/2,-1,0,body-W,top+1,nave*2)
  gable(b,colour,W,body,0,nave,top,rise)
  for(const s of [-1,1])b.face(tile,[W,low,s*(h+.4)],[body,low,s*(h+.4)],[body,low+3,s*nave],[W,low+3,s*nave])
  if(apse){
    const r=nave*.86,x=body-.2
    drum(colour,x,-1,0,r,top-1.6,14)
    drum(tile,x,top-2.6,0,r+.4,rise*.8,14,.1)
  }
  for(let x=W+4;x<body-3;x+=6.6)for(const s of [-1,1]){
    slab(trim,x-3.2,-1,s*h,.9,low+.4,1.2)
    window_(x,3.6,s*(h+.05),1.5,low*.52,false,true)
    window_(x,low+3.4,s*(nave+.05),1.4,(top-low)*.42,false,true)
  }
  // Plastered front of two orders under a pediment.
  const f=W-.4
  slab(trim,W,-.5,0,1.3,low+.6,w+.6)
  slab(trim,W-.2,low,0,1.8,1,w+1.4)
  slab(trim,W,low+1,0,1.2,top-low-.6,nave*2+.4)
  slab(trim,W-.2,top-.2,0,1.8,.8,nave*2+1.4)
  b.face(trim,[f-.4,top+.5,-nave-.6],[f-.4,top+.5,nave+.6],[f-.4,top+rise+.9,0])
  for(const z of [-.92,-.55,.55,.92]){
    slab('#f1e5cf',W-.8,.4,z*h,.7,low-1,1)
    slab('#f1e5cf',W-.8,low+1,z*nave,.7,top-low-1.4,.9)
  }
  window_(W-.75,.4,0,2.8,6,true,false)
  window_(W-.75,low+1.7,0,2.6,(top-low)*.55,true,false)
  for(const s of [-1,1])window_(W-.75,.4,s*h*.74,1.8,4.2,true,false)
  belfry(k,colour,tower)
  near?.add(q=>cross(q,W-.2,top+rise+.9,0))
}

// Santa Maria della Passione. Latin cross, 84 m long, with the tall octagon
// over the crossing. Origin: centre of the plan, front to local west.
function passione(k,_,near){
  const {b,slab,window_,drum}=k,brick='#b27455',pale='#dcc6a2',x=20
  const W=-42,nave=8,h=17,low=12,top=20
  slab(brick,(W+x)/2,-1,0,x-W,low+1,h*2)
  slab(brick,(W+x)/2,-1,0,x-W,top+1,nave*2)
  gable(b,brick,W,x,0,nave,top,4)
  for(const s of [-1,1]){
    b.face(tile,[W,low,s*(h+.4)],[x-13,low,s*(h+.4)],[x-13,low+4,s*nave],[W,low+4,s*nave])
    for(let u=W+5;u<x-15;u+=7){
      window_(u,4,s*(h+.05),1.6,5,false,false)
      window_(u,low+4.6,s*(nave+.05),1.6,2.8,false,false)
      slab(trim,u-3.5,-1,s*h,1,low+.8,1)
    }
  }
  // Four arms and eight-sided chapels gathered round the octagon.
  for(const [dx,dz,wx,wz] of [[0,0,17,34],[8,0,28,17]]){
    slab(brick,x+dx,-1,dz,wx,18,wz)
    slab(trim,x+dx,16.6,dz,wx+.8,.7,wz+.8)
  }
  for(const s of [-1,1])drum(tile,x,17.2,s*10,8.5,4,8,2)
  drum(tile,x+13,17.2,0,9,4,8,2)
  const o=PI/8,at=(i,r,y)=>[x+r*cos(o+i*PI/4),y,r*sin(o+i*PI/4)]
  const ring=(c,r,y,up,to=r)=>{for(let i=0;i<8;i++)b.face(c,at(i,r,y),at(i+1,r,y),at(i+1,to,y+up),at(i,to,y+up))}
  ring(brick,13.2,14,20)
  for(const [y,r] of [[19.6,13.8],[33.4,14.2]]){
    ring(trim,r,y,.9)
    b.face(trim,...Array.from({length:8},(_,i)=>at(i,r,y+.9)))
  }
  // Upper order: paired pilasters and a tall window on each face.
  for(let i=0;i<8;i++){
    const a=i*PI/4+PI/4,q=13.2*cos(o)+.12,c=cos(a),s=sin(a)
    const p=(u,y,d=0)=>[x+(q+d)*c-u*s,y,(q+d)*s+u*c]
    b.face(glass,p(-1.3,23),p(1.3,23),p(1.3,29.4),p(.8,30.4),p(-.8,30.4),p(-1.3,29.4))
    for(const u of [-4.4,-3,3,4.4])b.face(pale,p(u-.45,20.5,.2),p(u+.45,20.5,.2),p(u+.45,33.4,.2),p(u-.45,33.4,.2))
  }
  ring(tile,14,34.3,8.6,2.6)
  ring(trim,2.4,42.4,4.6)
  ring(tile,2.9,47,2.4,.1)
  for(let i=0;i<8;i++){
    const a=i*PI/4,c=cos(a),s=sin(a),p=(u,y)=>[x+2.3*c-u*s,y,2.3*s+u*c]
    b.face(glass,p(-.45,43.3),p(.45,43.3),p(.45,46.2),p(-.45,46.2))
  }
  // West front of 1729, one storey spread wide and a raised centre.
  const f=W-.7
  slab(pale,W,-.5,0,1.4,low+1.5,h*2+.8)
  slab(trim,W-.2,low+1,0,2,1,h*2+1.8)
  slab(pale,W,low+2,0,1.4,top-low-1,nave*2+.6)
  slab(trim,W-.2,top+.8,0,2,.9,nave*2+1.6)
  b.face(trim,[f-.4,top+1.7,-nave-.8],[f-.4,top+1.7,nave+.8],[f-.4,top+6,0])
  for(const s of [-1,1]){
    b.face(pale,[f,low+2,s*(h-1)],[f,low+2,s*nave],[f,top,s*nave])
    for(const z of [4.6,7.4,11.5,16])slab(trim,W-.9,.4,s*z,.6,low+.6,1.1)
    for(const z of [4.2,7.2])slab(trim,W-.9,low+2,s*z,.6,top-low-1.2,1)
    window_(f-.1,.4,s*13.8,2.2,5,true,false)
    window_(f-.1,7.4,s*13.8,2,3,true,false)
  }
  window_(f-.1,.4,0,3.4,7.5,true,false)
  window_(f-.1,low+3,0,3,5,true,false)
  belfry(k,brick,[34,-12.5,5.5,32,5])
  near?.add(q=>{
    cross(q,x,49.4,0);cross(q,W-.9,top+6,0)
    for(let i=0;i<3;i++)q.slab('#c3b69f',W-1.4-i*.5,0,0,2.4,.45-i*.15,26)
  })
}

// Santa Maria della Sanita: small oval church with an unfinished, bowed brick front.
function sanita(k,_,near){
  const {b,slab,window_,drum}=k,brick='#a8684c'
  slab(brick,1,-1,0,26,15,14.4)
  const pts=Array.from({length:9},(_,i)=>{const z=-7.2+i*1.8;return [-12.2-1.9*cos(z/7.2*PI/2)-(abs(z)>6?.4:0),z]})
  for(let i=1;i<9;i++){
    const [a,z]=pts[i-1],[c,v]=pts[i],t=q=>17.5+3*cos(q/7.2*PI/2)
    b.face(brick,[a,-1,z],[c,-1,v],[c,t(v),v],[a,t(z),z])
    b.face(tile,[a,t(z),z],[c,t(v),v],[-11,t(v),v],[-11,t(z),z])
    b.face(brick,[-11,13,z],[-11,13,v],[-11,t(v),v],[-11,t(z),z])
    b.rod(trim,.3,[a-.1,9.4,z],[c-.1,9.4,v])
  }
  for(const s of [-1,1])b.face(brick,[-12.5,-1,s*7.2],[-11,-1,s*7.2],[-11,17.5,s*7.2],[-12.5,17.5,s*7.2])
  window_(-14.25,.2,0,2.4,5,true,false)
  window_(-14.25,11,0,2.4,4.4,true,false)
  // Roof of the oval nave with its low lantern.
  drum(brick,-1,13,0,7,3.6,16)
  drum(tile,-1,16.6,0,7.5,3.4,16,1.6)
  drum(trim,-1,19.6,0,1.4,2.2,8)
  drum(tile,-1,21.8,0,1.8,1.2,8,.1)
  k.hip(tile,9.5,14,0,9.4,15,2.8)
  slab(tile,-10,14,0,5,.2,14.4)
  near?.add(q=>cross(q,-13.2,20.4,0))
}

// Grandi's monument of 1895: bronze obelisk, stepped granite and figures of the Five Days.
function giornate({b,slab,pyramid,blob},_,near){
  for(let i=0;i<4;i++)slab(granite,0,i*.45,0,12-i*1.5,.45,12-i*1.5)
  slab('#a8958a',0,1.8,0,4.6,3.4,4.6)
  slab(granite,0,5.2,0,5.2,.5,5.2)
  const y0=5.7,y1=21,r0=1.75,r1=1
  const p=[[-1,-1],[1,-1],[1,1],[-1,1]]
  for(let i=0;i<4;i++){
    const [a,c]=p[i],[d,e]=p[(i+1)%4]
    b.face(bronze,[a*r0,y0,c*r0],[d*r0,y0,e*r0],[d*r1,y1,e*r1],[a*r1,y1,c*r1])
  }
  pyramid(bronze,0,y1,0,r1*1.414,2)
  // Five women, one for each day, with the lion at the foot.
  for(let i=0;i<5;i++){
    const a=i*2*PI/5,x=3*cos(a),z=3*sin(a),y=i%2?3.4:1.9
    blob(bronze,x,y+1.3,z,.65,1.5,.65)
    blob(bronze,x*1.02,y+3,z*1.02,.33,.4,.33)
    b.rod(bronze,.18,[x,y+2.2,z],[x*1.25,y+3.7+i%2,z*1.25+.4])
  }
  blob(bronze,-4,2.1,0,1.3,.65,.6);blob(bronze,-5.1,2.8,0,.55,.6,.55)
  near?.add(q=>{for(let i=0;i<20;i++){
    const a=i*PI/10,c=(i+1)*PI/10
    q.slab(iron,8*cos(a),0,8*sin(a),.18,1,.18)
    q.b.rod(iron,.06,[8*cos(a),.85,8*sin(a)],[8*cos(c),.85,8*sin(c)])
  }})
}

// Plain toll house of the customs wall, 10 by 7.5 m.
function casello({slab,hip,window_}){
  const wall='#d8c3a0'
  slab(wall,0,-.5,0,10,6,7.5)
  slab(trim,0,-.4,0,10.3,1,7.8)
  slab(trim,0,5.3,0,10.8,.5,8.3)
  hip(tile,0,5.8,0,10.8,8.3,2)
  for(const s of [-1,1]){
    for(const x of [-3.2,0,3.2])window_(x,x?1.6:.2,s*3.93,1.3,x?2.3:3.4,false,false)
    window_(s*5.18,1.6,0,1.3,2.3,true,false)
  }
}

export const models={church,passione,sanita,giornate,casello}
