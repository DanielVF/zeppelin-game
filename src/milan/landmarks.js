import * as T from 'three'

const marble='#f4e9d9',shade='#d9ccba',lead='#8f968f',void_='#25292b',gold='#efbf55',iron='#2f3a3c'
const {sin,cos,PI,abs,min,max}=Math
const upright=new T.Quaternion()
const lump=new T.IcosahedronGeometry(1,1)

// Every model is authored in metres around its own origin: x east, z south.
export function kit(b){
  const slab=(c,x,y,z,w,h,d,a=0)=>b.box(c,x,y+h/2,z,w,h,d,a)
  const pyramid=(c,x,y,z,r,h,a=PI/4)=>{
    const p=[0,1,2,3].map(i=>[x+r*cos(a+i*PI/2),y,z+r*sin(a+i*PI/2)])
    for(let i=0;i<4;i++)b.face(c,p[i],p[(i+1)%4],[x,y+h,z])
  }
  // Shaft, crocketed cone and a statue. 1 = Gothic pinnacle of the Duomo.
  const spire=(x,y,z,r,h,c=marble)=>{
    slab(c,x,y,z,r*1.5,h*.40,r*1.5)
    for(const s of [-1,1])for(const t of [-1,1])pyramid(c,x+s*r*.68,y+h*.34,z+t*r*.68,r*.28,h*.20)
    pyramid(c,x,y+h*.40,z,r*.92,h*.50)
    slab(shade,x,y+h*.88,z,r*.34,h*.12,r*.34)
  }
  // Pointed or round window, facing along x (side) or z.
  const window_=(x,y,z,w,h,side,pointed=true,c=void_)=>{
    const r=w/2,p=[]
    const put=(u,v)=>p.push(side?[x,v,z+u]:[x+u,v,z])
    put(-r,y);put(r,y)
    const spring=y+h-(pointed?w*.86:r)
    if(pointed){
      for(let i=0;i<=5;i++){const a=i*PI/15;put(-r+w*cos(a),spring+w*sin(a))}
      for(let i=4;i>=0;i--){const a=i*PI/15;put(r-w*cos(a),spring+w*sin(a))}
    }else for(let i=0;i<=8;i++)put(r*cos(i*PI/8),spring+r*sin(i*PI/8))
    b.face(c,...p)
  }
  const drum=(c,x,y,z,r,h,n=16,top=r)=>{
    const at=(i,q,v)=>[x+q*cos(i*2*PI/n),v,z+q*sin(i*2*PI/n)]
    for(let i=0;i<n;i++){
      b.face(c,at(i,r,y),at(i+1,r,y),at(i+1,top,y+h),at(i,top,y+h))
      if(top)b.face(c,[x,y+h,z],at(i,top,y+h),at(i+1,top,y+h))
    }
  }
  const dome=(c,x,y,z,r,h,n=16,ribs)=>{
    const at=(i,j)=>[x+r*cos(i*2*PI/n)*cos(j*PI/12),y+h*sin(j*PI/12),z+r*sin(i*2*PI/n)*cos(j*PI/12)]
    for(let i=0;i<n;i++)for(let j=0;j<6;j++){
      b.face(i%2?c[0]:c[1],at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1))
      if(ribs&&!(i%2))b.rod(ribs,.16,at(i,j),at(i,j+1))
    }
  }
  const blob=(c,x,y,z,rx,ry,rz,q=upright)=>b.part(lump,c,[x,y,z],[rx,ry,rz],q)
  const hip=(c,x,y,z,w,d,h)=>{
    const a=w/2,f=d/2,r=min(a,f)
    const p=[[x-a,y,z-f],[x+a,y,z-f],[x+a,y,z+f],[x-a,y,z+f]]
    const u=a>f?[x-a+r,y+h,z]:[x,y+h,z-f+r],v=a>f?[x+a-r,y+h,z]:[x,y+h,z+f-r]
    b.face(c,p[0],p[1],...(a>f?[v,u]:[u]))
    b.face(c,p[1],p[2],...(a>f?[v]:[v,u]))
    b.face(c,p[2],p[3],...(a>f?[u,v]:[v]))
    b.face(c,p[3],p[0],...(a>f?[u]:[u,v]))
  }
  return {b,slab,pyramid,spire,window_,drum,dome,blob,hip}
}

