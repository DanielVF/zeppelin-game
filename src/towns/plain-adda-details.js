import plans from './plain-adda.js'
import {objectDetails} from './compact.js'

const {cos,sin,PI}=Math
const brick='#ce915b',pale='#cf9a78',tile='#a5563c',lime='#eadfc6',rubble='#cbbb9c',lead='#8a9c9a'

// Sides of a cone, spire or tapered drum. phase turns the corners.
function taper({b},color,x,y,z,r,top,h,n=8,phase=PI/n){
  const at=(i,r,y)=>[x+r*sin(phase+2*PI*i/n),y,z+r*cos(phase+2*PI*i/n)]
  for(let i=0;i<n;i++){
    if(top)b.face(color,at(i,r,y),at(i+1,r,y),at(i+1,top,y+h),at(i,top,y+h))
    else b.face(color,at(i,r,y),at(i+1,r,y),[x,y+h,z])
  }
}
// The square spire or pyramid roof has its sides along x and z.
const pyramid=(kit,color,x,y,z,w,h)=>taper(kit,color,x,y,z,w/Math.SQRT2,0,h,4)

function cupola({b},color,x,y,z,r,h,n=12){
  const at=(i,j)=>{
    const a=2*PI*i/n,t=j*PI/8
    return [x+r*sin(a)*cos(t),y+h*sin(t),z+r*cos(a)*cos(t)]
  }
  for(let i=0;i<n;i++)for(let j=0;j<4;j++)b.face(color,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1))
}

// A volume with its ridge along z.
function gable({b,slab},foot,x,z,w,l,eaves,rise,wall,roof=tile){
  slab(wall,x,foot,z,w,eaves-foot,l)
  const h=w/2,d=l/2,o=.5,y=eaves+.12-rise*o/h,top=eaves+rise+.12
  for(const s of [-1,1]){
    b.face(wall,[x-h,eaves,z+s*d],[x+h,eaves,z+s*d],[x,eaves+rise,z+s*d])
    b.face(roof,[x+s*(h+o),y,z-d-.3],[x,top,z-d-.3],[x,top,z+d+.3],[x+s*(h+o),y,z+d+.3])
  }
}

// A lean-to, from its low wall at x0 up to x1.
function shed({b,slab},foot,x0,x1,z0,z1,low,high,wall,roof=tile){
  slab(wall,(x0+x1)/2,foot,(z0+z1)/2,Math.abs(x1-x0),low-foot,z1-z0)
  for(const z of [z0,z1])b.face(wall,[x0,low,z],[x1,low,z],[x1,high,z])
  const o=x0<x1?-.4:.4
  b.face(roof,[x0+o,low,z0-.3],[x1,high+.12,z0-.3],[x1,high+.12,z1+.3],[x0+o,low,z1+.3])
}

// A round-headed opening in a frame, on the wall facing s along z, or along x.
function opening({b,shadow},x,y,z,w,h,s,side=false,frame=lime,fill=shadow,border=.45){
  const arch=(color,o,w,h)=>{
    const n=w>3?8:4,r=w/2,out=s*o
    b.face(color,...[[r,0],...Array.from({length:n+1},(_,i)=>[r*cos(PI*i/n),h-r+r*sin(PI*i/n)]),[-r,0]]
      .map(([k,v])=>side?[x+out,y+v,z+k]:[x+k,y+v,z+out]))
  }
  if(frame)arch(frame,.1,w+2*border,h+border)
  arch(fill,.2,w,h)
}
// A pilaster or flat strip, drawn as one face just off the wall.
function strip({panel},color,x,y,z,w,h,s,side=false,out=.25){
  panel(color,x+(side?s*out:0),y,z+(side?0:s*out),w,h,side)
}
function pane({panel,shadow},x,y,z,w,h,s,side=false,frame=lime,fill=shadow){
  const [u,v]=side?[s,0]:[0,s]
  if(frame)panel(frame,x+u*.1,y-.3,z+v*.1,w+.7,h+.65,side)
  panel(fill,x+u*.2,y,z+v*.2,w,h,side)
}
function disc({b},color,x,y,z,r,s,side=false,n=14){
  b.face(color,...Array.from({length:n},(_,i)=>{
    const u=r*cos(2*PI*i/n),v=y+r*sin(2*PI*i/n)
    return side?[x+s*.1,v,z+u]:[x+u,v,z+s*.1]
  }))
}
function rose(kit,x,y,z,r,s,side){
  disc(kit,lime,x,y,z,r*1.25,s,side)
  const d=s*.1
  disc(kit,kit.shadow,x+(side?d:0),y,z+(side?0:d),r,s,side)
}

// The same opening on all four sides of a square tower.
function faces(kit,x,z,half,y,w,h,offsets=[0],frame=null){
  for(const s of [-1,1])for(const u of offsets){
    opening(kit,x+u,y,z+s*half,w,h,s,false,frame)
    opening(kit,x+s*half,y,z+u,w,h,s,true,frame)
  }
}
const bands=({slab},color,x,z,w,h,...ys)=>ys.forEach(y=>slab(color,x,y,z,w,h,w))
function clocks(kit,x,z,half,y,r){
  for(const s of [-1,1])for(const side of [false,true]){
    const X=x+(side?s*half:0),Z=z+(side?0:s*half),d=s*.1
    disc(kit,'#f4efe0',X,y,Z,r,s,side)
    for(const [w,h,u] of [[.22,r*.8,0],[r*.55,.22,r*.25]])
      kit.panel('#3b3a38',X+(side?2*d:u),y,Z+(side?u:2*d),w,h,side)
  }
}

function pinnacle(kit,color,x,y,z,w,h,spire,cap=color){
  kit.slab(color,x,y,z,w,h,w)
  pyramid(kit,cap,x,y+h,z,w,spire)
}
function statue(kit,x,y,z,h=2.6,color='#d9d0ba'){
  taper(kit,color,x,y,z,h*.22,h*.15,h*.75,5)
  taper(kit,color,x,y+h*.75,z,h*.13,0,h*.25,4)
}
function crosslet({b},x,y,z,h=2.6){
  b.box('#5a5548',x,y+h/2,z,.22,h,.22)
  b.box('#5a5548',x,y+h*.68,z,h*.5,.22,.22)
}
// A capped cylinder, cheaper than the kit's drum.
function tube(kit,color,x,y,z,r,h,n=16){
  taper(kit,color,x,y,z,r,r,h,n)
  kit.b.face(color,...Array.from({length:n},(_,i)=>[x+r*sin(PI*(2*i+1)/n),y+h,z+r*cos(PI*(2*i+1)/n)]))
}

// Swallowtail merlons between two corners.
function merlons({b},color,x0,z0,x1,z1,y,size=1.3,h=1.7,depth=.6){
  const l=Math.hypot(x1-x0,z1-z0),count=Math.max(2,Math.round(l/(size*2))),a=(x1-x0)/l,c=(z1-z0)/l
  for(let i=0;i<count;i++){
    const m=size/2+(l-size)*i/(count-1),e=size/2,d=depth/2
    const at=(u,v,w)=>[x0+a*(m+u)-c*w,y+v,z0+c*(m+u)+a*w]
    for(const w of [-d,d])b.face(color,at(0,h*.6,w),at(-e,h,w),at(-e,0,w),at(e,0,w),at(e,h,w))
    for(const s of [-1,1]){
      b.face(color,at(s*e,0,-d),at(s*e,0,d),at(s*e,h,d),at(s*e,h,-d))
      b.face(lime,at(s*e,h,-d),at(s*e,h,d),at(0,h*.6,d),at(0,h*.6,-d))
    }
  }
}
const battlements=(kit,color,x,z,w,d,y,...size)=>{
  const [l,r,f,k]=[x-w/2+.3,x+w/2-.3,z-d/2+.3,z+d/2-.3]
  for(const row of [[l,f,r,f],[l,k,r,k],[l,f,l,k],[r,f,r,k]])merlons(kit,color,...row,y,...size)
}

// A round-headed opening on a curved wall. a is 0 at the front, turning to +x.
function around({b},color,x,y,z,r,a,w,h){
  const s=sin(a),c=-cos(a),e=w/2
  b.face(color,...[[-e,0],[e,0],[e,h-e],[e*.7,h-e*.3],[0,h],[-e*.7,h-e*.3],[-e,h-e]]
    .map(([u,v])=>[x+s*r-c*u,y+v,z+c*r+s*u]))
}

