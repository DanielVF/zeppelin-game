import plans from './plain-north.js'
import {objectDetails} from './compact.js'

const {PI,cos,sin}=Math
const both=draw=>{draw(-1);draw(1)}
const spread=(n,span,draw)=>{for(let i=0;i<n;i++)draw(((i+.5)/n-.5)*span,i)}

// Surface of n flat sides through [radius, height] rings, flat to the axes.
function lathe({b},color,x,z,rings,n=8){
  const at=(i,[r,y])=>{
    const a=2*PI*(i+.5)/n,R=r/cos(PI/n)
    return [x+R*cos(a),y,z+R*sin(a)]
  }
  for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
    const p=rings[k-1],q=rings[k]
    b.face(color,at(i,p),at(i+1,p),...(q[0]?[at(i+1,q),at(i,q)]:[[x,q[1],z]]))
  }
}
// Gable roof with its two end triangles. The ridge runs along z, or x if across.
function saddle({b},wall,tile,x,y,z,w,d,rise,across=false,over=.6){
  const p=(u,h,v)=>across?[x+v,h,z+u]:[x+u,h,z+v]
  const [half,end]=across?[d/2,w/2]:[w/2,d/2],drop=rise*over/half
  both(s=>{
    b.face(wall,p(-half,y,s*end),p(half,y,s*end),p(0,y+rise,s*end))
    b.face(tile,p(0,y+rise+.1,-end-over),p(0,y+rise+.1,end+over),
      p(s*(half+over),y-drop+.1,end+over),p(s*(half+over),y-drop+.1,-end-over))
  })
}
// Lean-to roof from the inner to the outer edge, with closed ends.
function lean({b},wall,tile,inner,high,outer,low,z0,z1){
  b.face(tile,[inner,high,z0],[inner,high,z1],[outer,low,z1],[outer,low,z0])
  for(const z of [z0,z1])b.face(wall,[inner,low-.3,z],[inner,high,z],[outer,low,z],[outer,low-.3,z])
}
// Upright plate with a stepped or curved top edge, given as [x, y] points.
function skyline({b},color,points,base,z0,z1){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i]
    for(const z of [z0,z1])b.face(color,[x,base,z],[u,base,z],[u,v,z],[x,y,z])
    b.face(color,[x,y,z0],[u,v,z0],[u,v,z1],[x,y,z1])
  }
  for(const [x,y] of [points[0],points.at(-1)])b.face(color,[x,base,z0],[x,base,z1],[x,y,z1],[x,y,z0])
}
// A row of n framed windows on the wall plane at, facing out (-1 or 1).
function row({panel,arch,shadow},{at,out,side=false,mid=0,span,n,y,w,h,frame,round=false,dark=shadow}){
  spread(n,span,u=>{
    const put=(c,off,y,w,h)=>{
      const p=side?[at+out*off,y,mid+u]:[mid+u,y,at+out*off]
      if(round)arch(...p,w,h,side,c)
      else panel(c,...p,w,h,side)
    }
    if(frame)put(frame,.1,y-.25,w+.7,h+.6)
    put(dark,.18,y,w,h)
  })
}
const statue=(kit,x,y,z,h=2.6,color='#c9c0ae')=>
  lathe(kit,color,x,z,[[.45,y],[.34,y+h*.5],[.46,y+h*.76],[.2,y+h*.82],[0,y+h]],5)
// Square belfry stage with an opening on each side and a projecting cornice.
function belfry({slab,arch},color,trim,x,y,z,w,h,opening){
  slab(color,x,y,z,w,h,w)
  slab(trim,x,y-.5,z,w+1,.6,w+1)
  slab(trim,x,y+h-.1,z,w+1.2,.7,w+1.2)
  both(s=>{
    arch(x,y+.9,z+s*(w/2+.1),opening,h-2)
    arch(x+s*(w/2+.1),y+.9,z,opening,h-2,true)
  })
}
function clock({b},x,y,z,w,r){
  for(const [a,c] of [[0,-1],[0,1],[-1,0],[1,0]]){
    const ring=(r,off)=>Array.from({length:10},(_,i)=>{
      const u=r*cos(i*PI/5),v=y+r*sin(i*PI/5)
      return a?[x+a*(w/2+off),v,z+u]:[x+u,v,z+c*(w/2+off)]
    })
    b.face('#6e675c',...ring(r+.25,.1))
    b.face('#f3efe2',...ring(r,.18))
  }
}
function finial({slab},x,y,z,h=2.4,color='#4b4a45'){
  slab(color,x,y,z,.22,h,.22)
  slab(color,x,y+h*.6,z,h*.5,.2,.2)
}

