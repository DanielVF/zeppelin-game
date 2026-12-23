// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'genova/name',e,n,a,...props}. The third argument has add(draw): draw(kit) is then shown only up close.
const {sin,cos,PI}=Math
const brick='#a9684c',stone='#d3bd9b',pale='#e3d3b6',plaster='#d2b078',tile='#87513f',dark='#2b2826'
const wood='#7a5b40',plank='#a98a62',iron='#3a4142'

const gable=({b},c,x0,x1,half,y,rise,wall)=>{
  for(const s of [-1,1])b.face(c,[x0,y,s*(half+.4)],[x1,y,s*(half+.4)],[x1,y+rise,0],[x0,y+rise,0])
  for(const x of [x0+.05,x1-.05])b.face(wall,[x,y,-half],[x,y,half],[x,y+rise,0])
}
// Craft and locks hang on a point of the quay. dx and dz lead from there to their middle.
const shifted=({b,slab},dx,dz)=>{
  const at=([x,y,z])=>[x+dx,y,z+dz]
  return {b:{face:(c,...p)=>b.face(c,...p.map(at)),rod:(c,r,p,q)=>b.rod(c,r,at(p),at(q))},slab:(c,x,y,z,...size)=>slab(c,x+dx,y,z+dz,...size)}
}
// Open tiled roof on posts, x along the ridge.
const canopy=(k,l,w,y,rise,z=0,step=4)=>{
  const {b}=k
  for(const s of [-1,1]){
    b.face(tile,[-l/2,y,z+s*w/2],[l/2,y,z+s*w/2],[l/2,y+rise,z],[-l/2,y+rise,z])
    for(let x=-l/2+.4;x<=l/2;x+=step)b.rod(wood,.12,[x,-.3,z+s*(w/2-.4)],[x,y+.1,z+s*(w/2-.4)])
  }
  for(const x of [-l/2,l/2])b.face(wood,[x,y,z-w/2],[x,y,z+w/2],[x,y+rise,z])
}

// Canal barge, moored. y is the water level against the street. Origin: middle of the hull.
function barge(k,{y=-3,l=30,w=4.6,load='sand',dx=0,dz=0},near){
  const {b,slab}=shifted(k,dx,dz)
  const hull='#4b3a2d',deck='#8d7352',h=w/2
  const rim=[[-l/2,.35*h],[-l/2+3.5,h],[l/2-4.5,h],[l/2,.25*h]]
  const low=y-.4,top=y+1.05
  for(const s of [-1,1])for(let i=1;i<rim.length;i++){
    const [a,c]=rim[i-1],[d,e]=rim[i]
    b.face(hull,[a,low,s*c*.86],[d,low,s*e*.86],[d,top,s*e],[a,top,s*c])
  }
  for(const i of [0,3])b.face(hull,[rim[i][0],low,-rim[i][1]*.86],[rim[i][0],low,rim[i][1]*.86],[rim[i][0],top,rim[i][1]],[rim[i][0],top,-rim[i][1]])
  // Floor boards, with decked ends.
  b.face(deck,...rim.map(([x,z])=>[x,y+.42,z*.96]),...rim.toReversed().map(([x,z])=>[x,y+.42,-z*.96]))
  for(const [i,j] of [[0,1],[2,3]])b.face(deck,...[[i,1],[j,1],[j,-1],[i,-1]].map(([q,s])=>[rim[q][0],top-.05,s*rim[q][1]]))
  const from=-l/2+4.2,to=l/2-5.5
  if(load==='sand'||load==='stone'){
    const c=load==='sand'?'#cdb888':'#9c968a',n=3,len=(to-from)/n
    for(let i=0;i<n;i++){
      const u=from+i*len+.4,v=u+len-.8,r=h*.86,m=(u+v)/2
      for(const s of [-1,1])b.face(c,[u,y+.5,s*r],[v,y+.5,s*r],[m+len*.22,y+1.9,0],[m-len*.22,y+1.9,0])
      b.face(c,[u,y+.5,-r],[u,y+.5,r],[m-len*.22,y+1.9,0])
      b.face(c,[v,y+.5,-r],[v,y+.5,r],[m+len*.22,y+1.9,0])
    }
  }
  if(load==='wood')for(let i=0;i<4;i++)slab(i%2?plank:wood,from+(to-from)*(i+.5)/4,y+.45,0,(to-from)/4-.5,1.5+.3*(i%2),w*.74)
  // Small cabin at the stern and the long steering oar.
  slab('#6c4f3a',-l/2+2.6,y+1,0,2.4,1.1,w*.5)
  near.add(k=>{
    const {b}=shifted(k,dx,dz)
    b.rod(wood,.08,[-l/2+1,y+1.4,0],[-l/2-4,y+.2,.8])
    b.rod(wood,.07,[l/2-4,y+1,0],[l/2-4,y+4.6,0])
  })
}

