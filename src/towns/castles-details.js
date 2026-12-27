import * as T from 'three'

// Outlines are traced as [east,north] in metres from the plan origin, and
// heights are above the local zero passed to survey(). Bearings turn
// anticlockwise from east.
const {PI,cos,sin,floor,ceil,min,max,hypot,atan2}=Math
const grey='#a39a87',warm='#b8a98a',granite='#958f83',brick='#a9583d',edge='#b9ad98'
const slate='#716e6a',tile='#b45f3d',turf='#7f9250',dark='#3b322c'

function inside(points,e,n){
  let odd=false
  points.forEach(([a,c],i)=>{
    const [d,f]=points[(i+1)%points.length]
    if((c>n)!==(f>n)&&e<a+(d-a)*(n-c)/(f-c))odd=!odd
  })
  return odd
}

function survey(kit,base){
  const {b,random}=kit
  const land=(e,n)=>kit.ground(e,-n)-base
  const P=(e,y,n)=>[e,y,-n]

  function box(color,e,n,w,d,low,top,turn=0,stone=true){
    const start=b.p.length
    b.box(color,e,(low+top)/2,-n,w,top-low,d,turn)
    if(stone)b.masonry(start)
  }
  const toward=(e,n,turn,u,v)=>[e+u*cos(turn)-v*sin(turn),n+u*sin(turn)+v*cos(turn)]

  // Ghibelline merlons have a notch cut from the top.
  function merlon(color,e,n,turn,y,swallow,w=1.35,t=.75,h=1.7){
    if(!swallow)return box(color,e,n,w,t,y,y+h,turn)
    const start=b.p.length
    const at=(u,v,z)=>{const [a,c]=toward(e,n,turn,u,v);return P(a,y+z,c)}
    for(const s of [-1,1]){
      const u=s*w/2
      for(const v of [-t/2,t/2])b.face(color,at(0,v,0),at(u,v,0),at(u,v,h+.35),at(0,v,h-.6))
      b.face(color,at(u,-t/2,0),at(u,t/2,0),at(u,t/2,h+.35),at(u,-t/2,h+.35))
      b.face(color,at(0,-t/2,h-.6),at(0,t/2,h-.6),at(u,t/2,h+.35),at(u,-t/2,h+.35))
    }
    b.masonry(start)
  }
  function merlons(color,[a,b1],[c,d],y,swallow,skip=0){
    const length=hypot(c-a,d-b1),turn=atan2(d-b1,c-a),count=max(1,floor(length/2.7))
    for(let i=0;i<count;i++){
      if(skip&&random()<skip)continue
      const t=(i+.5)/count
      merlon(color,a+(c-a)*t,b1+(d-b1)*t,turn,y,swallow)
    }
  }

  // A wall follows the ground at a height, or keeps a level top.
  function wall(color,points,{h=7,top=null,thick=1.7,crown=true,swallow=false,ruin=0,corbel=false}={}){
    points.slice(1).forEach(([c,d],k)=>{
      const [a,f]=points[k],length=hypot(c-a,d-f),turn=atan2(d-f,c-a)
      const parts=ceil(length/(ruin?5:8))
      for(let i=0;i<parts;i++){
        const p=[a+(c-a)*i/parts,f+(d-f)*i/parts],q=[a+(c-a)*(i+1)/parts,f+(d-f)*(i+1)/parts]
        const e=(p[0]+q[0])/2,n=(p[1]+q[1])/2,low=min(land(...p),land(...q),land(e,n))
        const y=(top??land(e,n)+h)-ruin*random()
        box(color,e,n,length/parts+(i===0||i===parts-1?thick*.6:.05),thick,low-5,y,turn)
        if(corbel)box(edge,e,n,length/parts,thick+.9,y-1.1,y-.05,turn)
        if(crown)merlons(color,p,q,y-.1,swallow,ruin?.4:0)
      }
    })
  }

  // Filled ground inside a retaining wall. The terrain grid is coarser than
  // the courts, so each needs its own level surface.
  function court(color,points,top=null,cap=turf){
    const heights=points.map(p=>land(...p))
    if(top===null){
      const es=points.map(p=>p[0]),ns=points.map(p=>p[1])
      top=max(...heights)
      for(let e=min(...es);e<max(...es);e+=4)for(let n=min(...ns);n<max(...ns);n+=4)
        if(inside(points,e,n))top=max(top,land(e,n))
      top+=.8
    }
    const start=b.p.length
    points.forEach(([a,c],i)=>{
      const j=(i+1)%points.length,[d,f]=points[j]
      b.face(color,P(a,heights[i]-6,c),P(d,heights[j]-6,f),P(d,top,f),P(a,top,c))
    })
    b.masonry(start)
    const flat=points.map(p=>new T.Vector2(...p))
    for(const face of T.ShapeUtils.triangulateShape(flat,[]))
      b.face(cap,...face.map(i=>P(points[i][0],top,points[i][1])))
    return top
  }

  function hip(color,e,n,w,d,y,h,turn=0){
    const a=w/2+.6,f=d/2+.6,r=min(a,f)
    const at=(u,v,z)=>{const [x,m]=toward(e,n,turn,u,v);return P(x,z,m)}
    const c=[at(-a,-f,y),at(a,-f,y),at(a,f,y),at(-a,f,y)]
    const u=a>f?at(-a+r,0,y+h):at(0,-f+r,y+h),v=a>f?at(a-r,0,y+h):at(0,f-r,y+h)
    const start=b.p.length
    if(a>f){
      b.face(color,c[0],c[1],v,u);b.face(color,c[1],c[2],v)
      b.face(color,c[2],c[3],u,v);b.face(color,c[3],c[0],u)
    }else{
      b.face(color,c[0],c[1],u);b.face(color,c[1],c[2],v,u)
      b.face(color,c[2],c[3],v);b.face(color,c[3],c[0],u,v)
    }
    b.roof(start)
    box('#5c4a3c',e,n,2*a,2*f,y-.3,y,turn,false)
  }

  // An opening on a wall. The bearing points out of the wall.
  function opening(e,n,out,y,w=1.1,h=2,{pointed=false,lit=false,color=dark}={}){
    const at=(u,z)=>P(e+.1*cos(out)-u*sin(out),y+z,n+.1*sin(out)+u*cos(out))
    const r=w/2,points=[at(-r,0),at(r,0)]
    if(pointed)points.push(at(r,h-w*.85),at(r*.62,h-w*.3),at(0,h),at(-r*.62,h-w*.3),at(-r,h-w*.85))
    else for(let i=0;i<=6;i++)points.push(at(r*cos(PI*i/6),h-r+r*sin(PI*i/6)))
    b.face(color,...points)
    if(lit)b.lights.push(e+.3*cos(out),y+h/2,-(n+.3*sin(out)),0)
  }

  // A square tower or a range of rooms. `rows` lists [height,width,opening
  // height,spacing] for windows on the chosen sides: 0 east, 1 north, 2 west, 3 south.
  function block(color,e,n,w,d,top,{turn=0,low=null,crown=false,swallow=false,roof=0,cover=tile,
    corbel=false,rows=[],sides=[0,1,2,3],pointed=false,lit=false}={}){
    const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>toward(e,n,turn,u*w/2,v*d/2))
    low??=min(...corners.map(c=>land(...c)))-5
    box(color,e,n,w,d,low,top,turn)
    const grow=corbel?.55:0
    if(corbel)box(edge,e,n,w+2*grow,d+2*grow,top-1.3,top-.02,turn)
    if(crown){
      const at=(u,v)=>toward(e,n,turn,u*(w/2+grow-.4),v*(d/2+grow-.4))
      const ring=[at(-1,-1),at(1,-1),at(1,1),at(-1,1)]
      ring.forEach((p,i)=>merlons(color,p,ring[(i+1)%4],top-.05,swallow))
    }
    if(roof)hip(cover,e,n,w,d,top,roof,turn)
    for(const side of sides)for(const [y,width,height,spacing] of rows){
      const along=side%2?w:d,reach=side%2?d/2:w/2,out=turn+side*PI/2
      const count=max(1,floor((along-1)/spacing))
      for(let i=0;i<count;i++){
        const u=((i+.5)/count-.5)*along
        opening(e+reach*cos(out)-u*sin(out),n+reach*sin(out)+u*cos(out),out,y,width,height,{pointed,lit})
      }
    }
  }

  function drum(color,e,n,r,top,{batter=0,crown=false,swallow=false,corbel=false,roof=0,cover=slate,rows=[],lit=false,facets=16}={}){
    const at=(i,q,y)=>P(e+q*cos(2*PI*i/facets),y,n+q*sin(2*PI*i/facets))
    let low=Infinity
    for(let i=0;i<8;i++)low=min(low,land(e+r*cos(i*PI/4),n+r*sin(i*PI/4)))
    const start=b.p.length,sill=low+4
    const ring=(q,y,s,z)=>{for(let i=0;i<facets;i++)b.face(color,at(i,q,y),at(i+1,q,y),at(i+1,s,z),at(i,s,z))}
    ring(r+batter,low-5,r,batter?sill:top)
    if(batter)ring(r,sill,r,top)
    const R=corbel?r+.6:r
    if(corbel){ring(r,top-3.4,R,top-2.4);ring(R,top-2.4,R,top)}
    b.face(color,...Array.from({length:facets},(_,i)=>at(i,R,top)))
    b.masonry(start)
    if(crown)for(let i=0,m=floor(2*PI*R/2.7);i<m;i++){
      const a=2*PI*i/m
      merlon(color,e+(R-.4)*cos(a),n+(R-.4)*sin(a),a+PI/2,top-.05,swallow)
    }
    if(roof){
      const y=top+(crown?1.75:0),tiles=b.p.length
      for(let i=0;i<facets;i++)b.face(cover,at(i,R+.5,y),at(i+1,R+.5,y),P(e,y+roof,n))
      b.roof(tiles)
    }
    for(const [y,w,h,count] of rows)for(let i=0;i<count;i++){
      const a=2*PI*(i+.5)/count
      opening(e+r*cos(a),n+r*sin(a),a,y,w,h,{lit})
    }
  }
  return {box,wall,court,hip,opening,block,drum,merlons,land,toward,P}
}

