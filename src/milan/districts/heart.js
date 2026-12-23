// Bespoke models for the civic heart, authored like landmarks.js. A tile
// places them as {m:'heart/name',e,n,a,...props}. The origin is the middle of
// the front, x runs into the building and y is zero at the pavement.
// add(draw) receives detail that is only shown up close.
const {sin,cos,PI,abs}=Math
const stone='#dcc7a0',trim='#efe2c8',brick='#b98262',tile='#8b5945',lead='#8f968f',dark='#2b2d2c',granite='#b7a99a',bronze='#30372f'

// Pitched roof with gable ends along x.
function gable({b},x0,x1,half,y,rise,roof=tile,wall=stone){
  for(const s of [-1,1])b.face(roof,[x0,y,s*half],[x1,y,s*half],[x1,y+rise,0],[x0,y+rise,0])
  for(const x of [x0,x1])b.face(wall,[x,y,-half],[x,y,half],[x,y+rise,0])
}
// Single slope over an aisle, high side toward the nave.
function lean({b},x0,x1,inner,outer,y,rise,wall=stone){
  for(const s of [-1,1]){
    b.face(tile,[x0,y,s*outer],[x1,y,s*outer],[x1,y+rise,s*inner],[x0,y+rise,s*inner])
    for(const x of [x0,x1])b.face(wall,[x,y,s*outer],[x,y,s*inner],[x,y+rise,s*inner])
  }
}
// Two-storey classical front with a pediment and volutes.
function front(k,{half,low,wide,top,c=stone,door=true}){
  const {b,slab,window_}=k
  slab(c,0,0,0,1.6,low,wide*2)
  slab(trim,-.2,low-.9,0,2.2,.9,wide*2+.6)
  slab(c,0,low,0,1.5,top-low,half*2)
  slab(trim,-.2,top-.8,0,2.1,.8,half*2+.5)
  b.face(trim,[-.9,top,-half-.3],[-.9,top,half+.3],[-.9,top+half*.42,0])
  for(const s of [-1,1]){
    b.face(c,[-.6,low,s*half],[-.6,low,s*wide],[-.6,low+(top-low)*.55,s*half])
    for(const z of [half,wide-.7])slab(trim,-.9,0,s*z,.7,low-.9,1)
    slab(trim,-.85,low,s*(half-.6),.7,top-low-.8,1)
    if(wide-half>2.5)window_(-.95,2.5,s*(half+wide)/2,1.7,low*.45,true,false)
  }
  if(door)window_(-.95,.3,0,3,low*.52,true,false)
  window_(-.95,low+1.4,0,2.8,(top-low)*.62,true,false)
}
const belfry=({slab,window_,pyramid},x,z,w,h,c=brick,cap=5,at=0)=>{
  slab(c,x,at,z,w,h-at,w)
  slab(trim,x,h-7,z,w+.5,.6,w+.5)
  slab(trim,x,h-.3,z,w+.8,.7,w+.8)
  for(const s of [-1,1]){
    window_(x+s*(w/2+.08),h-5.8,z,w*.42,4.6,true,false)
    window_(x,h-5.8,z+s*(w/2+.08),w*.42,4.6,false,false)
  }
  pyramid(tile,x,h+.4,z,w*.72,cap)
}
// Octagonal or round drum with openings, dome and lantern.
function cupola(k,x,y,z,r,drum,rise,{n=16,c=stone,roof=[lead,'#848b85'],ribs='#747b76',lantern=1}={}){
  const {b}=k
  k.drum(c,x,y,z,r,drum,n)
  k.drum(trim,x,y+drum-.5,z,r+.5,.7,n)
  for(let i=0;i<n;i+=2){
    const a=(i+.5)*2*PI/n,q=(r+.1)*cos(PI/n)+.06,u=-sin(a),v=cos(a),w=r*.13
    const at=(s,h)=>[x+q*cos(a)+u*s*w,y+drum*h,z+q*sin(a)+v*s*w]
    b.face(dark,at(-1,.2),at(1,.2),at(1,.78),at(-1,.78))
  }
  k.dome(roof,x,y+drum,z,r*.99,rise,n,ribs)
  const l=lantern*r*.17+.6,top=y+drum+rise
  k.drum(trim,x,top-.5,z,l,l*2.1,8)
  k.dome(roof,x,top-.5+l*2.1,z,l*1.05,l,8)
  b.rod('#a98a45',.12,[x,top+l*2.8,z],[x,top+l*2.8+2.6,z])
}