function bollateChurch(kit,foot){
  const {slab,panel,arch,hip}=kit
  const wall='#ecd29a',trim='#d8ccb4',tile='#96523c',front=-28.5
  // Aisles of chapels, nave, and the wide octagonal crossing of 1895-99.
  slab(wall,0,foot,-18,25.4,9.6-foot,20)
  slab(wall,0,9,-14,13,8,26)
  saddle(kit,wall,tile,0,17,-13,13,29,3)
  both(s=>{
    lean(kit,wall,tile,s*6.5,12,s*13.2,9.5,front+1,-8)
    row(kit,{at:s*12.7,out:s,side:true,mid:-18,span:16,n:3,y:4.5,w:1.8,h:2.6})
    row(kit,{at:s*6.5,out:s,side:true,mid:-17,span:17,n:3,y:13,w:1.8,h:2.6,round:true})
    slab(wall,s*17.5,foot,3,8,13.5-foot,9)
    hip(s*17.5,13.5,3,8,9,1.6,tile)
    arch(s*21.6,7,3,2.4,4.6,true)
  })
  lathe(kit,wall,0,3,[[15,foot],[15,14.5]])
  lathe(kit,tile,0,3,[[15.7,14.4],[9.4,17.6]])
  lathe(kit,wall,0,3,[[9.4,14],[9.4,23.4]])
  lathe(kit,trim,0,3,[[9.4,22.6],[9.9,22.8],[9.9,23.4]])
  lathe(kit,tile,0,3,[[10.2,23.4],[0,26.4]])
  finial(kit,0,26,3,3)
  both(s=>{
    arch(0,18.6,3+s*9.5,2.4,3)
    arch(s*9.5,18.6,3,2.4,3,true)
  })
  slab(wall,0,foot,18,18,14.5-foot,10)
  hip(0,14.5,18,18,10,2.4,tile)
  slab(wall,0,foot,25.6,12,11.5-foot,6)
  hip(0,11.5,25.6,12,6,1.8,tile)
  // Two-storey front with volutes, a curved gable and stone figures.
  slab(wall,0,foot,front+1,26,11-foot,2.4)
  slab(trim,0,foot,front+.9,26.4,1.6-foot,2.6)
  slab(trim,0,10.6,front+.9,27,.9,3)
  slab(wall,0,11.4,front+1,12.8,7.4,2.2)
  slab(trim,0,18.3,front+.9,13.8,.7,2.8)
  const curve=[]
  for(let i=0;i<=10;i++){
    const u=i/5-1
    curve.push([u*6.6,19+2.8*(1-Math.abs(u)**1.7)])
  }
  skyline(kit,wall,curve,18.9,front,front+1.8)
  const rim=curve.map(([x,y])=>[x*1.05,y+.35])
  skyline(kit,trim,rim,19,front-.25,front-.05)
  both(s=>{
    const scroll=[[6.4,17],[7,14.8],[8.2,13.4],[9.8,13.6],[11,13.2],[13,13.2]].map(([x,y])=>[s*x,y])
    skyline(kit,wall,scroll,11.4,front+.2,front+1.4)
    for(const x of [3.4,5.8])slab(trim,s*x,0,front-.25,1,18.5,.4)
    for(const x of [7.9,12.3])slab(trim,s*x,0,front-.25,1,11,.4)
    panel('#4a5350',s*9.9,0,front-.5,1.8,4.2)
    panel('#4a5350',s*9.9,5.8,front-.35,1.6,1.1)
    for(const x of [10.6,12.4])statue(kit,s*x,13.1,front+.7,2)
    statue(kit,s*3.3,21,front+.8,2.8)
    statue(kit,s*6.2,19.3,front+.8,1.9)
  })
  slab(trim,0,21.6,front+.8,1.6,1,1.4)
  statue(kit,0,22.6,front+.8,3)
  panel('#d9c391',0,19.4,front-.4,4,1.3)
  arch(0,12.6,front-.35,3.6,5,false,trim)
  arch(0,13.2,front-.45,2.4,3.9)
  slab(trim,0,12,front-.5,3.4,1.1,.5)
  arch(0,0,front-.5,6,8.6,false,trim)
  both(s=>slab('#cdb9a0',s*2.6,0,front-.9,.8,6.8,.8))
  panel('#4d3626',0,0,front-.6,2.8,5.8)
  // Roncoroni's bell tower of 1908, by the choir.
  const x=13,z=20.5
  slab(wall,x,foot,z,6.6,36-foot,6.6)
  slab(trim,x,foot,z,7,3-foot,7)
  for(const y of [12,28.6])slab(trim,x,y,z,7,.6,7)
  clock(kit,x,32.6,z,6.6,1.8)
  belfry(kit,wall,trim,x,36,z,6,8,2.6)
  for(const u of [-1,1])for(const v of [-1,1]){
    slab(trim,x+u*2.9,36.4,z+v*2.9,1,7.4,1)
    statue(kit,x+u*2.7,44.5,z+v*2.7,1.7)
  }
  lathe(kit,wall,x,z,[[2.9,44.4],[2.6,46.4]])
  lathe(kit,'#66756d',x,z,[[3.1,46.3],[2.9,47.4],[1.7,48.8],[1.1,49.2],[1.1,49.9],[0,50.2]])
  statue(kit,x,50,z,2.8)
}

function arconati(kit,foot){
  const {slab,hip,arch,chimney}=kit
  const wall='#ecdcb9',trim='#cdbb98',tile='#94523d'
  // H plan: two long arms and the entrance range between the two courts.
  for(const [x,h] of [[-31,14.5],[31,12]]){
    slab(wall,x,foot,0,13,h-foot,73)
    slab(trim,x,h-.6,0,13.8,.7,73.8)
    hip(x,h,0,13,73,3,tile)
    both(s=>{
      const inner=s*x<0
      const frame=inner?undefined:trim
      row(kit,{at:x+s*6.5,out:s,side:true,span:70,n:inner?11:16,y:1.4,w:1.4,h:2.6,frame})
      row(kit,{at:x+s*6.5,out:s,side:true,span:70,n:inner?11:16,y:6.2,w:1.4,h:3.4,frame})
      for(const y of [1.4,6.2])row(kit,{at:s*36.5,out:s,mid:x,span:11,n:3,y,w:1.4,h:y>2?3.4:2.6,frame:trim})
    })
    for(const z of [-26,-8,14,28])chimney(x+2,h+1.6,z,2.6,'#c9a583',1.1,1.1)
  }
  row(kit,{at:-37.5,out:-1,side:true,span:70,n:17,y:11.4,w:1.3,h:1.4,frame:trim})
  slab(wall,0,foot,-3,50,12-foot,14)
  hip(0,12,-3,50,14,3,tile)
  // Entrance side: two doorways with balconies under a parapet of urns.
  slab(trim,0,11.7,-10,49.4,.7,1)
  skyline(kit,wall,[[24.6,14],[14.3,14],[12.8,15.4],[7.8,15.4],[6.3,14.4],[-6.3,14.4],[-7.8,15.4],
    [-12.8,15.4],[-14.3,14],[-24.6,14]],12.3,-10.3,-9.7)
  spread(9,48,x=>statue(kit,x,14.2,-10,2.4))
  row(kit,{at:-10,out:-1,span:48,n:14,y:6.6,w:1.4,h:3.1,frame:trim})
  row(kit,{at:-10,out:-1,span:48,n:14,y:1.4,w:1.4,h:2.5,frame:trim})
  spread(7,48,x=>slab(trim,x,0,-10.15,.7,11.8,.3))
  both(s=>{
    arch(s*10.3,0,-10.4,5.6,5.6,false,trim)
    arch(s*10.3,0,-10.5,3.2,4.8)
    slab(trim,s*10.3,5.8,-10.9,4.6,.4,1.6)
  })
  // Garden portico on the inner court.
  spread(9,44,x=>arch(x,0,4.12,3.4,5))
  row(kit,{at:4,out:1,span:48,n:12,y:6.6,w:1.4,h:3.1,frame:trim})
  // Attic with its scrolled gable at the middle of the long south front.
  const plate=(points,base,x0,x1)=>{
    for(let i=1;i<points.length;i++){
      const [z,y]=points[i-1],[v,h]=points[i]
      for(const x of [x0,x1])kit.b.face(wall,[x,base,z],[x,base,v],[x,h,v],[x,y,z])
      kit.b.face(trim,[x0,y,z],[x0,h,v],[x1,h,v],[x1,y,z])
    }
    for(const [z,y] of [points[0],points.at(-1)])kit.b.face(wall,[x0,base,z],[x1,base,z],[x1,y,z],[x0,y,z])
  }
  plate([[-12,16.8],[-5,16.8],[-4.2,19.6],[-2.6,20.4],[-1.4,21.8],[1.4,21.8],[2.6,20.4],[4.2,19.6],
    [5,16.8],[12,16.8]],14.4,-37.9,-36.4)
  slab(trim,-37.2,16.6,0,2,.5,24.6)
  row(kit,{at:-37.9,out:-1,side:true,span:7,n:3,y:16.9,w:1.2,h:2,frame:trim})
  for(const z of [-35.5,-24,-12,-5,5,12,24,35.5])slab(trim,-37.6,0,z,.4,14,1)
  for(const z of [-12,12])statue(kit,-37.2,17,z,1.9)
  // Low walls and gate piers close the entrance court.
  both(s=>{
    slab(wall,s*15,foot,-36,19,2-foot,.7)
    slab(trim,s*5,foot,-36,1.6,5-foot,1.6)
    statue(kit,s*5,5,-36,1.6)
  })
}