// Goods on the quay: timber stacked in the air, stone blocks or a heap of gravel.
function goods({b,slab},{kind='timber',l=9,w=4,h=2.6}){
  if(kind==='timber'){
    const n=5
    for(let i=0;i<n;i++)slab(i%2?plank:'#b99a70',0,i*h/n,0,l-(i%2)*.5,h/n-.08,w-(i%2)*.4)
  }else if(kind==='logs'){
    const r=.42
    for(let row=0;row<3;row++)for(let i=0;i<6-row;i++){
      const z=(i-(5-row)/2)*r*2,y=r+row*r*1.7
      b.rod(i%2?wood:'#8b6a4b',r,[-l/2,y,z],[l/2,y,z])
    }
  }else if(kind==='stone')for(const [x,z,q] of [[-l*.3,0,1.5],[0,-.5,1.1],[l*.28,.4,1.6],[-l*.1,w*.4,.9]])slab('#b8b0a2',x,0,z,l*.24,q,w*.42)
  else{
    const c=kind==='sand'?'#cbb585':'#9d9789',n=10,at=i=>[l/2*cos(i*2*PI/n),0,w/2*sin(i*2*PI/n)]
    for(let i=0;i<n;i++)b.face(c,at(i),at(i+1),[0,h,0])
  }
}

// Hand crane on a stone base, as used on canal quays. The jib points along x.
function crane({b,slab,drum},{h=6}){
  drum(stone,0,-.3,0,1.5,1,10)
  b.rod(iron,.2,[0,.6,0],[0,h*.75,0])
  b.rod(wood,.17,[.3,1.2,0],[h*.95,h,0])
  b.rod(iron,.07,[0,h*.75,0],[h*.95,h,0])
  b.rod(iron,.07,[0,h*.75,0],[-1.6,.6,0])
  b.rod(iron,.04,[h*.95,h,0],[h*.95,1.6,0])
  slab(iron,.1,1,0,.9,.9,1.3)
}

// Public washing place: a tiled roof over a stone trough, slabs on both sides.
function lavatoio(k,{l=18,w=4.6},near){
  const {slab}=k
  canopy(k,l,w,2.7,1.5,0,3)
  slab('#8e887c',0,-.4,0,l-1,.62,1.9)
  slab('#4f6a68',0,.2,0,l-1.4,.06,1.3)
  near.add(({slab})=>{
    for(let x=-l/2+1.4;x<l/2-1;x+=1.8)for(const s of [-1,1])slab('#b5ad9e',x,.1,s*1.25,1.1,.3,.8)
  })
}

// One of the two toll houses of Porta Genova. Origin: its middle. x faces the road between them.
function dazio(k){
  const {b,slab,hip,window_}=k,q=15,h=8.6
  slab(stone,0,-.8,0,q+.7,1.7,q+.7)
  slab(plaster,0,.8,0,q,h-.8,q)
  slab(pale,0,h-.6,0,q+1.1,.8,q+1.1)
  hip(tile,0,h+.2,0,q+.7,q+.7,3)
  for(const s of [-1,1])for(const t of [-1,1])slab(pale,s*(q/2-.45),.8,t*(q/2-.45),1.1,h-1.4,1.1)
  for(const s of [-1,1])for(const u of [-4.4,0,4.4]){
    window_(u,1.1,s*(q/2+.05),2,4.8,false,false)
    window_(s*(q/2+.05),1.1,u,2,4.8,true,false)
  }
  for(const s of [-1,1]){
    slab(pale,0,6.4,s*(q/2),q+.2,.3,.35)
    slab(pale,s*(q/2),6.4,0,.35,.3,q+.2)
  }
  b.rod(iron,.06,[0,h+3,0],[0,h+6,0])
}

