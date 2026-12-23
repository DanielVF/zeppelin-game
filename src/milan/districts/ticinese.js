// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'ticinese/name',e,n,a,...props}. The third argument has add(draw), shown only up close.
// Churches: origin at the middle of the west front, x runs to the apse, z to its right.
const {sin,cos,PI}=Math
const brick='#a9684c',stone='#d3bd9b',pale='#e3d3b6',plaster='#cfae84',tile='#87513f',dark='#2b2826',lead='#83877f',granite='#c3bbad'

const gable=({b},c,x0,x1,half,y,rise,wall,z=0)=>{
  for(const s of [-1,1])b.face(c,[x0,y,z+s*(half+.4)],[x1,y,z+s*(half+.4)],[x1,y+rise,z],[x0,y+rise,z])
  for(const x of [x0+.05,x1-.05])b.face(wall,[x,y,z-half],[x,y,z+half],[x,y+rise,z])
}
// Ridge across the nave, for transepts and chapels.
const cross=({b},c,x,half,z0,z1,y,rise,wall)=>{
  for(const s of [-1,1])b.face(c,[x+s*(half+.3),y,z0],[x+s*(half+.3),y,z1],[x,y+rise,z1],[x,y+rise,z0])
  for(const z of [z0,z1])b.face(wall,[x-half,y,z],[x+half,y,z],[x,y+rise,z])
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
const ring=(k,x,y,z,r,n,w,h,a=PI/n)=>{
  const d=r*cos(PI/n)+.08
  for(let i=0;i<n;i++){
    const t=a+(i+.5)*2*PI/n
    const at=(s,v)=>[x+d*cos(t)-s*sin(t),v,z+d*sin(t)+s*cos(t)]
    k.b.face(dark,at(-w/2,y),at(w/2,y),at(w/2,y+h),at(0,y+h+w*.45),at(-w/2,y+h))
  }
}
const apse=(k,x,z,r,h,wall)=>{
  prism(k,wall,x,-1,z,r,h+1,16,r,0)
  prism(k,stone,x,h-.7,z,r+.3,.7,16,r+.3,0,stone)
  ring(k,x,h*.45,z,r,16,1,h*.25,0)
  prism(k,tile,x,h,z,r+.5,r*.42,16,.2,0)
}
// Square bell tower with string courses, paired openings and a spire.
const tower=(k,x,z,w,h,{wall=brick,floors=5,spire=7,cone=false}={})=>{
  const {slab,window_}=k
  slab(wall,x,-1,z,w,h+1,w)
  for(let i=1;i<=floors;i++)slab(stone,x,h*i/floors-.6,z,w+.5,.6,w+.5)
  for(let i=1;i<floors;i++)for(const s of [-1,1]){
    const y=h*i/floors+1,t=h/floors-3.2,q=i===floors-1?w*.42:w*.16
    window_(x+s*(w/2+.05),y,z,q,t,true,false)
    window_(x,y,z+s*(w/2+.05),q,t,false,false)
  }
  if(cone){
    prism(k,wall,x,h,z,w*.42,h*.07,8,w*.42,PI/8,stone)
    prism(k,tile,x,h*1.07,z,w*.45,spire,12,.1,0)
  }else k.pyramid(tile,x,h,z,w*.72,spire)
}
const portal=(k,x,z,w,h)=>{
  k.slab(pale,x-.5,-.2,z,1.2,h+1.5,w+2.2)
  k.b.face(pale,[x-1.12,h+1.3,z-w/2-1.4],[x-1.12,h+1.3,z+w/2+1.4],[x-1.12,h+1.3+w*.55,z])
  k.window_(x-1.14,0,z,w,h,true,false)
}

// Sant'Eustorgio: one broad brick gable over three aisles, chapels on the right
// flank, the tall tower by the choir and the domed Portinari chapel behind.
function eustorgio(k,props,near){
  const {b,slab,window_}=k
  slab(brick,31,-1,0,62,13,24)
  gable(k,tile,0,63,12,12,8,brick)
  // Left aisle lies against the cloister. Seven gabled chapels on the right.
  for(let i=0;i<4;i++){
    const x=4.2+i*6
    slab(brick,x,-1,15.8,5.8,10.4,8.2)
    cross(k,tile,x,2.9,8,20,9.4,2.8,brick)
    window_(x,3,19.95,1.6,4.4,false,true)
  }
  slab(brick,39,-1,13.5,26,9,3.6)
  lean(k,tile,26,52,15.7,7.9,11.4,10.6)
  for(let i=0;i<4;i++)window_(29+i*6.4,2.8,15.35,1.5,3.4,false,true)
  for(let i=0;i<9;i++)slab(stone,3+i*6.4,-1,-12.1,.8,12.4,.8)
  // West front, rebuilt in the 1860s: a wide gable with buttresses and three doors.
  b.face(brick,[-.35,-1,-12.4],[-.35,-1,12.4],[-.35,12.2,12.4],[-.35,21,0],[-.35,12.2,-12.4])
  for(const s of [-1,1]){
    b.rod(stone,.4,[-.4,12.2,s*12.4],[-.4,21,0])
    for(const [z,y] of [[12,13.4],[4.6,18.4]])slab(brick,-.6,-1,s*z,1.4,y,1.3)
    portal(k,-.4,s*8.2,2,4)
    window_(-.45,8,s*8.2,1.6,3.6,true,true)
  }
  portal(k,-.4,0,2.8,5.4)
  window_(-.5,11,0,3.2,4.4,true,false)
  slab(stone,-3.2,-.3,0,5,.6,20)
  // Choir, round apse and the sacristy range.
  slab(brick,67,-1,0,13,13,15)
  gable(k,tile,61,73.6,7.5,12,4.6,brick)
  apse(k,72,0,5.6,11,brick)
  slab(brick,56,-1,16,5.6,10,8)
  // The tower, near 73 m, with its cone and star.
  tower(k,58,17.6,7.6,57,{floors:7,spire:11,cone:true})
  k.blob('#e2b34f',58,72.6,17.6,.7,.7,.7)
  // Portinari chapel: cube, sixteen-sided drum with round windows, ribbed cone and lantern.
  slab(brick,82,-1,0,12,13.4,13)
  slab(stone,82,12,0,12.8,.7,13.8)
  slab(brick,89,-1,0,3,9,6)
  for(const s of [-1,1]){
    window_(82,4,s*6.58,2.4,5.6,false,true)
    for(const u of [76.6,87.4]){
      slab(brick,u,12.6,s*5.8,1.4,3.6,1.4)
      k.pyramid(stone,u,16.2,s*5.8,1.1,2.4)
    }
  }
  prism(k,brick,82,12.6,0,6,6,16,6,PI/16)
  ring(k,82,14.6,0,6,16,1.1,1.1)
  prism(k,stone,82,18.5,0,6.4,.6,16,6.4,PI/16,stone)
  prism(k,tile,82,19.1,0,6.4,4.8,16,1.2,PI/16)
  prism(k,pale,82,23.6,0,1.2,2.8,8,1.2,PI/8,stone)
  prism(k,lead,82,26.4,0,1.5,1.8,8,.1,PI/8)
  near.add(({b})=>{
    b.rod('#3a3f3c',.08,[58,73,17.6],[58,76,17.6])
    b.rod('#3a3f3c',.06,[82,28,0],[82,30,0])
  })
}

// Santa Maria presso San Celso: brick atrium of arcades, marble front, twelve-sided tiburio.
function miracoli(k,props,near){
  const {b,slab,window_}=k,marble='#ddd6c6',h=8.6
  // Atrium: four covered walks around an open court.
  for(const [x,z,w,d] of [[2.9,0,5.8,30.4],[12.8,-12.4,14.4,5.8],[12.8,12.4,14.4,5.8]]){
    slab(brick,x,-1,z,w,h+1,d)
    slab(stone,x,h-.7,z,w+.5,.7,d+.5)
  }
  for(const s of [-1,1])b.face(tile,[2.9+s*3.3,h,-15.4],[2.9+s*3.3,h,15.4],[2.9,h+1.7,15.4],[2.9,h+1.7,-15.4])
  for(const s of [-1,1])for(const t of [-1,1])b.face(tile,[5.4,h,s*12.4+t*3.2],[20,h,s*12.4+t*3.2],[20,h+1.7,s*12.4],[5.4,h+1.7,s*12.4])
  for(let i=-3;i<=3;i++){
    if(i)window_(-.06,1.2,i*4.2,2.2,5,true,false)
    window_(5.87,.2,i*2.7,2,6,true,false)
  }
  portal(k,0,0,3.4,5.8)
  for(let i=0;i<4;i++)for(const s of [-1,1])window_(8+i*3.3,.2,s*9.44,2.2,6,false,false)
  // Nave, aisles and the high marble front.
  slab(brick,38,-1,0,36,13,30)
  for(const s of [-1,1])lean(k,tile,20,56,s*15.4,11.6,s*7.4,14.8)
  slab(brick,38,-1,0,36,20.4,14.6)
  gable(k,tile,20,56,7.3,19.4,4,brick)
  for(let i=0;i<5;i++)for(const s of [-1,1]){
    window_(25+i*6.4,15.4,s*7.36,1.8,2.8,false,false)
    window_(25+i*6.4,5,s*15.06,1.8,4,false,false)
  }
  slab(marble,19.8,-1,0,1.5,15,30.4)
  slab(marble,19.8,14,0,1.5,9.4,16)
  b.face(marble,[19,23.4,-8.4],[19,23.4,8.4],[19,28,0])
  b.face(marble,[20.6,23.4,-8.4],[20.6,23.4,8.4],[20.6,28,0])
  for(const s of [-1,1]){
    b.face(marble,[19,14,s*15.2],[19,14,s*8],[19,19,s*8])
    b.face(tile,[19,23.4,s*8.4],[20.6,23.4,s*8.4],[20.6,28,0],[19,28,0])
  }
  for(const y of [7.4,13.6,22.8])slab(stone,19.7,y,0,2.1,.7,y>20?16.8:y>10?30.8:30.6)
  for(const s of [-1,1]){
    for(const z of [3.4,7.6,11.4,14.8])slab(stone,19,-1,s*z,.9,z<8?24:14.6,1)
    window_(18.98,.2,s*9.6,2,4.4,true,false)
    window_(18.98,16,s*5.4,1.6,4,true,false)
    k.blob(marble,19.4,24.6,s*8,.5,1.3,.5)
    k.blob(marble,19.4,20.2,s*14.6,.5,1.3,.5)
  }
  portal(k,19,0,2.8,5.6)
  window_(18.94,15.6,0,3,5.4,true,false)
  k.blob(marble,19.6,29.2,0,.6,1.5,.6)
  // Transept, tiburio and choir with its ambulatory.
  slab(brick,59.5,-1,0,14.6,20.4,37)
  cross(k,tile,59.5,7.3,-18.5,18.5,19.4,4,brick)
  for(const s of [-1,1])window_(59.5,9,s*18.58,3,6,false,false)
  prism(k,brick,59.5,19,0,9.2,11,12)
  ring(k,59.5,23,0,9.2,12,1.7,3.6)
  for(const y of [21.4,29.4])prism(k,stone,59.5,y,0,9.6,.7,12,9.6,PI/12,stone)
  prism(k,tile,59.5,30.1,0,9.7,5.2,12,1.8,PI/12)
  prism(k,pale,59.5,35,0,1.8,3.4,8,1.8,PI/8,stone)
  ring(k,59.5,35.5,0,1.8,8,.6,2)
  prism(k,lead,59.5,38.4,0,2.2,2,8,.1,PI/8)
  prism(k,brick,68,-1,0,13.5,11,20,13.5,0)
  ring(k,68,3.6,0,13.5,20,1.5,3.6,0)
  prism(k,stone,68,9.4,0,13.9,.6,20,13.9,0,stone)
  prism(k,tile,68,10,0,13.9,3.4,20,7.4,0)
  prism(k,brick,68,10,0,7.4,8,16,7.4,0)
  prism(k,tile,68,18,0,7.8,3,16,.2,0)
  near.add(({b})=>b.rod('#3a3f3c',.07,[59.5,40,0],[59.5,42.4,0]))
}

// San Celso: the shortened Romanesque church and its tower.
function sancelso(k){
  const {b,slab,window_}=k
  slab(brick,12,-1,0,24,9,14)
  for(const s of [-1,1])lean(k,tile,0,24,s*7.4,7.6,s*3.4,9.8)
  slab(brick,12,-1,0,24,13,6.8)
  gable(k,tile,0,24,3.4,12,2.4,brick)
  slab(stone,-.3,-1,0,.8,14,7.4)
  b.face(stone,[-.72,13,-3.7],[-.72,13,3.7],[-.72,15.4,0])
  for(const s of [-1,1])b.face(brick,[-.1,-1,s*3.4],[-.1,-1,s*7],[-.1,8,s*7],[-.1,10,s*3.4])
  portal(k,-.4,0,1.8,3.6)
  window_(-.76,8.4,0,1.8,2.2,true,false)
  for(let i=0;i<4;i++)for(const s of [-1,1])window_(4+i*5,3.4,s*7.06,.9,2.2,false,false)
  apse(k,25.4,0,3.9,8.6,brick)
  tower(k,19.8,-9.5,5.2,22,{floors:4,spire:3.4})
}

// Plain town church set in a street front.
function gottardo(k){
  const {b,slab,window_}=k
  slab(plaster,16,-1,0,32,14,16.6)
  gable(k,tile,.4,32,8.3,13,4,plaster)
  slab(pale,.3,-1,0,1,15.6,17)
  b.face(pale,[-.24,14.6,-8.5],[-.24,14.6,8.5],[-.24,19.4,0])
  for(const s of [-1,1]){
    for(const z of [3,7.7])slab(stone,-.1,-1,s*z,.9,15,.9)
    window_(-.24,6,s*5.3,1.4,3,true,false)
    for(let i=0;i<4;i++)window_(6+i*6.4,7,s*8.36,1.7,3,false,false)
  }
  slab(stone,-.1,14,0,1.3,.7,17.4)
  portal(k,-.2,0,2.2,4.4)
  window_(-.3,9,0,2.2,3,true,false)
  apse(k,31.6,0,4.2,10,plaster)
  tower(k,29,-5.4,4.4,24,{wall:plaster,floors:4,spire:3})
}

// Cagnola's gate: a square granite portico, four Ionic columns to town and country,
// open arches on the sides. Origin: its middle. The road runs along z.
function porta(k,props,near){
  const {b,slab,window_,drum}=k,w=19.4,d=13.4,h=10.6
  for(const s of [-1,1]){
    // Side walls carry one arch each.
    for(const t of [-1,1]){
      slab(granite,s*8.6,-.3,t*4.9,2,h+.3,3.4)
      slab(granite,s*8.6,-.3,t*4.9,2.4,1.2,3.8)
    }
    slab(granite,s*8.6,7.4,0,2,h-7.4,6.6)
    // Portico columns, two each side of the wide middle bay.
    for(const x of [3.1,8.2])for(const t of [-1,1]){
      const z=t*(d/2-1)
      if(x>8){slab(granite,s*x,-.3,z,1.7,h+.3,1.7);continue}
      slab(granite,s*x,-.3,z,1.8,.8,1.8)
      drum(granite,s*x,.5,z,.72,h-1.3,12,.6)
      slab(granite,s*x,h-.8,z,1.9,.8,1.6)
      for(const u of [-1,1])b.rod(granite,.34,[s*x+u*.8,h-.5,z-.8],[s*x+u*.8,h-.5,z+.8])
    }
  }
  // Entablature, inscription band and the two pediments.
  slab(granite,0,h,0,w,1.1,d)
  slab('#b7ae9f',0,h+1.1,0,w-.3,1.1,d-.3)
  slab(granite,0,h+2.2,0,w+1.2,.6,d+1.2)
  const y=h+2.8,t=d/2+.5
  for(const s of [-1,1]){
    b.face(lead,[s*(w/2+.6),y,-t],[s*(w/2+.6),y,t],[0,y+3.7,t],[0,y+3.7,-t])
    b.face(granite,[-w/2,y,s*(t-.5)],[w/2,y,s*(t-.5)],[0,y+3.4,s*(t-.5)])
    for(const x of [-1,1])b.rod(granite,.4,[x*(w/2+.5),y+.1,s*(t-.2)],[0,y+3.6,s*(t-.2)])
  }
  near.add(({b,slab})=>{
    for(const s of [-1,1])for(let i=0;i<9;i++)slab(dark,-5.2+i*1.3,h+1.4,s*(d/2-.12),.7,.55,.04)
  })
}

// Small cemetery chapel. Origin: its middle, x toward the altar.
function cappella(k){
  const {slab,window_}=k
  slab(plaster,0,-1,0,11,7,7.6)
  gable(k,tile,-5.7,5.7,3.8,6,2.2,plaster)
  slab(stone,-5.6,-.2,0,.6,6.4,7.8)
  window_(-5.95,.1,0,1.7,3.4,true,false)
}
export const models={eustorgio,miracoli,sancelso,gottardo,porta,cappella}
