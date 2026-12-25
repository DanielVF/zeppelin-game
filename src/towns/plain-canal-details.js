import plans from './plain-canal.js'
import {objectDetails} from './compact.js'

const {PI,cos,sin,sqrt,abs}=Math

// Openings and flat trim at positions u along a front (plane is z) or, with
// side set, along a flank (plane is x). out points away from the wall.
function openings({panel,arch,shadow},us,y,plane,w,h,{out=-1,side=false,round=false,frame,c=shadow,edge=.35}={}){
  const pane=(color,u,y,off,w,h)=>{
    const [x,z]=side?[plane+out*off,u]:[u,plane+out*off]
    if(round)arch(x,y,z,w,h,side,color)
    else panel(color,x,y,z,w,h,side)
  }
  for(const u of us){
    if(frame)pane(frame,u,y-edge*.5,.1,w+2*edge,h+edge*1.5)
    pane(c,u,y,frame?.2:.1,w,h)
  }
}

// The same opening on all four faces of a tower, and on both flanks of a nave.
function around(kit,x,z,w,y,ow,oh,options={}){
  for(const out of [-1,1]){
    openings(kit,[x],y,z+out*w/2,ow,oh,{...options,out})
    openings(kit,[z],y,x+out*w/2,ow,oh,{...options,out,side:true})
  }
}
function flanks(kit,zs,y,half,w,h,options={},x=0){
  for(const out of [-1,1])openings(kit,zs,y,x+out*half,w,h,{...options,out,side:true})
}

// Domes, drums, apses, spires and statues from [radius, height, colour] rings.
function turned({b},c,x,z,rings,n=16,turn=0){
  const at=([r,y],i)=>[x+r*cos(turn+2*PI*i/n),y,z+r*sin(turn+2*PI*i/n)]
  for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
    const [p,q]=[rings[k-1],rings[k]],color=q[2]??c
    if(!q[0])b.face(color,at(p,i),at(p,i+1),at(q,i))
    else if(!p[0])b.face(color,at(p,i),at(q,i+1),at(q,i))
    else b.face(color,at(p,i),at(p,i+1),at(q,i+1),at(q,i))
  }
}
const vault=(r,y,h,top=0,n=5)=>Array.from({length:n+1},(_,i)=>{
  const t=i/n*Math.acos(top/r)
  return [i===n?top:r*cos(t),y+h*sin(t)/sin(Math.acos(top/r))]
})
const statue=(kit,x,y,z,h=2.4,c='#e6dcc6')=>
  turned(kit,c,x,z,[[.55,y],[.5,y+h*.55],[.6,y+h*.75],[.2,y+h*.84],[.25,y+h*.95],[0,y+h]],6)
const vane=({slab},x,y,z,h=2.4,c='#4a4a46')=>{
  slab(c,x,y,z,.2,h,.2)
  slab(c,x,y+h*.62,z,h*.42,.2,.2)
}
function clock({b},x,y,z,r,out=-1,side=false){
  const ring=(c,r,off)=>b.face(c,...Array.from({length:12},(_,i)=>{
    const u=r*cos(PI*i/6),v=y+r*sin(PI*i/6)
    return side?[x+out*off,v,z+u]:[x+u,v,z+out*off]
  }))
  ring('#5a5650',r,.12)
  ring('#f5f0e2',r*.88,.2)
}

// A gabled volume. The ridge runs along z, or along x with across set.
function gabled({b,slab},wall,tile,x,foot,z,w,d,eaves,rise,{across=false,over=.5}={}){
  slab(wall,x,foot,z,w,eaves-foot,d)
  const at=(u,y,v)=>across?[x+v,y,z+u]:[x+u,y,z+v]
  const [half,long]=across?[d/2,w/2]:[w/2,d/2]
  for(const s of [-1,1]){
    b.face(wall,at(-half,eaves,s*long),at(half,eaves,s*long),at(0,eaves+rise,s*long))
    const y=eaves-rise*over/half+.08,edge=s*(half+over),end=long+over*.6
    b.face(tile,at(edge,y,-end),at(0,eaves+rise+.08,-end),at(0,eaves+rise+.08,end),at(edge,y,end))
  }
}
// An aisle or chapel range whose roof falls outwards to side s.
function lean({b,slab},wall,tile,x,foot,z,w,d,eaves,rise,s){
  slab(wall,x,foot,z,w,eaves-foot,d)
  const low=x+s*w/2,high=x-s*w/2
  for(const e of [-1,1])b.face(wall,[low,eaves,z+e*d/2],[high,eaves,z+e*d/2],[high,eaves+rise,z+e*d/2])
  const e=d/2+.3,drop=.4*rise/w
  b.face(tile,[low+s*.4,eaves-drop+.08,z-e],[high,eaves+rise+.08,z-e],[high,eaves+rise+.08,z+e],[low+s*.4,eaves-drop+.08,z+e])
}
// Sloping cornice from [x, y] to [x, y].
function rake({b},c,[x,y],[u,v],z,t=.7,d=.8){
  const n=z-d/2,f=z+d/2
  b.face(c,[x,y,n],[u,v,n],[u,v+t,n],[x,y+t,n])
  b.face(c,[x,y+t,n],[u,v+t,n],[u,v+t,f],[x,y+t,f])
  b.face(c,[x,y,n],[u,v,n],[u,v,f],[x,y,f])
}
// Moulded edges of a pediment. The wall or roof behind fills it.
function gableTrim(kit,c,x,y,z,w,h,t=.7,d=.8){
  kit.slab(c,x,y-t,z,w+.6,t,d)
  for(const s of [-1,1])rake(kit,c,[x+s*(w/2+.3),y-.1],[x,y+h],z,t,d)
}
function pilasters({slab},c,xs,y,z,w,h,d=.5){
  for(const x of xs){
    slab(c,x,y,z,w,h,d)
    slab(c,x,y+h-w*.7,z,w*1.25,w*.7,d*1.4)
  }
}
// Open arches between columns from one point to another. Pointed arches are equilateral.
function arcade({b,slab},wall,post,[x0,z0],[x1,z1],bays,spring,top,{gap=.5,foot=0,pointed=false,thick=.5}={}){
  const l=Math.hypot(x1-x0,z1-z0),ux=(x1-x0)/l,uz=(z1-z0)/l,bay=l/bays,r=(bay-gap)/2
  const at=(s,y)=>[x0+ux*s,y,z0+uz*s],along=abs(ux)>abs(uz)
  for(let i=0;i<=bays;i++){
    const [x,,z]=at(i*bay,0)
    slab(post,x,foot,z,along?gap:thick,spring-foot,along?thick:gap)
    b.face(wall,at(i*bay-gap/2,spring),at(i*bay+gap/2,spring),at(i*bay+gap/2,top),at(i*bay-gap/2,top))
  }
  for(let i=0;i<bays;i++){
    const m=(i+.5)*bay,arc=Array.from({length:7},(_,k)=>{
      const u=-cos(PI*k/6)
      return [m+u*r,spring+r*(pointed?sqrt(4-(1+abs(u))**2):sqrt(1-u*u))]
    })
    for(let k=1;k<7;k++)b.face(wall,at(...arc[k-1]),at(...arc[k]),at(arc[k][0],top),at(arc[k-1][0],top))
  }
}