// The bare keep fills one corner of a tight inner wall on the summit.
function baradello(kit){
  const base=215,{wall,block,court,opening}=survey(kit,base)
  const outer=[[-9,-23],[-14,-22],[-18,-1],[-13,8],[12,17],[16,6],[17,-7],[13,-23],[1,-19],[-9,-23]]
  const y=court(warm,outer.slice(0,-1))
  wall(warm,outer,{top:y+3.5,ruin:1.6,thick:1.3})
  wall(warm,[[1,-19],[13,-23],[17,-7],[5,-3],[1,-19]],{top:y+9.5,ruin:1})
  const turn=-.245
  block(warm,9,-13,8.4,8.4,y+27.5,{turn})
  // Broken stumps of the parapet remain along the wall head.
  for(const [u,v,w,d,h] of [[-3.7,0,1,8.4,.8],[0,-3.7,5,1,1.2],[3.7,1.6,1,5,.7],[-3.6,-3.6,1.6,1.6,2]]){
    const [e,n]=[9+u*cos(turn)-v*sin(turn),-13+u*sin(turn)+v*cos(turn)]
    kit.b.box(warm,e,y+27.5+h/2,-n,w,h,d,turn)
  }
  for(let i=0;i<4;i++){
    const out=turn+i*PI/2,e=9+4.2*cos(out),n=-13+4.2*sin(out)
    opening(e,n,out,y+21,.9,1.8)
    opening(e+1.4*sin(out),n-1.4*cos(out),out,y+14,.45,1.3)
  }
  kit.finish('Castel Baradello',0,base,0)
}