function cinisello(kit,foot){
  const {slab,panel,arch}=kit
  const wall='#ecd9cb',trim='#d9c8ba',tile='#96523c',front=-20.5
  // Nave between low aisles, with a polygonal apse.
  slab(wall,0,foot,-1.5,13,14.6-foot,33)
  saddle(kit,wall,tile,0,14.6,-1.5,13,33,2.9)
  both(s=>{
    slab(wall,s*9.3,foot,-3.5,6.4,7.2-foot,32)
    lean(kit,wall,tile,s*6.4,9.8,s*13,7.1,-19.4,12.5)
    row(kit,{at:s*12.5,out:s,side:true,mid:-3,span:28,n:5,y:2.6,w:1.8,h:2.8,frame:trim})
    row(kit,{at:s*6.5,out:s,side:true,mid:0,span:28,n:5,y:11,w:1.6,h:2,frame:trim})
  })
  lathe(kit,wall,0,15,[[5,foot],[5,11.5]])
  lathe(kit,tile,0,15,[[5.6,11.4],[0,13.8]])
  // Two orders, scrolls and a tall crest crowded with statues.
  slab(wall,0,foot,front+.8,26,8-foot,2)
  slab(trim,0,foot,front+.7,26.4,1.3-foot,2.2)
  slab(trim,0,7.7,front+.6,27,.8,2.8)
  slab(wall,0,8.4,front+.8,12.8,7,2)
  slab(trim,0,15.2,front+.6,13.8,.7,2.6)
  skyline(kit,wall,[[-3.2,16],[-3,17.6],[-2,18],[-1,19.2],[1,19.2],[2,18],[3,17.6],[3.2,16]],15.8,front,front+1.4)
  finial(kit,0,19.1,front+.7,2.8,'#80632f')
  both(s=>{
    skyline(kit,wall,[[6.4,13.6],[7.2,11.4],[8.6,9.9],[10.2,9.2],[12,8.9]].map(([x,y])=>[s*x,y]),8.4,front+.2,front+1.2)
    for(const x of [2.8,5.8])slab(trim,s*x,1.2,front-.25,.9,14.2,.5)
    slab(trim,s*11.6,1.2,front-.25,.9,6.5,.4)
    slab(trim,s*3.1,15.8,front+.6,1.1,1.8,1.3)
    statue(kit,s*3.1,17.6,front+.6,1.6)
    statue(kit,s*5.9,15.9,front+.6,2.6)
    statue(kit,s*11.4,8.5,front+.6,2.6)
    panel(trim,s*8.8,0,front-.5,2.4,4.5)
    panel('#5a4435',s*8.8,0,front-.6,1.6,3.6)
    arch(s*8.8,5.2,front-.3,1.5,1.4)
    panel(trim,s*4.3,10.4,front-.3,1.4,2.8)
  })
  arch(0,9.2,front-.3,3.8,5.6,false,trim)
  arch(0,9.6,front-.4,2.7,4.6,false,'#b98a63')
  panel(trim,0,0,front-.5,4,6.6)
  panel('#4c3728',0,0,front-.6,2.7,4.8)
  // The bell tower rises from the south aisle behind the front.
  const x=-7.4,z=-11.5
  slab(wall,x,foot,z,5.4,25-foot,5.4)
  for(const y of [11.5,17])slab(trim,x,y,z,5.8,.5,5.8)
  clock(kit,x,21.7,z,5.4,1.5)
  belfry(kit,wall,trim,x,25.2,z,4.9,6.6,2.2)
  lathe(kit,wall,x,z,[[2.5,32.3],[2.4,33.6]])
  lathe(kit,'#3f4544',x,z,[[2.7,33.5],[2.4,35],[1.4,36.3],[.4,36.9],[.4,37.6],[0,37.9]])
  finial(kit,x,37.8,z,2.8)
}

function ghirlanda(kit,foot){
  const {slab,hip,arch,panel,chimney,shadow}=kit
  const wall='#e3af97',cream='#ecdcc0',trim='#e8dccb',terra='#ce8049',tile='#965441'
  // Main house, open to the west court between two low service wings.
  slab(wall,0,foot,16.5,46,12.6-foot,16)
  hip(0,12.6,16.5,46,16,3.4,tile)
  both(s=>{
    slab(wall,s*24.5,foot,-9.5,9,8-foot,37)
    hip(s*24.5,8,-9.5,9,37,2.2,tile)
    for(const y of [1.2,5])row(kit,{at:s*20,out:-s,side:true,mid:-9.5,span:34,n:8,y,w:1.3,h:y>2?1.9:2.4,frame:trim})
    row(kit,{at:s*29,out:s,side:true,mid:-9.5,span:34,n:8,y:5,w:1.3,h:1.9})
    row(kit,{at:-28,out:-1,mid:s*24.5,span:8,n:3,y:4.8,w:1.2,h:2})
    // First-floor loggias on the two sides of the court front.
    panel(shadow,s*8.6,6.9,8.38,6.6,4.6)
    slab(trim,s*8.6,6.6,8.2,7,1.1,.5)
    for(const x of [5.6,8.6,11.6])slab(trim,s*x,7.4,8.2,.6,4.4,.6)
    for(const y of [1.6,7.4])row(kit,{at:8.5,out:-1,mid:s*17.6,span:9,n:3,y,w:1.3,h:2.8,frame:trim})
    chimney(s*17,13.6,18,2.6,'#c08c78',1.1,1.1)
  })
  spread(7,25,x=>{
    arch(x,0,8.4,3.1,5.6,false,trim)
    arch(x,0,8.3,2.5,5.2)
  })
  row(kit,{at:8.5,out:-1,span:8,n:3,y:7.2,w:1.3,h:3.2,frame:trim})
  slab(trim,0,6,8.3,46.4,.4,.5)
  // Attic over the centre, with three half-round lights.
  slab(wall,0,12,14,16.5,5.6,10)
  hip(0,17.6,14,16.5,10,2.4,tile)
  both(s=>slab(trim,s*7.9,12.4,8.9,.9,5.2,.4))
  spread(3,14,x=>arch(x,14.6,8.8,2.3,1.9,false,trim))
  spread(3,14,x=>arch(x,14.8,8.7,1.7,1.4))
  // The brick belvedere at the south end.
  const x=-14.5,z=18
  slab(cream,x,11,z,5.4,7,5.4)
  slab(terra,x,17.6,z,6,.6,6)
  slab(terra,x,18.2,z,5.2,4.4,5.2)
  slab(cream,x,22.6,z,6,.6,6)
  slab('#54463c',x,23.2,z,5,.7,5)
  both(s=>{
    arch(x,18.6,z+s*2.7,1.9,3.4)
    arch(x+s*2.7,18.6,z,1.9,3.4,true)
    arch(x,13,z+s*2.8,1.5,2.8,false,terra)
  })
  // Garden side in cream, with Scrosati's terracotta frames and gable.
  slab(cream,0,foot,24.8,45.4,12.2-foot,.8)
  slab(cream,0,foot,25.4,15,14-foot,3.4)
  saddle(kit,cream,tile,0,14,23.6,15,7.4,4)
  for(const y of [1.4,7])for(const [mid,n,span,at] of [[-15,4,15,25.2],[15,4,15,25.2],[0,4,14,27.1]])
    row(kit,{at,out:1,mid,span,n,y,w:1.5,h:3,frame:terra})
  slab(cream,0,6.4,27.8,4.6,.4,1.8)
  both(s=>slab(terra,s*7.3,0,27.2,.8,14,.4))
  slab(terra,0,5.8,25.3,45.8,.4,.5)
  // Court wall and the four obelisk gate piers.
  both(s=>{
    slab(wall,s*13,foot,-28.6,14.4,3.6-foot,.8)
    for(const x of [2.6,5.6]){
      slab(trim,s*x,foot,-28.8,1.3,4.6-foot,1.3)
      lathe(kit,'#a29a8d',s*x,-28.8,[[.5,4.6],[.15,8],[.35,8.2],[0,8.8]],4)
    }
  })
}

