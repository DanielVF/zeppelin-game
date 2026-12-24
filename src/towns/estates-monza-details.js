import {level,walks,roggia,pond,park,drive,approaches,rides,bosquets,plats} from './estates-monza.js'

// Metres above the court. Photographs give a 4 m basement, a string course
// near 11.7 m, the main cornice at 20 m and the pavilion attics at 24 m.
const basement=4,string=11.7,eaves=20,attic=24
const wall='#e9cfa2',white='#fff4e2',frame='#d2a56c',pilaster='#c4965c',footing='#dcc6ab'
const blind='#71879a',roof='#b05c3b',gravel='#d9c6a2',lawn='#7f9c4a',meadow='#8aa653',mown='#9ab863',bloom='#a95e66',box='#3f6a3a',water='#4f8584'

// Paint and joinery stand slightly proud of a wall at offset f. Side walls
// run along z. The sign points out of the building.
function wallTools(kit,side,sign,f){
  const {slab,panel,b}=kit
  const at=(u,out)=>side?[f+sign*out,u]:[u,f+sign*out]
  const flat=(c,u,y,w,h,out)=>{const [x,z]=at(u,out);panel(c,x,y,z,w,h,side)}
  const bar=(c,u,y,w,h,d,out=0)=>{const [x,z]=at(u,out);slab(c,x,y,z,side?d:w,h,side?w:d)}
  const corner=(u,y,out)=>{const [x,z]=at(u,out);return [x,y,z]}
  function gable(u,y,w,h,out,c=frame){
    b.face(c,corner(u-w/2,y,out),corner(u+w/2,y,out),corner(u,y+h,out))
  }
  function round(c,u,y,r,out){
    b.face(c,...Array.from({length:11},(_,i)=>corner(u+r*Math.cos(Math.PI*i/10),y+r*Math.sin(Math.PI*i/10),out)))
  }
  function opening(u,y,w,h,hood,i=0){
    flat(frame,u,y-.35,w+.9,h+.85,.14)
    flat(blind,u,y,w,h,.22)
    if(hood==='pediment'){
      bar(frame,u,y+h+.5,w+1.5,.28,.7)
      if(i%2)gable(u,y+h+.78,w+1.5,.75,.3)
      else b.face(frame,...[-1,-.55,0,.55,1].map(t=>corner(u+t*(w+1.5)/2,y+h+.78+.62*(1-t*t),.3)))
    }else if(hood)bar(frame,u,y+h+.5,w+1.3,.35,.75)
    // Part of the palace is shut up, so about a third of the rooms are lit.
    if(i%3===1){const [x,z]=at(u,1.3);b.lights.push(x,y+h/2,z,0)}
  }
  return {flat,bar,gable,round,opening,corner}
}

// A royal storey range between a and b. Tall floors have one window per
// storey. The wings add mezzanine lights above each principal window.
function front(kit,side,sign,f,a,b,bays,{mezzanine=false,skip=()=>false}={}){
  const {flat,opening}=wallTools(kit,side,sign,f),pitch=(b-a)/bays
  for(let i=0;i<bays;i++){
    const u=a+(i+.5)*pitch
    if(skip(u))continue
    flat(blind,u,1.4,1.4,1.15,.36)
    for(const [y,h] of [[basement+.7,6.3],[string+1,6.4]])flat(white,u,y,pitch-.85,h,.07)
    if(mezzanine){
      opening(u,5.1,1.55,2.7,'flat',i)
      flat(blind,u,9.1,1.45,1.15,.2)
      opening(u,13.1,1.55,2.8,'flat',i+1)
      flat(blind,u,17.1,1.45,1.1,.2)
    }else{
      opening(u,4.9,1.55,3.5,'pediment',i)
      opening(u,13,1.55,3.6,'flat',i+1)
    }
  }
}