// Rho. The dome stands over the crossing, the bell tower in the south corner of the transept.
function addolorata(kit,foot){
  const {slab}=kit,cream='#efdba6',white='#f5eedb',tile='#9b5b45',copper='#5f9486'
  gabled(kit,cream,tile,0,foot,-20,19,32,22,5)
  gabled(kit,cream,tile,0,foot,-37.6,23,4.4,24.3,6)
  gabled(kit,cream,tile,0,foot,8,48,22,22,5.5,{across:true})
  gabled(kit,cream,tile,0,foot,25,20,13,22,5)
  for(const s of [-1,1]){
    lean(kit,cream,tile,s*14.75,foot,-20,10.5,32,14.5,4.5,s)
    lean(kit,cream,tile,s*14.5,foot,25,9,12,14.5,4,s)
    slab(white,s*14.9,13,-20,10.8,1.4,32.4)
    slab(white,s*23.9,20.4,8,.6,1.5,22.4)
    for(const z of [-2,18])slab(white,s*23.9,0,z,.7,20.4,1.6)
  }
  turned(kit,cream,0,31,[[9.4,foot],[9.4,18.6],[9.9,18.6,white],[9.9,19.6,white],[0,23,tile]],14)
  for(const z of [-32,-24,-16,-8])flanks(kit,[z],7.5,20,3.4,3.6,{round:true,frame:white})
  flanks(kit,[-30,-20,-10],19.2,9.5,2.6,2.2)
  flanks(kit,[8],10,24,5,8,{round:true,frame:white})

  // Pollack's front: a giant order in the middle and a smaller one on the wings.
  slab(white,0,0,-40,23.4,2,1)
  pilasters(kit,white,[-9.3,-6.5,6.5,9.3],2,-40,2.1,19)
  slab(white,0,21,-39.9,23.2,1.6,.9)
  gableTrim(kit,white,0,24.6,-39.9,23.4,6,.9,1.4)
  openings(kit,[0],14.7,-39.8,8.4,4.4,{round:true,frame:white,edge:.8})
  slab(white,0,13.2,-40,11,1.3,.7)
  openings(kit,[0],0,-39.8,4,8,{frame:white,edge:.7,c:'#5d3a28'})
  slab(white,0,8.8,-40.1,6.4,.6,1)
  clock(kit,0,27.2,-39.8,1.5)
  for(const s of [-1,1]){
    slab(white,s*16,0,-36.3,8.6,2,.8)
    pilasters(kit,white,[s*12.6,s*17.4,s*19.3],2,-36.2,1.3,10.4)
    slab(white,s*15.9,12.4,-36.2,8.8,2,.9)
    rake(kit,white,[s*20.4,14.3],[s*11.6,18],-36.2,.8,1)
    openings(kit,[s*15],3,-36,2.6,5.4,{round:true,c:'#cdb27c'})
    statue(kit,s*15,3.2,-36.3,3.6)
  }

  slab(cream,0,22,8,19.5,7.4,19.5)
  slab(white,0,29.2,8,20.2,.8,20.2)
  turned(kit,cream,0,8,[[9.2,29.8],[9.2,37],[10,37,white],[10,38.2,white],[9,38.2,white],[9,41.4],[9.5,41.4,white],[9.5,42.2,white],
    ...vault(9,42.2,7.2,2.2).map(r=>[...r,copper])],16)
  for(let i=0;i<8;i++){
    const a=PI/8+i*PI/4,u=cos(a),v=sin(a),x=9.25*u,z=8+9.25*v
    kit.b.face(kit.shadow,[x-1.1*v,31.4,z+1.1*u],[x+1.1*v,31.4,z-1.1*u],[x+1.1*v,35.4,z-1.1*u],[x-1.1*v,35.4,z+1.1*u])
  }
  turned(kit,white,0,8,[[2,49.2],[2,53],[2.5,53],[2.5,53.5],...vault(2.1,53.5,2,.25,3).map(r=>[...r,copper]),[0,56.4,copper]],8)
  openings(kit,[0],49.8,5.95,.9,2.6)
  vane(kit,0,56,8,2.6,kit.gold)

  const x=-23.2,z=5
  slab(cream,x,foot,z,9,36-foot,9)
  for(const y of [14.4,22.6,35.6])slab(white,x,y,z,9.9,1,9.9)
  slab(cream,x,36.6,z,8.4,14.4,8.4)
  slab(white,x,39.2,z,8.9,.8,8.9)
  for(const u of [-1,1])for(const v of [-1,1]){
    slab(white,x+u*3.7,40,z+v*3.7,1.5,11,1.5)
    turned(kit,white,x+u*4,z+v*4,[[.5,52.2],[.6,53],[0,54.4]],5)
  }
  around(kit,x,z,8.4,40.2,3.6,8.8,{round:true,frame:white})
  around(kit,x,z,9,27,2.6,5,{round:true,frame:white})
  slab(white,x,51,z,10,1.2,10)
  turned(kit,copper,x,z,[[4.6,52.2],[4.4,53.6],[3.4,54.6],[2.6,56.6],[2.7,57],[1.5,58],[1,60],[.5,61],[0,61.8]],8,PI/8)
  vane(kit,x,61.4,z,3,kit.gold)
}

function sanVittore(kit,foot){
  const {slab,hip,drum}=kit,wall='#f0e6d0',trim='#ddd2bb',tile='#96573f',axis=2.4
  slab(wall,axis,foot,1,24,27-foot,44)
  hip(axis,27,2,23,41,4.5,tile)
  slab(trim,axis,25.6,1,25.2,1.4,45.2)
  slab(trim,axis,27,-19.8,24,2.6,3)
  slab('#8c8578',axis,29.6,-19.8,3,1.6,1.6)
  vane(kit,axis,31,-19.8,3,kit.gold)
  for(const s of [-1,1]){
    lean(kit,wall,tile,axis+s*14,foot,-1,4.4,38,17,3,s)
    slab(trim,axis+s*14,16,-1,5,1,38.6)
  }
  flanks(kit,[-14,-5,4,13],9,16.2,2.8,4.4,{round:true,frame:trim},axis)
  flanks(kit,[-12,0,12],21.4,12,3.6,2.6,{round:true},axis)
  turned(kit,wall,axis,23,[[9,foot],[9,19],[9.5,19,trim],[9.5,20,trim],[0,23,tile]],12)
  slab(trim,axis,18.6,-21.1,24.6,1,.7)
  openings(kit,[axis],20,-21,8,4.2,{round:true,frame:trim,edge:.6})
  openings(kit,[axis+14.2],8,-20,2,2,{round:true,frame:trim})

  // Portico of four Ionic columns with statues of the saint and two angels.
  for(let i=0;i<5;i++)slab('#c9c1b0',axis,foot,-26.2+i*.35,24-i*.7,.35+i*.35-foot,10.6-i*.7)
  for(const x of [-9.2,-3.3,3.3,9.2]){
    drum(axis+x,1.7,-29,1.05,14.6,trim,10)
    slab(trim,axis+x,16,-29,2.8,.7,2.2)
    slab(trim,axis+x,1.7,-21.3,1.8,14.8,.7)
  }
  slab(wall,axis,16.7,-25.6,22,2.8,9)
  gabled(kit,wall,tile,axis,19.4,-25.6,22,9,19.6,4.6)
  gableTrim(kit,trim,axis,20,-30.1,22.4,4.4,.7,1)
  slab('#7d5a45',axis,8,-21.15,17,8,.2)
  openings(kit,[axis],1.7,-21.2,4,8.4,{frame:trim,c:'#4a3526'})
  openings(kit,[axis-6.4,axis+6.4],1.7,-21.2,1.8,4.4,{frame:trim,c:'#3f6a4c'})
  statue(kit,axis,24.6,-28.6,4.4)
  for(const s of [-1,1])statue(kit,axis+s*9,21.4,-28.6,3.6)

  const x=-14.4,z=-15
  slab('#cfc6b4',x,foot,z,8.4,18.6-foot,8.4)
  for(let y=1.6;y<18;y+=2.4)slab('#b9b09d',x,y,z,8.6,.3,8.6)
  slab(trim,x,18.4,z,9,.9,9)
  slab(wall,x,19.3,z,7.4,21,7.4)
  around(kit,x,z,7.4,25,.9,2.4)
  slab(wall,x,40.3,z,7.8,5.6,7.8)
  slab(trim,x,39.9,z,8.4,.7,8.4)
  for(const out of [-1,1]){
    clock(kit,x,43,z+out*3.9,1.5,out)
    clock(kit,x+out*3.9,43,z,1.5,out,true)
  }
  slab(trim,x,45.8,z,8.8,.8,8.8)
  slab(wall,x,46.6,z,7,7.2,7)
  for(const u of [-1,1])for(const v of [-1,1])slab(trim,x+u*3.3,46.6,z+v*3.3,1.2,7.2,1.2)
  around(kit,x,z,7,47,3,6,{round:true,frame:trim})
  slab(trim,x,53.8,z,8.6,1,8.6)
  turned(kit,'#79ad9d',x,z,[[5.4,54.8],[4.2,56.6],[1,57.6],[.8,58.4],[0,58.9]],4,PI/4)
  vane(kit,x,58.6,z,3,kit.gold)
}