function scala(k,_,{add}){
  const {b,slab,window_,hip}=k,c='#e3cfa8'
  // Carriage porch with its terrace.
  for(const s of [-1,0,1])for(const u of [-5.6,-1])slab(c,u,0,s*8.6-0,1.7,6,2.2)
  slab(c,-3,5.8,0,7,1.2,20.5)
  slab(trim,-3,7,0,7.4,.5,21)
  for(const z of [-4.3,4.3])slab(dark,-.2,0,z,.8,5.2,4.2)
  // Front ranges step up to the pedimented centre.
  slab(c,9,0,0,18,14.5,39.6)
  slab(trim,9,14.3,0,18.8,.8,40.4)
  slab(c,9.6,15,0,16.5,6,24)
  slab(trim,9.6,20.6,0,17.4,.8,25)
  gable(k,.9,18,12.4,21.4,4.4,tile,c)
  hip(tile,9,15.1,-16.1,18,7.4,1.8)
  hip(tile,9,15.1,16.1,18,7.4,1.8)
  for(const z of [-16.5,-12.5,-8,-4,0,4,8,12.5,16.5]){
    window_(-.15,8.6,z,1.7,3.9,true,false)
    slab(trim,-.25,7.4,z+2,.5,6.6,.8)
    if(abs(z)>9)window_(-.15,1,z,1.9,4,true,false)
    if(abs(z)<9)window_(1.25,16.3,z,1.5,2.6,true,false)
  }
  // Auditorium, then the much taller stage house.
  slab(c,40,0,0,44,20,35.6)
  gable(k,18,62,18,20,5.6,tile,c)
  slab(c,81,0,0,38,29,39.4)
  slab(trim,81,28.6,0,38.8,.7,40.2)
  gable(k,62,100,19.9,29.2,8,tile,c)
  for(const s of [-1,1]){
    for(let i=0;i<10;i++)for(const y of [2,8.5,14.5])window_(21+i*4.3,y,s*17.86,1.5,3,false,false)
    for(let i=0;i<8;i++)for(const y of [2,9,16,23])window_(64.5+i*4.7,y,s*19.76,1.6,3.4,false,false)
  }
  add(({slab,b})=>{
    for(let i=-9;i<=9;i++)slab(trim,-6.4,7.5,i*1.1,.25,1,.25)
    slab(trim,-6.4,8.5,0,.4,.2,20.6)
    // Relief in the pediment, reduced to a few forms.
    for(const z of [-5,-2.4,0,2.4,5])b.box('#cdb88f',.7,22.6+(1-abs(z)/6)*.7,z,.4,1.1,1.6)
  })
}

function fedele(k){
  const {slab,window_}=k,c='#d5bf9c'
  front(k,{half:7.6,low:12.5,wide:10.4,top:22,c})
  slab(c,18,0,0,35,19.5,17)
  gable(k,.7,35.4,8.8,19.5,4,tile,c)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++){
      slab(trim,3+i*9,0,s*9,1.6,17,1.6)
      window_(7.4+i*9,10,s*8.6,3,6,false,false)
    }
  }
  slab(c,40,0,0,12,17,18)
  cupola(k,39.5,17,0,7.6,6.5,5,{c,roof:[tile,'#96634e'],ribs:null,n:12})
  belfry(k,43.6,-7.4,4.6,31)
}

