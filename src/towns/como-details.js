import * as T from 'three'
const upright=new T.Quaternion()
const {sin,cos,PI}=Math

function front({b,tree,lamp,slab,sailboats,steamer}){
  // Paving rises in shallow terraces from the water to the cathedral precinct.
  for(let i=0;i<8;i++)slab('#d6bd96',-36,4,25+i*13,117,2.3+i*.74,13)
  slab('#d4b892',94,4,184,214,10,116)
  slab('#cbb08b',-39,3,179,54,10,100)
  for(const s of [-1,1])for(let i=0;i<6;i++)tree(-39+s*20,13,145+i*14)
  sailboats(-503,-178,8)
  steamer(-302,-230)
  steamer(218,-164)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)lamp(-36+s*42,6.4+i*1.48,25+i*26)
    for(let i=0;i<6;i++){
      const x=-36+s*36,z=31+i*15
      b.box('#8c6a49',x,7.3+i*.84,z,1,1,5)
    }
  }
  for(let i=0;i<7;i++)tree(316,8,-79+i*12)
  for(let i=0;i<18;i++)tree(340,9,-288+i*12)
}

function streets({house,ground,pick,plaster,tiles}){
  for(let i=0;i<7;i++){
    const z=-277+i*35
    house(368,Math.max(10,ground(368,z)),z,23,32,3+i%3,pick(plaster),pick(tiles),true)
  }
}