// Four ranges round a court, with one continuous ridge.
function ring({b},wall,tile,foot,w,l,depth,eaves,rise,over=.6){
  const rect=(m,y)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[u*(w/2+m),y,v*(l/2+m)])
  const band=(c,p,q)=>p.forEach((_,i)=>b.face(c,p[i],p[(i+1)%4],q[(i+1)%4],q[i]))
  band(wall,rect(0,foot),rect(0,eaves))
  band(wall,rect(-depth,foot),rect(-depth,eaves))
  const ridge=rect(-depth/2,eaves+rise)
  band(tile,rect(over,eaves-.2),ridge)
  band(tile,rect(-depth-over,eaves-.2),ridge)
}

// Cusago. A low front between small wings, with the tower behind its north side.
function santiFermo(kit,foot){
  const {slab}=kit,wall='#ecc061',trim='#bfae91',tile='#8e4f3c'
  gabled(kit,wall,tile,0,foot,-3,10.8,22,10.6,2.4)
  gabled(kit,wall,tile,0,foot,10,8,5,8.6,2)
  turned(kit,wall,0,11,[[3.6,foot],[3.6,7.6],[4,7.6,trim],[0,9.4,tile]],10)
  for(const s of [-1,1])lean(kit,wall,tile,s*6.3,foot,-2.8,2,20.6,5.4,1.5,s)
  slab('#c9bfae',0,foot,-14.2,13,.5-foot,1.2)
  for(const y of [5.9,10])slab(trim,0,y,-14.05,11.1,.6,.7)
  gableTrim(kit,trim,0,10.7,-14,11,2.4,.45,.9)
  for(const y of [.5,6.5])pilasters(kit,trim,[-4.9,-2.1,2.1,4.9],y,-14.05,.9,y>1?3.5:5.4,.3)
  openings(kit,[0],.5,-14,1.7,2.9,{frame:trim,c:'#4b3226'})
  openings(kit,[-3.5,3.5],.5,-14,.9,2.1,{frame:trim,c:'#4b3226'})
  openings(kit,[0],3.9,-14,3,1.6,{c:'#cdbda2'})
  openings(kit,[0],7,-14,2,2.2,{frame:trim,c:wall})
  for(const x of [-3.5,3.5])for(const y of [3.2,7.1]){
    openings(kit,[x],y,-14,1.1,2,{round:true,frame:trim,c:'#8d7a55',edge:.2})
    statue(kit,x,y,-14.2,1.7)
  }
  openings(kit,[-6.3,6.3],3.9,-13.1,.7,.7,{round:true})
  flanks(kit,[-9,-3,3],7.4,5.4,1.6,1.8,{round:true})

  const x=4.2,z=9.6
  slab(wall,x,foot,z,3.8,24-foot,3.8)
  for(const u of [-1,1])for(const v of [-1,1])slab(trim,x+u*1.7,foot,z+v*1.7,.7,24-foot,.7)
  for(const y of [13.6,18.8,23.6])slab(trim,x,y,z,4.6,.5,4.6)
  for(const out of [-1,1]){
    clock(kit,x,16.6,z+out*2,1.1,out)
    clock(kit,x+out*2,16.6,z,1.1,out,true)
  }
  around(kit,x,z,3.8,19.4,2,3.8,{round:true,frame:trim})
  turned(kit,tile,x,z,[[3.4,24],[0,25.6]],4,PI/4)
  vane(kit,x,25.4,z,2.2)
}

function castelloCusago(kit,foot){
  const {slab,chimney,b}=kit,wall='#d3c5a6',pale='#e6dabc',tile='#94543e',brick='#bc7f57',wood='#4d3a2e'
  ring(kit,wall,tile,foot,65,80,10.6,10.4,2.8,1)
  // Walled-up arches of the Sforza loggia at the north-east corner.
  for(let i=0;i<4;i++)openings(kit,[-31.2+i*2.5],6,-40,2.1,3.7,{round:true,c:pale})
  for(let i=0;i<8;i++)openings(kit,[-38.7+i*2.5],6,-32.5,2.1,3.7,{round:true,c:pale,side:true})
  for(let i=0;i<5;i++)slab('#a89d88',-32.4+i*2.5,6,-40.1,.35,2.6,.35)
  for(let i=1;i<9;i++)slab('#a89d88',-32.6,6,-40+i*2.5,.35,2.6,.35)
  openings(kit,[-27,-21,-14.5,-8.5,9,16,23,29],2.3,-40,1.3,2,{round:true,c:wood})
  openings(kit,[-19,-13.5,-8,8,13,20],6.1,-40,1.3,2.3,{frame:brick,edge:.2,c:wood})
  openings(kit,[27.5],6,-40,1.8,3,{round:true,frame:brick,c:wood})
  for(const x of [-12,26])b.face('#bd9478',[x-3,.1,-40.07],[x+3.4,.1,-40.07],[x+2.4,2.4,-40.07],[x-2.2,1.9,-40.07])
  for(const s of [-1,1]){
    const zs=[-34,-26,-15,-7,1,9,17,25,33]
    openings(kit,zs,2.2,s*32.5,1.3,1.9,{out:s,side:true,round:true,c:wood})
    openings(kit,s<0?zs.slice(2):zs,6,s*32.5,1.5,2.7,{out:s,side:true,round:true,frame:brick,c:wood})
    openings(kit,[-24,-15,-6,3,12,21],.3,s*21.9,4.6,5,{out:-s,side:true,round:true,c:'#6a5a48'})
    openings(kit,[-24,-15,-6,3,12,21],6.4,s*21.9,1.5,2.6,{out:-s,side:true,round:true,frame:brick,c:wood})
    openings(kit,[-14,-7,0,7,14],.3,s*29.4,4.6,5,{out:-s,round:true,c:'#6a5a48'})
  }
  for(const [y,h] of [[2.2,1.6],[6,2.3]])openings(kit,[-24,-16,-8,0,8,16,24],y,40,1.4,h,{out:1,c:wood})

  const z=-35.2
  slab(wall,0,foot,z,9.8,20.6-foot,10)
  around(kit,0,z,10,17.8,.8,1.7,{round:true})
  for(const x of [-3.3,-1.1,1.1,3.3])openings(kit,[x],17.8,-40.2,.8,1.7,{round:true})
  openings(kit,[0],.1,-40.2,3.2,4.7,{round:true,frame:brick,c:'#3b2b22'})
  openings(kit,[-2.6,2.6],6.4,-40.2,1,2,{c:wood})
  openings(kit,[0],12,-40.2,1.5,2.7,{round:true,frame:brick,c:wood})
  openings(kit,[0],9.6,-40.2,2.4,1.9,{c:pale})
  turned(kit,tile,0,z,[[8.2,20.5],[8.2,20.8],[2.6,22.2]],4,PI/4)
  slab(wall,0,20.6,z,4.4,4.6,4.4)
  slab(brick,0,24.4,z,4.7,.4,4.7)
  slab(brick,0,25.2,z,4.7,.3,4.7)
  slab('#9c8d78',0,25.4,z,2.7,2.3,2.7)
  for(const u of [-1,1])for(const v of [-1,1])slab(wall,u*1.1,27.7,z+v*1.1,.55,3,.55)
  slab(brick,0,30.6,z,3.2,.5,3.2)
  turned(kit,tile,0,z,[[2.2,31.1],[0,31.7]],4,PI/4)
  vane(kit,0,31.6,z,1.6)
  for(const [x,h] of [[-25,3],[-15,2.6],[12,2.8],[17,4.6],[22,3]])chimney(x,12,-34.4,h,'#b39a80',.9,.9)
}

