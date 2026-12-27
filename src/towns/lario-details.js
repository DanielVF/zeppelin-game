// The long south hotel has projecting end bays and a glazed central loggia.
// Its three awnings and top floor shutters are visible from the ferry.
function grandHotel({hoist,slab,plot,hip,panel,balcony,chimney,finish,marble,stone,b}){
  const {min,max}=plot(61,149,14,39)
  const wall='#f9da95',trim='#ffefce',shutter='#254849',tile='#ad553a'
  slab(wall,0,min-max-3,0,84,22+max-min,21)
  hip(0,19,0,84,21,5,tile)
  for(const s of [-1,1]){
    slab(wall,s*32,0,-.7,19,19,21.8)
    hip(s*32,19,-.7,19,21.8,3.3,tile)
    for(const z of [-7,-2,3,8])for(let i=0;i<4;i++)
      panel(shutter,s*42.08,1+i*4.6,z,2.3,3,true)
  }
  for(const y of [4.6,13.8,18.7])slab(trim,0,y,-1,85,.53,23)
  for(let i=-9;i<=9;i++){
    const x=i*4.4,z=Math.abs(i)>5?-12.65:-10.55
    for(let j=0;j<4;j++){
      const y=1+j*4.6
      panel(trim,x,y-.25,z,2.25,3.6)
      panel('#465362',x,y,z-.08,1.75,3.1)
      for(const s of [-1,1])panel(shutter,x+s*1.37,y,z-.1,.74,3.1)
      if(Math.abs(i)===7&&j>0)balcony(x,y-1,z,5)
    }
  }
  slab(stone,0,-2,-13,15,6.8,5)
  for(let i=-2;i<=2;i++)panel(shutter,i*2.8,0,-15.6,2.3,4)
  balcony(0,4.8,-13,16)
  for(const x of [-17.6,0,17.6]){
    const y=x?13.4:9
    if(x)balcony(x,9.2,-10.6,5)
    b.face('#247665',[x-2.4,y,-10.6],[x+2.4,y,-10.6],[x+2.4,y-1.1,-14],[x-2.4,y-1.1,-14])
    slab('#175f54',x,y-1.6,-14,4.8,.5,.15)
  }
  for(const x of [-27,-10,10,27])chimney(x,20,1,5,marble)
  hoist(0,34,0,7,'flag',14)
  finish('Grand Hotel Menaggio',105,max,26,0,{commercial:true})
}

// A disc on the facade or the orthogonal face of the clock stage.
function disc(b,color,x,y,z,r,side=false){
  const point=a=>[x+(side?0:r*Math.cos(a)),y+r*Math.sin(a),z+(side?r*Math.cos(a):0)]
  for(let i=0;i<24;i++)b.face(color,[x,y,z],point(i*Math.PI/12),point((i+1)*Math.PI/12))
}
function santoStefano({slab,hip,b,arch,plot,finish,stone,shadow,marble,slate,cross}){
  const {min,max}=plot(-23,17,124,176)
  const pink='#e6a285',trim='#f5e5cd',base=min-max-3
  slab(pink,0,base,0,31,15-base,48)
  hip(0,15,0,31,48,4)
  slab(pink,0,9,0,16,11,50)
  hip(0,20,0,16,50,4)
  for(const s of [-1,1]){
    for(const z of [-17,-6,5,16])arch(15.6*s,7,z,3.3,6,true)
    for(const x of [5.5,7.1])slab(trim,s*x,0,-25.3,1.35,19,1.3)
    arch(s*11.5,8,-24.1,5,3.5)
    slab(trim,s*11.5,0,-24.2,4,5.6,.5)
    slab(shadow,s*11.5,0,-24.6,3,5,.3)
  }
  slab(trim,0,18.8,-25.3,17,1.3,1.8)
  b.face(trim,[-9,20,-26.2],[9,20,-26.2],[0,24,-26.2])
  b.face(pink,[-6,20.6,-26.3],[6,20.6,-26.3],[0,23.2,-26.3])
  slab(stone,0,0,-25.6,6,7,.7)
  slab('#503e36',0,0,-26,4.7,6.3,.6)
  arch(0,8,-25.2,2.2,3.5)
  disc(b,trim,0,15,-25.2,3.2)
  disc(b,slate,0,15,-25.3,2.5)
  for(let i=0;i<4;i++)slab(stone,0,-1,-28+i*.6,10,1+i*.23,1.3)
  // The early Via Calvi view has a low cap above the clock.
  const x=17,z=10
  slab('#dfcead',x,base,z,9,48-base,9)
  for(const y of [25,33,42,47.8])slab(trim,x,y,z,10.4,.8,10.4)
  for(const s of [-1,1])for(const side of [false,true]){
    const dx=side?s:0,dz=side?0:s
    arch(x+4.6*dx,34,z+4.6*dz,4.8,7.6,side)
    disc(b,shadow,x+5.3*dx,45,z+5.3*dz,3.3,side)
    disc(b,marble,x+5.4*dx,45,z+5.4*dz,2.85,side)
    const hand=(u,v)=>[x+5.5*dx+u*dz,45+v,z+5.5*dz+u*dx]
    b.rod(shadow,.2,hand(0,0),hand(-1.2,1))
    b.rod(shadow,.16,hand(0,0),hand(.9,2.2))
  }
  hip(x,48.6,z,10,10,3.5,slate)
  cross(x,52,z)
  finish('Santo Stefano',-6,max,152)
}