function sesto(kit,foot){
  const {slab,panel,arch,b}=kit
  const wall='#ecd9ac',trim='#d8c7a2',tile='#96523c',front=-17.5
  slab(wall,0,foot,-3,11,12.4-foot,29)
  saddle(kit,wall,tile,0,12.4,-3,11,29,2.7)
  slab(wall,0,foot,14,8,10.5-foot,6)
  saddle(kit,wall,tile,0,10.5,14,8,6,2)
  both(s=>{
    slab(wall,s*7.7,foot,-3,4.6,6.8-foot,28.4)
    lean(kit,wall,tile,s*5.4,8.6,s*10.5,6.8,-16.4,11.4)
    row(kit,{at:s*5.5,out:s,side:true,mid:-3,span:24,n:4,y:9.2,w:1.5,h:2.4,frame:trim,round:true})
    row(kit,{at:s*10,out:s,side:true,mid:-3,span:24,n:4,y:3.2,w:1.3,h:2})
    // Quarter-round links from the nave to the aisles.
    skyline(kit,wall,[[5.5,10.6],[5.9,9],[6.8,8],[8,7.4],[10,7.2]].map(([x,y])=>[s*x,y]),6,front+.1,front+1)
    for(const x of [3.6,5.1])slab(trim,s*x,0,front-.1,.8,12,.4)
    slab(trim,s*7.8,6.6,front+.4,4.8,.5,1.2)
    arch(s*7.8,0,front+.15,1.4,2.6)
    panel('#3f4442',s*7.8,4,front+.15,1,1.5)
  })
  slab(trim,0,11.9,front+.1,12,.7,.8)
  b.face(trim,[-6.4,12.5,front-.25],[6.4,12.5,front-.25],[0,15.7,front-.25])
  b.face(wall,[-4.7,12.9,front-.35],[4.7,12.9,front-.35],[0,15.1,front-.35])
  panel(trim,0,0,front-.1,3.4,5.2)
  panel('#4c3728',0,0,front-.2,2.3,4.4)
  arch(0,6.2,front-.1,2.6,3.2,false,trim)
  arch(0,6.5,front-.2,2,2.5,false,'#a48768')
  finial(kit,0,15.3,front+.6,2.2)
  // The bell tower stands at the back of the north aisle.
  const x=7.6,z=12
  slab(wall,x,foot,z,5,20-foot,5)
  slab(trim,x,11,z,5.3,.4,5.3)
  clock(kit,x,17.4,z,5,1.1)
  belfry(kit,wall,trim,x,20.2,z,4.6,7,2)
  both(s=>{
    b.face(trim,[x-2.8,27.7,z+s*2.7],[x+2.8,27.7,z+s*2.7],[x,29.4,z+s*2.7])
    b.face(trim,[x+s*2.7,27.7,z-2.8],[x+s*2.7,27.7,z+2.8],[x+s*2.7,29.4,z])
  })
  lathe(kit,'#5e6f67',x,z,[[2.7,27.7],[1.9,29.3],[.9,30],[.6,31],[.8,31.5],[0,32.2]])
  finial(kit,x,32,z,2)
}

function campari(kit,foot){
  const {slab,panel,arch,hip,smokeOutlet}=kit
  const brick='#ce9061',stone='#e9dcc4',tile='#8f4a35',glass='#4c5a5e',front=-23
  // Street range: three windows, door bay, three windows, corner bay.
  slab(brick,2,foot,front+6,34,10-foot,12)
  slab(stone,2,foot,front+5.9,34.3,1.2-foot,12.3)
  hip(2,10,front+6.4,33,10.6,2.4,tile)
  slab(brick,2,9.6,front+.3,34,1.1,.6)
  slab(stone,2,9.3,front+.1,34.3,.4,.8)
  const banded=(x,z)=>spread(5,8.5,u=>slab(stone,x,5.4+u-.45,z,1,.9,.5))
  for(const [x,w] of [[6.1,5],[-12,6]]){
    slab(brick,x,10.4,front+.2,w,1.2,.7)
    slab(stone,x,11.5,front+.2,w,.3,.9)
    both(s=>slab(stone,x+s*w/2,9.4,front+.1,.9,3,1))
  }
  for(const x of [18.6,8.7,3.5,-8.9,-14.6])banded(x,front-.05)
  for(const [mid,n,span,w] of [[13.6,3,9,1.5],[-2.8,3,11,2],[-12,1,3,1.8]]){
    row(kit,{at:front,out:-1,mid,span,n,y:6.7,w:1.5,h:2.3,frame:stone,dark:glass})
    row(kit,{at:front,out:-1,mid,span,n,y:1.9,w,h:3.4,frame:stone,round:true,dark:glass})
  }
  row(kit,{at:front,out:-1,mid:6.1,span:3,n:1,y:6.7,w:1.4,h:2.3,frame:stone,dark:glass})
  arch(6.1,1.2,front-.12,2.6,4.8,false,stone)
  arch(6.1,1.2,front-.2,1.9,4.2,false,'#4a3427')
  slab(stone,6.1,foot,front-.9,3,1.2-foot,1.8)
  // Painted board above the roof.
  slab(stone,2,12.4,front+4,17,2.6,.3)
  panel('#8d2f24',2,13.3,front+3.8,11,1)
  both(s=>slab('#4b4a45',2+s*8.4,11,front+4.2,.3,4.6,.3))
  // Flat-roofed distillery hall with two glazed lanterns.
  slab(brick,3,foot,1,32,8.6-foot,25)
  slab(stone,3,8.5,1,32.6,.5,25.6)
  slab('#a89c8a',3,9,1,31,.15,24)
  for(const z of [-3,6]){
    slab(stone,4,9,z,18,1,4.6)
    saddle(kit,glass,'#90a3a3',4,10,z,18,4.6,1.4,true,.2)
  }
  row(kit,{at:19,out:1,side:true,mid:1,span:24,n:5,y:2,w:2.8,h:4.6,frame:stone,round:true,dark:glass})
  // Yard range on the other side, its loading platform, and the back wing.
  slab(brick,-10.5,foot,1,8,9.4-foot,25)
  hip(-10.5,9.4,1,8,25,2,tile)
  row(kit,{at:-14.5,out:-1,side:true,mid:1,span:22,n:6,y:5.8,w:1.4,h:2.2,frame:stone,dark:glass})
  slab(brick,-3,foot,18,44,9.4-foot,10)
  hip(-3,9.4,18,44,10,2.4,tile)
  for(const y of [1.8,5.9]){
    row(kit,{at:23,out:1,mid:-3,span:42,n:10,y,w:1.5,h:2.4,frame:stone,dark:glass})
    row(kit,{at:-25,out:-1,side:true,mid:18,span:8,n:2,y,w:1.5,h:2.4,frame:stone,dark:glass})
  }
  slab(stone,-17.5,foot,2,5.6,1.1-foot,18)
  kit.b.face('#93a5a4',[-14.4,5.6,-8],[-14.4,5.6,12],[-21.5,4.6,12],[-21.5,4.6,-8])
  for(const z of [-7.6,-1,5.4,11.6])slab('#4b4a45',-21.2,foot,z,.25,4.6-foot,.25)
  // Boiler chimney.
  slab(stone,-22,foot,9,3.6,3-foot,3.6)
  lathe(kit,'#ba774b',-22,9,[[1.5,3],[1,31],[1.4,31.6],[1.4,32.4],[.9,32.6]])
  lathe(kit,'#2f2b29',-22,9,[[.9,32.6],[0,32.5]])
  smokeOutlet(-22,32.7,9,'chimney',1.4)
}