// A long terrace on the spur above Somasca, with the gate tower at its east
// end, Sant'Ambrogio against the western wall and the cross on its rock.
function innominato(kit){
  const base=171,{wall,block,court,opening,box,hip}=survey(kit,base)
  const rim=[[-34,18],[-45,10],[-35,2],[-12,-1],[28,-9],[38,-5],[34,9],[15,11],[0,11],[-17,20],[-27,26],[-34,18]]
  const y=court(grey,rim.slice(0,-1))
  wall(grey,rim,{top:y+1.3,thick:1.1,crown:false,ruin:.4})
  wall(grey,[[-15,-1],[-24,1],[-34,3]],{top:y+7.5,crown:false,ruin:1.8,thick:1.5})
  block(grey,31,-3,8,8,y+8.5,{turn:-.2,crown:true})
  const out=PI-.2,front=[31+4*cos(out),-3+4*sin(out)]
  opening(...front,out,y,2.4,4.4,{pointed:true})
  for(const s of [-2.8,2.8])opening(front[0]-s*sin(out),front[1]+s*cos(out),out,y+2,.8,1.9,{pointed:true})
  const e=-9,n=2,turn=1.4
  block('#b9b0a0',e,n,9,6.6,y+6,{turn})
  hip('#8d8074',e,n,9,6.6,y+6,2.6,turn)
  opening(e+4.5*cos(turn),n+4.5*sin(turn),turn,y+.9,1.7,3.2)
  opening(e+4.5*cos(turn),n+4.5*sin(turn),turn,y+4.4,1.2,1.2)
  box('#8d877d',-26,12,5,4,y-1,y+1.1,.5)
  box('#81654b',-26,12,.45,.45,y+1,y+10.5,.4,false)
  box('#81654b',-26,12,4.6,.45,y+8,y+8.5,.4,false)
  kit.finish("Castello dell'Innominato",0,base,0)
}