function carlo(k,_,{add}){
  const {b,slab,window_,drum}=k,c='#dccdb0'
  // Giant granite portico under a pediment.
  for(let i=0;i<4;i++)slab(granite,1.5-i*1.2+2.4,0,0,6,1.2-i*.3+.01,31-i*.4)
  for(let i=0;i<6;i++)for(const x of i===0||i===5?[1.4,7]:[1.4]){
    const z=-12.5+i*5
    drum('#c3a08c',x,1.4,z,.95,14,10,.82)
    slab(trim,x,1,z,2.3,.6,2.3)
    slab(trim,x,15.2,z,2.3,1.4,2.3)
  }
  slab(c,6,16.6,0,11.4,3.4,28.4)
  slab(trim,5.8,19.6,0,12.4,.8,29.4)
  gable(k,-.2,14,14.7,20.4,5.2,'#7d6a5c',trim)
  slab(c,13,0,0,4,20,29)
  window_(10.9,1.4,0,4.2,9.6,true,false)
  // Rotunda, about 32 m inside the ring wall.
  const x=33.5
  drum(c,x,0,0,19.4,21,24)
  drum(trim,x,20.4,0,19.9,.9,24)
  drum(c,x,21,0,17.8,7,24)
  drum(trim,x,27.6,0,18.3,.8,24)
  for(let i=0;i<24;i+=2){
    const a=(i+.5)*PI/12,q=17.8,u=-sin(a),v=cos(a)
    const at=(s,h)=>[x+q*cos(a)+u*s,h,q*sin(a)+v*s]
    b.face(dark,at(-1.1,22.6),at(1.1,22.6),at(1.1,26.4),at(-1.1,26.4))
  }
  drum(lead,x,28.4,0,17.6,1.3,24,16.8)
  k.dome([lead,'#868d87'],x,29.6,0,16.8,13.4,24,'#757c77')
  drum(trim,x,42.2,0,2.7,4.2,12)
  k.dome([lead,'#868d87'],x,46.4,0,2.8,2,12)
  b.rod('#a98a45',.14,[x,48,0],[x,51.5,0])
  // Choir and the slim stepped tower behind it.
  slab(c,57.5,0,0,9,19,19)
  k.hip(tile,57.5,19,0,9.6,19.8,3)
  const tx=57.4,tz=-5
  slab(c,tx,0,tz,7.6,38,7.6)
  slab(trim,tx,37.4,tz,8.6,1,8.6)
  slab(c,tx,38,tz,6.4,15,6.4)
  slab(trim,tx,52.6,tz,7.3,.9,7.3)
  for(const s of [-1,1]){
    window_(tx+s*3.28,41,tz,2.6,9.6,true,false)
    window_(tx,41,tz+s*3.28,2.6,9.6,false,false)
  }
  drum(c,tx,53.4,tz,2.7,9.6,12)
  for(let i=0;i<8;i++)drum(trim,tx+3.1*cos(i*PI/4),53.4,tz+3.1*sin(i*PI/4),.32,8.4,6)
  drum(trim,tx,61.8,tz,3.6,.8,12)
  drum(lead,tx,62.6,tz,2.5,10,12,.25)
  b.rod('#a98a45',.12,[tx,72,tz],[tx,75,tz])
  add(({slab,b})=>{
    for(const z of [-8,-4,0,4,8])b.box('#cbbb9c',-.4,22+(1-abs(z)/10)*1.2,z,.4,1.4,2)
    for(let i=0;i<14;i++)slab(trim,-.1,19.2,-13+i*2,.5,.5,.7)
  })
}