function block(kit,l,r,f,b,top=eaves){
  const {slab}=kit,x=(l+r)/2,z=(f+b)/2,w=r-l,d=b-f
  slab(footing,x,-5,z,w+.6,5+basement,d+.6)
  slab(wall,x,basement,z,w,top-basement,d)
  slab(frame,x,basement,z,w+.8,.35,d+.8)
  slab(frame,x,string,z,w+.9,.45,d+.9)
  slab(pilaster,x,top-1.25,z,w+.5,.55,d+.5)
  slab(frame,x,top-.6,z,w+1.7,.6,d+1.7)
}
function balustrade({slab,stone},x0,z0,x1,z1,y){
  const x=(x0+x1)/2,z=(z0+z1)/2,w=Math.abs(x1-x0),d=Math.abs(z1-z0),n=Math.max(1,Math.round(Math.max(w,d)/3.4))
  slab(stone,x,y,z,w+.45,.22,d+.45)
  slab(stone,x,y+.95,z,w+.5,.22,d+.5)
  for(let i=0;i<=n;i++)slab(stone,x0+(x1-x0)*i/n,y,z0+(z1-z0)*i/n,.55,1.05,.55)
  for(let i=0;i<n*3;i++)if(i%3)slab(stone,x0+(x1-x0)*i/n/3,y+.2,z0+(z1-z0)*i/n/3,.24,.8,.24)
}
function urn({b,marble},x,y,z){
  b.rod(marble,.42,[x,y,z],[x,y+.7,z])
  b.rod(marble,.72,[x,y+.7,z],[x,y+1.6,z])
  b.rod(marble,.28,[x,y+1.6,z],[x,y+2.2,z])
}
const stack=({slab},x,y,z)=>{
  slab('#c9ab8d',x,y,z,1.5,3.1,1.1)
  slab('#8f6f5b',x,y+3.1,z,1.8,.35,1.4)
}

function pavilion(kit,l,r,f,b,bays,urns){
  const {slab,hip}=kit,x=(l+r)/2,z=(f+b)/2,w=r-l,d=b-f
  slab(wall,x,eaves,z,w-.6,attic-eaves,d-.6)
  slab(frame,x,attic-.45,z,w+.5,.5,d+.5)
  for(const s of [-1,1]){
    const {opening}=wallTools(kit,false,s,z+s*(d-.6)/2)
    for(let i=0;i<bays;i++)opening(l+(i+.5)*w/bays,eaves+1,1.6,1.9,'',i)
    for(let i=0;i<urns;i++)urn(kit,l+.5+i*(w-1)/(urns-1),attic+.05,z+s*(d/2-.4))
  }
  hip(x,attic+.4,z,w-3,d-3,3,roof)
}

// Paired flights rise along the facade to a landing over the arched way in.
function stairs(kit,face,sign){
  const {slab,arch,b,stone}=kit,z=face+sign*3
  slab(footing,0,-1,z,11,basement+1,6)
  arch(0,0,face+sign*6.08,3,3.1)
  balustrade(kit,-5.3,face+sign*5.8,5.3,face+sign*5.8,basement)
  for(const s of [-1,1]){
    for(let i=0;i<12;i++)slab(footing,s*(5.9+i*.8),-1,z+sign*.9,.82,1+basement-(i+.5)*basement/12.5,3.8)
    for(const depth of [-1,2.8])b.rod(stone,.2,[s*5.4,basement+1,z+sign*depth],[s*15.2,1.1,z+sign*depth])
    slab(stone,s*15.2,-1,z+sign*2.8,.7,2.6,.7)
    slab(stone,s*15.2,-1,z-sign,.7,2.6,.7)
  }
}