// Iron railings and lamp piers that closed the customs gate. x runs along the fence.
function cancello({b,slab},{l=24}){
  for(const x of [-l/2,-5,5,l/2]){
    slab(stone,x,-.3,0,1.2,4.3,1.2)
    slab(pale,x,4,0,1.6,.4,1.6)
    b.rod(iron,.08,[x,4.4,0],[x,6,0])
    b.box('#e8d79c',x,6.2,0,.5,.7,.5)
  }
  for(const s of [-1,1]){
    for(const y of [.4,2.6])b.rod(iron,.06,[s*5.6,y,0],[s*(l/2-.6),y,0])
    for(let x=6.2;x<l/2-.6;x+=.8)b.rod(iron,.04,[s*x,.1,0],[s*x,3,0])
  }
}

// Porta Genova station, 1870. Origin: middle of the front. x runs along the front, the square lies at +z.
function stazione(k,{l=88,d=15},near){
  const {b,slab,hip,window_}=k,c='#d8b97f'
  slab(stone,0,-1,-d/2,l,1.6,d+.4)
  // Two-storey middle, lower wings and end pavilions.
  slab(c,0,.6,-d/2,l-2,6.6,d-1.4)
  hip(tile,0,7.4,-d/2,l-1.4,d-.8,2.6)
  slab(pale,0,7,-d/2,l-1.4,.5,d-.8)
  for(const [x,w,h] of [[0,30,12.6],[-(l/2-6.5),13,9.6],[l/2-6.5,13,9.6]]){
    slab(c,x,0,-d/2,w,h,d)
    slab(pale,x,h-.5,-d/2,w+1,.8,d+1)
    hip(tile,x,h+.3,-d/2,w+.6,d+.6,2.8)
    slab(pale,x,6.5,-d/2,w+.3,.4,d+.3)
    const n=Math.round(w/4.2)
    for(let i=0;i<n;i++)for(const s of [0,1]){
      const u=x+(i-(n-1)/2)*w/n,z=s?-d-.06:.06
      window_(u,.7,z,2.3,5,false,false)
      if(h>10)window_(u,7.9,z,1.5,3.2,false,false)
    }
  }
  for(const s of [-1,1])for(let i=0;i<4;i++)for(const z of [-.64,-d+.64])window_(s*(18+i*3.7),.8,z,1.9,4.4,false,false)
  // Clock gable and flagstaff.
  slab(pale,0,12.9,-.6,6.4,2.4,1)
  b.face(pale,[-3.6,15.3,-.05],[3.6,15.3,-.05],[0,17,-.05])
  k.drum('#efe9da',0,14.1,-.02,.01,.01,8)
  b.face('#f2ecdc',...Array.from({length:12},(_,i)=>[.95*cos(i*PI/6),14.1+.95*sin(i*PI/6),-.04]))
  b.rod(iron,.06,[0,17,-.6],[0,22,-.6])
  // Glazed awnings: over the pavement and over the first platform.
  b.face('#6b7674',[-14,5,0],[14,5,0],[14,4.4,3.6],[-14,4.4,3.6])
  b.face('#6f6a60',[-l/2+3,5.2,-d],[l/2-3,5.2,-d],[l/2-3,4.7,-d-6],[-l/2+3,4.7,-d-6])
  for(let x=-l/2+4;x<=l/2-3;x+=8)b.rod(iron,.12,[x,-.2,-d-5.6],[x,4.8,-d-5.6])
  near.add(({b})=>{
    for(let x=-13;x<=13;x+=6.5)b.rod(iron,.09,[x,-.2,3.3],[x,4.5,3.3])
    b.rod(dark,.07,[0,14.1,.03],[0,14.8,.03])
    b.rod(dark,.07,[0,14.1,.03],[.5,14,.03])
  })
}

// Small canal church with a front to the towpath. Origin: middle of the front, x runs to the altar.
function chiesetta(k,{l=22,w=10}){
  const {b,slab,window_,pyramid}=k,h=9
  slab(plaster,l/2,-1,0,l,h+1,w)
  gable(k,tile,-.1,l+.3,w/2,h,3,plaster)
  slab(plaster,l+2,-1,0,4.4,7.6,w*.66)
  gable(k,tile,l,l+4.4,w*.33,6.6,2,plaster)
  slab(pale,-.15,-.5,0,.5,1.2,w+.4)
  for(const z of [-w/2+.5,-1.9,1.9,w/2-.5])slab(pale,-.15,0,z,.45,h-.2,.7)
  slab(pale,-.2,h-.6,0,.7,.7,w+.7)
  b.face(pale,[-.25,h,-w/2],[-.25,h,w/2],[-.25,h+3.4,0])
  window_(-.45,.1,0,1.9,3.8,true,false)
  window_(-.45,5.2,0,1.7,1.7,true,false)
  for(const s of [-1,1])for(let i=0;i<3;i++)window_(4+i*6.4,5,s*(w/2+.05),1.2,2.4,false,false)
  slab(plaster,l-2.5,-1,w/2+1.4,3.2,17,3.2)
  slab(pale,l-2.5,15.7,w/2+1.4,3.8,.5,3.8)
  for(const s of [-1,1]){
    window_(l-2.5+s*1.66,11.6,w/2+1.4,1.1,2.8,true,false)
    window_(l-2.5,11.6,w/2+1.4+s*1.66,1.1,2.8,false,false)
  }
  pyramid(tile,l-2.5,16.2,w/2+1.4,2.7,2.6)
}