// Moretti's facade and bell tower for the medieval church, about 1910.
function trezzo(kit,foot){
  const {slab,b}=kit,x=-1.75,front=-26,back=18
  gable(kit,foot,x,(front+back)/2,11,back-front-.6,16,4.4,brick)
  for(const s of [-1,1]){
    shed(kit,foot,x+s*12,x+s*5.5,front+.3,back,9.5,13.4,brick)
    for(let i=0;i<6;i++){
      const z=front+5+i*7
      slab(rubble,x+s*12.3,foot,z-3.4,1,9.5-foot,1)
      disc(kit,lime,x+s*5.5,14.7,z,1,s,true)
      disc(kit,kit.shadow,x+s*5.6,14.7,z,.7,s,true)
      if(s<0||i<1)opening(kit,x+s*12,3.4,z,1.3,4.6,s,true)
    }
  }
  // Chapels of 1609 along the north aisle, the middle one with a lantern.
  slab(brick,x+13.4,foot,1,3.4,8-foot,34)
  kit.hip(x+13.4,8,1,3.4,34,1.2,tile)
  for(const z of [-12,-4,4,12])opening(kit,x+15.1,2.6,z,1.2,4,1,true)
  taper(kit,brick,x+11,10,-3,2.3,2.3,4,8)
  taper(kit,tile,x+11,14,-3,2.7,0,2,8)
  pinnacle(kit,rubble,x+11,15,-3,1,1.6,2)

  // Centre and wings of the front, with six pinnacles.
  slab('#d9c9ab',x,foot,front,11.4,17-foot,1.4)
  b.face(brick,[x-5.7,17,front-.7],[x+5.7,17,front-.7],[x,21.6,front-.7])
  b.face(brick,[x-5.7,17,front+.7],[x+5.7,17,front+.7],[x,21.6,front+.7])
  for(const s of [-1,1]){
    b.face(lime,[x+s*6.1,16.9,front-.9],[x,21.9,front-.9],[x,21.9,front+.9],[x+s*6.1,16.9,front+.9])
    b.face(brick,[x+s*5.7,foot,front-.5],[x+s*12,foot,front-.5],[x+s*12,10,front-.5],[x+s*5.7,14.2,front-.5])
    b.face(lime,[x+s*12.3,10.1,front-.8],[x+s*5.7,14.5,front-.8],[x+s*5.7,14.5,front+.5],[x+s*12.3,10.1,front+.5])
    slab(rubble,x+s*5.8,foot,front-.5,1.5,19-foot,1.8)
    pinnacle(kit,rubble,x+s*5.8,19,front-.3,1.2,1.8,3)
    slab(rubble,x+s*12,foot,front-.2,1.4,11.5-foot,1.8)
    pinnacle(kit,rubble,x+s*12,11.5,front-.2,1.1,1.6,2.6)
    opening(kit,x+s*3.9,6.5,front-.7,.8,6,-1,false,brick)
    rose(kit,x+s*8.8,8.2,front-.5,1.1,-1)
    kit.panel('#5b3f2c',x+s*8.8,0,front-.65,1.9,3.6)
  }
  pinnacle(kit,rubble,x,21.4,front,1.3,1.6,3)
  rose(kit,x,12.7,front-.7,2,-1)
  opening(kit,x,0,front-.7,3.4,7,-1,false,brick,'#b46a45',.8)
  kit.panel('#5b3f2c',x,0,front-1,2.7,4.4)

  // The polygonal apse of the fifteenth century church.
  taper(kit,brick,x,foot,back+1,6.6,6.6,13-foot,8)
  taper(kit,tile,x,13,back+1,7.1,0,3,8)
  for(const a of [-1,0,1])slab(rubble,x+a*4.6,foot,back+7-Math.abs(a)*2,.9,12.6-foot,.9)
  for(const a of [-1,1])opening(kit,x+a*1.9,4,back+7.1,1,6,1)

  const u=x+11.6,v=22.8
  slab(rubble,u,foot,v,7.6,4-foot,7.6)
  slab(brick,u,4,v,7,56,7)
  for(const s of [-1,1])for(const t of [-3.1,-1.05,1.05,3.1]){
    slab('#bd7d48',u+t,4,v+s*3.55,.7,30,.3)
    slab('#bd7d48',u+s*3.55,4,v+t,.3,30,.7)
  }
  bands(kit,lime,u,v,7.6,.6,34,44,49)
  slab(pale,u,44.6,v,7.5,4.4,7.5)
  clocks(kit,u,v,3.5,39.2,2.3)
  faces(kit,u,v,3.5,50.5,1.4,5,[-1.8,0,1.8],lime)
  bands(kit,lime,u,v,8,.7,59.4)
  for(const s of [-1,1]){
    b.face(brick,[u-3.6,60,v+s*3.7],[u+3.6,60,v+s*3.7],[u,63,v+s*3.7])
    b.face(brick,[u+s*3.7,60,v-3.6],[u+s*3.7,60,v+3.6],[u+s*3.7,63,v])
    for(const t of [-1,1])pinnacle(kit,rubble,u+s*3.3,60,v+t*3.3,1.1,2,2.6)
  }
  taper(kit,'#9a5139',u,60,v,3.5,0,12.5,8)
  crosslet(kit,u,72.2,v,3)
}

// A broken wall. Heights are spread evenly from one end to the other.
function ruin({b},color,foot,x0,z0,x1,z1,t,heights){
  const l=Math.hypot(x1-x0,z1-z0),a=(x1-x0)/l,c=(z1-z0)/l,n=heights.length-1
  const at=(i,y,w)=>[x0+a*l*i/n-c*w,y,z0+c*l*i/n+a*w]
  const d=t/2
  for(let i=0;i<n;i++){
    const p=heights[i],q=heights[i+1]
    for(const w of [-d,d])b.face(color,at(i,foot,w),at(i+1,foot,w),at(i+1,q,w),at(i,p,w))
    b.face('#b9a988',at(i,p,-d),at(i+1,q,-d),at(i+1,q,d),at(i,p,d))
  }
  for(const i of [0,n])b.face(color,at(i,foot,-d),at(i,foot,d),at(i,heights[i],d),at(i,heights[i],-d))
}

// The keep above the river and what was left of the castle around it.
function trezzoCastle(kit,foot){
  const {slab,b,tree}=kit,stone='#d6cab0',old='#bfa98a'
  slab('#a99a7a',0,foot,1.5,41,-foot-.2,33)
  slab('#7f8a4e',0,-.3,1.5,40.6,.4,32.6)
  const x=11,z=8.5
  taper(kit,stone,x,foot,z,9.7,8.9,7-foot,4)
  slab(stone,x,7,z,12.5,33,12)
  slab('#c4b698',x,40,z,12.1,.6,11.6)
  for(const s of [-1,1]){
    slab(stone,x+s*5.9,40,z,.7,1.1,12)
    slab(stone,x,40,z+s*5.65,12.5,1.1,.7)
    for(const t of [-1,1])slab(stone,x+s*5.5,41,z+t*5.2,1.5,1.4,1.6)
  }
  kit.panel(kit.shadow,x-1,33,z-6.15,1.1,1.6)
  kit.panel(kit.shadow,x+2,17,z-6.15,.8,1.6)
  kit.panel(kit.shadow,x-6.4,25,z,1,1.6,true)
  opening(kit,x-6.25,8,z,1.6,3.2,-1,true,null)
  opening(kit,x+1,7.4,z+6,1.8,3.4,1,false,null)
  ruin(kit,stone,foot,4.5,12,-8,14,1.8,[13,12,8.6,6,6.4,4])
  ruin(kit,stone,foot,-8,14,-18,12,1.6,[4,4.8,14.5,13,3,2.4])
  ruin(kit,old,foot,-18.5,12,-18.5,-6,2,[2.4,6.5,5,9,12.5,11,6])
  ruin(kit,stone,foot,-18.5,-6,-9,-6,2.6,[6,12.5,13.4,10.5,4,3])
  ruin(kit,old,foot,-20,-15.5,-6,-15.5,2.2,[1,1.4,3.6,2.2,3,7.5,7])
  ruin(kit,stone,foot,-6,-15.8,20,-15.5,1.6,[7,2,1.2,1.1,1.1,1])
  slab(old,-6,foot,-16.4,2.6,7-foot,2.4)
  opening(kit,-13.6,4,-6,2,4.4,-1,false,null)
  opening(kit,-13.6,4,-4.7,2,4.4,1,false,null)
  for(const [u,v,r] of [[1,-7,4.6],[-6,3,3.6],[16,-9,3.8]])tree(u,0,v,r,r>3.7)
  b.rod('#5c4a3a',.12,[x+4,42,z+4],[x+4,47,z+4])
}