// Gaggiano. Two storeys of white pilasters on yellow walls, facing the canal.
function santInvenzio(kit,foot){
  const {slab}=kit,yellow='#ecc967',white='#f6f0df',tile='#a05e47',axis=2.8
  gabled(kit,yellow,tile,axis,foot,-13.4,14,11,14.6,3.4)
  turned(kit,yellow,axis,-.5,[[9.6,foot],[9.6,15.8],[10.2,15.8,white],[10.2,16.5,white],[10.5,16.5,white],[0,20.2,tile]],8,PI/8)
  vane(kit,axis,20,-.5,2.2)
  gabled(kit,yellow,tile,axis,foot,11,12,8,13.6,2.6)
  turned(kit,yellow,axis,14,[[6,foot],[6,13],[6.4,13,white],[6.4,13.6,white],[0,16.2,tile]],10,PI/10)
  for(const s of [-1,1]){
    lean(kit,white,tile,axis+s*8.3,foot,-12,2.6,14,7.6,1.4,s)
    lean(kit,yellow,tile,axis+s*8,foot,11,4,9,7,2.4,s)
    openings(kit,[-8,2],7.6,axis+s*8.5,2,2.6,{out:s,side:true,round:true,frame:white})
    openings(kit,[11],8.6,axis+s*6,1.8,2.8,{out:s,side:true,round:true,frame:white})
  }
  // Low sacristy range towards the old towpath.
  lean(kit,white,tile,axis+9.9,foot,2,2.4,16,5,1.4,1)

  const z=-19
  slab(white,axis,foot,z,14.4,1.4-foot,.8)
  slab(yellow,axis,8.4,z,19.8,.9,.9)
  slab(white,axis,8.9,z-.1,20.2,.5,1.2)
  slab(yellow,axis,14.4,z,14.6,.8,1)
  slab(white,axis,8.9+6.2,z-.1,15.2,.5,1.3)
  const xs=[-6.3,-2.9,2.9,6.3].map(x=>axis+x)
  pilasters(kit,white,xs,1.4,z,1.1,7,.7)
  pilasters(kit,white,xs,9.4,z,1,5,.7)
  gableTrim(kit,yellow,axis,15.6,z,14.6,3.6,.6,1.3)
  openings(kit,[axis],15.6,z,7,2,{round:true,frame:white,c:yellow,edge:.4})
  openings(kit,[axis],.2,z,2.6,5.6,{frame:yellow,c:'#6b4a38',edge:.5})
  openings(kit,[axis-4.6,axis+4.6],.2,z,1.5,3,{frame:yellow,c:'#6b4a38'})
  openings(kit,[axis],9.9,z,2.6,3.4,{frame:yellow,c:'#4d5a63',edge:.5})
  for(const x of [-4.6,4.6])for(const y of [5,10]){
    openings(kit,[axis+x],y,z,1.4,2.8,{round:true,frame:yellow,c:'#a99a78'})
    statue(kit,axis+x,y,z-.35,2.1)
  }
  for(const s of [-1,1]){
    // Scrolls between the storeys.
    kit.b.face(yellow,[axis+s*7,9.4,z+.2],[axis+s*9.8,9.4,z+.2],[axis+s*9.2,10.6,z+.2],[axis+s*7.8,11.6,z+.2],[axis+s*7,13.4,z+.2])
    for(const [x,y] of [[6.9,15.8],[3.6,17.6],[9.3,9.4]])
      turned(kit,'#a99c80',axis+s*x,z,[[.6,y],[.35,y+1],[.6,y+1.5],[0,y+2.4]],5)
  }
  slab('#a99c80',axis,19,z,1.5,1.3,1.2)
  vane(kit,axis,20.2,z,2.8)

  const x=-10.6,t=-14.6
  slab(white,x,foot,t,5.4,14.6-foot,5.4)
  slab(yellow,x,14.4,t,6,.6,6)
  slab(white,x,15,t,5,8.4,5)
  for(const u of [-1,1])for(const v of [-1,1]){
    slab(yellow,x+u*2.2,foot,t+v*2.2,1.2,14.5-foot,1.2)
    slab(yellow,x+u*2.05,15,t+v*2.05,1.1,8.4,1.1)
  }
  for(const out of [-1,1]){
    clock(kit,x,20.8,t+out*2.6,1.5,out)
    clock(kit,x+out*2.6,20.8,t,1.5,out,true)
  }
  slab(white,x,23.2,t,6.4,.8,6.4)
  turned(kit,yellow,x,t,[[2.75,24],[2.75,30.2],[3.3,30.2,white],[3.3,31,white],...vault(2.7,31,2.6,.35,4).map(r=>[...r,'#66757a']),[.35,34.6,'#66757a'],[0,35]],8,PI/8)
  around(kit,x,t,5.1,24.9,1.7,4.2,{round:true,frame:white})
  vane(kit,x,34.8,t,2.4)
}