// The Spanish fort was already a ruin in 1900. Its bastioned rim still
// follows the hill of Montecchio Est, with roofless quarters inside.
function fuentes(kit){
  const base=67,{wall,opening,land,box}=survey(kit,base),stone='#99917f'
  wall(stone,[[-147,-37],[-145,-49],[-135,-48],[-133,-71],[-93,-62],[-91,-55],[-81,-56],[-76,-40],[-67,-50],
    [-26,-51],[57,-47],[67,-21],[159,-16],[158,24],[126,31],[107,31],[96,21],[85,10],[43,9],[16,49],[-1,53],
    [-61,15],[-52,2],[-82,-18],[-103,-33],[-111,-24],[-147,-37]],{h:5.5,ruin:2.6,crown:false,thick:2.4})
  const ruin=(points,h,fall)=>wall('#b0a58f',[...points,points[0]],{h,ruin:fall,crown:false,thick:.9})
  ruin([[-64,-38],[-12,0],[-5,-10],[-56,-49]],3.6,2.4)
  ruin([[-26,29],[-19,19],[-40,5],[-47,15]],3.8,2.2)
  ruin([[41,-29],[42,-35],[19,-40],[19,-34]],3.4,2)
  ruin([[4,42],[24,14],[14,7],[-2,30]],5.5,2.6)
  ruin([[-19,19],[-27,30],[-18,36],[-11,25]],8.5,2.2)
  // The outer gate, seen on the approach from the west.
  const y=land(-140,-42)
  box('#b0a58f',-140,-46,9,3.4,y-5,y+7.5,PI/2+.1)
  opening(-141.7,-46,PI,y,3.4,5.4)
  opening(-141.7,-50,PI,y+1.4,1.5,3.6)
  kit.finish('Forte di Fuentes',0,base,0)
}

