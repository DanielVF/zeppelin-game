// Each garden is modelled in the frame of its villa. Retaining walls run
// down into the coarse terrain so the lawns remain continuous at the edges.
function lawn({slab,stone},z,y,w,d){
  slab(stone,0,y-12,z,w,11.7,d)
  slab('#77904d',0,y-.3,z,w,.3,d)
  slab('#e8d0a8',0,y,z,4,.14,d)
}

function erba(kit){
  const {house,slab,arch,marble,stone,finish,panel}=kit
  lawn(kit,-28,-2,68,21)
  lawn(kit,-46,-5,58,15)
  slab(stone,0,-7,0,58,7,34)
  house(0,0,0,49,22,2,'#e4c6a0','#936e59',true)
  // Projecting loggia, portico and square belvedere seen in Montabone's print.
  house(-19,0,-13,11,7,2,'#efd7b6','#956853',true)
  for(const x of [10,15,20])slab(marble,x,0,-15,1,5,1)
  slab(stone,15,5,-13,12,.7,5)
  slab(marble,0,10,-11.3,50,1.5,.65)
  for(let x=-24;x<=24;x+=2)slab(stone,x,11.5,-11.3,.45,.75,.45)
  slab(marble,0,12.25,-11.3,50,.3,.7)
  slab('#d4b38d',21,0,8,9,23,9)
  for(const x of [18,21,24])arch(x,18.5,3.4,2,3.5)
  for(const z of [5,8,11])arch(25.6,18.5,z,2,3.5,true)
  panel(marble,21,14,3.4,3,3)
  for(const y of [18,22.5,23.5])slab(marble,21,y,8,10.6,.55,10.6)
  for(let i=0;i<5;i++)slab(marble,0,-2,-17-i,14,2-i*.38,1)
  finish('Villa Erba',0,14,0)
}

function pizzo({house,slab,balcony,marble,finish}){
  house(0,0,0,39,19,2,'#f4d5bf','#bd765b',true)
  for(const x of [-5,-2,2,5])slab('#d2a979',x,0,-12,.8,5,.8)
  balcony(0,4.9,-9.6,12)
  for(const x of [-19,19])slab(marble,x,0,-9.8,1,10,.7)
  // The lower arcade in the park behind the pink house.
  house(-25,14,31,29,15,2,'#e2ae79','#a95742',true)
  finish('Villa Pizzo',0,12,0)
}

function fontanelle(kit){
  const {house,slab,balcony,marble,stone,finish,arch}=kit
  lawn(kit,-22,-5,53,18)
  slab(stone,0,-14,0,42,14,25)
  house(0,0,0,35,21,3,'#f8da87','#c37955',true)
  for(const x of [-16,-11,11,16])slab(marble,x,0,-10.9,.8,14,.6)
  for(const x of [-5,0,5])arch(x,-5,-12.65,3,4)
  balcony(0,4.6,-10.9,14)
  for(let i=0;i<10;i++)for(const s of [-1,1])
    slab(marble,(7+i)*s,-5,-15,1,5-i*.49,5)
  finish('Villa Fontanelle',0,34,0)
}

function passalacqua(kit){
  const {slab,house,marble,stone,finish,balcony}=kit
  slab(stone,0,-13,0,65,13,25)
  house(0,0,0,58,22,3,'#fff0d6','#ad6141',false)
  balcony(0,4.6,-11,7)
  for(const x of [-11,11])slab(marble,x,0,-11.3,1,14,1)
  for(let i=0;i<4;i++){
    const z=-21-i*17,y=-4-i*4
    lawn(kit,z,y,76,17)
    for(let j=0;j<8;j++)slab(marble,0,y,z+8-j,6,4-j*.5,1)
    for(const x of [-25,-11,11,25]){
      for(const s of [-1,1]){
        slab('#395a31',x+s*5,y,z,1,1.4,10)
        slab('#395a31',x,y,z+s*5,11,1.4,1)
      }
    }
  }
  finish('Villa Passalacqua',0,43,0)
}

function oleandra({house,slab,arch,balcony,marble,slate,finish}){
  house(0,0,0,30,18,3,'#fff4db',slate,false)
  house(18,0,4,9,13,2,'#f0dbba',slate,false)
  for(const x of [-4,4])slab(marble,x,0,-11,.75,4.6,.75)
  balcony(0,4.6,-9,10)
  for(const s of [-1,1]){
    arch(s*10,-11,-22.2,6,5)
    for(let i=0;i<5;i++)slab('#415b37',s*(6+3*i),0,-18,3,2+(i%2),2)
  }
  finish('Villa Oleandra',0,11,0)
}

export default {
  'Villa Erba':{landmarks:erba,catalogBase:-6},
  'Villa Pizzo':{landmarks:pizzo},
  'Villa Fontanelle':{landmarks:fontanelle,catalogBase:-6},
  'Villa Passalacqua':{landmarks:passalacqua,catalogBase:-17},
  'Villa Oleandra':{landmarks:oleandra,catalogBase:-11}
}