// Cream front of the 1760s-1855 with Cagnola's round tower of 1824-29 standing free beside it.
function urgnano(kit,foot){
  const {slab,b,panel,shadow,hip}=kit,x=9.5,front=-29,grey='#cfc5ae',dark='#b5aa93'
  for(let i=0;i<5;i++)slab('#b9ae98',x,foot,front-1.3-i*.8,25-i*.6,2-i*.4-foot,1+i*.01)
  slab(grey,x,foot,front+2,26,14.5-foot,5)
  slab(grey,x,foot,front+1.5,21.5,22-foot,6)
  b.face(grey,[x-10.7,22,front-1.4],[x+10.7,22,front-1.4],[x,27.6,front-1.4])
  b.face(dark,[x-8.3,22.9,front-1.5],[x+8.3,22.9,front-1.5],[x,26.7,front-1.5])
  disc(kit,'#e9e2cf',x,24.4,front-1.55,1.4,-1)
  disc(kit,'#4f7f96',x,24.4,front-1.65,.9,-1)
  slab(lime,x,21.3,front+1.5,22.8,.9,7.1)
  slab(lime,x,13.8,front+2,27,.8,5.8)
  for(const s of [-1,1]){
    b.face(lime,[x+s*11.6,22,front-2],[x,28.1,front-2],[x,28.1,front+4.6],[x+s*11.6,22,front+4.6])
    for(const u of [4.6,9.7])strip(kit,lime,x+s*u,2,front-1.5,1.5,19.3,-1)
    slab(lime,x+s*12.2,2,front-.6,1.1,11.8,.4)
    opening(kit,x+s*7.2,14.6,front-1.5,1.7,4,-1,false,lime,'#8d8673')
    statue(kit,x+s*7.2,14.7,front-1.9,3)
    pane(kit,x+s*7.2,2,front-1.5,1.7,3.2,-1,false,lime,'#4f3f33')
    statue(kit,x+s*10.6,22.6,front-.8,3)
    statue(kit,x+s*12.2,14.6,front+.4,3)
    b.face(dark,[x+s*10.8,14.6,front+1],[x+s*12.8,14.6,front+1],[x+s*10.8,18,front+1])
  }
  statue(kit,x,28,front-.8,3.6)
  opening(kit,x,2,front-1.5,6.6,11,-1,false,lime,'#aaa08b',.7)
  slab(lime,x,8.4,front-2.1,7,.8,1.3)
  for(const s of [-1,1])tube(kit,grey,x+s*2.7,2,front-2.2,.45,6.4,8)
  statue(kit,x,9.3,front-2,3)
  panel('#5a3226',x,2,front-1.85,3,5)
  pane(kit,x,16,front-1.5,2.4,3.8,-1)

  // Broad nave, chapels, crossing and round choir.
  const wall='#dccdae'
  gable(kit,foot,x,3,20.5,58,21,5.4,wall)
  for(const s of [-1,1]){
    shed(kit,foot,x+s*13,x+s*10.2,front+4,26,11,13,wall)
    for(const z of [-18,-7,4,15,25])opening(kit,x+s*10.25,14.6,z,2.6,4,s,true)
    for(const z of [-22,-11,0,11,22])strip(kit,grey,x+s*10.25,13,z-2,1.2,8,s,true,.35)
  }
  tube(kit,wall,x,foot,26.2,8.5,17.5-foot,14)
  taper(kit,tile,x,17.5,26.2,9,0,3.2,14)
  slab(wall,x-15,foot,17,6,8-foot,14)
  hip(x-15,8,17,6,14,1.6,tile)

  // Five round tiers: plinth, two with niches, belfry, then caryatids under the dome.
  const u=-16.5,v=-25.5,stone='#c8beaa'
  slab(dark,u,foot,v,12.6,.8-foot,12.6)
  taper(kit,stone,u,.8,v,6.1,5.6,10.2,20)
  const tiers=[[11,4.75,11.5],[22.5,4.35,10.5],[33,3.95,9]]
  for(const [y,r,h] of tiers){
    tube(kit,dark,u,y,v,r+1.3,.7)
    taper(kit,stone,u,y+.7,v,r+.4,r+.05,1.6,16)
    taper(kit,stone,u,y+2.3,v,r,r,h-2.3,16)
    for(let i=0;i<8;i++){
      const a=PI*i/4,e=a+PI/8,belfry=y>30
      // Niches and columns turn with the drum.
      around(kit,belfry?shadow:'#8f8671',u,y+3,v,r+.12,a,belfry?2.2:1.4,h-(belfry?4.5:5.7))
      if(!belfry)statue(kit,u+sin(a)*(r+.1),y+3,v-cos(a)*(r+.1),2.8,'#ddd4bf')
      taper(kit,'#d6ccb6',u+sin(e)*(r-.05),y+2.3,v-cos(e)*(r-.05),.42,.36,h-2.5,4)
    }
  }
  tube(kit,dark,u,42,v,5,.7)
  tube(kit,stone,u,42.7,v,3.6,.8)
  tube(kit,'#5f594e',u,43.5,v,1.1,5.6,6)
  for(let i=0;i<8;i++){
    const a=PI*i/4,X=u+2.9*sin(a),Z=v+2.9*cos(a)
    taper(kit,'#d6ccb6',X,43.5,Z,.72,.5,4.6,4)
    taper(kit,'#d6ccb6',X,48,Z,.42,.6,1.1,4)
  }
  tube(kit,dark,u,49.1,v,3.8,.9)
  cupola(kit,lead,u,50,v,3.4,3.4,12)
  crosslet(kit,u,53.3,v)
}

// Machicolations as a row of dark arches under a projecting gallery.
function gallery({slab,b,shadow},color,x,z,w,d,y,h,out=.8){
  slab(color,x,y,z,w+2*out,h,d+2*out)
  slab(color,x,y-.8,z,w+.9,.8,d+.9)
  for(const side of [false,true])for(const s of [-1,1]){
    const l=side?d:w,n=Math.round(l/1.9)
    for(let i=0;i<n;i++){
      const c=l*((i+.5)/n-.5),e=s*((side?w:d)/2+out+.08)
      b.face(shadow,...[[-.6,0],[.6,0],[.6,1],[0,1.6],[-.6,1]].map(([u,v])=>
        side?[x+e,y-.6+v,z+c+u]:[x+c+u,y-.6+v,z+e]))
    }
  }
}
// The open top floor of a tower under its pyramid roof.
function loggia({slab,hip,panel,shadow},color,x,z,w,d,y,h,n=2){
  slab(color,x,y,z,w,h,d)
  for(const s of [-1,1])for(let i=0;i<n;i++){
    const u=(i+.5)/n-.5
    panel(shadow,x+w*.88*u,y+.15,z+s*(d/2+.08),w*.7/n,h-.35)
    panel(shadow,x+s*(w/2+.08),y+.15,z+d*.88*u,d*.7/n,h-.35,true)
  }
  hip(x,y+h,z,w+.6,d+.6,w*.22,tile)
}

// Gate tower to the north, garden terrace to the east, the house round its court to the west.
function rocca(kit,foot){
  const {slab,b,hip,arch,panel,tree,shadow}=kit,red='#c88c60',plaster='#e8dcb8'
  for(const [z,d] of [[-15.5,1.6],[19,1.6]]){
    slab(red,13.5,foot,z,23,8-foot,d)
    merlons(kit,red,2.6,z,24.6,z,8)
  }
  slab(red,24.5,foot,1.8,1.6,8-foot,36)
  merlons(kit,red,24.5,-10,24.5,18,8)
  slab('#76874a',13,foot,1.8,22,3.4-foot,33)
  // Battered foot of the curtain and the arches inside it.
  b.face('#a2624b',[2.5,foot,-17.6],[25.4,foot,-17.6],[25.4,3.6,-16.35],[2.5,3.6,-16.35])
  b.face('#a2624b',[26.6,foot,-15],[26.6,foot,20],[25.35,3.6,20],[25.35,3.6,-15])
  for(const z of [-3,2,7,12])opening(kit,23.7,3.4,z,3.2,3.6,-1,true,null)
  for(const x of [7,12,17])opening(kit,x,3.4,18.2,3.4,3.6,-1,false,null)
  for(const [x,z,r] of [[8,-6,4],[17,-7,3.6],[12,5,3.8]])tree(x,3.4,z,r)
  // Corner turrets. The south-east one fell in 1969.
  for(const z of [-13.5,17]){
    slab(red,22.5,foot,z,7,10.5-foot,7)
    gallery(kit,red,22.5,z,7,7,8.4,2.1,.5)
    loggia(kit,red,22.5,z,7.8,7.8,10.5,1.5)
  }

  // Three wings of plain rooms, open to the garden across the court.
  for(const [x,z,w,d] of [[-14,-11.1,27,10.2],[-14,14.7,27,10.2],[-23,1.8,9,15.6]]){
    slab(red,x,foot,z,w,8-foot,d)
    slab(plaster,x,8,z,w-.3,3,d-.3)
    hip(x,11,z,w,x<-20?d+10:d,2.7,tile)
  }
  slab('#b7ab92',-9.5,foot,1.8,18,3.4-foot,15.6)
  for(const z of [-5.9,9.5]){
    slab(plaster,-10,3.4,z,17,7.4,.3)
    for(const x of [-16,-12,-8,-4]){
      opening(kit,x,3.4,z,2.6,3.6,z<0?1:-1,false,null)
      panel('#6f8062',x,8,z+(z<0?.3:-.3),1.4,2)
    }
  }
  for(const x of [-24,-19,-14,-9])pane(kit,x,5.2,-16.2,1.3,2.2,-1)
  for(const x of [-24,-19,-14,-9])disc(kit,shadow,x,9.4,-16.1,.5,-1)
  for(let z=-12;z<=16;z+=5.6)for(const h of [2,8.4])pane(kit,-27.5,h,z,1.3,h>5?1.7:2.3,-1,true)
  for(let x=-24;x<=-4;x+=5)for(const h of [2,8.4])pane(kit,x,h,19.8,1.3,h>5?1.7:2.3,1)

  const u=-3.5,v=-17.5
  slab(red,u,foot,v,9,17-foot,9)
  slab('#d8c79f',u,foot,v,9.12,5-foot,9.12)
  gallery(kit,red,u,v,9,9,15.2,2.4)
  battlements(kit,red,u,v,10.5,10.5,17.6)
  slab(red,u,17,v,8,6.4,8)
  loggia(kit,red,u,v,8.4,8.4,23.4,1.7,4)
  arch(u,0,v-4.7,3.2,4.6,false,shadow)
  for(const x of [-1.6,1.6]){
    for(const h of [7,11.2])opening(kit,u+x,h,v-4.5,1.3,h>10?2:2.6,-1,false,'#b8764a')
    opening(kit,u+x,19,v-4,1.3,2.6,-1,false,'#b8764a')
    for(const s of [-1,1])opening(kit,u+s*4,19,v+x,1.3,2.6,s,true,'#b8764a')
    opening(kit,u+4.5,11.2,v+x,1.2,2,1,true,'#b8764a')
  }
  // Moat bridge and the outer gate.
  slab('#c0ab88',u,foot,-24,4,-foot+.2,5)
  for(const s of [-1,1])slab(red,u+s*3.6,foot,-26.4,3,6.2-foot,1.6)
  slab(red,u,4.6,-26.4,5,1.6,1.6)
  merlons(kit,red,u-5,-26.4,u+5,-26.4,6.2)

  slab(red,3,foot,21.6,9,17-foot,7.6)
  gallery(kit,red,3,21.6,9,7.6,14.6,2.4,.5)
  loggia(kit,red,3,21.6,9.6,8.2,17,2,3)
  opening(kit,3,9.6,25.4,1.2,2,1,false,'#b8764a')
  arch(3,0,25.5,3,4.4,false,shadow)
}