// Red brick quadrangle, rebuilt in Gothic style in the 1870s. The free tower
// stands at the south-west and the older block at the south-east.
function carimate(kit){
  const base=96,{wall,block,court,opening,box,hip,land,merlons}=survey(kit,base)
  const y=court(brick,[[-34,39],[33,43],[33,-44],[-30,-38]],land(-20,-20)+1,'#a99a80')
  const swallow=true,crown=true
  const windows=[[y+1.5,1.2,2.2,5],[y+8,1.8,3.6,5]]
  const range=(e,n,w,d,sides)=>block(brick,e,n,w,d,y+13.5,{rows:windows,sides,pointed:true,lit:true})
  range(-1,-11,46,10,[1,3])
  range(-1,31,46,10,[1,3])
  range(-19,10,10,32,[0,2])
  range(17,10,10,32,[0,2])
  // Tiled roofs sit behind the battlements on the outer walls.
  for(const [e,n,w,d] of [[-1,-11,44,8],[-1,31,44,8],[-19,10,8,40],[17,10,8,40]])hip(tile,e,n,w,d,y+13.4,2.6)
  box(edge,-1,-16.2,46.5,.7,y+12.2,y+13.4)
  for(const p of [[[-24,-16],[22,-16]],[[22,-16],[22,36]],[[22,36],[-24,36]],[[-24,36],[-24,-16]]])
    merlons(brick,...p,y+13.45,swallow)
  box('#d8c9ae',-6,-17,9,1.7,y+7,y+7.5,0,false)
  block(brick,-24,-26,9.5,9.5,y+28,{crown,swallow,rows:[[y+5,1.8,3.2,9],[y+17,1.1,2,9],[y+24,1.1,2,9]]})
  block(brick,23,-22,18,16,y+15,{rows:[[y+2,1.2,2.4,4.4],[y+6.8,1.5,2.7,4.4],[y+11,1.5,2.7,4.4]],roof:2.4,lit:true})
  block(brick,15.5,-14.5,3,3,y+19,{crown,swallow})
  block(brick,8,-18,8,6,y+12,{roof:2})
  opening(8,-21,-PI/2,y,3.4,5.4)
  wall(brick,[[-19,-28],[4,-28]],{top:y+3.6,thick:1,swallow})
  wall(brick,[[-24,-30],[-24,-38],[33,-44]],{top:y+1.4,thick:.8,crown:false})
  kit.finish('Castello di Carimate',0,base,0)
}

// Two round towers and a square one stand at the corners of the river ranges.
function brivio(kit){
  const base=7,{wall,block,court,drum,box}=survey(kit,base),stone='#a89f8d',cream='#e2cfa8'
  const y=court(stone,[[-22,-6],[17,-18],[25,-10],[33,36],[-14,42],[13,26],[8,0]],null,'#8f9a62')
  const round=[[y+5,1.1,2,8],[y+9.6,1.4,2.4,8]]
  drum(stone,22,-14,6.4,y+13,{batter:.8,rows:round,roof:3,cover:tile,lit:true})
  drum(stone,-24,-3,6.2,y+11.5,{batter:.8,rows:[[y+6,.8,1.5,6]]})
  // The low river range has pointed windows under one long roof.
  const lean=1.43
  block(stone,21,4,26,9,y+9.5,{turn:lean,roof:2.6,rows:[[y+1.5,1,2,4.2],[y+5.4,1.7,3,4.2]],pointed:true,lit:true})
  block(cream,24,24,16,9.5,y+12.5,{turn:lean,roof:2.4,rows:[[y+1,1.1,2.2,3.8],[y+5,1.1,2.2,3.8],[y+9,1.1,2.2,3.8]],lit:true})
  block(stone,28,39,16,13,y+9,{turn:lean})
  block(stone,27,39,11.5,11.5,y+21,{turn:lean,roof:3,rows:[[y+10,1.8,3.2,8],[y+16.5,1.4,2.6,5]]})
  block(cream,-1,-11,34,8,y+7.5,{turn:-.32,roof:2.2,rows:[[y+3,1,2,4]],sides:[1,3],lit:true})
  wall(stone,[[-24,3],[8,3]],{top:y+3,crown:false,thick:.9})
  box('#cdbb98',31,4,4,20,y-3,y+.3,-.1)
  kit.finish('Castello di Brivio',0,base,0)
}