function santuario(kit,foot){
  const {slab,panel,arch}=kit
  const wall='#e5c987',trim='#efe0bd',tile='#9a5a41',front=-15.5
  slab(wall,2,foot,-3,10.6,9.6-foot,25)
  saddle(kit,wall,tile,2,9.6,-3,10.6,25,3,false,1)
  // Lower chancel, blind panel and half-round window facing the towpath.
  slab(wall,2,foot,12.8,9.4,8.8-foot,7)
  saddle(kit,wall,tile,2,8.8,12.8,9.4,7,2.6)
  panel(trim,2,1.4,16.45,6.6,7)
  panel(wall,2,1.7,16.55,6,6.4)
  arch(2,5.2,16.65,2.6,1.3)
  panel(trim,2,0,front-.1,2.8,4.6)
  panel('#4c3728',2,0,front-.2,1.9,3.8)
  panel('#3f4442',2,5.8,front-.1,2,3)
  both(s=>row(kit,{at:2+s*5.3,out:s,side:true,mid:-2,span:14,n:2,y:5.4,w:1.3,h:2.6}))
  // Gabled porch to the canal side.
  slab(wall,8.1,foot,-7.5,2.2,3.2-foot,3.6)
  saddle(kit,wall,tile,8.1,3.2,-7.5,2.4,3.8,1.1,true,.3)
  arch(9.3,0,-7.5,1.9,2.9,true)
  // Farm lean-to and sacristy along the south wall.
  slab('#dcc7a0',-5.8,foot,3,5.4,3.2-foot,22)
  lean(kit,'#dcc7a0',tile,-3.2,5.6,-8.9,3,-8.4,14.4)
  row(kit,{at:-8.5,out:-1,side:true,mid:3,span:20,n:4,y:.8,w:1.1,h:1.6})
  // Slim bell tower with its tiled spire.
  const x=-4.6,z=-11.5
  slab(wall,x,foot,z,2.9,15.4-foot,2.9)
  belfry(kit,wall,trim,x,15.6,z,2.6,4.6,1.2)
  lathe(kit,'#7a5140',x,z,[[1.7,20.8],[1,21.8],[0,25]],4)
  finial(kit,x,24.8,z,1.8)
}

function alari(kit,foot){
  const {slab,hip,arch,panel,chimney,shadow}=kit
  const wall='#dfa944',trim='#c98d37',tile='#9c4f38',stone='#d8cbb2'
  const bays=(at,out,mid,n,span,side)=>{
    for(const [y,h] of [[1.8,3.4],[8.6,3.6],[14.8,2]])row(kit,{at,out,mid,n,span,side,y,w:1.4,h,frame:trim})
  }
  // Garden block: end pavilions, recessed loggias and a projecting centre.
  slab(wall,0,foot,-17,53,18-foot,18)
  hip(0,18,-17,53,18,3.4,tile)
  slab(trim,0,7.4,-26.1,53.2,.6,.5)
  slab(wall,0,foot,-26.6,11,18-foot,5)
  slab(wall,0,17.6,-23.5,11,5.4,11)
  hip(0,23,-23.5,11,11,1.8,tile)
  bays(-29.1,-1,0,3,9.6)
  row(kit,{at:-29.1,out:-1,span:4,n:1,y:19.4,w:1.6,h:2,frame:trim})
  for(const y of [7.4,17.4,22.5])slab(trim,0,y,-26.6,11.5,.6,5.4)
  both(s=>{
    slab(wall,s*25,foot,-17.5,6.4,18-foot,22)
    hip(s*25,18,-17.5,6.4,22,2,tile)
    bays(-28.5,-1,s*25,1,4)
    bays(-26,-1,s*16,3,10.5)
    bays(s*28.2,s,-17.5,5,20,true)
    arch(s*7.6,0,-26.12,3.4,7,false,trim)
    arch(s*7.6,.4,-26.2,2.8,6.3)
    panel(shadow,s*7.6,8.4,-26.15,3,8.2)
    slab(trim,s*7.6,8,-26.4,3.4,1.1,.6)
    slab(stone,s*7.6,18,-25.4,3.8,1.4,1)
    lathe(kit,stone,s*9.2,-25.4,[[.5,19.4],[.9,20.6],[.3,21],[.5,21.8],[0,22.2]],5)
    for(const x of [13,21])chimney(s*x,19.4,-16,2.6,'#cf9a4b',1.2,1.2)
    // Lower wings frame the court of honour.
    slab(wall,s*23,foot,12,10.4,13-foot,40)
    hip(s*23,13,12,10.4,40,2.8,tile)
    for(const y of [1.8,8])row(kit,{at:s*17.8,out:-s,side:true,mid:12,span:36,n:8,y,w:1.4,h:3,frame:trim})
    for(const y of [1.8,8])row(kit,{at:s*28.2,out:s,side:true,mid:12,span:36,n:8,y,w:1.4,h:3})
    for(const y of [1.8,8])row(kit,{at:32,out:1,mid:s*23,span:9,n:2,y,w:1.4,h:3,frame:trim})
    // Court wall and rusticated gate piers with lead vases.
    slab(wall,s*10.6,foot,31.4,14.6,2.4-foot,.7)
    slab('#a9794a',s*3,foot,31.4,1.8,6.4-foot,1.8)
    lathe(kit,'#4b4a45',s*3,31.4,[[.7,6.4],[.3,7],[.8,7.8],[0,9]],5)
  })
  // Arcaded portico on the court, wide and narrow bays by turns.
  for(const [x,w,h] of [[0,3.2,6.6],[-3.3,1.8,6],[3.3,1.8,6],[-6.6,3.2,6.6],[6.6,3.2,6.6]]){
    arch(x,.8,-7.88,w+.6,h+.3,false,trim)
    arch(x,.8,-7.8,w,h)
  }
  for(const [y,h] of [[8.6,3.6],[14.8,2]])row(kit,{at:-8,out:1,span:34,n:9,y,w:1.4,h,frame:trim})
  slab(stone,0,foot,-6.8,8,.8-foot,2.4)
}

