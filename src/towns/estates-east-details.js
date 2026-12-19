// The Pliniana loggia rises through the piano nobile between two plain wings.
function pliniana({slab,panel,arch,hip,balcony,finish,stone,marble,slate}){
  slab('#ddba90',0,-2,0,60,21,30)
  for(const y of [0,5,18])slab(stone,0,y,0,60.6,.48,30.6)
  for(const s of [-1,1]){
    for(let i=-6;i<=6;i++){
      const x=4.5*i,z=15.12*s
      panel('#644c42',x,1.1,z,1.6,2.7)
      if(Math.abs(i)>1)panel('#463b32',x,7,z,2.1,6)
      else arch(x,5.6,z,4,8.5)
      panel('#60473b',x,15.7,z,1.55,1.45)
    }
    for(let i=-2;i<=2;i++){
      panel('#463b32',30.1*s,7,5*i,2.1,6,true)
      panel('#60473b',30.1*s,1,5*i,1.7,2.7,true)
    }
    for(const x of [9,25])slab(marble,x*s,19,3,1.4,5,1.5)
  }
  hip(0,19,0,60,30,4,slate)
  balcony(0,5.5,-15.3,14)
  slab('#867566',0,-8,-18,60,8,4.5)
  for(const x of [-20,-12,-4,4,12,20])arch(x,-6,-20.35,4,5)
  finish('Villa Pliniana',0,6,0)
}

function troubetzkoy({b,house,slab,arch,hip,finish,marble,slate,balcony}){
  const cream='#f3dbac'
  house(3,0,2,36,16,3,cream,slate)
  house(-18,0,-6,9,10,5,'#e3c795',slate)
  hip(-18,24,-6,9,10,12,slate)
  for(const x of [-7,6]){
    slab(cream,x,-1,-9,10,15,9)
    b.face(cream,[x-5,14,-13.5],[x+5,14,-13.5],[x,21,-13.5])
    for(const s of [-1,1]){
      b.face(slate,[x,21.8,-14],[x+s*5.7,14,-14],[x+s*5.7,14,0],[x,21.8,0])
      for(const y of [1,6,10])arch(x+2*s,y,-13.6,2.3,3.6)
    }
    arch(x,15,-13.6,2.4,3.4)
    balcony(x,5,-13.5,9)
    slab(marble,x,15,3,1.4,8,1.4)
  }
  slab('#90816f',0,-10,-20,48,10,11)
  for(const x of [-18,-9,0,9,18])arch(x,-9,-25.6,7.4,8)
  finish('Villa Troubetzkoy',0,9,0)
}

function giulia({house,slab,balcony,drum,finish,marble,slate}){
  house(0,0,0,62,20,3,'#fae4bd',slate,false)
  for(const s of [-1,1]){
    for(const x of [-8,-4,4,8])slab(marble,x,0,s*11,1,10,1.5)
    balcony(0,5,s<0?-11:14,17)
    slab(marble,0,10,s*11,19,1,2)
    for(const x of [4,14,24])slab(marble,s*x,15,0,1.5,6,1.5)
    slab('#425737',s*24,-6,35,3,6,38)
  }
  slab('#d0ba98',0,-8,0,68,8,28)
  slab('#849458',0,-6,34,46,4,40)
  slab('#e9d7b7',0,-2,34,3,.15,40)
  drum(0,-2,36,7,.75,marble)
  drum(0,-1.25,36,6,.1,'#739791')
  drum(0,-1.15,36,1,1.5,marble)
  finish('Villa Giulia',0,42.5,0)
}

// Each wall and keep has its own merlons so the two plans read from above.
function castle({slab,arch,panel,finish,house},name,y,w,d,towers,color){
  function parapet(x,z,width,depth,h){
    slab(color,x,-12,z,width,h+12,depth)
    slab('#b4a48b',x,h-.7,z,width+.4,.65,depth+.4)
    const nx=Math.floor(width/3),nz=Math.floor(depth/3)
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      if(i&&i<nx&&j&&j<nz)continue
      slab(color,x+(nx?i/nx-.5:0)*(width-1.3),h,z+(nz?j/nz-.5:0)*(depth-1.3),1.4,2,1.4)
    }
  }
  for(const s of [-1,1]){
    parapet(0,s*d,w*2,2,9)
    parapet(s*w,0,2,d*2,9)
  }
  arch(0,-4,-d-1.1,4.5,10)
  for(const [x,z,size,h] of towers){
    parapet(x,z,size,size,h)
    for(const s of [-1,1])for(let i=7;i<h-2;i+=6){
      panel('#443830',x,i,z+s*(size/2+.1),1,2.6)
      panel('#443830',x+s*(size/2+.1),i,z,1,2.6,true)
    }
  }
  if(name==='Castello di Rezzonico')house(0,0,6,21,10,2,'#c3b495')
  finish(name,0,y,0)
}

export default {
  'Villa Pliniana':{landmarks:pliniana,catalogBase:-6},
  'Villa Troubetzkoy':{landmarks:troubetzkoy,catalogBase:-9},
  'Villa Giulia':{landmarks:giulia,catalogBase:-4},
  'Castello di Corenno Plinio':{landmarks:kit=>castle(kit,'Castello di Corenno Plinio',33,18,13,
    [[-18,-13,8,19],[12,13,11,22]],'#94836c')},
  'Castello di Rezzonico':{landmarks:kit=>castle(kit,'Castello di Rezzonico',26,21,15,
    [[-21,15,8,16],[-21,-15,9,19],[21,-15,13,27]],'#a39a87')}
}