// Rough stone and brick trim round a small hilltop court.
function monguzzo(kit){
  const base=167,{wall,block,court,opening}=survey(kit,base),stone='#a48f78',turn=.52
  const y=court(stone,[[-10,-25],[25,-5],[2,34],[-22,20],[-26,0]],null,'#8b9458')
  const rows=[[y+1.2,1.2,2.4,4.6],[y+6,1.4,3.2,4.6]]
  block(stone,3,-8,34,12,y+10,{turn,roof:2.6,rows,pointed:true,lit:true})
  block(stone,-12.5,-6.5,10,24,y+9,{turn,roof:2.4,rows,pointed:true,lit:true})
  block(stone,8,6,13,16,y+13,{turn,crown:true,swallow:true,corbel:true,rows:[...rows,[y+10,.8,1.4,5]],pointed:true,lit:true})
  block('#b7a286',-6,18,19,12.5,y+12,{turn,roof:3,rows:[[y+1,1.2,2.4,4.5],[y+5,1.1,2.2,4.5],[y+9,1,1.6,4.5]],lit:true})
  // The battlemented gate closes the gap to the older house.
  block(stone,8,18,11,3.2,y+7,{turn:-1.05,crown:true,swallow:true,corbel:true})
  const out=turn,at=[8+1.6*cos(out),18+1.6*sin(out)]
  opening(...at,out,y,3.4,5,{pointed:true})
  block('#b98b68',-17,13,3.6,3.6,y+17,{turn,crown:true,corbel:true,rows:[[y+13,1.2,2.4,3.4]]})
  wall(stone,[[14,-16],[25,-5],[17,9]],{top:y+1.2,crown:false,thick:.8})
  kit.finish('Castello di Monguzzo',0,base,0)
}

// Two wings frame an arcaded court on the north. The square tower rises
// from the west end of the taller range behind.
function casiglio(kit){
  const base=144,{block,court,opening,box,hip}=survey(kit,base),stone='#b0a088',turn=-.21
  const y=court(stone,[[-27,-6],[4,-15],[19,-15],[25,8],[17,35],[-14,42],[-24,20]],null,'#8b9458')
  const rows=[[y+1.2,1.1,2.2,4.4],[y+5.6,1.2,2.4,4.4]]
  block(stone,-9,31,8.5,15,y+9,{turn,rows,roof:2.6,lit:true})
  block(stone,10.5,27,9,16,y+9,{turn,rows,roof:2.6,lit:true})
  block(stone,-2,18,31,11,y+9.6,{turn,rows,sides:[0,2,3],roof:2.8,lit:true})
  // Two tiers of open arches across the back of the court.
  const north=turn+PI/2,e=-2+5.6*cos(north),n=18+5.6*sin(north)
  for(const [z,h] of [[.2,3.8],[5,3.2]])for(let i=-2;i<=2;i++)
    opening(e+(i*2.35+1)*cos(turn),n+(i*2.35+1)*sin(turn),north,y+z,1.9,h)
  box('#d6c7a8',e+cos(turn),n+sin(turn),12,.5,y+4.2,y+4.7,turn,false)
  block('#b9aa90',-7,2,32,12,y+14.5,{turn,rows:[...rows,[y+10.2,1.1,2.1,4.4]],roof:3,lit:true})
  block('#bcae95',14,-2,16,19,y+12,{turn,rows:[...rows,[y+9,1,1.6,4.4]],roof:2.8,lit:true})
  block(stone,-20,4,10,10,y+19.5,{turn,rows:[[y+10,1,2,8],[y+15.6,2.1,2.8,4.6]]})
  hip(tile,-20,4,10.6,10.6,y+19.5,3,turn)
  kit.finish('Castello di Casiglio',0,base,0)
}