function gorgonzola(kit,foot){
  const {slab,panel,arch,b,hip,shadow}=kit
  const wall='#f1e3c2',stone='#cbbda1',tile='#8f5a45',front=-32
  // Portico of four giant columns, raised on steps, with the tall front behind.
  slab(stone,0,foot,front+3,17,1.8-foot,7.4)
  slab(stone,0,foot,front-1.4,13,.9-foot,1.6)
  both(s=>{
    for(const x of [2.5,7.2])kit.drum(s*x,1.8,front+.6,.8,9.2,'#d8c3b0',8)
    for(const x of [2.5,7.2])slab(stone,s*x,10.6,front+.6,2,.9,2)
    slab(wall,s*7.4,1.8,front+4.6,1.4,9.6,4)
  })
  slab(wall,0,11.4,front+3,16.6,2.2,7)
  slab(stone,0,13.4,front+2.9,17.6,.7,8)
  panel(shadow,0,12,front-.6,11,.6)
  slab(wall,0,foot,front+8,15.4,20-foot,4)
  panel('#5c3b2c',0,1.8,front+5.9,3,6.4)
  both(s=>arch(s*4.8,1.8,front+5.9,1.9,4))
  slab(stone,0,19.5,front+7.9,16.6,.7,4.8)
  saddle(kit,wall,tile,0,20.2,front+8,15.4,4.4,3.6)
  arch(0,16.6,front+5.65,5.2,4.6,false,stone)
  arch(0,16.8,front+5.55,4.2,3.9,false,'#a9a28f')
  panel('#8a8f86',0,14.2,front+5.6,2.8,2.4)
  both(s=>{
    arch(s*4.9,15,front+5.7,1.5,3,false,shadow)
    for(const x of [3.1,6.8])slab(stone,s*x,14.2,front+5.8,.8,5.4,.4)
    // Lower porticoes run out to the two vaulted exedras, the Serbelloni
    // mausoleum and the forecourt of the Trinità oratory.
    slab(wall,s*11,foot,front+4.4,6.4,8.2-foot,5)
    slab(stone,s*11,8,front+4.4,6.6,.6,5.6)
    for(const x of [9.5,12.5])arch(s*x,1.2,front+1.8,2.2,5,false,shadow)
    slab(wall,s*22,foot,front+6,16,8.4-foot,11.6)
    saddle(kit,wall,tile,s*22,8.6,front+6,16.4,11.6,4.2)
    slab(stone,s*22,8,front+.6,16.6,.8,1)
    b.face(stone,[s*22-8.6,8.7,front-.2],[s*22+8.6,8.7,front-.2],[s*22,13.1,front-.2])
    b.face(wall,[s*22-6.4,9.1,front-.3],[s*22+6.4,9.1,front-.3],[s*22,12.3,front-.3])
    arch(s*22,.8,front-.4,10.6,9.8,false,stone)
    arch(s*22,.8,front-.5,9.4,9.2,false,'#5b5348')
    for(const u of [-6.6,6.6]){
      slab(stone,s*22+u,0,front,2.6,8.2,.7)
      arch(s*22+u,2.4,front-.45,1.3,3)
    }
    arch(s*30.1,1,front+6,5,6.6,true)
  })
  // Church body, stepping up to the octagonal crossing and its lantern.
  slab(wall,0,foot,-1,28,14.4-foot,44)
  both(s=>{
    lean(kit,wall,tile,s*8.4,17,s*14.6,14.4,-23,21)
    row(kit,{at:s*14,out:s,side:true,mid:-1,span:40,n:5,y:9.6,w:2.4,h:2.8,round:true})
    slab(wall,s*8.6,foot,-18,5.4,18-foot,7)
    hip(s*8.6,18,-18,5.4,7,1.4,tile)
  })
  slab(wall,0,14,-1,17,5,44)
  saddle(kit,wall,tile,0,19,-1,17,44,2.6)
  lathe(kit,wall,0,-1,[[11.6,13],[11.6,23.4]])
  lathe(kit,stone,0,-1,[[11.6,22.7],[12.2,22.9],[12.2,23.5]])
  lathe(kit,tile,0,-1,[[12.4,23.5],[2.6,27]])
  spread(4,2*PI,a=>{
    const s=Math.round(sin(a+PI/4)),c=Math.round(cos(a+PI/4))
    arch(s*11.72,20,-1+c*11.72,1.8,1.8,!!s)
  })
  lathe(kit,wall,0,-1,[[2.5,26.4],[2.5,31.4]])
  lathe(kit,'#54504a',0,-1,[[3.1,31.3],[2.9,31.9],[.6,32.8],[.7,33.6],[0,34.1]])
  both(s=>{
    panel(shadow,0,27.8,-1+s*2.6,1.4,2.8)
    panel(shadow,s*2.6,27.8,-1,1.4,2.8,true)
  })
  finial(kit,0,34,-1,2.8)
  slab(wall,0,foot,23.5,16,16-foot,5)
  saddle(kit,wall,tile,0,16,23,16,5,3)
  lathe(kit,wall,0,26,[[8,foot],[8,16]],12)
  lathe(kit,tile,0,26,[[8.6,16],[0,19]],12)
  // Moraglia's bell tower: banded stone below, plaster and quoins above.
  const x=17.6,z=16
  slab('#b9aa90',x,foot,z,7,20-foot,7)
  for(const y of [4,8,12,16])slab('#a8997f',x,y,z,7.15,.35,7.15)
  slab(stone,x,20,z,7.6,.8,7.6)
  slab(wall,x,20.8,z,6.6,14.2,6.6)
  for(const u of [-3,3])for(const v of [-3,3])slab(stone,x+u,20.8,z+v,1,14.2,1)
  clock(kit,x,31.4,z,6.7,1.6)
  both(s=>{
    arch(x,23,z+s*3.4,1.9,3.8,false,stone)
    arch(x+s*3.4,23,z,1.9,3.8,true,stone)
  })
  belfry(kit,'#c4b69b',stone,x,35.2,z,6.2,8.6,2.6)
  slab(stone,x,44.3,z,5.6,1.4,5.6)
  for(const u of [-2.9,2.9])for(const v of [-2.9,2.9])statue(kit,x+u,44.3,z+v,2.8,stone)
  lathe(kit,wall,x,z,[[2,45.6],[2,48.6]])
  lathe(kit,'#4e504d',x,z,[[2.3,48.5],[2,50.2],[.9,51.4],[0,51.8]])
  finial(kit,x,51.6,z,2.6)
}