// Origin: centre of the west doors. x runs toward the apse.
export function duomo(k){
  const {b,slab,pyramid,spire,window_,drum}=k
  const bay=9.1,west=73,east=124
  slab(shade,72,-1,0,176,1.55,82)
  slab(marble,-7,.5,0,14,.55,72)
  slab(marble,75,.5,0,152,.5,76)
  // Stepped roofs, Q90: outer aisles 25.5, inner aisles 30.7, nave 46.
  const roof=(x0,x1,half,y,rise,c=shade)=>{
    b.face(c,[x0,y,-half],[x1,y,-half],[x1,y+rise,0],[x0,y+rise,0])
    b.face(c,[x0,y,half],[x1,y,half],[x1,y+rise,0],[x0,y+rise,0])
  }
  slab(marble,36.5,1,0,73,24.5,65)
  slab(marble,36.5,1,0,73,29.7,42.4)
  slab(marble,70,1,0,140,45,21)
  roof(0,142,10.5,46,1.6)
  slab(marble,98.5,1,0,51,29.7,82)
  slab(marble,98.5,1,0,21,45,91)
  for(const s of [-1,1]){
    b.face(shade,[88,46,s*10],[109,46,s*10],[109,46,s*45.5],[98.5,47.6,s*45.5],[88,46,s*45.5])
    // Transept end: a small projecting apse and three tall windows.
    slab(marble,98.5,1,s*46.5,12,21,4)
    window_(98.5,8,s*48.6,5,13,false)
    window_(98.5,26,s*45.6,6,17,false)
    for(const x of [80,117])window_(x,8,s*41.1,4.6,18,false)
    for(const x of [73,88,109,124])for(const [z,y,h,r] of [[41,24,17,1.5],[45.5,42,18,1.4]]){
      if(z>42&&(x===73||x===124))continue
      slab(marble,x,1,s*z,2.6,y,2.8)
      spire(x,y+1,s*z,r,h)
    }
    for(const x of [73,124])for(const z of [24,32.5]){
      slab(marble,x,1,s*z,2.8,30,2.4)
      spire(x,31,s*z,1.3,15)
    }
    slab(marble,133,1,s*27.5,12,24.7,13)
    for(const x of [127,139])for(const z of [21,34])spire(x,25.7,s*z,1.15,13)
  }
  // Choir, ambulatory and faceted apse with the three great windows.
  slab(marble,133,1,0,18,29.7,42)
  const facet=(r,x,y,h,c,cap)=>{
    const p=[-90,-54,-18,18,54,90].map(a=>[x+r*cos(a*PI/180)*.78,r*sin(a*PI/180)])
    for(let i=1;i<p.length;i++){
      const [a,z]=p[i-1],[e,v]=p[i]
      b.face(c,[a,y,z],[e,y,v],[e,y+h,v],[a,y+h,z])
      b.face(shade,[x-1,y+h+cap,0],[a,y+h,z],[e,y+h,v])
    }
    return p
  }
  const outer=facet(21,139,1,30.7,marble,3),inner=facet(12,140,20,26,marble,2)
  outer.forEach(([x,z])=>{slab(marble,x,1,z,3,30,3);spire(x,31,z,1.5,17)})
  inner.forEach(([x,z])=>spire(x,46,z,1.1,13))
  for(let i=1;i<outer.length;i++){
    const [a,z]=outer[i-1],[c,v]=outer[i],m=[(a+c)/2,(z+v)/2],l=Math.hypot(c-a,v-z)
    const n=[(v-z)/l,-(c-a)/l],w=2.6
    const at=(u,y)=>[m[0]+(c-a)/l*u+n[0]*.15,y,m[1]+(v-z)/l*u+n[1]*.15]
    b.face(void_,at(-w,7),at(w,7),at(w,22),at(0,27),at(-w,22))
    for(const u of [-1.2,0,1.2])b.rod(marble,.16,at(u,7),at(u,24))
  }
  // Nave buttresses, windows, flying ribs and the forest of pinnacles.
  for(const s of [-1,1]){
    for(let i=0;i<=8;i++){
      const x=i*bay
      if(i&&i<8){
        slab(marble,x,1,s*33.1,2.1,26,3)
        spire(x,27,s*33.2,1.25,14)
        slab(marble,x,30,s*21.2,1.7,5,1.7)
        spire(x,34,s*21.2,1.1,14)
        spire(x,46,s*10.4,1.05,14)
        b.rod(marble,.42,[x,32,s*32.4],[x,37.2,s*21.6])
        b.rod(marble,.42,[x,39,s*20.8],[x,45.4,s*11])
      }
      if(i<8){
        const m=x+bay/2
        window_(m,6.5,s*32.65,4.2,16,false)
        for(const u of [-.7,.7])b.rod(marble,.15,[m+u,6.5,s*32.8],[m+u,20,s*32.8])
        window_(m,34,s*10.65,2.8,7.5,false)
        window_(m,26.8,s*21.35,2.4,3.4,false)
        // Open crest along all three roofs.
        for(let j=0;j<5;j++)for(const [z,y] of [[32.5,25.5],[21.2,30.7],[10.5,46]]){
          const u=x+(j+.5)*bay/5
          b.face(marble,[u-.75,y,s*z],[u+.75,y,s*z],[u,y+2.7,s*z])
        }
      }
    }
    for(const x of [129,137])spire(x,46,s*10.4,1.05,13)
    for(let i=0;i<8;i++)for(const x of [88,109]){
      if(i>5)continue
      const z=s*(14+i*5.4)
      b.face(marble,[x,46,z-1.2],[x,46,z+1.2],[x,48.5,z])
      if(i%2)spire(x,46,z,.95,11)
    }
  }
  // Crossing tower, four corner turrets and the great spire to 108.5 m.
  const o=PI/8
  const octagon=(r,y,h,top=r,c=marble)=>{
    const at=(i,q,v)=>[98.5+q*cos(o+i*PI/4),v,q*sin(o+i*PI/4)]
    for(let i=0;i<8;i++){
      b.face(c,at(i,r,y),at(i+1,r,y),at(i+1,top,y+h),at(i,top,y+h))
      b.face(shade,[98.5,y+h,0],at(i,top,y+h),at(i+1,top,y+h))
    }
    return i=>[98.5+r*cos(o+i*PI/4),r*sin(o+i*PI/4)]
  }
  const corner=octagon(11.5,46,16)
  for(let i=0;i<8;i++){
    const [x,z]=corner(i),[u,v]=corner(i+1)
    spire(x,60,z,1.15,14.5)
    const m=[(x+u)/2,(z+v)/2],l=Math.hypot(u-x,v-z),out=1.012
    const at=(t,y)=>[98.5+(m[0]-98.5+(u-x)/l*t)*out,y,(m[1]+(v-z)/l*t)*out]
    b.face(void_,at(-1.8,49),at(1.8,49),at(1.8,56),at(0,59),at(-1.8,56))
    b.rod(marble,.55,[x,62,z],[98.5+(x-98.5)*.24,75,z*.24])
  }
  octagon(10.5,62,4,8,shade)
  for(const s of [-1,1])for(const t of [-1,1]){
    slab(marble,98.5+s*10.8,46,t*10.8,3,17,3)
    spire(98.5+s*10.8,60,t*10.8,1.8,20)
  }
  drum(marble,98.5,64,0,3.1,15,8,2.3)
  drum(marble,98.5,79,0,3.4,1.2,8)
  for(let i=0;i<8;i++)spire(98.5+2.9*cos(i*PI/4),79,2.9*sin(i*PI/4),.5,7)
  drum(marble,98.5,80,0,1.9,9,8,1.35)
  drum(marble,98.5,89,0,1.35,14.6,8,.25)
  drum(gold,98.5,103.8,0,.34,2.9,6,.75)
  slab(gold,98.5,106.6,0,.9,1.5,.7)
  k.blob(gold,98.5,108.25,0,.35,.4,.35)
  // West front. Raking gable, six piers and five doors.
  const top=z=>49.5-abs(z)*.62
  const front=-1.6
  const edge=[-33,-21,-9.3,0,9.3,21,33]
  for(let i=1;i<edge.length;i++){
    const z=edge[i-1],v=edge[i]
    b.face(marble,[front,1,z],[front,1,v],[front,top(v),v],[front,top(z),z])
    b.face(shade,[front,top(z),z],[front,top(v),v],[3,top(v),v],[3,top(z),z])
    b.face(shade,[3,1,z],[3,1,v],[3,top(v),v],[3,top(z),z])
    for(let j=0;j<5;j++){
      const a=z+(v-z)*(j+.1)/5,c=z+(v-z)*(j+.9)/5,m=(a+c)/2
      b.face(marble,[front,top(a),a],[front,top(c),c],[front,top(m)+3.1,m])
    }
  }
  for(const s of [-1,1])b.face(marble,[front,1,s*33],[3,1,s*33],[3,30,s*33],[front,30,s*33])
  for(const s of [-1,1])for(const [z,y,h,w] of [[33,29,13,2.9],[30.2,30,12,1.5],[21,37,15,2.5],[10.9,45,17,2],[8,46,17,2]]){
    slab(marble,front-.9,1,s*z,2.6,y,w)
    // The relief plinths that M03 shows behind the horses.
    slab(shade,front-1.2,1,s*z,3.2,1.3,w+.7)
    slab(marble,front-1.2,5.3,s*z,3.1,.6,w+.6)
    for(const q of [13,21,29,37])if(q<y-2)slab(shade,front-1.2,q,s*z,3,.7,w+.45)
    spire(front-.9,y,s*z,w*.47,h)
  }
  for(const [z,w,h] of [[0,5.6,12.5],[15,3.8,9],[-15,3.8,9],[25,3.4,8.4],[-25,3.4,8.4]]){
    const f=front-.12
    slab(shade,front-.35,1,z,.8,h+1.3,w+2.6)
    window_(front-.8,1.3,z,w,h,true,false)
    b.face(marble,[front-1,h+2.2,z-w*.84],[front-1,h+2.2,z+w*.84],[front-1,h+4.9,z])
    const y=h+(z?6:8),t=z?3:4.5
    slab(shade,front-.2,y-1.1,z,.7,t+3.2,w*.74+1.6)
    window_(front-.6,y,z,w*.74,t+.8,true,!1)
    b.face(marble,[front-.9,y+t+2,z-w*.64],[front-.9,y+t+2,z+w*.64],[front-.9,y+t+4,z])
    if(abs(z)<20){
      window_(f,z?28.5:34.5,z,z?4:4.8,z?10:15,true)
      for(const u of [-.7,.7])b.rod(marble,.14,[f-.1,z?28.5:34.5,z+u],[f-.1,z?36:46,z+u])
    }
  }
}