// Bellinzona's rock carries the two unequal towers, the long south wing
// and the wall that runs west toward the Ticino.
function castelgrande(kit){
  const base=67,{wall,block,court,opening,land}=survey(kit,base)
  const inner=[[-46,5],[-54,27],[-37,39],[-16,43],[5,31],[45,40],[68,43],[70,24],[94,23],[79,-12],[60,-33],[49,-52],
    [19,-59],[-9,-57],[-24,-30]]
  const y=court(granite,inner)
  wall(granite,[...inner.slice(0,11),[58,-40]],{top:y+5.5,corbel:true})
  wall(granite,[[-9,-57],[-24,-30],[-46,5]],{top:y+5.5,corbel:true})
  // Torre Bianca is slimmer and taller than Torre Nera.
  const slits=h=>[[y+h*.45,.6,1.5,7],[y+h*.7,.6,1.5,7]]
  block('#aaa395',58,26,6.4,7.4,y+27,{crown:true,rows:slits(27)})
  block('#8b857a',15.5,16,10.5,9.5,y+24,{rows:[...slits(24),[y+20.8,1,1.6,3]],roof:2,cover:slate})
  const rooms=[[y+2,1,1.8,5],[y+6,1,1.8,5]]
  block('#a69d8b',3,-26,13,56,y+9.5,{turn:-.12,rows:rooms,roof:2.4,cover:slate,lit:true})
  block('#a69d8b',30,-49,58,12,y+10.5,{turn:.19,rows:rooms,roof:2.4,cover:slate,lit:true})
  block('#a69d8b',0,-53,16,14,y+15,{turn:.05,rows:[...rooms,[y+11.4,1,1.8,5]],roof:1.6,cover:slate,lit:true})
  block('#b1a895',68,18,10,17,y+9,{turn:-.3,rows:rooms,roof:2.6,cover:slate,lit:true})
  // The northern bailey and the lower southern terraces.
  wall(granite,[[94,23],[106,30],[105,62],[90,90],[58,83],[27,75],[10,72],[-9,57],[-16,43]],{h:5.5})
  wall(granite,[[-24,-30],[-31,-38],[-66,-12],[-46,5]],{h:4.5})
  wall(granite,[[-54,27],[-85,21],[-140,3],[-158,-4]],{h:6})
  wall(granite,[[-51,37],[-63,34],[-89,26],[-149,7],[-163,2]],{h:6})
  block(granite,-160,-1,7,10,y-25,{crown:true})
  opening(70.7,-22.6,-.735,land(70,-22),2.6,4.4)
  kit.finish('Castelgrande',0,base,0)
}

// A round keep court on the first rise of the eastern slope, inside a
// lower ward whose drawbridge faces the hill.
function montebello(kit){
  const base=110,{wall,block,court,opening,drum,box,land}=survey(kit,base)
  const ring=[[15,8],[14,24],[6,29],[-5,33],[-12,34],[-32,15],[-46,3],[-51,-2],[-46,-8],[-27,-5],[6,-2],[15,8]]
  const y=court(granite,ring.slice(0,-1))
  wall(granite,ring,{top:y+7.5,corbel:true})
  drum(granite,-46,-2,4.6,y+9,{corbel:true,crown:true,roof:2.4})
  block('#a19a8c',3,15,9.5,9.5,y+21,{turn:-.45,rows:[[y+18.2,1.1,1.7,2.4],[y+10,.6,1.4,8]],roof:2.4,cover:slate})
  block('#a19a8c',-10.5,12,7,13,y+13,{turn:-.3,rows:[[y+4,1,1.8,4],[y+10.4,1,1.5,3]],roof:2.6,cover:slate})
  block('#a19a8c',-23,10,15,8,y+8.5,{turn:.55,rows:[[y+3,1,1.8,4]],roof:2,cover:slate,lit:true})
  block('#a19a8c',10,22.5,7,7,y+11,{turn:-.15,roof:1.8,cover:slate})
  // Lower ward and its eastern gate.
  const h=8
  wall(granite,[[-46,-8],[-52,-33],[-16,-20],[16,-8]],{h,corbel:true})
  wall(granite,[[28,-2],[50,22],[42,24],[14,24]],{h,corbel:true})
  drum(granite,-51,-31,4,land(-51,-31)+9.5,{corbel:true,crown:true})
  drum(granite,48,21,3.8,land(48,21)+9,{corbel:true,crown:true})
  const g=land(24,-4)
  block('#a19a8c',22.5,-4.5,8.5,7.5,g+12.5,{turn:.65,rows:[[g+9,.7,1.8,3.4]],roof:1.5,cover:slate})
  const out=.65-PI/2,e=22.5+3.75*cos(out),n=-4.5+3.75*sin(out)
  opening(e,n,out,g,2.8,4.6)
  box('#6b5039',e+3.5*cos(out),n+3.5*sin(out),2.8,7,g-.5,g-.1,.65,false)
  for(const s of [-1,1])box('#594233',e+2.4*cos(out)+s*cos(.65),n+2.4*sin(out)+s*sin(.65),.3,5,g+6,g+6.35,.65,false)
  // Town walls fall away down both flanks of the ridge.
  wall(granite,[[-12,34],[-15,41]],{h:6})
  kit.finish('Castello di Montebello',0,base,0)
}