// Front of 1776-80 with a pediment, then three vaulted bays of the 1886-97 enlargement
// and the brick tower left from the fourteenth century church.
function cassano(kit,foot){
  const {slab,b,panel,shadow,hip}=kit,x=-1.5,front=-34,ochre='#d8b878',stone='#b3a68b',plain='#e6d8b8'
  slab(ochre,x,foot,front+2,24,21-foot,4)
  slab(stone,x,foot,front+2,24.3,2.2-foot,4.4)
  for(const [y,h,o] of [[11.2,1.2,1],[20.2,1.3,1.6]])slab(stone,x,y,front+2,24+o,h,4+o)
  for(const z of [front-.05,front+4.05])b.face(ochre,[x-12,21.4,z],[x+12,21.4,z],[x,26,z])
  b.face('#c7a468',[x-8,22.2,front-.2],[x+8,22.2,front-.2],[x,25.2,front-.2])
  for(const s of [-1,1]){
    b.face(stone,[x+s*13,21.4,front-.9],[x,26.5,front-.9],[x,26.5,front+4.6],[x+s*13,21.4,front+4.6])
    for(const y of [2.2,12.4]){
      for(const u of [5,10.9])slab(stone,x+s*u,y,front-.2,1.9,y>5?7.8:9,.6)
      opening(kit,x+s*7.9,y+2,front,1.6,3.6,-1,false,stone,'#6f6552')
      statue(kit,x+s*7.9,y+2,front-.3,2.8)
    }
    statue(kit,x+s*11.4,21.6,front+.6,2.6)
  }
  statue(kit,x,26.3,front+.6,3.6)
  opening(kit,x,13.6,front,2.9,5.4,-1,false,stone,'#3f5563',.7)
  panel(stone,x,0,front-.3,4.6,9.8)
  panel('#5a2f22',x,0,front-.45,2.8,6.2)
  // Curved pediment over the door.
  b.face('#c9bb9b',...Array.from({length:9},(_,i)=>[x-5.2*cos(PI*i/8),12+2.4*sin(PI*i/8),front-.65]))

  // Low chapels either side of tall blocks, each covering one of the domes.
  for(const [z,l,w,low,eaves,rise] of [[-19,20,26,12.5,18.5,5.2],[4,22,26,12.5,18,4]]){
    slab(plain,x,foot,z,w,low-foot,l)
    slab(plain,x,low,z,17,eaves-low,l-4)
    hip(x,eaves,z,17,l-4,rise,tile)
    for(const s of [-1,1]){
      const h=w/2+.5,k=l/2+.4,q=l/2-2
      b.face(tile,[x+s*h,low,z-k],[x+s*8.5,low+2.4,z-q],[x+s*8.5,low+2.4,z+q],[x+s*h,low,z+k])
      b.face(tile,[x-h,low,z+s*k],[x-8.5,low+2.4,z+s*q],[x+8.5,low+2.4,z+s*q],[x+h,low,z+s*k])
      slab(lime,x+s*(w/2+.1),low-.7,z,.5,.7,l+.3)
      // Wide lunettes, split by two mullions.
      b.face(lime,...Array.from({length:9},(_,i)=>[x+s*(w/2+.12),6.6+3.6*sin(PI*i/8),z+3.6*cos(PI*i/8)]))
      b.face(shadow,...Array.from({length:9},(_,i)=>[x+s*(w/2+.22),6.9+3*sin(PI*i/8),z+3.1*cos(PI*i/8)]))
      for(const u of [-1,1]){
        panel(lime,x+s*(w/2+.32),6.9,z+u,.28,2.7,true)
        disc(kit,shadow,x+s*8.5,16.6,z+u*4.5,.6,s,true)
      }
    }
  }
  slab(plain,x,foot,24.5,20,12.5-foot,19)
  hip(x,12.5,24.5,20,19,2.6,tile)
  taper(kit,plain,x,12,21,8,8,8,8)
  taper(kit,lime,x,19.4,21,8.5,8.5,.6,8)
  taper(kit,tile,x,20,21,8.9,1.4,4.6,8)
  taper(kit,plain,x,24,21,1.9,1.9,4.6,8)
  for(let i=0;i<8;i++)around(kit,shadow,x,24.8,21,1.86,PI*i/4,.8,3)
  taper(kit,lead,x,28.6,21,2.5,0,1.5,8)
  for(let i=0;i<8;i+=2)around(kit,shadow,x,14.6,21,7.55,PI*i/4,1.6,3.4)

  const u=x+13.2,v=-1.5
  slab(pale,u,foot,v,7,37-foot,7)
  for(const s of [-1,1])for(const k of [-3,3]){
    slab(brick,u+k,9,v+s*3.5,1,27.6,.4)
    slab(brick,u+s*3.5,9,v+k,.4,27.6,1)
  }
  bands(kit,brick,u,v,7.6,.6,18,27.4)
  bands(kit,lime,u,v,8,.7,36.6)
  faces(kit,u,v,3.5,29.6,2.7,5.6,[0],brick)
  faces(kit,u,v,3.5,21,.9,2.6)
  for(const s of [-1,1])for(const k of [-1,1])pinnacle(kit,lime,u+s*3.4,37.3,v+k*3.4,.8,1.2,1.4)
  taper(kit,'#b88456',u,37.3,v,3.1,.5,17,12)
  crosslet(kit,u,54.2,v,2.4)
}

// Four brick wings round a court, the square tower and the great hall on the river side.
function cassanoCastle(kit,foot){
  const {slab,b,hip,panel,shadow,tree}=kit,wall='#c4a387',old='#b99175',plaster='#d9c5a0'
  slab('#a99373',0,foot,0,60,-foot-.1,57)
  const wings=[[8.5,-22.5,45,11],[8.5,22.5,45,11],[25.5,0,11,34],[-8.5,0,11,34]]
  for(const [x,z,w,d] of wings){
    slab(z<0?wall:x>20?plaster:old,x,foot,z,w,14.2-foot,d)
    hip(x,14.2,z,w,w>d?d:d+11,2.6,tile)
  }
  // Pointed two-light windows of the state rooms, above plain ones.
  const bifora=(x,z,s,side)=>{
    const [p,q]=side?[s,0]:[0,s]
    pane(kit,x,8.9,z,2.9,3.9,s,side,null,'#d9c9ae')
    for(const u of [-.55,.55])opening(kit,x+(side?0:u)+p*.12,9.1,z+(side?u:0)+q*.12,.85,3,s,side,null)
  }
  for(let i=0;i<7;i++){
    const x=-10.5+i*6.3
    bifora(x,-28,-1,false)
    if(i!==4)pane(kit,x,4.8,-28,1.3,2.2,-1,false,old)
    if(i!==4)pane(kit,x,.8,-28,1.2,1.8,-1,false,old)
  }
  opening(kit,14.7,0,-28,2.8,4.6,-1,false,brick,'#4c382b')
  for(let i=0;i<8;i++){
    const z=-23+i*6.6
    if(i%2)opening(kit,31,8.9,z,1.4,3.6,1,true,null)
    else bifora(31,z,1,true)
    opening(kit,31,4.4,z,1.3,2.6,1,true,brick)
    if(i<3)for(const y of [1,5,9.6])pane(kit,-14,y,z,1.2,2,-1,true,null)
  }
  for(let i=0;i<6;i++)for(const y of [1.4,5.6,9.8])pane(kit,-10+i*7,y,28,1.2,2,1,false,null)
  slab('#b8a98a',8.5,-.1,0,23,.25,34)
  for(const s of [-1,1])for(const x of [0,5.7,11.4,17]){
    opening(kit,x,0,s*17,3.6,4.6,-s,false,brick)
    pane(kit,x,8.6,s*17,1.4,2.8,-s,false,null)
  }
  for(const [x,z] of [[0,-23],[14,-24],[26,-21],[25,8],[24,22],[6,23]])kit.chimney(x,14.6,z,3.8,old,1.2,1.2)

  const u=-18.5,v=2.5
  slab(wall,u,foot,v,9.6,26.5-foot,9.6)
  for(const s of [-1,1]){
    slab(old,u,22.4,v+s*4.8,10.2,.8,.6)
    slab(old,u+s*4.8,22.4,v,.6,.8,10.2)
    disc(kit,shadow,u,24.6,v+s*4.8,.6,s)
    disc(kit,shadow,u+s*4.8,24.6,v,.6,s,true)
    for(const y of [8,16])pane(kit,u+2*s,y,v-4.8,1.1,2,-1,false,null)
    pane(kit,u-4.8,9,v+2*s,1.1,2.2,-1,true,null)
  }
  panel(shadow,u-4.95,13,v,1.6,3.4,true)
  slab(old,u-5.4,12.6,v,1.2,.4,3)
  hip(u,26.5,v,9.6,9.6,2.2,tile)
  // The hall leans against the tower and drops towards the water.
  const z0=7.3,z1=20,x0=-23,x1=-14
  slab(wall,(x0+x1)/2,foot,(z0+z1)/2,x1-x0,13.4-foot,z1-z0)
  for(const x of [x0,x1])b.face(wall,[x,13.4,z0],[x,13.4,z1],[x,18.4,z0])
  b.face(tile,[x0-.5,18.7,z0],[x1+2,18.7,z0],[x1+2,13.4,z1+.6],[x0-.5,13.4,z1+.6])
  for(const z of [10,13.6,17.2])opening(kit,x0,7.6,z,2.2,4.8,-1,true,brick)
  opening(kit,x0,1.4,16,2.6,3.6,-1,true,brick)
  slab(old,-22,foot,-14,14,3.2-foot,17)
  slab('#76874a',-22,3.2,-14,13.4,.2,16.4)
  tree(-23,3.3,-17,4.2,true)
  tree(-19,3.3,-10,3.6)
}