// Origin: centre of the south arch at the building line. x east, z south.
export function galleria(k,{north,cross,half,arm,width}){
  const {b,slab,window_,dome,drum}=k
  const stone='#e4cda6',pale='#f1dfbd'
  // Portal, 36 m above the square. Its deep opening stays walk-through.
  for(const s of [-1,1]){
    slab(stone,s*15.4,0,-2,14.6,33,13)
    for(const u of [9.3,14.6,21.6]){
      slab(pale,s*u,0,5,1.6,1.4,1.8)
      slab(pale,s*u,1.4,4.9,1.05,13.4,1.05)
      slab(pale,s*u,16.8,4.9,.95,11.2,.95)
    }
    window_(s*18.2,1,4.55,4.6,11,false,false)
    window_(s*18.2,18,4.55,3.4,8,false,false)
    window_(s*12,18,4.55,2.4,8,false,false)
    window_(s*12,1,4.55,2.9,10.5,false,false)
  }
  slab(pale,0,14.9,-1.6,46.5,1.8,15)
  slab(stone,0,28.8,-2,17,4.2,13)
  slab(pale,0,28.4,-1.6,46.5,1.6,15)
  slab(stone,0,32,-2,42,4,12)
  slab(pale,0,35.4,-2,43.5,1.1,13.5)
  // Round the upper corners of the opening without closing the passage.
  for(const z of [4.6,-8.4])for(const s of [-1,1]){
    const p=[[s*8.2,29,z]]
    for(let i=0;i<=8;i++)p.push([s*8.2*cos(i*PI/16),20.7+8.2*sin(i*PI/16),z])
    b.face(stone,...p)
  }
  // Barrel roofs of glass on iron ribs. The four arms meet at the octagon.
  const glass=['#8fb2b3','#a3c2c0']
  const vault=(length,place)=>{
    const steps=Math.round(length/5.2)
    const at=(i,j)=>place(i*length/steps,-width/2*cos(j*PI/8),23+8.4*sin(j*PI/8))
    for(let i=0;i<steps;i++)for(let j=0;j<8;j++){
      b.face(glass[(i+j)%2],at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1))
      if(!i||i%2)b.rod('#51676a',.17,at(i,j),at(i,j+1))
    }
    b.rod('#51676a',.3,at(0,4),at(steps,4))
  }
  vault(-cross-half-8,(l,u,y)=>[u,y,-8-l])
  vault(cross-half-north,(l,u,y)=>[u,y,cross-half-l])
  for(const s of [-1,1])vault(arm-half,(l,u,y)=>[s*(half+l),y,cross+u])
  drum(stone,0,25,cross,half+.8,5.4,16)
  dome(glass,0,30.4,cross,half,14.6,16,'#51676a')
  drum(pale,0,44.6,cross,2.6,2.6,8,2)
  drum('#51676a',0,47.2,cross,2.4,2.2,8,.1)
  for(const [x,z,side] of [[0,north-.3,false],[-arm-.3,cross,true],[arm+.3,cross,true]]){
    const w=width+6
    if(side)slab(stone,x,24,z,1.4,8,w)
    else slab(stone,x,24,z,w,8,1.4)
  }
}