function alessandro(k){
  const {slab,window_}=k,c='#d8c19c'
  // Wide front between two squat bell towers.
  slab(c,1,0,0,2,14,33)
  slab(trim,.8,13.4,0,2.6,.9,33.8)
  slab(c,1,14,0,2,8.5,15)
  slab(trim,.8,22,0,2.7,.8,16)
  k.b.face(trim,[-.4,22.8,-8],[-.4,22.8,8],[-.4,26.4,0])
  for(const s of [-1,1]){
    k.b.face(c,[0,14,s*7.5],[0,14,s*11],[0,19,s*7.5])
    window_(-.2,.4,s*7.4,2.2,5,true,false)
    slab(c,4,0,s*13.4,7,26,7)
    slab(trim,4,20,s*13.4,7.8,.7,7.8)
    slab(trim,4,25.6,s*13.4,8,.8,8)
    window_(.4,21,s*13.4,2.6,4.2,true,false)
    window_(4,21,s*16.98,2.6,4.2,false,false)
    window_(7.6,21,s*13.4,2.6,4.2,true,false)
    k.dome([lead,'#848b85'],4,26.4,s*13.4,3.5,3.2,8)
    k.drum(trim,4,29.2,s*13.4,.9,1.8,8,.3)
    for(const z of [2.8,6.6,10.4])slab(trim,-.2,0,s*z,.6,13.4,.9)
  }
  window_(-.2,.4,0,3,7.4,true,false)
  window_(-.2,15.4,0,3,5,true,false)
  slab(c,30,0,0,56,13,32)
  slab(c,26,13,0,48,8.5,15)
  slab(c,31,13,0,15,8.5,31)
  gable(k,2,50,7.8,21.5,3.4,tile,c)
  for(const s of [-1,1]){
    for(const x of [23.5,38.5])k.b.face(c,[x,21.5,0],[x,21.5,s*15.5],[x,21.6,s*15.5])
    k.b.face(tile,[23.5,21.5,s*15.5],[31,24.6,s*15.5],[31,24.6,0],[23.5,21.5,0])
    k.b.face(tile,[38.5,21.5,s*15.5],[31,24.6,s*15.5],[31,24.6,0],[38.5,21.5,0])
    k.b.face(c,[23.5,21.5,s*15.5],[38.5,21.5,s*15.5],[31,24.6,s*15.5])
    window_(31,14.5,s*15.56,4,5.6,false,false)
    for(const x of [13,18,43])window_(x,15.4,s*7.56,2,3.8,false,false)
  }
  lean(k,2,23.5,7.5,16,13,3.6,c)
  lean(k,38.5,58,7.5,16,13,3.6,c)
  cupola(k,31,21.5,0,8.2,8,8.6,{c,n:16})
  slab(c,54,13,0,8,5,14)
  k.hip(tile,54,18,0,8.4,14.6,2.6)
}

function satiro(k){
  const {slab,window_}=k,c='#c9a482'
  front(k,{half:4.6,low:10,wide:8.2,top:16.5,c:'#d9c6a6'})
  slab(c,16,0,0,31,9.6,16.4)
  slab(c,15,9.6,0,29,5.2,9)
  gable(k,.6,30,4.8,14.8,2.6,tile,c)
  lean(k,.8,31.6,4.5,8.2,9.6,2.6,c)
  slab(c,26,9.6,0,9,5.6,16.4)
  k.hip(tile,26,15.2,0,9.4,17,2.6)
  cupola(k,26,16,0,5.2,4,3.4,{c,n:16,roof:[tile,'#96634e'],ribs:null})
  // Early medieval tower beside the round chapel.
  belfry(k,30.4,5.8,4.4,24,'#a9734f',2.4)
  k.drum('#b8835f',22,0,-9.2,1.2,9,8)
}

// The origin is the centre of the round church.
function sebastiano(k){
  const {b,drum,slab,window_}=k,c='#d6bd96'
  drum(c,0,0,0,12.8,16.5,20)
  drum(trim,0,15.8,0,13.3,.9,20)
  drum(tile,0,16.6,0,13.1,2.4,20,10)
  drum(c,0,18,0,9.8,7.5,20)
  drum(trim,0,25,0,10.3,.8,20)
  for(let i=0;i<20;i++){
    const a=(i+.5)*PI/10,u=-sin(a),v=cos(a)
    const at=(r,s,h)=>[r*cos(a)+u*s,h,r*sin(a)+v*s]
    if(i%2)b.face(dark,at(9.76,-.8,19.6),at(9.76,.8,19.6),at(9.76,.8,23.6),at(9.76,-.8,23.6))
    else{
      const p=i*PI/10
      slab(trim,12.7*cos(p),0,12.7*sin(p),.9,15.8,.9,-p)
      b.face(dark,at(12.72,-.8,8.6),at(12.72,.8,8.6),at(12.72,.8,12.4),at(12.72,-.8,12.4))
    }
  }
  k.dome([lead,'#868d87'],0,25.8,0,9.7,7.4,20,'#757c77')
  drum(trim,0,32.6,0,2,3.6,8)
  k.dome([lead,'#868d87'],0,36.2,0,2.1,1.7,8)
  b.rod('#a98a45',.1,[0,37.6,0],[0,40,0])
  slab(trim,-12.9,0,0,1.6,9,4.6)
  window_(-13.8,.3,0,2.2,5.6,true,false)
}