// Romanesque basilica as restored by Cesare Nava, with his porch of 1905-06.
function rivolta(kit,foot){
  const {slab,b,shadow}=kit,x=-3.5,red='#ce9a69',stone='#cdc2a6',front=-23.5,wall=-14.6,back=14
  gable(kit,foot,x,(wall+back)/2,10,back-wall,11.6,3.6,red)
  for(const s of [-1,1]){
    shed(kit,foot,x+s*10,x+s*5,wall,back,6.8,9.2,red)
    // Buttresses run up over the aisles to the nave walls.
    for(const z of [-14.4,-7.4,-.4,6.6,13.7]){
      slab(stone,x+s*10.2,foot,z,1,7-foot,1.1)
      b.face(red,[x+s*10.4,6.6,z-.4],[x+s*5,8.8,z-.4],[x+s*5,10.8,z-.4],[x+s*10.4,7.8,z-.4])
      b.face(red,[x+s*10.4,6.6,z+.4],[x+s*5,8.8,z+.4],[x+s*5,10.8,z+.4],[x+s*10.4,7.8,z+.4])
      b.face(tile,[x+s*10.6,7.8,z-.6],[x+s*5,10.9,z-.6],[x+s*5,10.9,z+.6],[x+s*10.6,7.8,z+.6])
      slab(stone,x+s*5.1,9,z,.5,2.8,.9)
    }
    for(const z of [-11,-4,3,10]){
      if(s<0||z<9)opening(kit,x+s*10,2.6,z,.9,2.8,s,true,stone)
      opening(kit,x+s*5,9.9,z,.6,1.3,s,true,null)
      slab(stone,x+s*5.1,11.2,z,.3,.35,6)
      slab(stone,x+s*10.1,6.2,z,.3,.35,6)
    }
  }
  // Raised end gables with their coping.
  for(const z of [wall,back]){
    slab(red,x,foot,z,10.6,11.8-foot,.9)
    for(const d of [-.45,.45])b.face(red,[x-5.3,11.8,z+d],[x+5.3,11.8,z+d],[x,16.3,z+d])
    for(const s of [-1,1])b.face(tile,[x+s*5.7,11.8,z-.7],[x,16.6,z-.7],[x,16.6,z+.7],[x+s*5.7,11.8,z+.7])
  }
  crosslet(kit,x,16.4,wall,1.8)

  gable(kit,foot,x,(front+wall)/2,10.6,wall-front,9.4,3.4,red)
  for(const s of [-1,1]){
    shed(kit,foot,x+s*10,x+s*5.3,front,wall,6.6,8.6,red)
    opening(kit,x+s*7.6,0,front,3.4,6,-1,false,stone,shadow,.5)
    opening(kit,x+s*10,0,(front+wall)/2,5,5.8,s,true,stone,shadow,.5)
    slab(stone,x+s*5.2,foot,front,1.3,9.6-foot,1.4)
    slab(stone,x+s*9.9,foot,front+.2,1.4,6.8-foot,1.7)
    b.face(stone,[x+s*5.9,9.4,front-.5],[x,13.1,front-.5],[x,13.1,front+.4],[x+s*5.9,9.4,front+.4])
  }
  opening(kit,x,0,front,7.4,9.2,-1,false,stone,shadow,.6)
  disc(kit,shadow,x,10.9,front,.7,-1)

  // Three apses, the middle one with an arcaded gallery under the eaves.
  tube(kit,red,x,foot,back,5.4,10.6-foot,18)
  taper(kit,tile,x,10.5,back,6,0,2.4,18)
  for(let i=0;i<11;i++){
    const a=PI/2+PI*(i+.5)/11
    around(kit,shadow,x,7.3,back,5.45,a,1.05,2.5)
  }
  for(const a of [.62,1,1.38])around(kit,stone,x,2.3,back,5.42,PI*a,1.7,3.7),around(kit,shadow,x,2.6,back,5.5,PI*a,1,3)
  for(const a of [.52,.8,1.2,1.48])slab(stone,x+5.4*sin(PI*a),foot,back-5.4*cos(PI*a),.35,10.2-foot,.35)
  for(const s of [-1,1]){
    tube(kit,red,x+s*7.6,foot,back,2.3,6-foot,12)
    taper(kit,tile,x+s*7.6,5.9,back,2.7,0,1.3,12)
    around(kit,shadow,x+s*7.6,2.4,back,2.35,PI,.6,2.2)
  }

  const u=x+13.6,v=10
  taper(kit,'#c89666',u,foot,v,6.1,5.65,6-foot,4)
  slab('#c89666',u,6,v,8,33,8)
  slab('#c9ab90',u,17,v,8.05,5,8.05)
  clocks(kit,u,v,4,28.7,1.9)
  faces(kit,u,v,4,32,2.1,5.8,[-1.35,1.35],stone)
  for(const s of [-1,1])for(const y of [8,14,23])pane(kit,u,y,v+s*4,.6,1.7,s,false,null)
  gallery(kit,'#a86c4e',u,v,8,8,39.3,1.8,.5)
  battlements(kit,'#a86c4e',u,v,9,9,41.1,1.1,2.3)
  pyramid(kit,tile,u,41.1,v,7.6,1.3)
  b.rod('#4b4a44',.1,[u,42,v],[u,47,v])
}

// Palazzo Celesia: a tall range behind a forecourt with arcaded wings and end pavilions.
function celesia(kit,foot){
  const {slab,hip,b,panel}=kit,white='#eee6d2',sand='#c0a878',brown='#6e6252'
  slab('#b9a98c',0,foot,0,45,.12-foot,42)
  const window=(x,y,z,w,h,s,side)=>pane(kit,x,y,z,w,h,s,side,sand,brown)
  slab(white,0,foot,14.8,45,11.6-foot,12)
  hip(0,11.6,14.8,45,12,2.8,tile)
  slab(sand,0,10.9,14.8,45.4,.6,12.4)
  slab(sand,0,5.4,14.8,45.2,.35,12.2)
  for(let i=-3;i<=3;i++)for(const [y,h] of [[.4,3],[6.2,2.7],[9.6,.9]])window(i*3.6,y,8.8,1.3,h,-1)
  for(let i=-5;i<=5;i++)for(const [y,h] of [[1,2.2],[6.2,2.7],[9.6,.9]])window(i*4,y,20.8,1.3,h,1)
  for(const s of [-1,1]){
    slab(white,s*18,foot,-2.4,9,8.2-foot,22.6)
    hip(s*18,8.2,-2.4,9,24,2.3,tile)
    slab(white,s*17.6,foot,-15.4,9.8,11.4-foot,10.4)
    hip(s*17.6,11.4,-15.4,9.8,10.4,2.5,tile)
    slab(sand,s*17.6,10.7,-15.4,10.1,.6,10.7)
    slab(sand,s*17.6,5.4,-15.4,10,.35,10.6)
    for(const z of [-7.5,-3.7,.1]){
      opening(kit,s*13.5,0,z,3,4.6,-s,true,sand)
      window(s*13.5,5.9,z,1.2,1.7,-s,true)
      slab('#bdb5a4',s*13.3,0,z+1.9,.5,3.2,.5)
    }
    window(s*13.5,5.9,4.4,1.2,1.7,-s,true)
    window(s*13.5,.8,4.4,1.2,2.4,-s,true)
    for(const z of [-13,-5,3,12])for(const y of [1,5.9])window(s*22.5,y,z,1.2,1.8,s,true)
    for(const x of [-2.4,2.4])for(const [y,h] of [[1,2.4],[6.2,2.6]])window(s*17.6+x,y,-20.6,1.3,h,-1)
    for(const [x,z] of [[18,-1],[14,16]])kit.chimney(s*x,x>15?9.6:13,z,2.4,white,1,1)
    slab(sand,s*7.6,0,-19.6,1.1,3.4,1.1)
  }
  // Little bell on the ridge of the main range.
  slab(sand,0,13.6,9.6,1.6,.4,.8)
  for(const s of [-1,1])slab(sand,s*.6,12,9.6,.35,1.7,.7)
  b.box('#4d4a40',0,13,9.6,.5,.6,.5)
  panel('#8f866f',0,9.4,8.55,1.3,1.3)
}