export function monument(k){
  const {b,slab,drum,blob}=k
  const stone='#eee6d8',bronze='#30372f'
  for(let i=0;i<6;i++)slab(stone,0,i*.42,0,19-i*1.7,.43,14.5-i*1.5)
  slab(stone,0,2.5,0,9.2,2.6,6)
  slab('#d8c9b4',0,5.1,0,7.8,3.2,4.7)
  slab(bronze,0,5.7,0,8,2.2,4.9)
  slab(stone,0,8.3,0,8.8,.8,5.7)
  slab(stone,0,9.1,0,6.2,1.2,3.1)
  // Horse and rider face the cathedral.
  blob(bronze,0,12.6,0,2.45,.95,.92)
  blob(bronze,2.4,14,0,.62,1.25,.45,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),-.5))
  blob(bronze,3.2,14.9,0,.85,.4,.34)
  for(const [x,z] of [[1.6,.5],[1.9,-.5],[-1.6,.5],[-1.3,-.5]])b.rod(bronze,.19,[x,12.3,z],[x+.25,10.3,z])
  b.rod(bronze,.2,[-2.3,13,0],[-2.9,11.4,0])
  blob(bronze,-.1,14.4,0,.62,1.2,.62)
  blob(bronze,0,15.95,0,.36,.43,.36)
  b.rod(bronze,.14,[.1,14.8,.6],[1.5,15.1,.8])
  // Lions couched on the two long steps.
  for(const s of [-1,1]){
    slab(stone,0,2.1,s*6.2,5.6,1.1,3.4)
    blob(stone,-.3,3.9,s*6.2,2.1,.85,.8)
    blob(stone,1.6,4.8,s*6.2,.8,.95,.75)
    b.rod(stone,.3,[1.4,3.5,s*6.2+.5],[3,3.3,s*6.2+.5])
  }
}