function veniniUboldi(kit,foot){
  const {slab,hip,chimney,arch,b}=kit,wall='#e4cfc0',grey='#a9b0aa',tile='#8f5a47',shutter='#547083'
  slab(wall,0,foot,-12,33,14.4-foot,15)
  hip(0,14.6,-12,34,16,3.2,tile)
  for(const s of [-1,1]){
    gabled(kit,wall,tile,s*12,foot,7,9,24,11.6,2.4,{over:.8})
    openings(kit,[-1,4,9,14],1,s*7.5,1.3,2.4,{out:-s,side:true,c:shutter})
    openings(kit,[-1,4,9,14],6,s*7.5,1.3,2.2,{out:-s,side:true,c:shutter})
    openings(kit,[-17,-12.5,-8,-1,4,9,14],1,s*16.5,1.3,2.6,{out:s,side:true,c:shutter})
    openings(kit,[-17,-12.5,-8,-1,4,9,14],6,s*16.5,1.3,2.4,{out:s,side:true,c:shutter})
    openings(kit,[-17,-12.5,-8],10.6,s*16.5,1.3,2.4,{out:s,side:true,c:shutter})
  }
  const xs=[-14.4,-10.8,-7.2,-3.6,0,3.6,7.2,10.8,14.4]
  for(const [y,h] of [[1.3,2.9],[6.1,2.8],[10.6,2.5]]){
    openings(kit,y<2?xs.filter(x=>x):xs,y,-19.5,1.4,h,{frame:grey,c:shutter})
    openings(kit,xs.filter(x=>abs(x)>4),y,-4.5,1.3,h,{out:1,c:shutter})
    openings(kit,[-3.6,0,3.6],y,-4.5,1.3,h,{out:1,c:shutter})
  }
  openings(kit,[0],.1,-19.5,3,4.6,{round:true,frame:grey,c:'#463b36'})
  slab(grey,0,5.6,-20,3.2,.3,1)
  slab('#3d4547',0,5.9,-20.4,3.2,.9,.12)
  slab(grey,0,foot,-19.6,33.2,.7-foot,.3)
  for(const x of [-13.5,-6.5,2,9.5])chimney(x,15.6,-10,3,'#b59682',.9,1.2)
  // Bell gable of the private oratory of 1760.
  for(const u of [-1,1])slab(wall,14+u*1,12,8,.7,5.6,1.2)
  slab(grey,14,17.6,8,3.4,.5,1.8)
  slab(grey,14,18.1,8,1.6,.6,1.2)
  vane(kit,14,18.6,8,1.6)
  arch(14,14.4,8,1.2,2.6,false,'#5d5348')
  b.face('#d9c4a4',[-7.5,.12,-4.4],[7.5,.12,-4.4],[7.5,.12,19],[-7.5,.12,19])
}

// Abbiategrasso. A cloistered court leads to the tall arch added to the brick front.
function santaMariaNuova(kit,foot){
  const {slab,b}=kit,brick='#ca8455',white='#ece3d0',marble='#e3dac8',tile='#9a553f',red='#bd6c47',dark='#4b3a30'
  gabled(kit,brick,tile,0,foot,15,22,33,12.6,6.4,{over:.8})
  gabled(kit,brick,tile,0,foot,34,13,6,11.4,4)
  turned(kit,brick,0,36,[[5.6,foot],[5.6,10.6],[6,10.6,white],[6,11.2,white],[0,14.4,tile]],8,PI/8)
  flanks(kit,[4,11,18,25],7,11,1.8,3.6,{round:true,frame:white})
  lean(kit,white,tile,14,foot,16,6,18,6.4,2,1)
  for(const s of [-1,1]){
    rake(kit,white,[s*11,11.7],[0,18],-1.6,.35,.3)
    openings(kit,[s*8.3],7.6,-1.5,2.8,2.8,{frame:white,c:s<0?dark:'#d9cdb6'})
    turned(kit,brick,s*10.4,-1,[[.55,12.4],[.55,15],[.8,15],[0,16.4]],6)
  }

  // Court: an outer wall and lean-to roofs over the arcades.
  const near=-41.4,far=-9.6
  for(const s of [-1,1]){
    slab(white,s*17.2,foot,-21.5,.5,7.4-foot,40)
    arcade(kit,white,'#b8ab96',[s*12.4,-36.6],[s*12.4,far],7,3.5,5.9,{foot})
    arcade(kit,white,'#b8ab96',[s*5.8,far],[s*12.4,far],2,3.4,5.9,{foot})
    b.face(tile,[s*11.8,5.8,-36],[s*17.7,7.8,near],[s*17.7,7.8,-1.5],[s*11.8,5.8,-10.2])
    b.face(tile,[s*5.6,5.8,-10.2],[s*11.8,5.8,-10.2],[s*17.7,7.8,-1.5],[s*5.6,7.8,-1.5])
    rake(kit,red,[s*12.4,5.4],[s*5.8,5.4],far-.1,.4,.2)
    slab(red,s*12.3,5.4,-23,.2,.4,27)
  }
  arcade(kit,white,'#b8ab96',[-12.4,-36.6],[12.4,-36.6],7,3.5,5.9,{foot})
  b.face(tile,[-11.8,5.8,-36],[11.8,5.8,-36],[17.7,7.8,near],[-17.7,7.8,near])
  slab(white,0,foot,near+.2,34.9,7.4-foot,.5)
  openings(kit,[0],.1,near,3.8,5.2,{round:true,frame:red,c:dark})
  slab(red,0,6.6,near,34.9,.5,.4)
  openings(kit,[-13,-8,8,13],2.2,near,1.2,2,{frame:'#d3c7b0',c:dark})

  // The tall porch, about sixteen metres to the eaves.
  for(const s of [-1,1]){
    slab(marble,s*4.9,foot,-5.6,1.4,6.2-foot,8.2)
    slab(brick,s*4.9,6.2,-5.6,1.3,9.5,8)
    for(const y of [5.9,10.7])slab(marble,s*4.9,y,-9.6,2,.6,1.9)
    for(const u of [4.3,5.5])for(const [y,h] of [[0,5.9],[6.5,4.2]])
      turned(kit,'#c9bda8',s*u,-10.1,[[.38,y],[.33,y+h-.5],[.55,y+h]],6)
  }
  arcade(kit,marble,marble,[-4.85,-9.7],[4.85,-9.7],1,11.3,15.7,{gap:1.5,foot,thick:.6})
  for(let k=0;k<6;k++){
    const [p,q]=[k,k+1].map(i=>[-4.1*cos(PI*i/6),11.3+4.1*sin(PI*i/6)])
    b.face(k%2?'#c79f82':'#b98a70',[...p,-9.6],[...q,-9.6],[...q,-1.6],[...p,-1.6])
  }
  const ridge=18.9
  b.face(white,[-5.6,15.7,-9.7],[5.6,15.7,-9.7],[0,ridge,-9.7])
  for(const s of [-1,1])b.face('#6d4334',[s*6.9,15.1,-11],[0,ridge+.15,-11],[0,ridge+.15,-1.4],[s*6.9,15.1,-1.4])
  for(const s of [-1,1])rake(kit,dark,[s*6.9,14.8],[0,ridge-.2],-11,.35,.3)
  vane(kit,0,ridge,-10.4,2)
  openings(kit,[0],0,-1.5,2.9,5.6,{frame:marble,c:'#4a3427',edge:.5})
  slab(marble,0,6.2,-1.7,8.2,.6,.4)
  slab(marble,0,10.6,-1.7,8.2,.5,.4)
  openings(kit,[-2.9,2.9],6.9,-1.5,2.3,3.6,{c:red})
  openings(kit,[0],7,-1.5,1.9,3,{frame:marble,c:'#b69a7c'})
  openings(kit,[0],11.4,-1.5,2.5,2.9,{frame:marble,c:'#52646b'})

  const x=-3.6,z=27
  slab(brick,x,foot,z,5.8,33-foot,5.8)
  for(const y of [20.6,24.6,29,32.4])slab('#8f4a37',x,y,z,6.5,.6,6.5)
  for(const out of [-1,1]){
    openings(kit,[x],25.2,z+out*2.9,4,3.8,{out,c:'#ddd2bd'})
    openings(kit,[z],25.2,x+out*2.9,4,3.8,{out,side:true,c:'#ddd2bd'})
    clock(kit,x,27.1,z+out*3.1,1.7,out)
    clock(kit,x+out*3.1,27.1,z,1.7,out,true)
  }
  around(kit,x,z,5.8,29.6,2,2.7,{round:true,frame:'#8f4a37'})
  turned(kit,'#8a5a45',x,z,[[2,33],[.35,40.5],[.35,41.6,white],[.6,42,kit.gold],[0,42.7,kit.gold]],10)
  vane(kit,x,42.6,z,1.8)
}