function ospedale(kit,foot){
  const {slab,panel,arch,hip,b,chimney}=kit
  const wall='#dcc18a',stone='#dccdb0',tile='#a4553d'
  // Central pavilion with four columns under the hospital's name.
  slab(wall,0,foot,-1,19.4,16-foot,42)
  slab(stone,0,foot,-21.2,20.4,1-foot,3)
  slab(stone,0,11.4,-21.4,20.4,1.6,2.4)
  panel('#6d5b45',0,11.8,-22.75,11,.7)
  slab(stone,0,13,-21.6,14,3.4,1.4)
  slab(stone,0,16,-21.4,20.2,.6,2)
  slab(stone,0,16.5,-21.4,10,.8,1.6)
  hip(0,16.4,1,19.4,40,3.4,tile)
  both(s=>{
    for(const x of [3.2,6.6])kit.drum(s*x,1,-22.6,.75,10.4,'#d9c6b6',8)
    slab(stone,s*9.2,0,-22.1,1.2,11.4,.4)
    panel(stone,s*4.9,13.6,-22.45,2.6,2)
    arch(s*4.9,2.6,-22.15,1.5,3.6)
  })
  arch(0,1,-22.12,4.8,8.6,false,stone)
  arch(0,1,-22.25,3.2,6)
  // The lead dome over the round hall behind the entrance.
  lathe(kit,wall,0,4,[[6,17],[6,20.4]],12)
  lathe(kit,'#6d747a',0,4,[[6.5,20.3],[6,22.2],[4.4,24],[2,25],[.9,25.2],[.9,26.4],[0,27]],12)
  both(s=>{
    // Wards behind a terrace on open arcades, chapels at the outer ends.
    slab(wall,s*19.6,foot,0,20.4,12.4-foot,18)
    hip(s*19.6,12.4,0,20.4,18,2.6,tile)
    slab(stone,s*19.6,foot,-11.4,20.4,7.4-foot,5)
    slab(stone,s*19.6,7.4,-13.7,20.4,1.1,.4)
    spread(5,20,u=>{
      arch(s*19.6+u,.4,-14.02,3,5.8)
      arch(s*19.6+u,8.6,-9.12,1.4,2.6)
    })
    row(kit,{at:9,out:1,mid:s*19.6,span:20,n:6,y:1.6,w:1.5,h:2.8,frame:stone})
    row(kit,{at:9,out:1,mid:s*19.6,span:20,n:6,y:7.6,w:1.4,h:2.8,round:true})
    slab(wall,s*37.6,foot,-1,16.4,11.6-foot,46)
    slab(stone,s*37.6,6,-1,16.8,.5,46.4)
    slab(stone,s*37.6,11.2,-1,17,.7,46.6)
    hip(s*37.6,11.8,-1,16.4,46,3,tile)
    row(kit,{at:s*45.8,out:s,side:true,mid:-1,span:44,n:9,y:1.8,w:1.4,h:2.8,frame:stone})
    row(kit,{at:s*45.8,out:s,side:true,mid:-1,span:44,n:9,y:7.6,w:1.5,h:2.8,round:true})
    row(kit,{at:s*29.4,out:-s,side:true,mid:14,span:12,n:3,y:7.6,w:1.5,h:2.8,round:true})
    b.face(stone,[s*37.6-8.8,11.9,-24.4],[s*37.6+8.8,11.9,-24.4],[s*37.6,15.6,-24.4])
    b.face(tile,[s*37.6-8.8,11.9,-24.4],[s*37.6,15.6,-24.4],[s*37.6,15.6,-14])
    b.face(tile,[s*37.6+8.8,11.9,-24.4],[s*37.6,15.6,-24.4],[s*37.6,15.6,-14])
    arch(s*37.6,.6,-24.2,4,6.8,false,stone)
    arch(s*37.6,.6,-24.3,2.8,5.8)
    for(const u of [-7,-3.6,3.6,7])slab(stone,s*37.6+u,0,-24.1,.9,11.2,.3)
    chimney(s*20,14,2,2.8,'#c98f6c',1.2,1.2)
    chimney(s*37.6,13.6,8,2.8,'#c98f6c',1.2,1.2)
  })
  row(kit,{at:20,out:1,span:16,n:4,y:2,w:1.6,h:3.2,frame:stone})
  row(kit,{at:20,out:1,span:16,n:4,y:9,w:1.6,h:3,frame:stone})
}

function melzo(kit,foot){
  const {slab,panel,arch,b}=kit
  const brick='#ce9563',dark='#8f4f38',stone='#d8cbb3',tile='#a35c42',front=-23.5
  // Broad brick gable, one storey higher than the chapels behind it.
  slab(brick,0,foot,front+2.6,22.4,13.6-foot,5)
  slab(brick,0,foot,-3,17,13.6-foot,35)
  saddle(kit,brick,tile,0,13.6,front+18.8,22.4,37.4,4.8,false,.3)
  slab(stone,0,foot,front+2.5,22.8,1.4-foot,5.2)
  for(const s of [-1,1]){
    // Dentilled eaves follow the gable.
    b.face(dark,[s*11.6,12.7,front-.12],[0,17.7,front-.12],[0,18.7,front-.12],[s*11.6,13.7,front-.12])
    b.face(stone,[s*11.6,13.4,front-.2],[0,18.4,front-.2],[0,18.75,front-.2],[s*11.6,13.75,front-.2])
    slab(brick,s*3.1,1.2,front-.05,.9,15.6,.4)
    slab(brick,s*10.7,1.2,front-.05,1.1,12.4,.4)
    arch(s*6.9,4.4,front-.1,2.6,7.4,false,'#cf9d80')
    arch(s*6.9,4.6,front-.2,1.6,6.6,false,'#46545a')
    slab(stone,s*10.6,13.6,front+.7,1.2,.9,1.2)
    lathe(kit,brick,s*10.6,front+.7,[[.45,14.5],[.45,16.2],[.7,16.4],[0,18.4]],6)
    // Chapels between deep stepped buttresses.
    slab(brick,s*9.7,foot,-1.6,2.8,6.8-foot,33)
    lean(kit,brick,tile,s*8.4,8.6,s*11.3,6.7,-18,15)
    spread(7,34,u=>{
      const z=-1.6+u+2.2
      arch(s*8.6,9.6,z-2.4,1.4,1.4,true,stone)
      arch(s*8.7,9.8,z-2.4,1,1,true)
      if(z>14)return
      slab(brick,s*9.9,foot,z,2.9,11.4-foot,.9)
      b.face(tile,[s*8.4,13,z-.6],[s*8.4,13,z+.6],[s*11.6,11.3,z+.6],[s*11.6,11.3,z-.6])
      for(const v of [-.45,.45])b.face(brick,[s*8.4,11.3,z+v],[s*8.4,13,z+v],[s*11.35,11.35,z+v])
    })
  }
  slab(stone,0,18.2,front+.7,1.4,1,1.2)
  lathe(kit,brick,0,front+.7,[[.5,19.2],[.5,21],[.8,21.2],[0,23.4]],6)
  finial(kit,0,23.2,front+.7,1.4)
  const disc=(r,off,c)=>b.face(c,...Array.from({length:14},(_,i)=>
    [r*cos(i*PI/7),12.6+r*sin(i*PI/7),front-off]))
  disc(2.4,.28,'#cf9d80')
  disc(1.6,.36,'#5a5650')
  panel(stone,0,0,front-.28,5,7.8)
  arch(0,4.6,front-.36,4.4,2.9,false,'#cf9d80')
  arch(0,4.9,front-.44,3,2,false,stone)
  panel('#4a3427',0,0,front-.44,2.9,4.8)
  // Side porch on the east, small chapel and door on the west.
  slab(brick,13,foot,-3,3.6,5-foot,5)
  saddle(kit,brick,tile,13,5,-3,3.6,5,1.4,true,.3)
  arch(14.9,0,-3,3.2,4.8,true)
  slab(brick,-13,foot,-14,4,4.6-foot,7)
  lean(kit,brick,tile,-11,6,-15.4,4.5,-17.6,-10.4)
  arch(-13,2,front+5.9,2,1.8)
  // Polygonal choir, sacristy and the older Romanesque bell tower.
  lathe(kit,brick,0,17,[[6,foot],[6,11]])
  lathe(kit,tile,0,17,[[6.6,10.9],[0,14]])
  slab(brick,10.2,foot,18.4,9.4,5.4-foot,8)
  kit.hip(10.2,5.4,18.4,9.4,8,1.8,tile)
  const x=-8.4,z=19
  slab('#bd8659',x,foot,z,4.6,20-foot,4.6)
  for(const y of [12,15.6])slab(dark,x,y,z,4.8,.35,4.8)
  both(s=>both(u=>{
    arch(x+u*.85,16.6,z+s*2.4,1.2,2.4)
    arch(x+s*2.4,16.6,z+u*.85,1.2,2.4,true)
  }))
  kit.hip(x,20.2,z,4.6,4.6,1.5,tile)
  finial(kit,x,21.4,z,2.4)
}