export function lamps(k,points,tall=8.5){
  const {b,slab,blob}=k
  for(const [x,y,z] of points){
    slab(iron,x,y,z,.7,1.1,.7)
    b.rod(iron,.12,[x,y+1,z],[x,y+tall-1,z])
    blob('#f4ecd0',x,y+tall-.5,z,.36,.5,.36)
    slab(iron,x,y+tall,z,.6,.2,.6)
  }
}

// Main front of the Giureconsulti faces the narrow street. a and c are its
// ends on the street line. The range itself uses the common block builder.
export function giureconsulti(k,a,c){
  const {b,slab,window_,pyramid,hip}=k
  const l=Math.hypot(c[0]-a[0],c[1]-a[1]),t=[(c[0]-a[0])/l,(c[1]-a[1])/l],angle=-Math.atan2(t[1],t[0])
  const f=.53,x=a[0]+t[0]*l*f+t[1]*5.4,z=a[1]+t[1]*l*f-t[0]*5.4
  const stone='#ddccb0',trim='#eee0c8'
  const box=(co,y,w,h)=>slab(co,x,y,z,w,h,w,angle)
  box(stone,0,8.6,34.5)
  for(const y of [16.5,25,33.4])box(trim,y,9.6,.8)
  box(trim,34.5,10.6,1)
  box(trim,35.5,9.4,1.5)
  box(stone,35.5,4,2.7)
  pyramid(iron,x,38.2,z,2,2.4)
  b.rod(iron,.09,[x,40,z],[x,44,z])
  for(let i=0;i<4;i++){
    const u=angle+i*PI/2,out=[sin(u),cos(u)],along=[cos(u),-sin(u)]
    const at=(p,y,o=4.36)=>[x+along[0]*p+out[0]*o,y,z+along[1]*p+out[1]*o]
    b.face(void_,at(-.9,27.4),at(.9,27.4),at(.9,31),at(-.9,31))
    b.face(trim,at(-1.6,31.4),at(1.6,31.4),at(0,32.5))
    if(i%2===0){
      // Clock stage above the street.
      b.face(trim,...Array.from({length:12},(_,j)=>at(1.9*cos(j*PI/6),20.6+1.9*sin(j*PI/6))))
      b.face(void_,...Array.from({length:12},(_,j)=>at(1.5*cos(j*PI/6),20.6+1.5*sin(j*PI/6),4.4)))
      b.face(trim,at(-1.25,20.5,4.44),at(0,20.75,4.44),at(1.25,20.5,4.44),at(0,20.3,4.44))
    }
  }
}