// The south side was pulled down in 1658. Only its arcade stands.
function castelloAbbiategrasso(kit,foot){
  const {slab,hip,chimney}=kit,brick='#bd7d55',pale='#e2d6bf',tile='#8d513d',glass='#3f3a38'
  gabled(kit,brick,tile,5,foot,-18,31,11,13.4,2.8,{across:true,over:.9})
  gabled(kit,brick,tile,15,foot,3,11,31,10.6,2.6,{over:.9})
  gabled(kit,brick,tile,-3,foot,21,35,11,14,3,{across:true,over:.9})
  slab(brick,16.4,foot,22,9.6,12.4-foot,9.6)
  hip(16.4,12.6,22,10.2,10.2,2.6,tile)

  // West front with the gate.
  openings(kit,[6],.1,-23.5,2.9,5,{round:true,frame:pale,c:'#33261f'})
  openings(kit,[-7,17],1.6,-23.5,1.4,2.2,{frame:pale,edge:.15,c:glass})
  openings(kit,[12],.6,-23.5,1.6,3.6,{round:true,frame:pale,edge:.8,c:glass})
  openings(kit,[-7,17],5.6,-23.5,1.3,1.4,{frame:pale,edge:.15,c:glass})
  openings(kit,[-7,1.5,10.5,17],8.8,-23.5,1.4,2.6,{frame:pale,edge:.15,c:glass})
  openings(kit,[-5.2,3.3,12.3,18.5],8.8,-23.5,1.3,2.9,{round:true,c:pale})
  openings(kit,[6],8.6,-23.5,1.5,2.9,{c:glass})
  for(const s of [-1,1])slab('#af7e5b',6+s*2.6,foot,-26.6,.6,1.1-foot,6.2)
  slab('#b79f88',6,foot,-26.6,4.8,.12-foot,6.2)
  // North and east fronts keep their pointed double windows.
  for(const z of [-10,-4,2,8,13]){
    openings(kit,[z],2,20.5,1.5,2.6,{out:1,side:true,round:true,frame:pale,edge:.25,c:glass})
    openings(kit,[z],6.4,20.5,1.7,3,{out:1,side:true,round:true,frame:pale,c:glass})
  }
  openings(kit,[-16,-9,-2,5],1.6,26.5,1.5,2.4,{out:1,frame:pale,edge:.2,c:glass})
  openings(kit,[-14,-7,1,8],6,26.5,2,3.6,{out:1,round:true,frame:pale,edge:.5,c:glass})
  openings(kit,[-16,-10,-4,2,8],11,26.5,1.2,1.9,{out:1,frame:pale,edge:.15,c:glass})
  for(const y of [4.6,8.8]){
    openings(kit,[17],y,26.8,1.3,2,{out:1,frame:pale,edge:.2,c:glass})
    openings(kit,[22],y,21.2,1.3,2,{out:1,side:true,frame:pale,edge:.2,c:glass})
  }
  // Court fronts, open below on pointed arches.
  arcade(kit,'#ce9267','#ce9267',[-10.5,-12.3],[9.4,-12.3],5,2.2,5.8,{gap:1,foot,pointed:true})
  openings(kit,[-8.5,-4.5,-.5,3.5,7.5],8.4,-12.5,1.4,2.3,{out:1,frame:pale,edge:.15,c:glass})
  openings(kit,[-9,-4,1,6,11],.2,9.5,3,4.4,{out:-1,side:true,round:true,c:'#5b4a3f'})
  openings(kit,[-9,-4,1,6,11],6.6,9.5,1.3,2.2,{out:-1,side:true,c:glass})
  openings(kit,[-17,-12,-7,-2,3],.2,15.5,3.2,4.6,{round:true,c:'#5b4a3f'})
  openings(kit,[-17,-12,-7,-2,3],7.6,15.5,1.3,2.3,{frame:pale,edge:.15,c:glass})
  for(const x of [-20.2,-19.2])arcade(kit,brick,brick,[x,-22],[x,15.5],6,2.6,8.2,{gap:1.1,foot,pointed:true,thick:.4})
  slab('#9c5a44',-19.7,8.2,-3.2,1.5,.3,37.6)
  arcade(kit,brick,brick,[-19.7,-22.4],[-10.6,-22.4],1,3,9.4,{gap:1.4,foot,pointed:true,thick:1.2})
  slab('#9c5a44',-15.2,9.4,-22.4,9.6,.3,1.5)
  for(const [x,y,z] of [[-2,14.4,-18],[13,14.4,-18],[-12,15,20],[4,15,22],[15,11.6,-4]])chimney(x,y,z,2.8,'#9c5a44',1,1)
}