// The old quarter sits on a narrow shelf above Riva Grande.
function sanGiorgio({b,plot,slab,finish,arch,panel,shadow,marble,cross}){
  const site=plot(-114,-82,77,117)
  const base=site.min-site.max-2
  const ashlar='#d1c7b7',trim='#a79584',roof='#625e5b'
  // Raised nave and two lean-to aisle roofs.
  slab(ashlar,0,base,0,11,15-base,38,true)
  for(const s of [-1,1]){
    const a=s*5.5,c=s*12
    slab(ashlar,s*8.5,base,0,6,8-base,38,true)
    const pitch=b.p.length
    b.face(roof,[0,18,-19.6],[0,18,19.6],[s*5.9,15,19.6],[s*5.9,15,-19.6])
    b.face(roof,[a,11,-19.6],[a,11,19.6],[c,8,19.6],[c,8,-19.6])
    b.roof(pitch)
    for(const z of [-19,19]){
      b.face(ashlar,[0,15,z],[0,18,z],[a,15,z])
      b.face(ashlar,[a,8,z],[a,11,z],[c,8,z])
    }
    for(const z of [-13,-5,3,11])arch(s*11.56,3,z,2,4,true)
    arch(s*8,5,-19.08,1.8,2.5)
  }
  for(const x of [-8,0,8]){
    const w=x===0?3:1.8,h=x===0?4.8:3.4
    panel(trim,x,0,-19.08,w+.8,h+.4)
    panel('#5c433b',x,0,-19.18,w,h)
    b.box(marble,x,h+.4,-19.2,w+1.2,.35,.6)
  }
  function roundel(x,y,z,r,color){
    b.face(color,...Array.from({length:24},(_,i)=>[x+r*Math.cos(i*Math.PI/12),y+r*Math.sin(i*Math.PI/12),z]))
  }
  roundel(0,9.4,-19.06,2.1,trim)
  roundel(0,9.4,-19.14,1.75,marble)
  roundel(0,9.4,-19.22,1.45,shadow)
  panel(shadow,0,13.5,-19.08,.42,1.5)
  panel(shadow,0,14,-19.09,1.3,.42)

  // The clock tower projects beside the right-hand portal.
  const x=15,z=-15
  slab('#c6bbae',x,base,z,7,40-base,7,true)
  for(const dx of [-3.28,3.28])for(const dz of [-3.28,3.28]){
    slab(trim,x+dx,0,z+dz,.7,39,.7)
  }
  for(const y of [10,18])panel(shadow,x,y,z-3.6,.62,2.2)
  for(const y of [5,28,31,39,40])b.box(trim,x,y,z,8,.58,8)
  roundel(x,24,-18.59,2,marble)
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6
    b.box(shadow,x+1.63*Math.cos(a),24+1.63*Math.sin(a),-18.7,.23,.23,.14)
  }
  for(const [dx,dy] of [[.8,.55],[-.7,-1.2]])b.rod(shadow,.11,[x,24,-18.82],[x+dx,24+dy,-18.82])
  function cone(x,y,z,r,h,n,color){
    const edge=i=>[x+r*Math.cos(i*2*Math.PI/n),y,z+r*Math.sin(i*2*Math.PI/n)]
    for(let i=0;i<n;i++)b.face(color,edge(i),edge(i+1),[x,y+h,z])
  }
  for(const s of [-1,1]){
    arch(x,32,z+s*3.58,3.7,6)
    arch(x+s*3.58,32,z,3.7,6,true)
    for(const t of [-1,1])cone(x+s*3.3,40,z+t*3.3,.75,3.7,4,roof)
  }
  const spire=b.p.length
  cone(x,40,z,3.25,15,12,'#ae553e')
  b.roof(spire)
  cross(x,55,z)
  finish('San Giorgio',-102,site.max,98)
}

function rivaGrande({b,plot,slab,arch,hip,panel,balcony,finish}){
  const {min,max}=plot(-125,-99,-16,-2)
  const base=min-max-2
  slab('#b8a795',0,base,0,26,5-base,14,true)
  slab('#c35340',0,5,0,26,11,14)
  hip(0,16,0,26,14,3,'#b97455')
  for(const x of [-8,0,8]){
    arch(x,0,-7.1,5,4.7)
    for(const y of [5.6,11]){
      const opening=b.p.length
      panel('#386253',x,y,-7.1,4.6,3.6)
      b.opening(opening)
      if(y===5.6||!x)balcony(x,y,-7.1,5.5)
    }
  }
  for(const s of [-1,1])for(const z of [-3.5,3.5])for(const y of [6,11]){
    const opening=b.p.length
    panel('#386253',s*13.1,y,z,3.4,3.2,true)
    b.opening(opening)
  }
  finish('Riva Grande arcades',-112,max,-9)
}

const varenna={
  landmarks(kit){
    sanGiorgio(kit)
    rivaGrande(kit)
  }
}

export default {
  Menaggio:{landmarks(kit){grandHotel(kit);santoStefano(kit)}},
  Varenna:varenna
}
