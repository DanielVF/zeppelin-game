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
export default {
  Ossuccio:{landmarks:maddalena},
  Lenno:{landmarks:baptistery},
  Tremezzo:{landmarks:grandHotel}
}