function trivulzio(kit,foot){
  const {slab,hip,arch,b,chimney}=kit
  const wall='#dfb866',pale='#e8dac0',stone='#cdbfa6',tile='#a3583f'
  // Long yellow front on the square, over a rusticated ground floor.
  slab(wall,5.5,foot,-18,55,13-foot,11)
  slab(stone,5.5,foot,-18,55.4,4.6-foot,11.4)
  slab(stone,5.5,12.6,-18,55.8,.6,11.8)
  hip(5.5,13.2,-18,55,11,3,tile)
  for(const [y,h] of [[1.4,2],[5.8,3],[10,1.8]])for(const [mid,n] of [[21.3,6],[-10.3,6],[5.5,3]])
    row(kit,{at:y<2?-23.7:-23.5,out:-1,mid,span:n*3.7,n,y,w:1.5,h,frame:pale,dark:y>9?'#b98f4c':undefined})
  slab(stone,5.5,13,-23.6,13,.7,1.6)
  b.face(stone,[-1.3,13.6,-24.3],[12.3,13.6,-24.3],[5.5,17,-24.3])
  b.face(wall,[1,14,-24.4],[10,14,-24.4],[5.5,16.2,-24.4])
  for(const x of [-1.3,12.3])b.face(tile,[x,13.6,-24.3],[5.5,17,-24.3],[5.5,17,-18],[x,13.6,-18])
  for(const x of [-.4,3.6,7.4,11.4])lathe(kit,pale,x,-23.7,[[.6,4.6],[.5,12.8]],6)
  // The square corner tower left from the castle.
  slab('#c9ab8c',-27.6,foot,-18.6,10.6,20-foot,10.6)
  slab('#bd9066',-27.6,foot,-18.6,10.9,3-foot,10.9)
  hip(-27.6,20,-18.6,10.6,10.6,3,tile)
  both(s=>{
    row(kit,{at:-18.6+s*5.3,out:s,mid:-27.6,span:9,n:3,y:17.6,w:1.1,h:1.2})
    row(kit,{at:-27.6+s*5.3,out:s,side:true,mid:-18.6,span:9,n:3,y:17.6,w:1.1,h:1.2})
    row(kit,{at:-18.6+s*5.3,out:s,mid:-27.6,span:4,n:1,y:12,w:1.6,h:3,frame:pale})
    row(kit,{at:-27.6+s*5.3,out:s,side:true,mid:-18.6,span:4,n:1,y:6,w:1.7,h:3.6,frame:pale})
  })
  slab('#4b4a45',-27.6,22.8,-18.6,.2,3,.2)
  // Ranges around the courtyard, with pointed arches on its walls.
  for(const [x,z,w,d,h] of [[28,4,10,33,11],[-26,4,10,34.6,12],[1,19,44,10,11]]){
    slab(pale,x,foot,z,w,h-foot,d)
    hip(x,h,z,w,d,2.6,tile)
  }
  const pointed=(u,at,side)=>{
    const p=(du,y)=>side?[at,y,u+du]:[u+du,y,at]
    b.face('#4a443b',p(-2,0),p(2,0),p(2,2.4),p(1.2,3.8),p(0,4.8),p(-1.2,3.8),p(-2,2.4))
  }
  spread(4,24,u=>{
    pointed(1+u*1.6,13.85,false)
    pointed(1+u,22.85,true)
    pointed(1+u,-20.85,true)
  })
  row(kit,{at:14,out:-1,mid:1,span:40,n:6,y:6.6,w:1.3,h:2.4,dark:'#5a5142'})
  row(kit,{at:24,out:1,mid:1,span:40,n:9,y:6.6,w:1.3,h:2.4,dark:'#5a5142'})
  row(kit,{at:33,out:1,side:true,mid:4,span:30,n:7,y:6.6,w:1.3,h:2.4,dark:'#5a5142'})
  row(kit,{at:-31,out:-1,side:true,mid:8,span:22,n:5,y:7.4,w:1.3,h:2.4,dark:'#5a5142'})
  // Baroque carriage gate beside the tower.
  slab(pale,-31,0,-8,.8,11.6,8.4)
  arch(-31.5,0,-8,3,4.6,true)
  arch(-31.5,8.8,-8,3,1.8,true)
  both(s=>arch(-31.5,.4,-8+s*2.8,1.2,3.4,true,stone))
  for(const x of [-8,16])chimney(x,14.6,-16,2.6,'#c7966a',1.2,1.2)
}

export default objectDetails(plans,{
  'Bollate':{church:bollateChurch,other:arconati},
  'Cinisello Balsamo':{church:cinisello,other:ghirlanda},
  'Sesto San Giovanni':{church:sesto,other:campari},
  'Cernusco sul Naviglio':{church:santuario,other:alari},
  'Gorgonzola':{church:gorgonzola,other:ospedale},
  'Melzo':{church:melzo,other:trivulzio},
})