// A closed volume over any convex or gently curved outline.
function prism({b},color,points,y0,y1){
  points.forEach(([x,z],i)=>{
    const [u,v]=points[(i+1)%points.length]
    b.face(color,[x,y0,z],[u,y0,v],[u,y1,v],[x,y1,z])
  })
  const [x,z]=points[0]
  for(let i=1;i<points.length-1;i++)
    b.face(color,[x,y1,z],[points[i][0],y1,points[i][1]],[points[i+1][0],y1,points[i+1][1]])
}

// Ruggeri's screen front of 1740 before the brick church, with the great tower behind its left side.
function treviglio(kit,foot){
  const {slab,b,panel}=kit,front=-27,back=20,wall='#d9bf9c',trim='#e6d6bb',red='#bd8255'
  // The fan starts at the middle of the back wall, so the hollow wings close properly.
  const outline=(w,mid,o=0)=>{
    const half=[[mid+o,front-o],[mid+o,front+1.6-o],[mid+1.6+o*.6,front+2.5-o],[w-2.4,front+2.9-o],[w+o,front+2.5-o],[w+o,front+5+o]]
    return [[0,front+5+o],...half.map(([x,z])=>[-x,z]).reverse(),...half]
  }
  prism(kit,wall,outline(12.6,6.2),foot,11.4)
  prism(kit,trim,outline(12.6,6.2,.25),foot,2)
  prism(kit,trim,outline(12.6,6.2,.7),11.2,12.2)
  const upper=(o=0)=>[[-6.6-o,front+5+o],[-6.6-o,front+.6-o],[6.6+o,front+.6-o],[6.6+o,front+5+o]]
  prism(kit,wall,upper(),12.2,19)
  prism(kit,trim,upper(.7),18.7,19.8)
  for(const s of [-1,1]){
    for(const [y,h] of [[2,9.2],[12.2,6.5]]){
      tube(kit,'#c9bfae',s*4.9,y,front-.5+(y>5?.6:0),.5,h,8)
      slab(trim,s*4.9,y+h-.8,front-.5+(y>5?.6:0),1.3,.8,1.3)
    }
    slab(trim,s*4.9,foot,front-.5,1.6,2-foot,1.6)
    slab(trim,s*4.9,11.2,front-.6,1.9,1.1,1.6)
    slab(trim,s*4.9,18.7,front-.1,1.9,1.1,1.6)
    slab(trim,s*4.9,19.8,front+.8,1.5,1,1.5)
    statue(kit,s*4.9,20.8,front+.8,3)
    slab(trim,s*9.6,12.2,front+3.2,1.4,.9,1.4)
    statue(kit,s*9.6,13.1,front+3.2,3)
    statue(kit,s*11.8,12.2,front+3.2,2)
    opening(kit,s*9.4,3.8,front+2.6,1.4,3.4,-1,false,lime,'#8f7c62')
    statue(kit,s*9.4,3.8,front+2.4,2.8)
    panel(trim,s*11.8,2,front+2.45,1,9.2)
  }
  // Curved gable in the middle.
  for(const z of [front-.1,front+1.4])
    b.face(wall,[-3.6,19.8,z],[3.6,19.8,z],[2.6,21.2,z],[1.7,22.6,z],[0,23.2,z],[-1.7,22.6,z],[-2.6,21.2,z])
  for(const s of [-1,1])for(const [u,v,w,h] of [[3.6,19.8,2.6,21.2],[2.6,21.2,1.7,22.6],[1.7,22.6,0,23.2]])
    b.face(trim,[s*u,v,front-.3],[s*w,h,front-.3],[s*w,h,front+1.6],[s*u,v,front+1.6])
  statue(kit,0,23.1,front+.6,2)
  opening(kit,0,0,front,2.8,5.4,-1,false,lime,'#63432f',.8)
  disc(kit,lime,0,8.6,front-.1,1.4,-1)
  opening(kit,0,13,front+.6,2.4,4.6,-1,false,lime,'#55626a',.6)
  for(let i=0;i<3;i++)slab('#b9ae98',0,foot,front-.4-i*.4,14+i*.8,.6-i*.2-foot,1)

  // Brick nave, aisles and choir.
  gable(kit,foot,0,(front+4+back)/2,13,back-front-4,14.4,4,red)
  for(const s of [-1,1]){
    shed(kit,foot,s*12.4,s*6.5,front+5,back-3,8.4,11,s<0?'#cdbd9f':red)
    for(let i=0;i<5;i++){
      const z=front+13+i*7.4
      opening(kit,s*6.5,11.6,z,1.1,2.2,s,true,null)
      if(i<4)opening(kit,s*12.4,3.6,z,1.3,3.2,s,true)
      slab(red,s*6.7,11,z+3.6,.8,3.4,1)
      if(i<4)slab(red,s*12.6,foot,z+3.6,.8,8.2-foot,1)
    }
    slab(red,s*3.2,14.4,back,.9,3.6,.7)
  }
  slab(red,0,17.4,back,1,2.4,.7)
  tube(kit,red,0,foot,back,5.2,11-foot,14)
  taper(kit,tile,0,11,back,5.7,0,2.6,14)
  for(const a of [.7,1.3])around(kit,kit.shadow,0,4.5,back,5.3,PI*a,1.3,4)

  const u=9.8,v=front+9.6
  slab(red,u,foot,v,8,49-foot,8)
  bands(kit,brick,u,v,8.3,.5,14.6,23.6,30,41)
  faces(kit,u,v,4,27,1.5,3.2,[0],brick)
  clocks(kit,u,v,4.05,35.1,2.7)
  faces(kit,u,v,4,38.4,.8,2.3,[-1.7,1.7],brick)
  faces(kit,u,v,4,42.2,1.15,3.6,[-2.1,-.7,.7,2.1])
  bands(kit,brick,u,v,8.6,1.1,46.6)
  bands(kit,brick,u,v,9.2,.7,48.4)
  for(const s of [-1,1]){
    slab(brick,u,49.1,v+s*4.3,9,1.1,.4)
    slab(brick,u+s*4.3,49.1,v,.4,1.1,9)
    for(const k of [-1,1])pinnacle(kit,lime,u+s*4.2,49.1,v+k*4.2,.7,1.8,1.2)
    pinnacle(kit,lime,u,49.1,v+s*4.2,.6,1.6,1)
    pinnacle(kit,lime,u+s*4.2,49.1,v,.6,1.6,1)
  }
  taper(kit,red,u,49.1,v,2.9,.75,12.4,14)
  tube(kit,brick,u,61.4,v,.95,.7,10)
  crosslet(kit,u,62,v,3)

  // The lesser tower at the choir end.
  const p=-9,q=back+1
  slab(red,p,foot,q,4.8,25-foot,4.8)
  bands(kit,brick,p,q,5.2,.5,11,18,24.8)
  faces(kit,p,q,2.4,19.6,.95,3.4,[-.65,.65],brick)
  taper(kit,tile,p,25.3,q,2.3,0,7,10)
}

