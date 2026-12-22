// Santa Maria Maddalena's open Gothic bell stage above the Romanesque shaft.
function maddalena({slab,arch,hip,cross,finish,stone,marble}){
  slab('#b89875',0,-5,0,8,30,8)
  for(const y of [8,15,23,25,34])slab(stone,0,y,0,9,.8,9)
  for(const s of [-1,1])for(const u of [-2,0,2]){
    arch(u,17,s*4.1,1.4,4.8)
    arch(s*4.1,17,u,1.4,4.8,true)
  }
  for(const x of [-3.5,3.5])for(const z of [-3.5,3.5]){
    slab(marble,x,25,z,1.4,9,1.4)
    slab(stone,x,33,z,2,1,2)
    hip(x,35,z,1,1,3)
  }
  hip(0,35,0,6,6,8)
  cross(0,43,0)
  finish('Campanile di Santa Maria Maddalena',5,5,22)
}

function baptistery({b,drum,arch,cross,finish,stone,clay,plot}){
  const site=plot(15,35,32,52)
  drum(0,12,0,9.6,1,stone,8)
  for(let i=0;i<8;i++){
    const a=(i+.5)*Math.PI/4,x=Math.sin(a),z=Math.cos(a)
    const next=a+Math.PI/4
    const u=Math.sin(next),v=Math.cos(next)
    b.face('#cbb38f',[9*x,-8,9*z],[9*u,-8,9*v],[9*u,13,9*v],[9*x,13,9*z])
    b.face(clay,[10*x,13,10*z],[10*u,13,10*v],[0,18,0])
    b.rod(stone,.45,[9*x,-4,9*z],[9*x,12,9*z])
  }
  drum(0,16,0,2,3,stone,8)
  arch(0,0,-8.4,3,5)
  cross(0,19,0)
  finish('Battistero di San Giovanni',25,site.max,42)
}

function grandHotel({hoist,house,slab,hip,balcony,awnings,marble,slate,finish}){
  const yellow='#f8cb78'
  house(0,0,0,66,24,5,yellow,slate,true)
  for(const s of [-1,1]){
    house(s*43,0,0,19,30,6,yellow,slate,true)
    for(let i=1;i<6;i++)balcony(s*43,i*4.6,-15,15)
    for(const x of [34,52])slab(marble,s*x,0,-15.2,1,28,.6)
  }
  for(let i=1;i<5;i++)balcony(0,i*4.6,-12,24)
  slab(marble,0,24,0,19,6,24)
  hip(0,30,0,19,24,6,slate)
  awnings(62,24,'#b66236')
  hoist(0,46,0,7,'flag',14)
  finish('Grand Hotel Tremezzo',-187,5,-45,0,{commercial:true})
}
// The nave runs along the shore. The small bell gable in the 1907 view
// predates the present clock tower. Keep the side door on the crowd route.
function colonno({b,slab,hip,pediment,finish,marble,shadow,iron,gold}){
  const wall='#f6e5bb',trim='#dfbe88',roof='#625856',wood='#694333'
  function lunette(x,y,z,r,side=false){
    const at=(u,v)=>[x+(side?0:u),y+v,z+(side?u:0)]
    for(let i=0;i<12;i++){
      const a=i*Math.PI/12,c=(i+1)*Math.PI/12
      const p=at(r*Math.cos(a),r*Math.sin(a)),q=at(r*Math.cos(c),r*Math.sin(c))
      b.face(shadow,at(0,0),p,q)
      b.rod(trim,.13,p,q)
      if(i%3===0)b.rod(iron,.075,at(0,0),p)
    }
  }
  slab(wall,0,-5,0,32,22,18)
  slab(wall,-3,-5,0,9,22,23)
  slab(wall,-13,-5,-10,10,12,5)
  hip(-13,7,-10,10,5,1.6,'#a25340')
  for(const [y,h,c] of [[0,1.1,'#ada28d'],[11,.35,marble],[15.6,.5,trim],[16.4,.65,marble]]){
    slab(c,0,y,0,32.8,h,18.8)
    slab(c,-3,y,0,9.8,h,23.8)
  }
  // Intersecting ridges, with a pediment on the projecting chapel.
  for(const s of [-1,1]){
    b.face(roof,[-16.6,17,s*9.6],[16.6,17,s*9.6],[16.6,21,0],[-16.6,21,0])
    b.face(wall,[16*s,17,-9],[16*s,17,9],[16*s,21,0])
    b.face(roof,[-3+s*5,17,-12],[-3,20,-12],[-3,20,12],[-3+s*5,17,12])
    b.face(wall,[-8,17,s*11.5],[2,17,s*11.5],[-3,20,s*11.5])
    b.rod(marble,.36,[16.5,17,s*9.6],[16.5,21,0])
    for(const z of [5.5,8.4])slab(marble,16.2,0,s*z,.65,16,1)
    for(const x of [-7.1,1.1])slab(marble,x,0,s*11.5,.85,16,.45)
  }
  pediment(17,-12,10,3,-3)
  lunette(-3,11.35,-11.6,1.9)
  lunette(-12,11.35,-9.1,1.9)
  lunette(7,11.35,-9.1,1.9)
  lunette(16.1,9,0,3.4,true)
  slab(trim,8,0,-9.2,3.6,4.5,.5)
  slab(wood,8,0,-9.52,2.8,4,.2)
  lunette(8,4.5,-9.3,1.8)
  slab(wood,16.1,0,0,.4,5.6,4)
  for(const z of [-3.4,3.4])slab(marble,18,0,z,.65,6,.65)
  hip(17.6,6,0,4,8,2,roof)
  b.rod(iron,.14,[16,21,0],[16,23.8,0])
  b.rod(iron,.14,[16,22.9,-.85],[16,22.9,.85])
  finish('San Michele Arcangelo',12,5,21)

  // A narrow bell wall at the back of the church, seen above the roof.
  slab(wall,0,-5,0,4.6,21,4)
  slab(marble,0,16,0,5,.6,4.5)
  for(const s of [-1,1]){
    slab(trim,s*1.8,16.6,0,.95,5,1.4)
    b.rod(iron,.1,[-1.5,20,s*.3],[1.5,20,s*.3])
    b.face(wall,[-2.3,21.6,s*.7],[2.3,21.6,s*.7],[0,23.4,s*.7])
    b.rod(marble,.22,[s*2.5,21.6,-.8],[0,23.5,-.8])
  }
  slab(trim,0,21,0,4.6,.7,1.4)
  b.rod(iron,.16,[0,19,0],[0,21,0])
  b.rod('#785338',.65,[0,18.4,0],[0,19.6,0])
  b.rod(gold,.93,[0,18.2,0],[0,18.5,0])
  b.rod(iron,.11,[0,23,0],[0,25,0])
  b.rod(iron,.11,[-.58,24.4,0],[.58,24.4,0])
  finish('Campanile antico',-1,5,33)
}
export default {
  Colonno:{landmarks:colonno},
  Ossuccio:{landmarks:maddalena},
  Lenno:{landmarks:baptistery},
  Tremezzo:{landmarks:grandHotel}
}
