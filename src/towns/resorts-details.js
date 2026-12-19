// The hotel fronts sit on level quay terraces. Keep their gardens open to the lake.
function villaEste({hoist,house,slab,balcony,finish,marble,clay,plot}){
  const {max}=plot(-399,-317,-60,-24)
  house(0,0,0,46,24,5,'#f1cb94',clay,true)
  for(const s of [-1,1]){
    house(32*s,0,-2,18,31,4,'#f6d69f',clay,true)
    for(const x of [24,40])slab(marble,s*x,0,-17.7,1.2,19,1)
    balcony(32*s,9.2,-17.5,14)
  }
  for(const x of [-10,-5,0,5,10])slab(marble,x,0,-15,1.1,5,1.1)
  balcony(0,5,-12.6,23)
  hoist(0,39,0,7,'flag',14)
  finish("Villa d’Este",-358,max,-42,0,{commercial:true})
}

function grandeBretagne({hoist,house,slab,arch,hip,balcony,finish,marble,slate,plot}){
  const {max}=plot(42,130,13,45)
  house(0,0,0,88,24,5,'#ffdf97',slate,true)
  for(const x of [-39,-13,13,39]){
    slab(marble,x,-3,-13,8,26,4)
    for(let i=0;i<5;i++)arch(x,i*4.6,-15.1,3,4)
    hip(x,24,-8,9,14,5,slate)
  }
  for(let i=1;i<4;i++)balcony(0,i*4.6,-12,18)
  hoist(0,39,0,7,'flag',14)
  finish('Hotel Grande Bretagne',86,max,29,0,{commercial:true})
}

function ascension({b,slab,arch,hip,plot,cross,finish,stone,slate,ground}){
  const {max}=plot(27,53,-1,31)
  slab('#eee1c8',0,-7,0,16,19,31)
  const ridge=[0,21,-16]
  b.face(stone,[-8,12,-15.5],[8,12,-15.5],ridge)
  for(const s of [-1,1]){
    b.face(slate,ridge,[9*s,12,-16],[9*s,12,16],[0,21,16])
    for(const z of [-10,-3,4,11])arch(8.1*s,3,z,2,7,true)
    arch(4*s,10,-15.6,1.8,4)
  }
  b.face(stone,[-8,12,15.5],[8,12,15.5],[0,21,16])
  arch(0,0,-15.6,4,8)
  arch(0,10,-15.6,2,7)
  slab(stone,12,-7,-7,8,32,8)
  arch(12,18,-11.1,3,6)
  hip(12,25,-7,8,8,16,slate)
  cross(12,41,-7)
  finish('Church of the Ascension',36,max,15)
  for(const [x,z,h] of [[-9,20,21],[3,48,25],[54,8,23],[63,14,19],[148,75,27]]){
    const y=ground(x,z)
    slab('#544634',x,y-1,z,1,5,1)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,r=t=>[x+3*Math.cos(t),y+4,z+3*Math.sin(t)]
      b.face('#345540',r(a),r(a+Math.PI/3),[x,y+h,z])
    }
  }
  finish('Cipressi di Cadenabbia')
}

export default {
  Cernobbio:{landmarks:villaEste},
  Bellagio:{landmarks:grandeBretagne},
  Griante:{landmarks:ascension}
}