// Old sanctuary front and bell tower, then Nava's octagon and transepts of 1899-1902.
function lacrime(kit,foot){
  const {slab,b,panel,hip,shadow}=kit,front=-31,cream='#e6cf9e',trim='#d3c4a4',plain='#cdb58e',red='#c58b5b'
  slab(cream,0,foot,front+1.6,14.6,17-foot,3.2)
  slab(trim,0,foot,front+1.6,14.9,1.2-foot,3.5)
  for(const [y,o] of [[8.6,1.1],[16.2,1.5]])slab(trim,0,y,front+1.6,14.6+o,1,3.2+o)
  for(const s of [-1,1]){
    for(const u of [2.7,6.3])for(const [y,h] of [[1.2,7.4],[9.6,6.6]])strip(kit,'#efdcb0',s*u,y,front,1.3,h,-1)
    pane(kit,s*4.5,0,front,1.2,3,-1,false,trim,'#4f382b')
    disc(kit,trim,s*4.5,5.8,front-.1,.9,-1)
    disc(kit,trim,s*4.5,12.8,front-.1,.8,-1)
    statue(kit,s*3,17.2,front+1,1.8)
    statue(kit,s*6.3,17.2,front+1,2)
  }
  slab(cream,0,17.2,front+1,2.4,1.8,1)
  statue(kit,0,19,front+1,1.7)
  pane(kit,0,0,front,2.2,5,-1,false,trim,'#4f382b')
  disc(kit,lime,0,7,front-.1,1.1,-1)
  opening(kit,0,10.4,front,2.1,4.4,-1,false,trim,'#5b5347')

  gable(kit,foot,0,-15,13.6,27,14.6,3.4,red)
  for(const s of [-1,1]){
    shed(kit,foot,s*10,s*6.6,-20,0,7,8.6,plain)
    for(const z of [-23,-15.5,-8])opening(kit,s*6.8,10,z,1.6,3,s,true,null)
  }
  const u=9.9,v=front+3.4
  slab('#d6cab0',u,foot,v,5.4,8.2-foot,5.4)
  slab(red,u,8.2,v,4.9,15.8,4.9)
  for(const s of [-1,1])for(const k of [-1,1])slab(trim,u+s*2.2,8.2,v+k*2.2,.8,15.8,.8)
  bands(kit,trim,u,v,5.7,.5,8,15.6)
  bands(kit,trim,u,v,6.1,.7,23.6)
  clocks(kit,u,v,2.55,20.6,1.3)
  slab('#d6cab0',u,24.3,v,4.5,5.7,4.5)
  faces(kit,u,v,2.25,25.2,1.9,3.8,[0],null)
  bands(kit,trim,u,v,5.8,.8,30)
  tube(kit,trim,u,30.8,v,1.6,.7,10)
  cupola(kit,lead,u,31.5,v,1.6,1.9,10)
  crosslet(kit,u,33.3,v,2.2)

  // Crossing block, short transepts and choir under the octagon.
  const z=9
  slab(plain,0,foot,z,24,15.4-foot,20)
  hip(0,15.4,z,24,20,2.4,tile)
  for(const s of [-1,1]){
    slab(plain,s*13.8,foot,z,5,12.6-foot,13)
    b.face(tile,[s*16.8,12.6,z-7],[s*16.8,12.6,z+7],[s*12,14.6,z+7],[s*12,14.6,z-7])
    for(const k of [-1,1])b.face(plain,[s*16.3,12.6,z+k*6.5],[s*12,12.6,z+k*6.5],[s*12,14.4,z+k*6.5])
    opening(kit,s*16.3,6,z,2.2,4.8,s,true,trim)
    for(const k of [-4.4,4.4])panel(trim,s*16.45,0,z+k,.9,12,true)
    slab(plain,s*10.4,foot,23,7,6.6-foot,9)
    hip(s*10.4,6.6,23,7,9,1.6,tile)
    pane(kit,s*13.9,1.6,23,1.5,3.2,s,true,trim)
    pane(kit,s*10.4,1.6,27.5,1.5,3.2,1,false,trim)
    opening(kit,s*7,8.4,21.5,1.8,4.6,s,true,null)
  }
  gable(kit,foot,0,21.8,14,7.6,14,3.4,plain)
  tube(kit,plain,0,foot,25.4,6.2,11.2-foot,16)
  taper(kit,tile,0,11.1,25.4,6.8,0,2.4,16)
  disc(kit,shadow,0,15.2,25.6,.5,1)
  for(const a of [.72,1.28])around(kit,shadow,0,2,25.4,6.2,PI*a,1.3,3.6)

  // Three arches on each face of the octagon, which is flat to the front.
  const R=10.8,flat=R*cos(PI/8)
  tube(kit,'#c08b66',0,15,z,R,11.6,8)
  taper(kit,trim,0,17.2,z,R+.35,R+.35,.6,8)
  for(let i=0;i<8;i++){
    const a=PI*i/4,s=sin(a),c=-cos(a)
    for(const w of [-2.55,0,2.55]){
      const x=s*(flat+.12)-c*w,k=z+c*(flat+.12)+s*w
      b.face('#6c5a49',...[[-.95,0],[.95,0],[.95,4.6],[.6,5.4],[0,5.7],[-.6,5.4],[-.95,4.6]]
        .map(([e,y])=>[x-c*e,18+y,k+s*e]))
    }
    const e=a+PI/8
    taper(kit,trim,R*sin(e),17.6,z-R*cos(e),.5,.5,8.6,4)
  }
  taper(kit,trim,0,25.8,z,R+.3,R+.9,.9,8)
  taper(kit,tile,0,26.7,z,R+1,2.2,4,8)
  tube(kit,'#c08b66',0,30,z,2.3,5.4,8)
  for(let i=0;i<8;i++)around(kit,shadow,0,31.2,z,2.2,PI*i/4,.9,3.4)
  taper(kit,trim,0,35.2,z,2.7,2.7,.5,8)
  cupola(kit,lead,0,35.6,z,2.4,2.4,10)
  crosslet(kit,0,38,z,3)
}

// Gabled Gothic brick front with its five spires, and the tall Renaissance tower on the right.
function caravaggio(kit,foot){
  const {slab,b,panel,shadow}=kit,x=5,front=-26,back=17,red='#c58c5b',dark='#af784b'
  slab(red,x,foot,front+1,27,14.4-foot,2)
  for(const z of [front,front+2]){
    b.face(red,[x-13.5,14.4,z],[x+13.5,14.4,z],[x+5.6,17.6,z],[x-5.6,17.6,z])
    b.face(red,[x-5.6,17.6,z],[x+5.6,17.6,z],[x+5.6,23,z],[x,26,z],[x-5.6,23,z])
  }
  for(const s of [-1,1]){
    b.face(red,[x+s*5.6,16,front],[x+s*5.6,16,front+2],[x+s*5.6,23,front+2],[x+s*5.6,23,front])
    b.face(lime,[x+s*13.7,14.5,front-.4],[x+s*5.6,17.8,front-.4],[x+s*5.6,17.8,front+2.3],[x+s*13.7,14.5,front+2.3])
    b.face(lime,[x+s*6,23,front-.4],[x,26.3,front-.4],[x,26.3,front+2.3],[x+s*6,23,front+2.3])
    // Corbel courses under the gables.
    b.face(dark,[x+s*13,12.6,front-.1],[x+s*5.8,15.4,front-.1],[x+s*5.8,17.2,front-.1],[x+s*13,14.2,front-.1])
    b.face(dark,[x+s*5.2,21.4,front-.1],[x,24,front-.1],[x,25.4,front-.1],[x+s*5.2,22.7,front-.1])
    tube(kit,red,x+s*5.6,foot,front-.1,.75,19-foot,10)
    slab(red,x+s*12.9,foot,front,1.7,15-foot,1)
    slab(red,x+s*5.6,19,front+.3,1.7,5,1.7)
    for(const [u,y,z] of [[12.9,15,front+.5],[5.6,24,front+.3]]){
      slab(red,x+s*u,y,z,1.5,2,1.5)
      slab(lime,x+s*u,y+2,z,1.8,.25,1.8)
      taper(kit,dark,x+s*u,y+2.2,z,.85,0,3.4)
    }
    for(const u of [7.5,10.4])b.face(dark,...[[-1.1,7],[1.1,7],[1.1,12.4],[0,13.3],[-1.1,12.4]].map(([k,y])=>[x+s*(u+k),y,front-.1]))
    disc(kit,lime,x+s*9,8.6,front-.12,1.1,-1)
    disc(kit,shadow,x+s*9,8.6,front-.22,.75,-1)
    pane(kit,x+s*9.4,.8,front,1.9,4.6,-1,false,lime,'#4f6b60')
    b.face(lime,[x+s*9.4-1.7,5.8,front-.3],[x+s*9.4+1.7,5.8,front-.3],[x+s*9.4,6.8,front-.3])
    opening(kit,x+s*2.8,19.6,front,1,2.4,-1,false,lime,dark,.3)
    statue(kit,x+s*2.8,19.6,front-.2,2)
  }
  slab(red,x,25.4,front+.5,1.7,3.4,1.7)
  opening(kit,x,26.3,front-.35,.7,1.6,-1,false,null)
  taper(kit,dark,x,28.8,front+.5,1,0,3.6)
  opening(kit,x,20,front,1,2.6,-1,false,lime,dark,.3)
  statue(kit,x,20,front-.2,2.2)
  // Wheel window with its spokes.
  rose(kit,x,12.6,front-.05,2.3,-1)
  for(let i=0;i<5;i++){
    const a=PI*i/5,z=front-.4
    const c=cos(a),d=sin(a)
    b.face(lime,...[[-2.2,.1],[2.2,.1],[2.2,-.1],[-2.2,-.1]].map(([k,w])=>[x+k*c-w*d,12.6+k*d+w*c,z]))
  }
  disc(kit,lime,x,12.6,front-.35,.5,-1)
  opening(kit,x,.8,front,3.6,7.4,-1,false,lime,'#c5b08d',1)
  panel('#4f6b60',x,.8,front-.35,3,5.4)
  for(let i=0;i<4;i++)slab('#b9ae98',x,foot,front-.6-i*.5,28,.8-i*.2-foot,1.2)

  gable(kit,foot,x,(front+2+back)/2,11.6,back-front-2,18.4,4,red)
  for(const s of [-1,1]){
    shed(kit,foot,x+s*13.4,x+s*5.8,front+2,back-6,11.4,14.8,red)
    for(let i=0;i<5;i++){
      const z=front+7+i*7
      if(s>0||i>1){
        opening(kit,x+s*13.4,4,z,1.3,4.4,s,true)
        slab(dark,x+s*13.6,foot,z+3.5,.9,11-foot,1)
      }
      disc(kit,shadow,x+s*5.8,16.4,z,.8,s,true)
    }
  }
  // Lower chapel at the end of the left aisle.
  slab(red,x+10.6,foot,back-1,8,13-foot,10)
  kit.hip(x+10.6,13,back-1,8,10,2.4,tile)
  tube(kit,red,x,foot,back+2,5.6,16-foot,12)
  taper(kit,tile,x,16,back+2,6.1,0,3,12)
  for(const a of [.6,.85,1.15,1.4])around(kit,shadow,x,6,back+2,5.6,PI*a,1.2,5)

  const u=-14.4,v=-16
  slab('#ce9b6b',u,foot,v,9.4,15-foot,9.4)
  slab(red,u,15,v,8.8,15,8.8)
  slab(red,u,30,v,8.5,13,8.5)
  slab(red,u,43,v,8.2,17.8,8.2)
  bands(kit,dark,u,v,9.9,.8,14.6,29.6)
  bands(kit,dark,u,v,9.4,.8,42.8)
  bands(kit,dark,u,v,8.7,.5,50)
  for(const [half,y,h] of [[4.7,1,13],[4.4,16.4,12.4],[4.25,31.4,10.8],[4.1,44,5.6],[4.1,51,9.2]])
    for(const s of [-1,1])for(const k of [-1,1]){
      strip(kit,dark,u+k*(half-.55),y,v+s*half,1.1,h,s)
      strip(kit,dark,u+s*half,y,v+k*(half-.55),1.1,h,s,true)
    }
  for(const [half,y] of [[4.4,20],[4.25,34]])faces(kit,u,v,half,y,1.3,4,[0],dark)
  faces(kit,u,v,4.1,52,2.3,6.8,[0],lime)
  bands(kit,'#c9b190',u,v,9.6,.9,60.6)
  for(const s of [-1,1]){
    slab(lime,u,61.5,v+s*4.5,9,1.1,.35)
    slab(lime,u+s*4.5,61.5,v,.35,1.1,9)
    for(const k of [-1,1])pinnacle(kit,lime,u+s*4.4,61.5,v+k*4.4,.7,1.5,1)
  }
  tube(kit,red,u,61.5,v,2.8,5.6,8)
  for(let i=0;i<8;i++)around(kit,shadow,u,62.6,v,2.7,PI*i/4,1,3.4)
  taper(kit,lime,u,67,v,3.2,3.2,.5,8)
  cupola(kit,'#a9b5b1',u,67.5,v,2.7,2.9,10)
  crosslet(kit,u,70.3,v,2.6)
}