function residence(kit){
  const {hip,slab,b,hoist}=kit
  // Main range between the court and the garden.
  block(kit,-48.5,48.5,15.2,41.2)
  hip(0,eaves+.3,28.2,91,21,4.6,roof)
  const middle=u=>Math.abs(u)<10.4
  front(kit,false,-1,15.2,-37.4,37.4,21,{skip:middle})
  front(kit,false,1,41.2,-36.4,36.4,21,{skip:middle})
  for(const s of [-1,1]){
    balustrade(kit,s*10.8,15,s*36,15,eaves)
    balustrade(kit,s*10.8,41.4,s*36,41.4,eaves)
    for(const x of [15,20,27,32])for(const z of [22,34])stack(kit,s*x,eaves+1.8,z)
    // Corner pavilions.
    const l=s<0?-49:36.4,r=s<0?-36.4:49
    block(kit,l,r,14.8,41.9)
    pavilion(kit,l,r,14.8,41.9,3,4)
    front(kit,false,1,41.9,l,r,3)
    front(kit,true,s,s*49,21,41.4,5)
    const {bar}=wallTools(kit,false,1,41.9)
    for(let i=0;i<=3;i++)for(const [y,h] of [[basement+.3,7.2],[string+.4,6.6]])
      bar(pilaster,l+.6+i*(r-l-1.2)/3,y,.8,h,.5)
  }
  // The centre has giant orders on both fronts and an arched door on the landing.
  block(kit,-10.4,10.4,14.3,45.2)
  pavilion(kit,-10.4,10.4,14.3,45.2,5,6)
  for(const [f,s] of [[14.3,-1],[45.2,1]]){
    front(kit,false,s,f,-10.4,10.4,5,{skip:u=>Math.abs(u)<1})
    const {bar,flat,opening,round}=wallTools(kit,false,s,f)
    for(let i=0;i<=5;i++)for(const [y,h] of [[basement+.3,7.2],[string+.4,6.6]])
      bar(pilaster,-10+i*4,y,.85,h,.6)
    flat(white,0,string+1,3.2,6.4,.07)
    opening(0,13,1.55,3.6,'flat',1)
    flat(frame,0,basement,3.2,4.6,.12)
    round(frame,0,basement+4.6,1.6,.12)
    flat(blind,0,basement,2.4,4.6,.2)
    round('#b9c6c9',0,basement+4.6,1.2,.2)
    stairs(kit,f,s)
  }
  b.rod('#6d6a64',.13,[0,attic+3,29.7],[0,attic+13,29.7])
  hoist(0,attic+12.6,29.7,4.5)

  // Court wings. Clocks face the court and the gardens at mid length.
  for(const s of [-1,1]){
    const l=s<0?-59.5:37.5,r=s<0?-37.5:59.5,x=(l+r)/2,mid=-11
    block(kit,l,r,-42,20)
    slab(wall,x,eaves,mid,22,1.1,62)
    slab(frame,x,eaves+1.1,mid,22.8,.3,62.8)
    hip(x,eaves+1.3,mid,19,58,3.6,roof)
    front(kit,true,-s,s*37.5,-31,14,12,{mezzanine:true})
    front(kit,true,s,s*59.5,-41,19,15,{mezzanine:true})
    front(kit,false,1,20,s<0?-59:49.5,s<0?-49.5:59,2,{mezzanine:true})
    front(kit,false,-1,-42,s<0?-59:47.5,s<0?-47.5:59,3,{mezzanine:true})
    for(const [f,o] of [[s*37.5,-s],[s*59.5,s]]){
      const X=f-o*.2
      slab(wall,X,eaves+1.2,mid,1.1,1.9,16)
      slab(frame,X,eaves+3.1,mid,1.5,.3,16.6)
      b.rod(frame,2,[X-.2,eaves+2.9,mid],[X+o*.8,eaves+2.9,mid])
      b.rod('#fffaf0',1.6,[X,eaves+2.9,mid],[X+o*.95,eaves+2.9,mid])
      for(const [dy,dz] of [[1.05,.35],[-.2,-.85]])
        b.rod('#3b3c3c',.09,[X+o,eaves+2.9,mid],[X+o,eaves+2.9+dy,mid+dz])
      for(const dz of [-7.6,-5.6,-3.6,3.6,5.6,7.6])urn(kit,X,eaves+3.4,mid+dz)
    }
    for(const z of [-36,-29,-22,1,8,15])stack(kit,x+s*5,eaves+3,z)
    for(const z of [-33,-20,4])stack(kit,x-s*5,eaves+3,z)
  }
}