export function casello(k,angle){
  const {b,slab}=k
  const stone='#dfd2b8',trim='#f0e6d0'
  const face=(size,low,high,style)=>{
    for(let i=0;i<4;i++){
      const u=angle+i*PI/2,h=size/2
      const at=s=>[sin(u)*h+cos(u)*h*s,cos(u)*h-sin(u)*h*s]
      b.wall(stone,at(-1),at(1),low,high,high,style,style===3?4.8:3.6,high,low)
    }
  }
  slab(trim,0,-.8,0,21,1.4,21,angle)
  face(18.2,.4,13,3)
  slab(trim,0,12.6,0,19.8,.9,19.8,angle)
  face(11,13.4,19,2)
  slab(trim,0,18.7,0,12.4,.8,12.4,angle)
  slab('#9a8c78',0,19.5,0,10.8,.5,10.8,angle)
  // Statues over the corners. The reliefs are below useful flight resolution.
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=s*8.6,z=t*8.6
    slab(trim,x*cos(angle)+z*sin(angle),13.4,z*cos(angle)-x*sin(angle),1.1,2.6,1.1,angle)
  }
}

export function church(k,angle){
  const {b,slab,hip,window_,pyramid}=k
  const c=cos(angle),s=sin(angle),at=(x,z)=>[x*c+z*s,z*c-x*s]
  const walls='#d9b48a',trim='#ead9bd'
  slab(walls,0,-1,0,22,17,38,angle)
  slab(walls,0,16,0,12,6,38,angle)
  for(const [half,y,rise] of [[11,16,2],[6,22,3]]){
    const p=(x,z,h)=>{const [u,v]=at(x,z);return [u,h,v]}
    b.face('#8c4a34',p(-half,-19,y),p(-half,19,y),p(0,19,y+rise),p(0,-19,y+rise))
    b.face('#8c4a34',p(half,-19,y),p(half,19,y),p(0,19,y+rise),p(0,-19,y+rise))
    for(const z of [-19,19])b.face(trim,p(-half,z,y),p(half,z,y),p(0,z,y+rise))
  }
  const [x,z]=at(8.5,-15)
  slab(walls,x,0,z,5.6,27,5.6,angle)
  slab(trim,x,27,z,6.4,.8,6.4,angle)
  pyramid('#8c4a34',x,27.8,z,4.3,6,angle+PI/4)
}