function landmarks({hoist,b,finish,slab,hip,arch,drum,dome,cross,panel,pediment,house,awnings,tree,
  marble,stone,slate,clay,iron,shadow,gold}){
  // Duomo. East-west nave, ribbed crossing dome and three rounded apses.
  slab(stone,-11,0,0,88,27,40)
  slab(marble,-15,25,0,77,10,24)
  hip(-15,35,0,78,24,6)
  for(const s of [-1,1]){
    hip(-17,26,s*16,74,10,4)
    for(let i=0;i<6;i++){
      const x=-50+i*8
      slab(marble,x,0,20*s,2,30,2)
      arch(x+4,9,20.15*s,3.3,13)
      arch(x+4,28,12.1*s,3,5)
    }
  }
  for(const [x,z] of [[17,-21],[17,21],[38,0]]){
    drum(x,0,z,15,26,stone)
    drum(x,25,z,16,1.6,marble)
    dome(x,26,z,15.5,13)
    for(let i=0;i<16;i++)slab(marble,x+15*cos(i*PI/8),0,z+15*sin(i*PI/8),1,26,1)
  }
  drum(17,26,0,19,13,marble,8)
  drum(17,39,0,17,17,stone)
  for(let i=0;i<16;i++){
    const a=(i+.5)*PI/8
    const point=(u,y)=>[17+16.8*cos(a)-u*sin(a),y,16.8*sin(a)+u*cos(a)]
    b.face(slate,point(-1.8,42),point(1.8,42),point(1.8,51),point(0,53),point(-1.8,51))
  }
  for(const y of [39,55])drum(17,y,0,18,1.5,marble)
  dome(17,56,0,17.7,19)
  drum(17,74,0,4.8,8,slate)
  for(let i=0;i<8;i++)slab(stone,17+4.8*cos(i*PI/4),74,4.8*sin(i*PI/4),1,8,1)
  dome(17,82,0,5,5)
  cross(17,87,0)
  slab(marble,-55,0,0,3,34,42)
  b.face(marble,[-56.5,34,-21],[-56.5,34,21],[-56.5,45,0])
  for(const z of [-20,-9,9,20]){
    const h=Math.abs(z)>10?37:45
    slab(stone,-57,0,z,2,h,2)
    b.part(new T.ConeGeometry(1.7,7,5).toNonIndexed(),marble,[-57,h+3,z],[1,1,1],upright)
  }
  for(const z of [-14,0,14])arch(-56.6,0,z,7,14,true)
  b.rod(slate,6,[-57,26,0],[-56,26,0])
  for(let i=0;i<8;i++)b.rod(stone,.35,[-57.2,26,0],[-57.2,26+6*sin(i*PI/4),6*cos(i*PI/4)])
  finish('Duomo di Como',101,14,195)

  for(let i=0;i<17;i++)slab([marble,'#bc8371',marble,'#83746d'][i%4],0,i*1.2,0,16,1.2,34)
  for(const s of [-1,1]){
    for(let i=0;i<4;i++)arch(s*8.1,0,i*8-12,6.8,9,true)
    for(const z of [-11,0,11])for(const k of [-1,0,1])arch(s*8.1,12,z+k*2.4,2,5,true)
  }
  hip(0,20.5,0,16,34,4)
  finish('Broletto',54,14,155)

  slab('#b7a186',0,0,0,14,41,14)
  for(const y of [28,39,41])b.box(stone,0,y,0,15,1,15)
  for(const s of [-1,1]){
    for(const u of [-3,0,3]){
      arch(u,30,s*7.1,2.4,7)
      arch(s*7.1,30,u,2.4,7,true)
    }
    b.rod(marble,4,[0,22,s*7],[0,22,s*7.3])
    panel(iron,0,22,s*7.4,.5,3)
    panel(iron,1,21.8,s*7.4,2,.55)
  }
  hip(0,42,0,15,15,6)
  finish('Torre civica',54,14,130)

  slab('#f2d3a5',0,-3,0,50,26,64)
  hip(0,23,0,50,64,7)
  slab('#dfba93',0,24,17,32,9,24)
  hip(0,33,17,32,24,4)
  for(let i=-2;i<=2;i++)arch(i*7,0,-32.2,4,10)
  for(let i=0;i<6;i++)b.rod(marble,1.15,[i*7-17.5,0,-39],[i*7-17.5,20,-39])
  b.box(stone,0,20,-36,40,2,9)
  pediment(21,-41,41,8)
  finish('Teatro Sociale',207,13,183,PI/2)

  // Romanesque church and its slender square belfry.
  slab('#d9aa7f',0,-5,0,62,26,28)
  hip(0,21,0,62,28,8)
  for(const z of [-13,13]){
    drum(15,1,z,12,17,'#d9aa7f',10)
    dome(15,18,z,12,7)
  }
  drum(15,21,0,14,10,stone,8)
  dome(15,31,0,14,7)
  slab('#bc8f6b',-23,0,-19,10,47,10)
  for(let i=0;i<4;i++){
    b.box(stone,-23,25+i*6,-19,11,1,11)
    for(const u of [-2,0,2]){
      arch(-23+u,26+i*6,-24.1,1.5,4)
      arch(-28.1,26+i*6,-19+u,1.5,4,true)
    }
  }
  hip(-23,48,-19,11,11,11)
  cross(-23,59,-19)
  finish('San Fedele',101,14,288)

  slab('#a78a71',0,-5,0,22,47,20)
  for(const s of [-1,1]){
    arch(s*5,0,10.1,8,10)
    for(let i=0;i<4;i++)arch(s*5,12+i*7,10.1,8,6)
    for(let i=0;i<3;i++)panel(shadow,s*4,16+i*8,-10.1,1,3)
  }
  arch(0,0,-10.1,8,11)
  b.box('#c9af92',0,42,0,23,1,21)
  for(const s of [-1,1])slab('#b19779',s*24,0,0,26,10,5)
  finish('Porta Torre',-5,13,488)

  house(0,0,0,62,33,5,'#f4d49f',clay,true)
  for(const x of [-24,24]){
    house(x,0,-4,14,34,6,stone,'#655750',true)
    for(const y of [6,11,16,21])b.box(marble,x,y,-22,13,.7,3)
  }
  awnings(32,33,'#984632')
  hoist(0,41,0,7,'flag',14)
  finish('Hotel Metropole Suisse',-123,7,44,0,{commercial:true})

  house(0,0,0,41,49,4,'#e59064',clay,true)
  for(let i=0;i<3;i++){
    b.box(stone,0,6+i*4.6,-26,36,.6,4)
    panel(iron,0,6.4+i*4.6,-28,36,.85)
  }
  awnings(40,49,'#36766b')
  hoist(0,38,0,7,'flag',14)
  finish('Hotel Barchetta',32,7,52,0,{commercial:true})

  house(0,0,0,104,32,5,'#edd8b6','#665952',true)
  for(const x of [-43,43])house(x,0,-3,20,36,5,stone,'#726357',true)
  for(let i=-5;i<=5;i++){
    slab(marble,i*5,23,-12,3,4,3)
    panel(slate,i*5,24,-13.6,2,2.5)
  }
  pediment(24,-17,24,5)
  b.box('#38605c',0,5,-20,22,1,9)
  for(const x of [-10,10])slab(iron,x,0,-23,.5,5,.5)
  hoist(0,41,0,7,'flag',14)
  finish('Palace Hotel',231,8,-38,0,{commercial:true})

  house(0,0,0,110,29,3,'#f9dca9',clay,true)
  for(const s of [-1,1])house(s*64,0,8,20,45,4,stone,clay,true)
  for(let i=0;i<8;i++)b.rod(marble,.92,[i*5-17.5,0,-18],[i*5-17.5,16,-18])
  b.box(stone,0,16,-16,42,1,6)
  pediment(17,-19,43,6)
  slab('#a89879',0,-10,-14,183,10,81)
  for(const s of [-1,1]){
    slab('#82a455',s*48,0,-35,62,.25,29)
    for(let i=0;i<7;i++)tree(s*(25+i*10),0,-45)
  }
  finish('Villa Olmo',-974,9,-544,-PI/2)
}

export default {front,streets,landmarks}