// Corsico. Aluisetti's church of 1848-52, before the twentieth century entrance blocks.
function santiPietroPaolo(kit,foot){
  const {slab}=kit,wall='#eec964',grey='#bdb4a0',band='#e8a878',white='#f4ecd8',tile='#9a5844'
  gabled(kit,wall,tile,0,foot,-6,11,23,17.4,3,{over:.7})
  slab(white,0,16.2,-6,11.3,.5,23.2)
  gableTrim(kit,grey,0,17.6,-17.6,11.4,2.9,.45,.8)
  openings(kit,[0],12.6,-17.5,6,3.2,{round:true,frame:grey,edge:.6,c:'#4c5558'})
  gabled(kit,wall,tile,0,foot,10,11,10,15.6,2.6)
  turned(kit,wall,0,14.4,[[5.4,foot],[5.4,14.8],[5.8,14.8,grey],[0,17,tile]],12)
  for(const s of [-1,1]){
    // Rounded transept ends.
    slab(wall,s*7.4,foot,-3,4,14-foot,10.4)
    turned(kit,wall,s*9.4,-3,[[5.2,foot],[5.2,8.6],[5.25,8.6,white],[5.25,10,white],[5.2,10],[5.2,13.4],[5.7,13.4,grey],[5.7,14.1,grey],[0,16,tile]],14)
    slab(tile,s*7,13.9,-3,3.4,.5,10.6)
    for(const z of [-3])openings(kit,[z],10.4,s*14.6,2.4,1.6,{out:s,side:true,round:true})
    lean(kit,wall,tile,s*7.8,foot,-11.6,4.6,7.6,9.2,2,s)
    slab(band,s*7.9,8,-11.6,4.9,.9,7.9)
    pilasters(kit,grey,[s*9.6],0,-15.5,.9,8,.4)
    openings(kit,[s*7.6],.6,-15.4,1.7,3.6,{frame:grey,c:'#3b312b'})
    openings(kit,[s*7.6],5.4,-15.4,2.2,1.4,{round:true,frame:grey})
    openings(kit,[2,8],9,s*5.5,1.8,3,{out:s,side:true,round:true})
  }
  for(let i=0;i<3;i++)slab('#c9c0ae',0,foot,-19+i*.4,15-i*.8,.2+i*.2-foot,4-i*.4)
  gabled(kit,wall,tile,0,foot,-18.4,11.6,2.4,10.2,2.3,{over:.6})
  slab(band,0,8.9,-19.5,11.8,1.1,.5)
  pilasters(kit,grey,[-5.1,-3,3,5.1],.6,-19.7,1.1,8.2,.5)
  gableTrim(kit,grey,0,10.3,-19.7,12,2.2,.35,.8)
  openings(kit,[0],.6,-19.6,2.9,6.3,{frame:grey,edge:.5,c:'#3b312b'})

  const x=-5.2,z=13.6
  slab(wall,x,foot,z,5.2,28-foot,5.2)
  slab(grey,x,27.8,z,5.9,.6,5.9)
  slab(wall,x,28.4,z,5,11.4,5)
  for(const u of [-1,1])for(const v of [-1,1])slab(grey,x+u*2.2,28.4,z+v*2.2,.9,11,.9)
  for(const out of [-1,1]){
    clock(kit,x,30.9,z+out*2.5,1.5,out)
    clock(kit,x+out*2.5,30.9,z,1.5,out,true)
  }
  slab(grey,x,33,z,5.8,.5,5.8)
  around(kit,x,z,5,34,2,4.4,{round:true,frame:grey})
  slab(grey,x,39.4,z,6.2,.7,6.2)
  turned(kit,'#4f595c',x,z,[[2.6,40.1],[2.5,41.4],[2,43],[1,44.2],[.3,44.8],[0,45.4]],8,PI/8)
  vane(kit,x,45.2,z,2)
}

// The gate range along the canal, the yard and the tenant's house with its loggia.
function guardiaDiSopra(kit,foot){
  const {slab,chimney,b}=kit,wall='#dcd0b8',stone='#c8bca4',dull='#c4b598',tile='#9a5a45',wood='#54402f'
  for(const s of [-1,1]){
    gabled(kit,wall,tile,s*15.8,foot,-20.6,24.4,8.6,6.2,2.4,{across:true,over:.8})
    for(let i=0;i<4;i++){
      const x=s*(7.8+i*5.6)
      openings(kit,[x],.4,-24.9,3.5,5,{round:true,frame:stone,c:dull,edge:.3})
      openings(kit,[x],1.5,-25.05,1,1.8,{c:wood})
      openings(kit,[x],4,-25.05,1.5,.9,{round:true,c:wood})
      openings(kit,[x+s*2.8],4.2,-24.9,.9,.9,{round:true,c:dull})
    }
    openings(kit,[-22,-16,-10],1,s*24,2.8,3.6,{out:-s,side:true,round:true,c:wood})
    openings(kit,[s*8,s*13,s*18,s*23],.4,-16.3,3,4.2,{out:1,round:true,c:'#6a5946'})
  }
  gabled(kit,wall,tile,0,foot,-20.6,7.6,9.6,6.6,2.3,{over:.7})
  gableTrim(kit,stone,0,6.7,-25.5,7.8,2.2,.35,.7)
  openings(kit,[0],0,-25.4,4.3,5.9,{round:true,frame:stone,c:wall,edge:1.4})
  openings(kit,[0],0,-25.65,4.2,3.5,{c:'#3a2d24'})
  slab(wood,0,3.4,-25.6,4.4,.35,.4)
  openings(kit,[0],4,-25.65,.9,1.3,{c:wood})
  openings(kit,[0],0,-15.8,4.2,3.6,{out:1,c:'#3a2d24'})
  b.face('#b9a78a',[-23,.1,-16],[23,.1,-16],[23,.1,13],[-23,.1,13])
  b.face('#d8ccb4',[-1.4,.16,-16],[1.4,.16,-16],[1.4,.16,13],[-1.4,.16,13])

  // Labourers' rows on each side of the tenant's house.
  for(const s of [-1,1]){
    gabled(kit,wall,tile,s*17,foot,17.4,22,8.6,6.4,2.4,{across:true,over:.8})
    openings(kit,[s*9,s*13,s*17,s*21,s*25],.6,13.1,1.1,2.1,{c:wood})
    openings(kit,[s*9,s*13,s*17,s*21,s*25],3.9,13.1,1.1,1.6,{c:wood})
    openings(kit,[s*10,s*16,s*22],3.6,21.7,1.1,1.6,{out:1,c:wood})
    chimney(s*12,8.4,17.4,2,'#bc8f69',1,1)
    chimney(s*21,8.4,17.4,2,'#bc8f69',1,1)
  }
  gabled(kit,wall,tile,0,foot,17,13,10.4,7.6,3,{over:.9})
  gableTrim(kit,stone,0,7.9,11.7,13.2,2.9,.3,.6)
  openings(kit,[-4,0,4],.2,11.8,3,3.3,{round:true,frame:stone,edge:.25,c:wood})
  openings(kit,[-4,4],4.5,11.8,3.2,2.5,{round:true,frame:stone,edge:.2,c:wood})
  openings(kit,[0],4.5,11.8,3.6,4,{round:true,frame:stone,edge:.25,c:wood})
  slab(stone,0,4,11.7,13,.3,.4)
  turned(kit,wall,3,22.6,[[1.9,foot],[1.9,10.6],[2.3,10.6,tile],[0,12.4,tile]],8,PI/8)
  // Cowsheds with hay lofts close the west side. A wall closes the east.
  gabled(kit,wall,tile,-23.6,foot,-1.5,8.4,29,5.6,2.2,{over:.8})
  openings(kit,[-12,-7,-2,3,8],.3,-19.4,3,3.8,{out:1,side:true,round:true,c:'#6a5946'})
  slab(wall,27,foot,-1.5,.6,2.8-foot,29)
}