function sepolcro(k){
  const {slab}=k,c='#c7a987'
  front(k,{half:4.6,low:11,wide:6.4,top:15.5,c:'#d8c4a2'})
  for(const s of [-1,1])belfry(k,2.8,s*8,4.4,27,'#a97556',4.6)
  slab(c,21,0,0,37,10,19)
  slab(c,20,10,0,36,5.4,9)
  gable(k,1,38,4.8,15.4,2.8,tile,c)
  lean(k,5,39,4.5,9.5,10,3,c)
  k.drum(c,39,0,0,4.4,11,10)
  k.drum(tile,39,11,0,4.6,2.4,10,0)
}

function tommaso(k){
  const {slab,drum,b}=k,c='#dcc9a4'
  slab(c,18,0,0,31,14.5,15.6)
  gable(k,2.6,33.8,8,14.5,3.6,tile,c)
  for(let i=0;i<4;i++)drum(trim,.5,.6,-5.7+i*3.8,.62,9.4,10,.52)
  slab(granite,1.4,0,0,4.6,.7,15)
  slab(c,1.4,10,0,4.2,2,14.6)
  b.face(trim,[-.8,12,-7.6],[-.8,12,7.6],[-.8,15.2,0])
  for(const s of [-1,1])b.face(tile,[-.8,12,s*7.6],[3,12,s*7.6],[3,15.2,0],[-.8,15.2,0])
  k.window_(2.4,.7,0,2.6,6,true,false)
  belfry(k,30.6,5.4,4,24,'#b98f6c',3)
}

function figure({b,slab,blob},x,y,z,h,c){
  slab(c,x,y,z,h*.28,h*.62,h*.28)
  blob(c,x,y+h*.68,z,h*.17,h*.2,h*.19)
  blob(c,x,y+h*.93,z,h*.075,h*.09,h*.075)
}
function leonardo(k,_,{add}){
  const {b,slab,drum}=k,marble='#eee5d6'
  // Four garden beds with a low kerb in a ring about the steps.
  for(let q=0;q<4;q++){
    const a=q*PI/2+.17,z=(q+1)*PI/2-.17,ring=(r,y,i)=>[r*cos(a+(z-a)*i/8),y,r*sin(a+(z-a)*i/8)]
    for(let i=0;i<8;i++){
      b.face('#58793a',ring(8.6,.42,i),ring(15,.42,i),ring(15,.42,i+1),ring(8.6,.42,i+1))
      b.face('#c9bda8',ring(15,.12,i),ring(15,.5,i),ring(15,.5,i+1),ring(15,.12,i+1))
      b.face('#c9bda8',ring(8.6,.12,i),ring(8.6,.5,i),ring(8.6,.5,i+1),ring(8.6,.12,i+1))
      b.face('#a64b3c',ring(9.2,.46,i),ring(10.1,.46,i),ring(10.1,.46,i+1),ring(9.2,.46,i+1))
    }
  }
  for(let i=0;i<3;i++)drum(granite,0,i*.4+.1,0,6-i*.8,.41,8)
  drum(marble,0,1.3,0,2.9,2.1,8,2.6)
  drum(marble,0,3.4,0,1.9,3.8,8,1.7)
  drum(marble,0,7.2,0,2.2,.5,8)
  figure(k,0,7.7,0,4.6,marble)
  for(let i=0;i<4;i++){
    const a=PI/4+i*PI/2
    slab(marble,3.5*cos(a),1.2,3.5*sin(a),1.5,1.9,1.5,-a)
    figure(k,3.5*cos(a),3.1,3.5*sin(a),2.7,marble)
  }
  add(({b})=>{
    for(let i=0;i<24;i++){
      const a=i*PI/12
      b.rod('#2f3a3c',.06,[7.4*cos(a),.1,7.4*sin(a)],[7.4*cos(a),1.1,7.4*sin(a)])
      b.rod('#2f3a3c',.04,[7.4*cos(a),1,7.4*sin(a)],[7.4*cos(a+PI/12),1,7.4*sin(a+PI/12)])
    }
  })
}
function statue(k){
  const {slab}=k
  for(let i=0;i<3;i++)slab(granite,0,i*.35,0,5.4-i,.36,5.4-i)
  slab('#cdbfa9',0,1,0,2.2,3,2.2)
  slab(trim,0,4,0,2.7,.4,2.7)
  figure(k,0,4.4,0,3.5,bronze)
}

export const models={scala,fedele,carlo,alessandro,satiro,sebastiano,sepolcro,tommaso,leonardo,statue}