// Brick shaft from the 1890 photograph: plinth, long taper, dark flared crown.
export function stack({b,drum,slab},height,r){
  const brick='#985c42',sooty='#4b3d38'
  slab('#8e5a45',0,0,0,r*3.1,5.5,r*3.1)
  drum(brick,0,5.5,0,r,height*.72-5.5,12,r*.78)
  drum('#7d4a39',0,height*.72,0,r*.78,height*.2,12,r*.68)
  drum(sooty,0,height*.92,0,r*.68,height*.045,12,r*.92)
  drum(sooty,0,height*.965,0,r*.92,height*.035,12,r*.78)
  b.rod(iron,.05,[r*.5,height,0],[r*.5,height+3,0])
}

export function shed({b},length,width,rise,spring){
  const steps=Math.round(length/11),glass=['#8a9c9c','#6f7f80']
  const at=(i,j)=>[i*length/steps,spring+(rise-spring)*sin(j*PI/10),-width/2*cos(j*PI/10)]
  for(let i=0;i<=steps;i++){
    for(let j=0;j<10;j++){
      if(i<steps)b.face(j>2&&j<7?glass[(i+j)%2]:'#64615a',at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1))
      b.rod('#3c4848',.24,at(i,j),at(i,j+1))
    }
    for(const s of [-1,1])b.rod('#3c4848',.3,[i*length/steps,0,s*width/2],[i*length/steps,spring,s*width/2])
  }
}

export function tram({b,slab},x,y,z,angle,color){
  const c=cos(angle),s=sin(angle)
  const box=(co,u,h,v,w,t,d)=>b.box(co,x+u*c+v*s,y+h+t/2,z+v*c-u*s,w,t,d,angle)
  box('#33302c',0,.3,0,6.6,.4,1.6)
  box(color,0,.7,0,5.4,1.05,2.1)
  box('#22292b',0,1.75,0,5.2,.85,1.95)
  for(const u of [-2.6,-1.3,0,1.3,2.6])box('#e8d6a8',u,1.75,0,.18,.85,2.1)
  box('#d8c9a2',0,2.6,0,7.6,.28,2.3)
  box('#d8c9a2',0,2.88,0,5,.35,1.3)
}