// Rozzano. The brick nave stands high between plastered chapels.
function santAmbrogio(kit,foot){
  const {slab,hip,b}=kit,brick='#c58357',wall='#ebe4d4',grey='#c9c5b9',tile='#a55b44'
  gabled(kit,brick,tile,0,foot,-5.4,12.2,21.6,17.6,2.2)
  for(const s of [-1,1]){
    lean(kit,wall,tile,s*7.4,foot,-6,2.8,20.4,9.6,1.1,s)
    for(const z of [-15.6,-8.6,-1.8,4.6])slab(brick,s*6.2,10.6,z,.7,6.8,1.3)
    openings(kit,[-12,-5,1.6],14.6,s*6.1,1.5,1.5,{out:s,side:true,round:true})
    openings(kit,[-12,1.6],11.2,s*6.1,1.5,2.2,{out:s,side:true,frame:grey,edge:.2})
    openings(kit,[-12,-6,0],5.8,s*8.8,1.4,1.5,{out:s,side:true})
    openings(kit,[s*7.4],1.6,-16.2,1.6,1.4,{c:'#5a5148'})
  }
  // Plastered front, taller than the roof behind it.
  slab(wall,0,foot,-16.6,12.8,17.6-foot,1)
  b.face(wall,[-6.4,17.6,-17.1],[6.4,17.6,-17.1],[0,20.8,-17.1])
  b.face(wall,[-6.4,17.6,-16.1],[6.4,17.6,-16.1],[0,20.8,-16.1])
  gableTrim(kit,grey,0,17.7,-16.8,13,3.1,.5,1.5)
  pilasters(kit,'#dfd7c6',[-5.7,5.7],0,-17.1,1.3,17,.2)
  openings(kit,[0],3,-17.05,10,13.6,{round:true,frame:'#d8cfbd',c:wall,edge:.25})
  openings(kit,[0],18.2,-17.1,1.2,1.2,{round:true})
  openings(kit,[0],10.2,-17.3,2.8,4.6,{round:true,frame:grey,edge:.2,c:'#bd8d5f'})
  openings(kit,[-3.7,3.7],10,-17.3,1.7,3.3,{frame:grey,edge:.2,c:'#4c5558'})
  openings(kit,[0],.1,-17.3,2.2,4.4,{frame:grey,c:'#46362b'})
  openings(kit,[-4.2],4,-17.3,1.6,1.7,{frame:grey,c:'#bfb6a5'})
  arcade(kit,'#d6cebc',grey,[-2.4,-20.4],[2.4,-20.4],1,4.6,8.2,{gap:.7,foot})
  for(const s of [-1,1])arcade(kit,'#d6cebc',grey,[s*2.4,-20.4],[s*2.4,-17.1],1,4.6,8.2,{gap:.7,foot})
  hip(0,8.4,-18.8,5,3.6,1,tile)

  gabled(kit,wall,tile,2.2,foot,9,8,8.4,10.4,2.2)
  turned(kit,wall,2.2,13,[[3.9,foot],[3.9,9.4],[4.3,9.4,grey],[0,11.6,tile]],8,PI/8)
  slab(wall,-5,foot,13.4,7,7-foot,6.4)
  hip(-5,7.2,13.4,7.2,6.6,2.2,tile)
  openings(kit,[14],2.4,-8.5,1.4,2.8,{side:true,c:'#5a5148'})

  const x=-5.4,z=7.8
  slab(grey,x,foot,z,4.9,27-foot,4.9)
  for(const u of [-1,1])for(const v of [-1,1])slab('#b5b1a5',x+u*2.2,9.8,z+v*2.2,.8,17,.8)
  for(const y of [10,16.4,22.2])slab('#b5b1a5',x,y,z,5.2,.5,5.2)
  around(kit,x,z,4.9,13,.5,1.4)
  around(kit,x,z,4.9,18.6,.5,1.4)
  for(const out of [-1,1]){
    clock(kit,x,24.7,z+out*2.5,1.6,out)
    clock(kit,x+out*2.5,24.7,z,1.6,out,true)
  }
  slab('#b5b1a5',x,27,z,5.9,.7,5.9)
  turned(kit,grey,x,z,[[2.6,27.7],[2.6,32.4],[3.1,32.4],[3.1,33],...vault(2.5,33,1.9,.3,3).map(r=>[...r,'#7fa394']),[0,35.4,'#7fa394']],8,PI/8)
  around(kit,x,z,4.85,28.3,2,3.6,{round:true,frame:wall,edge:.3})
  for(const u of [-1,1])for(const v of [-1,1])turned(kit,grey,x+u*2.3,z+v*2.3,[[.4,27.7],[.35,31.6],[.55,32],[.3,32.6],[0,33.4]],6)
  for(const out of [-1,1]){
    b.face(wall,[x-1.7,32,z+out*3],[x+1.7,32,z+out*3],[x,33.4,z+out*3])
    b.face(wall,[x+out*3,32,z-1.7],[x+out*3,32,z+1.7],[x+out*3,33.4,z])
  }
  vane(kit,x,35.2,z,2.4)
}

function cassinoScanasio(kit,foot){
  const {slab,chimney}=kit,brick='#c07e53',light='#ce9c71',pale='#dccbb0',tile='#9a5641',dark='#43342d'
  ring(kit,brick,tile,foot,46,46,9,10.8,2.8,.7)
  for(const [u,v,crenels] of [[1,-1,1],[-1,-1,0],[-1,1,1],[1,1,0]]){
    const x=u*23.4,z=v*23.4
    turned(kit,brick,x,z,[[5,foot],[4.7,1.4],[4.7,11.4]],14)
    if(crenels){
      turned(kit,light,x,z,[[4.7,11.4],[5.3,12.2],[5.3,13.2],[4.4,13.2],[4.4,12.6],[0,12.6,'#8f7a66']],14)
      for(let i=0;i<10;i++)kit.b.box(brick,x+4.85*cos(PI*i/5),13.7,z+4.85*sin(PI*i/5),.9,1.2,1.7,-PI*i/5)
    }else turned(kit,tile,x,z,[[4.7,11.4,brick],[5.5,11.3],[0,14.6]],14)
    for(const y of [3.4,8.2]){
      openings(kit,[x],y,z+v*4.75,.9,1.5,{out:v,round:true,c:dark})
      openings(kit,[z],y,x+u*4.75,.9,1.5,{out:u,side:true,round:true,c:dark})
    }
  }
  const upper=[-16.5,-12.5,-7,-2.5,3,8,13]
  openings(kit,upper,6.2,-23,1.3,2.3,{round:true,frame:pale,c:dark})
  openings(kit,[-15,-1,4,9.5,14.5],1.4,-23,1.2,1.7,{round:true,c:dark})
  openings(kit,[-7.5],.1,-23,2.6,4,{round:true,frame:light,edge:.5,c:'#3b2a21'})
  openings(kit,upper,6.2,23,1.2,2.1,{out:1,round:true,frame:light,c:dark})
  for(const s of [-1,1]){
    openings(kit,[-15,-9,-3,3,9,15],6.2,s*23,1.2,2.1,{out:s,side:true,round:true,frame:light,c:dark})
    openings(kit,[-15,-3,9],1.6,s*23,1.2,1.6,{out:s,side:true,round:true,c:dark})
    openings(kit,[-10,-5,0,5,10],.2,s*14,3.4,4.4,{out:-s,side:true,round:true,c:'#5d4839'})
    openings(kit,[-10,-5,0,5,10],6.4,s*14,1.2,2,{out:-s,side:true,round:true,c:dark})
    openings(kit,[-10,-5,0,5,10],.2,s*14,3.4,4.4,{out:-s,round:true,c:'#5d4839'})
    openings(kit,[-10,-5,0,5,10],6.4,s*14,1.2,2,{out:-s,round:true,c:dark})
  }
  for(const [x,z] of [[9,-19],[-10,-18],[18,4],[-17,10]])chimney(x,12.6,z,2.6,light,1,1)
}

export default objectDetails(plans,{
  'Rho':{church:addolorata,other:sanVittore},
  'Cusago':{church:santiFermo,other:castelloCusago},
  'Gaggiano':{church:santInvenzio,other:veniniUboldi},
  'Abbiategrasso':{church:santaMariaNuova,other:castelloAbbiategrasso},
  'Corsico':{church:santiPietroPaolo,other:guardiaDiSopra},
  'Rozzano':{church:santAmbrogio,other:cassinoScanasio},
})