// Matching temple fronts close the court, the chapel south and the riding
// house north. One front faces the avenue and one the court.
function temple(kit,s,name){
  const {slab,hip,finish,b}=kit,l=s<0?-48.8:28,r=s<0?-28:48.8,x=(l+r)/2,z=-41,top=12.2
  slab(footing,x,-5,z,r-l+.5,6.2,19.5)
  slab(wall,x,1.2,z,r-l,top-1.2,19)
  slab(frame,x,top-1.6,z,r-l+.5,.4,19.5)
  slab(frame,x,top-.5,z,r-l+1.4,.5,20.4)
  hip(x,top+.1,z,15,13,2.4,roof)
  // Hide the seam where the chapel meets the end of its wing.
  for(const [side,sign,f,u,w,span] of [[false,-1,z-9.5,x,11,r-l],[true,-s,s*28,z,10,19]]){
    const {bar,flat,gable,round,opening,corner}=wallTools(kit,side,sign,f)
    bar(wall,u,1,w,top-1,1)
    bar(frame,u,top-.5,w+1,.6,1.8)
    gable(u,top+.1,w+1,2.9,.75)
    gable(u,top+.6,w-1.6,1.9,.85,white)
    // Pitched cover behind the pediment.
    for(const e of [-1,1])b.face(roof,corner(u+e*(w+1)/2,top+.1,.8),corner(u,top+3.05,.8),
      corner(u,top+3.05,-6),corner(u+e*(w+1)/2,top+.1,-6))
    for(const e of [-1,1]){
      flat(white,u+e*(w/2-1.4),1.8,1,8,.56)
      bar(pilaster,u+e*(w/2-.4),1,.8,top-1.7,1.25)
      const outer=u+e*(w/2+(span-w)/4)
      opening(outer,3.2,1.5,2.7,'',e+2)
      opening(outer,7.7,1.5,2,'',e+3)
      balustrade(kit,...(side?[f,u+e*(w/2+.8),f,u+e*(span/2-.2)]:[u+e*(w/2+.8),f,u+e*(span/2-.2),f]),top)
    }
    flat(frame,u,0,3.4,4.7,.6)
    flat('#59646b',u,0,2.3,3.9,.68)
    bar(frame,u,4.7,4.2,.35,1.7)
    gable(u,5.05,4.2,1.1,.8)
    round(frame,u,6.7,3.1,.6)
    round('#6d7f86',u,6.8,2.6,.68)
    for(const a of [.25,.5,.75])b.rod(frame,.08,corner(u,6.8,.74),
      corner(u+2.6*Math.cos(Math.PI*a),6.8+2.6*Math.sin(Math.PI*a),.74))
  }
  finish(name,0,level,0)
}

// Two-storey stables, kitchens and theatre around the outer yards.
function range(kit,l,r,f,b,doors){
  const {slab,hip,arch}=kit,x=(l+r)/2,z=(f+b)/2,w=r-l,d=b-f
  slab('#f0dfbf',x,-5,z,w,14.4,d)
  slab(footing,x,-5,z,w+.4,6,d+.4)
  slab(frame,x,8.9,z,w+.9,.5,d+.9)
  hip(x,9.5,z,w,d,2.8,roof)
  for(const side of [false,true])for(const s of [-1,1]){
    const span=side?d:w,mid=side?z:x,n=Math.floor(span/5)
    const tools=wallTools(kit,side,s,(side?x:z)+s*(side?w:d)/2)
    for(let i=0;i<n;i++){
      const u=mid+span*((i+.5)/n-.5)
      if(doors&&!side&&i%6===3)arch(u,0,z+s*(d/2+.25),2.8,4)
      else tools.flat(blind,u,1.8,1.4,2.1,.24)
      tools.flat(blind,u,5.8,1.4,1.9,.16)
    }
  }
}
function services(kit){
  range(kit,-210,-48.8,-86,-71.6,true)
  range(kit,-58.5,-48.9,-71.6,-42.2)
  range(kit,-210,-200,-71.6,-43)
  range(kit,-200,-142.5,-52.3,-43)
  kit.finish('Scuderie Reali',0,level,0)
  range(kit,49,121,-84.1,-72.5,true)
  range(kit,49,59.4,-72.5,-42.2)
  range(kit,72,82.2,-72.5,-43.7)
  range(kit,59.4,72,-51.8,-43.7)
  kit.finish('Teatro di Corte',0,level,0)
}