// Compact square on the high spur, with the residence tower at the
// north-east and the slim watchtower at the south-west.
function corbaro(kit){
  const base=249,{wall,block,court,opening,land}=survey(kit,base),turn=.3
  const rim=[[10,16],[-9,23],[-20,-3],[-15,-9],[-4,-9],[8,-14],[14,2]]
  const y=court(granite,rim)
  wall(granite,[...rim,rim[0]],{top:y+10,thick:2.4,corbel:true,swallow:true})
  block('#9d968a',16,9.5,13.5,14.5,y+15,{turn,rows:[[y+11.6,1.1,1.6,4],[y+6,.8,1.5,7]],roof:1.8,cover:slate,lit:true})
  const rooms=[[y+2,1,1.8,4.5],[y+6.6,1,1.8,4.5]]
  block('#a59d8f',-9,9.5,7.5,21,y+10.4,{turn:.38,rows:rooms,roof:2,cover:slate,lit:true})
  block('#a59d8f',-2,-4,19,7,y+10.2,{turn:-.32,rows:rooms,sides:[1],roof:1.8,cover:slate})
  block(granite,-17.5,-4.5,5.8,5.8,y+18,{turn,corbel:true,crown:true,swallow:true,rows:[[y+13,.6,1.4,5]]})
  // The low outer ward covers the entrance on the south.
  wall(granite,[[-20,-7],[-19,-18],[12,-21],[16,-6]],{top:y+4,swallow:true})
  opening(2,-20.95,-PI/2-.1,land(2,-21),2.4,3.8)
  kit.finish('Castello di Sasso Corbaro',0,base,0)
}

// The surviving corner of the Visconti fortress. Covered battlements ring
// the round tower and the wing beside it.
function locarno(kit){
  const base=14,{wall,block,court,opening,drum}=survey(kit,base),stone='#a09a8d'
  const y=court(stone,[[-21,6],[-24,-1],[-13,-6],[1,-20],[11,-7],[18,3],[20,12],[9,19],[2,16],[-6,5]],null,'#9b917d')
  drum(stone,-20.5,1.5,5,y+14.5,{batter:1,corbel:true,crown:true,roof:1.8,rows:[[y+7,1,.6,5]]})
  const rows=[[y+4,1.1,1.6,6],[y+8.6,1.6,1.7,3.4]]
  block(stone,-9,0,18,9,y+11,{turn:-.35,corbel:true,rows,roof:2,cover:slate,lit:true})
  block('#aba391',3,-11,13,14,y+9.5,{turn:-.6,rows:[[y+2,1,1.8,4.6],[y+6,1,1.8,4.6]],roof:3,cover:slate,lit:true})
  block('#b3aa97',11,7,12,17,y+9,{turn:.42,rows:[[y+2,1.1,2,4.4],[y+6,1,1.8,4.4]],roof:2.8,cover:slate,lit:true})
  wall(stone,[[-21,6],[-14,12],[3,16]],{top:y+7,corbel:true})
  // Two raking buttresses steady the southern front.
  for(const [e,n] of [[-9,-8],[-3,-13]])block(stone,e,n,1.4,2.4,y+5,{turn:-.5})
  opening(-3.2,15.45,PI/2+.23,y,2.6,4)
  kit.finish('Castello Visconteo di Locarno',0,base,0)
}

const buried=-30
export default Object.fromEntries(Object.entries({
  'Castel Baradello':baradello,"Castello dell'Innominato":innominato,'Forte di Fuentes':fuentes,
  'Castello di Carimate':carimate,'Castello di Brivio':brivio,'Castello di Monguzzo':monguzzo,
  'Castello di Casiglio':casiglio,Castelgrande:castelgrande,'Castello di Montebello':montebello,
  'Castello di Sasso Corbaro':corbaro,'Castello Visconteo di Locarno':locarno
}).map(([name,landmarks])=>[name,{landmarks,catalogBase:buried}]))