// Pound lock: masonry chamber walls narrow the canal, with two pairs of timber mitre gates
// and foot planks. Origin: middle of the chamber, x runs with the canal. y is the lower water, up the rise.
function conca(k,{y=-3,l=34,w=10.6,gap=5.6,up=1.6,dz=0},near){
  const {b,slab}=shifted(k,0,dz),t=(w-gap)/2
  for(const s of [-1,1]){
    slab('#aca08a',0,y-1.2,s*(gap/2+t/2),l+7,-y+1.35,t)
    slab(pale,0,.1,s*(gap/2+.4),l+7,.2,.8)
  }
  b.face('#4d6964',[-l/2,y+up,-gap/2],[l/2,y+up,-gap/2],[l/2,y+up,gap/2],[-l/2,y+up,gap/2])
  for(const x of [-l/2,l/2])for(const s of [-1,1]){
    // Each leaf leans on its partner, pointing upstream.
    const at=(u,h)=>[x-u*1.5,h,s*gap/2*(1-u)]
    b.face('#5a4632',at(0,y-1),at(1,y-1),at(1,.35),at(0,.35))
    b.rod(wood,.2,at(-1.1,.75),at(1,.75))
    near.add(k=>{const {b}=shifted(k,0,dz);for(const h of [y+.6,y+1.6,-.2])b.rod(iron,.07,at(0,h),at(1,h))})
  }
}

// Water wheel mill beside a stream: the wheel at the wall. x runs with the stream.
function ruota({b,slab},{r=2.6}){
  const n=12,at=(i,q,z)=>[q*cos(i*2*PI/n),.3+q*sin(i*2*PI/n),z]
  for(let i=0;i<n;i++){
    for(const z of [-.6,.6])b.rod(wood,.1,at(i,r,z),at(i+1,r,z))
    b.rod(wood,.08,[0,.3,0],at(i,r,0))
    b.face(plank,at(i,r,-.6),at(i,r,.6),at(i,r*.8,.6),at(i,r*.8,-.6))
  }
  b.rod(iron,.14,[0,.3,-1.2],[0,.3,1.2])
}

// Bathing place on the canal feeder: changing cabins in a row beside the pool. x runs along them.
function cabine(k,{l=30}){
  const {slab,b}=k,n=Math.round(l/2)
  for(let i=0;i<n;i++)slab(i%2?'#c8b48c':'#a9b5a4',-l/2+(i+.5)*l/n,-.2,0,l/n-.05,2.9,2)
  b.face('#8b6a52',[-l/2-.3,2.6,1.5],[l/2+.3,2.6,1.5],[l/2+.3,3.5,-1.2],[-l/2-.3,3.5,-1.2])
}

// Goods wagons standing in the yard. n wagons along x.
function carri({b,slab},{n=4,open}){
  for(let i=0;i<n;i++){
    const x=(i-(n-1)/2)*8.2
    slab(iron,x,.95,0,7.2,.35,2.4)
    for(const u of [-2,2])for(const z of [-.72,.72])b.rod(dark,.45,[x+u,1.05,z-.06],[x+u,1.05,z+.06])
    if(open||i%3===1){
      slab('#6a5a48',x,1.3,0,6.8,1,2.5)
      slab('#33302d',x,2.2,0,6.2,.3,2.1)
    }else{
      slab(['#7d4b39','#6b5b4a','#7a6f60'][i%3],x,1.3,0,6.8,2.3,2.5)
      for(const s of [-1,1])b.face('#5e5a54',[x-3.5,3.6,s*1.35],[x+3.5,3.6,s*1.35],[x+3.5,4,0],[x-3.5,4,0])
    }
  }
}
export const models={barge,goods,crane,lavatoio,dazio,cancello,stazione,chiesetta,conca,ruota,cabine,carri}