// Piermarini's long orangery faces south over the parterre. The Rotonda
// joins its east end to the theatre range.
function serrone(kit){
  const {slab,b,finish,drum,arch}=kit,z=-145.7
  slab('#ecd6ae',127.4,-4,z,13.4,11.4,104.6)
  slab(frame,127.4,7,z,14.2,.5,105.4)
  for(const s of [-1,1])b.face(roof,[127.4+s*7.2,7.5,z-52.8],[127.4,10.3,z-52.8],[127.4,10.3,z+52.8],[127.4+s*7.2,7.5,z+52.8])
  for(const s of [-1,1])b.face('#ecd6ae',[120.6,7.4,z+s*52.3],[134.2,7.4,z+s*52.3],[127.4,10.2,z+s*52.3])
  for(let i=0;i<23;i++){
    const u=z-49.5+i*4.5
    arch(120.55,.5,u,3.5,5.9,true,frame)
    arch(120.45,.7,u,2.9,5.3,true,'#7f979b')
    slab(frame,120.4,.7,u,.12,5.2,.14)
    slab(frame,120.4,3.4,u,.12,.14,2.9)
  }
  slab('#ecd6ae',127.4,-4,-82.8,9.6,12,21.4)
  slab(frame,127.4,7.8,-82.8,10.4,.45,22)
  drum(127.4,8.2,-86,4.4,2.2,'#ecd6ae')
  b.rod(frame,4.7,[127.4,10.3,-86],[127.4,10.6,-86])
  for(let i=0;i<16;i++){
    const p=k=>[127.4+4.7*Math.cos(k*Math.PI/8),10.6,-86+4.7*Math.sin(k*Math.PI/8)]
    b.face(roof,p(i),p(i+1),[127.4,12.6,-86])
  }
  arch(122.5,.4,-78,2.6,4.8,true)
  finish('Serrone',0,level,0)
}

