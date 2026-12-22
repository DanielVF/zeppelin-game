// All heights are relative to the lake. The retaining walls give each
// raised garden a continuous base even where the terrain grid cuts a corner.
const hedge='#446739',granite='#b49d83',ochre='#ffd888'
function terrace({slab,stone},x,z,w,d,y,top){
  slab(granite,x,y,z,w,top-y,d)
  slab(stone,x,top-.45,z,w+.6,.55,d+.6)
  slab('#81994c',x,top+.1,z,w-2,.15,d-2)
}
function balbianello(t){
  const {house,slab,hip,arch,marble,finish,tree,stone}=t
  terrace(t,0,36,63,54,6,13)
  terrace(t,-7,45,43,34,13,22)
  house(-4,22,48,23,17,3,ochre,'#b56a43')
  house(11,13,24,19,12,2,'#ffe2a5')
  // The paired belfries stand below the main roof on the tip.
  for(const x of [8,20]){
    slab(ochre,x,12,15,5,16,5)
    slab(marble,x,25,15,5.6,.55,5.6)
    for(const s of [-1,1]){
      arch(x,25.6,15+s*2.55,2.5,3.4)
      arch(x+s*2.55,25.6,15,2.5,3.4,true)
    }
    slab(ochre,x,28,15,5,2,5)
    hip(x,30,15,5,5,5,stone)
  }
  // Open garden loggia with a vine-covered parapet.
  for(const x of [-26,-21,-16])for(const z of [32,40])slab(stone,x,22,z,1,7,1)
  slab(hedge,-21,29,36,13,1.4,11)
  hip(-21,30,36,12,10,2)
  for(const x of [-25,-17,-9])tree(x,13,18,5)
  tree(26,13,40,7)
  finish('Villa del Balbianello')
}
function carlotta(t){
  const {slab,marble,house,stone,tree,arch,drum,finish,b}=t
  for(let i=0;i<3;i++){
    const z=17+13*i,y=7+6*i
    terrace(t,0,(z+89)/2,84-6*i,89-z,y,y+6)
    for(const s of [-1,1]){
      slab(hedge,s*(28-2*i),y+6.25,z+3,19,1.6,3)
      tree(s*(37-3*i),y+6,z+6,5)
      for(let j=0;j<10;j++)slab(stone,s*9,y,z-10+j*1.2,6,(j+1)*.61,1.3)
    }
  }
  drum(0,7,8,6,.7,marble)
  drum(0,7.7,8,5,.12,'#5cabab')
  house(0,25,72,55,24,3,'#fff1d8','#94543c')
  slab(marble,0,25,58,15,15,5)
  for(const x of [-5,0,5])for(const y of [25,30,35])arch(x,y,55.44,3.4,4.2)
  for(const y of [30,35,40])slab(stone,0,y,55.5,16,.65,2)
  // Clock crest on the central projection.
  b.rod(stone,3.7,[0,40,55],[0,40,60])
  b.rod('#705946',2.2,[0,40,54.9],[0,40,55])
  b.rod(marble,1.9,[0,40,54.8],[0,40,54.9])
  b.rod('#554438',.16,[0,40,54.7],[0,41.5,54.7])
  b.rod('#554438',.16,[0,40,54.7],[1,39.6,54.7])
  finish('Villa Carlotta',0,0,0,0,{lightBase:25})
}
function melzi(t){
  const {slab,marble,stone,panel,arch,tree,finish,hip,pediment}=t
  slab('#94a856',0,6.1,28,104,.2,53)
  slab(marble,0,6,37,54,16,23)
  for(const y of [11,16,21.8])slab(stone,0,y,37,55,.55,24)
  for(let i=-5;i<=5;i++)for(const s of [-1,1])for(const y of [7,12,17]){
    const x=i*4.85,z=37+s*11.6
    if(y===7&&Math.abs(i)<2)arch(x,6.3,z,3,4.3)
    else panel('#536363',x,y,z,1.9,3)
  }
  hip(0,22.2,37,51,20,2,'#cab48b')
  for(const s of [-1,1]){
    for(let i=0;i<12;i++)slab(stone,s*(2+2*i),22,25.6,1,2.3,1)
    for(let j=0;j<14;j++)slab(stone,s*(18-j),6.3,23,1.1,(j+1)*.35,4)
    tree(s*36,6,15,6)
  }
  slab(stone,0,10.6,23,10,.6,4.8)
  for(const x of [-3,0,3])arch(x,6.3,20.55,2.4,3.8)
  slab(marble,42,6,39,10,9,15)
  hip(42,15,39,10,15,2)
  pediment(15,31,11,3,42)
  arch(42,6.3,31.4,3,5)
  finish('Villa Melzi',0,0,0,0,{lightBase:6})
}
function monastero(t){
  const {slab,arch,hip,marble,tree,finish,stone}=t
  slab('#ffdeb9',0,7,24,59,12,17)
  hip(0,19,24,59,17,3,'#c56f55')
  for(const y of [7,13]){
    slab(marble,0,y,24,60,.65,18)
    for(let i=-6;i<=6;i++){
      const x=i*4.5
      if(y===13&&i%2===0)for(const dx of [-1,1])arch(x+dx,y+.8,15.4,1.7,3.9)
      else arch(x,y+.7,15.4,2.8,4)
    }
  }
  // Projecting waterside belvedere and the narrow garden walk.
  slab(stone,0,0,4,13,7,16)
  for(const x of [-5,0,5])for(const z of [-2,11])slab(marble,x,7,z,.9,6,.9)
  slab(marble,0,13,4.5,12,.7,15)
  for(let x=-5;x<=5;x++)slab(stone,x,13.7,-2,.4,1,.4)
  slab(marble,0,14.7,-2,11,.3,.5)
  for(const s of [-1,1]){
    tree(s*35,7,13,6)
    slab(hedge,s*24,7,5,27,1.4,2)
  }
  finish('Villa Monastero',0,0,0,0,{lightBase:7})
}
function vezio({slab,panel,arch,tree,ground,finish}){
  const rock='#a89578',edge='#ccb592'
  // The square keep rises above a low curtain with broken parapets.
  slab(rock,0,157,0,12,40,12)
  slab(edge,0,196,0,12.6,1,12.6)
  for(const s of [-1,1]){
    for(const i of [-5,0,5]){
      slab(rock,i,197,s*5.4,2,2,1.2)
      slab(rock,s*5.4,197,i,1.2,2,2)
    }
    panel('#433935',0,188,s*6.1,.75,2.7)
    panel('#433935',s*6.1,186,0,.75,2.7,true)
    for(let i=-4;i<=4;i++){
      slab(rock,i*5,150,s*15,5,28+Math.sin(i*2+s),2)
      if(i>=-2&&i<=2)slab(rock,s*21,150,i*5,2,28+Math.cos(i+s),5)
    }
    tree(s*25,ground(s*25,7),7,5)
  }
  arch(-9,170,-16.1,4,6)
  finish('Castello di Vezio',0,0,0,0,{lightBase:170})
}
export default {
  'Villa del Balbianello':{landmarks:balbianello},
  'Villa Carlotta':{landmarks:carlotta},
  'Villa Melzi':{landmarks:melzi},
  'Villa Monastero':{landmarks:monastero},
  'Castello di Vezio':{landmarks:vezio,catalogBase:166}
}