// Tibaldi's sanctuary: low porticoes round a long nave, the crossing block and the great dome.
function sanctuary(kit,foot){
  const {slab,b,panel,shadow,hip}=kit,yellow='#e3c27a',trim='#efe3c4',shade='#d2ad66',dome='#8fb5a6'
  const porch=y=>[-1,1].forEach(s=>{
    b.face(tile,[s*16.9,12.6,-46.9],[s*16.9,12.6,46.9],[s*8.4,y,38.5],[s*8.4,y,-38.5])
    b.face(tile,[-16.9,12.6,s*46.9],[16.9,12.6,s*46.9],[8.4,y,s*38.5],[-8.4,y,s*38.5])
  })
  slab(yellow,0,foot,0,33,12.4-foot,93)
  slab('#b9ae98',0,foot,0,34,.5-foot,94)
  slab(trim,0,10.8,0,33.5,.4,93.5)
  slab(trim,0,11.9,0,34,.7,94)
  porch(14.2)
  // Three great arches at either end, narrow ones between, and blind bays along the sides.
  for(const s of [-1,1]){
    for(const x of [-11.6,0,11.6]){
      opening(kit,x,.5,s*46.5,5.2,8.9,s,false,trim,shadow,.6)
      if(x)for(const e of [-3.9,3.9])strip(kit,trim,x+e,.5,s*46.5,1.2,10.3,s)
    }
    for(const x of [-5.8,5.8]){
      pane(kit,x,.8,s*46.5,1.4,4.6,s,false,null)
      opening(kit,x,7.2,s*46.5,1.2,2,s,false,null)
    }
    for(const x of [-15.6,-6.6,6.6,15.6]){
      slab(yellow,x,12.6,s*45.2,1.6,2.2,1.6)
      pyramid(kit,tile,x,14.8,s*45.2,2.2,.8)
    }
    for(let i=0;i<11;i++){
      const z=-42.5+i*8.5,end=i<2||i>8
      if(end)opening(kit,s*16.5,.5,z,5.2,8.9,s,true,trim,shadow,.5)
      else{
        b.face(shadow,...Array.from({length:8},(_,k)=>[s*16.65,7.4+2.3*sin(PI*k/7),z+2.4*cos(PI*k/7)]))
        panel(shade,s*16.6,1,z,4.6,5.4,true)
      }
      if(i<10)strip(kit,trim,s*16.5,.5,z+4.25,1.3,10.3,s,true)
    }
  }
  panel('#5a3d2c',0,.5,-46.85,2.6,5)

  const front=39
  gable(kit,12.6,0,0,16.6,2*front,20.6,4.6,yellow)
  for(const s of [-1,1]){
    slab(trim,s*8.4,19.9,0,.7,.8,2*front+.4)
    slab(trim,0,20,s*front,17.4,.8,.7)
    for(const k of [-1,1])b.face(trim,[k*9.1,20.6,s*(front+.5)],[0,25.7,s*(front+.5)],[0,24.7,s*(front+.5)],[k*7.4,20.6,s*(front+.5)])
    for(const x of [-7.4,-3.2,3.2,7.4])strip(kit,trim,x,12.6,s*front,1.1,7.4,s)
    pane(kit,0,14.2,s*front,3,5,s,false,trim,'#46545c')
    for(const x of [-5.3,5.3])panel(shade,x,14,s*(front+.12),2,4.4)
    for(const z of [-34,-27,-20,17,24,31]){
      opening(kit,s*8.3,14.6,z,2,4,s,true,trim,shade)
      panel(shadow,s*8.65,14.8,z,1.1,1.8,true)
      strip(kit,trim,s*8.3,13,z+3.5,.8,7,s,true)
    }
  }
  // Crossing block, a little north of the middle.
  const z=-3
  slab(yellow,0,12.4,z,25,11.4,23)
  slab(trim,0,22.9,z,26,.9,16)
  hip(0,23.8,z,26,24,2,tile)
  for(const s of [-1,1]){
    for(const e of [-7.4,0,7.4]){
      opening(kit,s*12.5,15,z+e,2.3,5,s,true,trim,shade)
      panel(shadow,s*12.85,15.2,z+e,1.4,2.2,true)
    }
    for(const e of [-11,-3.7,3.7,11])strip(kit,trim,s*12.5,14.4,z+e,.9,8.5,s,true)
    for(const x of [-10.4,10.4])opening(kit,x,15,z+s*11.5,1.8,4.6,s,false,trim)
  }
  const r=9
  tube(kit,yellow,0,24,z,r,10.6,16)
  taper(kit,trim,0,24,z,r+.5,r+.5,1.6,16)
  taper(kit,trim,0,33.4,z,r+.1,r+.9,1.3,16)
  tube(kit,trim,0,34.7,z,r+.7,.9,16)
  for(let i=0;i<8;i++){
    const a=PI*i/4
    around(kit,trim,0,26.2,z,r+.1,a,3.5,6.8)
    around(kit,i%2?shade:'#46545c',0,26.6,z,r+.25,a,2.6,6)
    around(kit,shade,0,27.4,z,r+.1,a+PI/8,1.1,3.2)
    for(const e of [-.25,.25])taper(kit,trim,(r-.05)*sin(a+e),25.6,z-(r-.05)*cos(a+e),.42,.42,7.8,4)
  }
  cupola(kit,dome,0,35.6,z,8.1,9.4,16)
  tube(kit,trim,0,44.6,z,2.7,1.4,8)
  tube(kit,trim,0,46,z,1.9,5,8)
  for(let i=0;i<8;i++){
    around(kit,shadow,0,46.6,z,1.95,PI*i/4,.8,3.4)
    const a=PI*(i+.5)/4
    taper(kit,trim,2.1*sin(a),46,z+2.1*cos(a),.4,.4,5,4)
  }
  tube(kit,trim,0,51,z,2.8,.6,8)
  cupola(kit,dome,0,51.6,z,2.1,2,8)
  b.rod(kit.gold,.12,[0,53.6,z],[0,57,z])
  b.box(kit.gold,0,54,z,.8,.8,.8)
  b.box(kit.gold,0,56,z,1.4,.2,.2)

  // Unfinished bell tower beside the nave.
  slab('#bd8255',11.6,12.4,-20,7,12,7)
  for(const s of [-1,1])for(const k of [-1,1])slab('#bd8255',11.6+s*2.9,24.4,-20+k*2.9,1.2,4.4,1.2)
  slab(shadow,11.6,24.4,-20,3,4.4,3)
  hip(11.6,28.8,-20,7.6,7.6,1.2,tile)
}

export default objectDetails(plans,{
  "Trezzo sull'Adda":{church:trezzo,other:trezzoCastle},
  "Cassano d'Adda":{church:cassano,other:cassanoCastle},
  "Rivolta d'Adda":{church:rivolta,other:celesia},
  Treviglio:{church:treviglio,other:lacrime},
  Caravaggio:{church:caravaggio,other:sanctuary},
  Urgnano:{church:urgnano,other:rocca}
})