// Everything on the ground stays on the graded pad, so thin layers sit flush.
function grounds(kit){
  const {b,slab,ground,marble,iron,stone}=kit,g=level
  const flat=(c,y,points)=>{
    const x=points.reduce((a,p)=>a+p[0],0)/points.length,z=points.reduce((a,p)=>a+p[1],0)/points.length
    points.forEach(([u,v],i)=>{
      const [s,t]=points[(i+1)%points.length]
      b.face(c,[x,g+y,z],[u,g+y,v],[s,g+y,t])
    })
  }
  const rect=(c,y,l,r,f,k)=>b.face(c,[l,g+y,f],[r,g+y,f],[r,g+y,k],[l,g+y,k])
  const disc=(c,y,x,z,r,q=r,n=32)=>flat(c,y,Array.from({length:n},(_,i)=>
    [x+r*Math.cos(2*Math.PI*i/n),z+q*Math.sin(2*Math.PI*i/n)]))
  // Two rounds of corner cutting turn the surveyed points into easy bends.
  function bend(path){
    for(let k=0;k<2;k++)path=[path[0],...path.slice(1).flatMap(([u,v],i)=>{
      const [a,p]=path[i]
      return [[a+(u-a)*.25,p+(v-p)*.25],[a+(u-a)*.75,p+(v-p)*.75]]
    }),path.at(-1)]
    return path
  }
  function ribbon(c,y,path,width){
    const edge=path.map(([x,z],i)=>{
      const [a,p]=path[Math.max(0,i-1)],[d,q]=path[Math.min(path.length-1,i+1)]
      const k=width/2/Math.hypot(d-a,q-p),nx=-(q-p)*k,nz=(d-a)*k
      return [[x+nx,g+y,z+nz],[x-nx,g+y,z-nz]]
    })
    for(let i=1;i<edge.length;i++)b.face(c,edge[i-1][0],edge[i-1][1],edge[i][1],edge[i][0])
  }
  // Straight lengths with a round turn at every corner.
  function straight(path,width){
    for(let i=1;i<path.length;i++)ribbon(gravel,.18,path.slice(i-1,i+1),width)
    for(const [x,z] of path)disc(gravel,.18,x,z,width/2,width/2,12)
  }
  const hedge=(l,r,f,k)=>{
    for(const z of [f,k])slab(box,(l+r)/2,g,z,r-l+.9,1,.9)
    for(const x of [l,r])slab(box,x,g,(f+k)/2,.9,1,k-f)
  }
  function yew(x,z){
    const r=1.8,base=[[-r,-r],[r,-r],[r,r],[-r,r]].map(([u,v])=>[x+u,g,z+v])
    base.forEach((p,i)=>b.face(box,p,[x,g+4.8,z],base[(i+1)%4]))
  }
  function plinth(x,z){
    slab(stone,x,g-1,z,1.6,2.6,1.6)
    urn(kit,x,g+1.6,z)
  }
  function basin(x,z,r,jet){
    disc(marble,.42,x,z,r+.6)
    disc(water,.5,x,z,r)
    if(jet)b.rod('#dff0f2',.16,[x,g+.5,z],[x,g+jet,z])
  }
  // Mown grass reaches from the avenue wall to the edge of the wood.
  rect(meadow,.06,...park)
  // Court of honour: a round basin with a clipped hedge and four lawns.
  rect(gravel,.12,-37.5,37.5,-51,15)
  for(const s of [-1,1])for(const [f,k] of [[-31,-20],[-13.5,2]])rect(lawn,.2,s*16,s*33,f,k)
  disc(lawn,.2,0,-17,10.5)
  for(let i=0;i<28;i++){
    const a=(i+.5)*Math.PI/14
    b.box(box,8.4*Math.cos(a),g+.55,-17+8.4*Math.sin(a),1.3,1.1,1.95,-a)
  }
  disc(marble,.42,0,-17,6.6)
  disc(water,.5,0,-17,6)
  b.rod('#dff0f2',.16,[0,g+.5,-17],[0,g+6.5,-17])
  // Railings, stone piers and lamps between the two temple fronts.
  for(let i=-5;i<=5;i++){
    const x=i*5.4
    if(!i)continue
    slab(stone,x,g-1,-50.5,1.15,5,1.15)
    slab(stone,x,g+4,-50.5,1.6,.3,1.6)
    if(Math.abs(i)>1)urn(kit,x,g+4.3,-50.5)
    else kit.lamp(x,g+2.6,-50.5)
  }
  for(const s of [-1,1])for(const y of [.5,2.6])slab(iron,s*16.4,g+y,-50.5,22,.12,.12)
  for(let x=5.9;x<27;x+=.9)for(const s of [-1,1])slab(iron,s*x,g+.2,-50.5,.1,2.8,.1)
  // Outer forecourt and its long basin.
  rect(gravel,.1,-47,47,-198,-51)
  rect(gravel,.1,-47,120,-93,-86.2)
  rect(gravel,.1,49,120,-90,-84.5)
  disc(lawn,.2,0,-83.5,36,24)
  const lobes=[[24.6,-76.6],[17.8,-71.9],[16,-67.5],[-17,-67.5],[-20,-73.7],[-25,-77],[-24,-84],[-19,-91],
    [-11,-97],[0,-99.5],[10,-97],[18,-92],[23,-84]]
  flat(marble,.4,lobes.map(([x,z])=>[x*1.035,-83.5+(z+83.5)*1.05]))
  flat(water,.48,lobes)
  for(const s of [-1,1])rect(lawn,.2,s*8,s*42,-190,-118)
  // Quartered parterre below the orangery.
  rect(lawn,.14,50,119,-196,-94)
  for(const z of [-190,-145,-99])rect(gravel,.22,52,118,z-1.8,z+1.8)
  for(const x of [54,84,115])rect(gravel,.22,x-1.8,x+1.8,-191.8,-97.2)
  for(const x of [69,99])for(const z of [-168,-122]){
    disc('#a95e66',.3,x,z,6.5,9,20)
    for(const s of [-1,1]){
      slab(box,x+s*11.4,g,z,.9,.9,34)
      slab(box,x,g,z+s*17,22,.9,.9)
    }
  }
  disc(marble,.4,84,-145,5.2)
  disc(water,.48,84,-145,4.6)
  // Garden front, side approaches and the English garden.
  rect(gravel,.12,-60,60,41,59)
  for(const path of [drive,...approaches])straight(path,6)
  for(const path of rides)straight(path,4)
  const bends=walks.map(bend),stream=bend(roggia)
  for(const path of bends)ribbon(gravel,.18,path,4)
  ribbon('#6c7f46',.2,stream,8.4)
  ribbon(water,.28,stream,5.6)
  // Low bridges wherever a walk or the drive meets the stream.
  for(const [path,width] of [...bends.map(p=>[p,4]),[drive,6]])for(let i=1;i<path.length;i++)
    for(let j=1;j<stream.length;j++){
      const [a,p]=path[i-1],[c,q]=path[i],[d,r]=stream[j-1],[e,t]=stream[j]
      const u=c-a,v=q-p,m=e-d,n=t-r,k=u*n-v*m
      if(Math.abs(k)<1e-9)continue
      const s=((d-a)*n-(r-p)*m)/k,w=((d-a)*v-(r-p)*u)/k
      if(s<0||s>=1||w<0||w>=1)continue
      // An oblique crossing needs a longer deck.
      const length=Math.hypot(u,v),span=Math.min(26,8.4*length*Math.hypot(m,n)/Math.abs(k)+5)
      const x=a+u*s,z=p+v*s,turn=-Math.atan2(v,u)
      b.box(gravel,x,g+.3,z,span,.5,width,turn)
      for(const o of [-1,1])b.box(stone,x-v/length*o*width/2,g+.7,z+u/length*o*width/2,span,1.1,.4,turn)
    }
  // Embroidered beds and a long lawn hold the axis of the garden front.
  for(const s of [-1,1]){
    const x=s*23
    rect(lawn,.14,x-15,x+15,64,98)
    hedge(x-14,x+14,65,97)
    disc(bloom,.3,x,81,8,9,24)
    disc(mown,.36,x,81,5,6,24)
    disc(bloom,.42,x,81,2.2,2.6,16)
    for(const u of [-11,11])for(const z of [68,94])yew(x+u,z)
    rect(gravel,.18,s*41-2.5,s*41+2.5,59,177)
    for(let z=106;z<174;z+=11)yew(s*36,z)
    plinth(s*35,177)
  }
  rect(gravel,.16,-8,8,59,102)
  rect(gravel,.17,-43.5,43.5,99,103)
  rect(gravel,.17,-43.5,43.5,173,177)
  rect(mown,.14,-33,33,103,173)
  basin(0,138,8,6)
  // The axis ends on an urn between two rows of trees.
  rect(mown,.14,-13,13,214,266)
  disc(gravel,.2,0,262,6)
  plinth(0,262)
  // Each bosquet opens on a round lawn with a hedge cut by the four rides.
  bosquets.forEach(([x,z],i)=>{
    disc(gravel,.2,x,z,17)
    disc(mown,.26,x,z,11)
    for(let k=0;k<44;k++){
      const a=(k+.5)*Math.PI/22,u=18*Math.cos(a),v=18*Math.sin(a)
      const half=[49,44,49][i]
      if(Math.abs(Math.abs(u)*half/63-Math.abs(v))*63/Math.hypot(63,half)<3.4)continue
      b.box(box,x+u,g+.7,z+v,1,1.4,2.7,-a)
    }
    if(i===1)basin(x,z,6,7)
    else plinth(x,z)
  })
  // Hedged lawns before the stables, around a basin where the walks cross.
  rect(gravel,.12,-198,-47,-174,-87)
  for(const [l,r,f,k] of plats){
    rect(lawn,.2,l,r,f,k)
    hedge(l+1,r-1,f+1,k-1)
  }
  disc(gravel,.24,-123,-133,11)
  basin(-123,-133,6,5)
  flat('#6c7f46',.26,pond.map(([x,z])=>[162+(x-162)*1.18,174+(z-174)*1.18]))
  flat(water,.34,pond)
  // Garden wall on the avenue side.
  for(const [l,r] of [[-250,-30],[50,228]]){
    slab('#d9c4a0',(l+r)/2,g-3,-198,r-l,6,.8)
    slab(roof,(l+r)/2,g+3,-198,r-l,.3,1.3)
  }
  for(const s of [-1,1])for(const x of [7,19]){
    slab(stone,s*x,g-1,-198,1.8,6,1.8)
    urn(kit,s*x,g+5,-198)
  }
  // Avenue on its own gentle grade.
  const road=(z,x,y)=>[x,ground(0,z)+y,z]
  for(let z=-742;z<-199;z+=15){
    const k=Math.min(-198.5,z+15)
    for(const [c,w,y] of [['#a7ab65',27,.08],[gravel,6.5,.18]])
      b.face(c,road(z,-w,y),road(z,w,y),road(k,w,y),road(k,-w,y))
  }
}

export default {
  'Villa Reale di Monza':{
    streets:grounds,
    landmarks(kit){
      residence(kit)
      kit.finish('Villa Reale di Monza',0,level,0)
      temple(kit,-1,'Cappella Reale')
      temple(kit,1,'Cavallerizza')
      services(kit)
      serrone(kit)
    }
  }
}
