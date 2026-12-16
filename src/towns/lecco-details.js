// Front elevation details, in the local coordinates of each landmark.
function dial({b,marble,iron},x,y,z,r){
  const points=[]
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12
    points.push([x+r*Math.sin(a),y+r*Math.cos(a),z])
    if(i%2===0)b.rod(iron,.07,[x+.78*r*Math.sin(a),y+.78*r*Math.cos(a),z-.05],
      [x+.94*r*Math.sin(a),y+.94*r*Math.cos(a),z-.05])
  }
  b.face(marble,...points)
  b.rod(iron,.13,[x,y,z-.1],[x+.31*r,y+.68*r,z-.1])
  b.rod(iron,.13,[x,y,z-.1],[x+.54*r,y-.18*r,z-.1])
}

function sanLorenzo(kit){
  const {b,plot,slab,hip,arch,pediment,finish,stone,marble,gold,shadow}=kit
  const {min,max}=plot(-50,2,42,106)
  const depth=max-min+2
  // Expose the stepped buttresses along the side facing the small house.
  slab('#f2dfca',3,-depth,2,24,23+depth,52)
  hip(3,23,2,24,52,5)
  pediment(23,-24.1,24,5,3)
  arch(3,0,-24.2,5,10)
  arch(3,14,-24.2,12,6.5)
  for(const s of [-1,1])for(let z=-19;z<=21;z+=10){
    slab('#dac6a7',3+s*13,0,z,2,20,2.5)
    hip(3+s*13,20,z,2,2.5,1.1)
    if(z<21)arch(3+s*12.1,11,z+5,3,6,true)
  }
  const t=-14
  slab('#898078',t,-depth,-22,8,33+depth,8)
  for(let i=0;i<10;i++)slab('#a49886',t,2+i*2,-22,8.14,.32,8.14)
  slab('#ae9578',t,33,-22,8,8,8)
  for(const y of [22,26,33,40,41])slab(stone,t,y,-22,y===41?10:8.7,.55,y===41?10:8.7)
  hip(t,41.6,-22,10,10,1.5,'#645348')
  b.rod(gold,.2,[t,43,-22],[t,44.4,-22])
  // The old piazza postcard shows a clock where the later view has openings.
  dial(kit,t,29.7,-26.15,3.05)
  for(const s of [-1,1]){
    arch(t,33.6,-22+s*4.08,5.5,6.1)
    arch(t+s*4.08,33.6,-22,5.5,6.1,true)
    for(const z of [-1.1,1.1])arch(t+s*4.08,27,-22+z,1.6,4.8,true)
  }
  slab('#98805a',t,35,-26.22,2,2,1)
  slab(gold,t,34.8,-26.22,2.7,.4,1)
  // Low hipped house beside the campanile.
  slab('#f3ce99',-23,-depth,-5,12,12+depth,16)
  hip(-23,12,-5,12,16,2.8)
  for(const y of [1,6])for(const x of [-26,-20])slab(shadow,x,y,-13.1,2,3,.2)
  slab(marble,-23,5,-13,12,.4,.6)
  finish('San Lorenzo',-20,max,73)
}

function sanNicolo(kit){
  const {b,plot,slab,hip,arch,pediment,finish,stone,marble,drum,gold}=kit
  const {min,max}=plot(106,179,72,161)
  const depth=max-min+2
  const wall='#eaddc2'
  slab(wall,-6,-depth,0,26,27+depth,62)
  hip(-6,27,0,26,62,5)
  drum(-6,-depth,30,11,23+depth,wall)
  drum(-6,23,30,11.6,1,'#a85034')
  for(const s of [-1,1]){
    const x=-6+s*17
    slab('#e0c9ac',x,-depth,0,8,15+depth,54)
    hip(x,15,0,8,54,3)
    for(let z=-20;z<=20;z+=10){
      arch(x+4.1*s,7,z,4,5,true)
      arch(-6+13.1*s,20,z,4,3,true)
    }
  }
  for(let i=0;i<7;i++)slab(stone,-6,-depth,-41+i,33,depth+.48*(i+1),1.1)
  slab(stone,-6,-depth,-33,33,3.4+depth,8)
  for(let i=-1;i<=1;i++)arch(-6+i*9,3,-31.2,4.5,10)
  for(let i=0;i<6;i++){
    const x=-21+i*6
    drum(x,3,-36,1.16,19,marble)
    for(const y of [3,21])slab(stone,x,y,-36,3,1.5,3)
  }
  slab(marble,-6,22,-34,34,3,8)
  pediment(25,-38.1,34,7,-6)

  // Matitone. Round fortification, battered masonry, octagonal clock and spire.
  const tx=28,tz=7,ashlar='#958471',cornice='#c7b49a'
  function course(y,h,r,top,color,n=8){
    const point=(i,r,y)=>{
      const a=(2*i-1)*Math.PI/n
      return [tx+r*Math.sin(a),y,tz-r*Math.cos(a)]
    }
    for(let i=0;i<n;i++){
      const p=point(i,r,y),q=point(i+1,r,y),v=point(i,top,y+h)
      if(top)b.face(color,p,q,point(i+1,top,y+h),v)
      else b.face(color,p,q,v)
    }
  }
  drum(tx,-depth,tz,12,7+depth,ashlar)
  course(7,15,10,8,ashlar,16)
  drum(tx,22,tz,9,1.6,cornice)
  course(23.6,52,7.5,7.5,ashlar)
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4
    const pt=(x,y,r)=>[tx+r*Math.sin(a)+x*Math.cos(a),y,tz-r*Math.cos(a)+x*Math.sin(a)]
    b.face('#76624c',pt(-1.65,32,7),pt(1.65,32,7),pt(1.65,57,7),pt(0,59,7),pt(-1.65,57,7))
    for(const s of [-1,1])b.rod(cornice,.24,pt(s*2.72,24,7),pt(s*2.72,74,7))
    b.face('#362e28',pt(-2,68,7),pt(2,68,7),pt(2,73,7),pt(0,74.5,7),pt(-2,73,7))
    b.rod(cornice,.18,pt(0,68,7.1),pt(0,74,7.1))
    b.rod('#dfc99a',.2,pt(0,76,7.4),[tx,94,tz])
  }
  dial(kit,tx,63.3,tz-7.1,2.65)
  for(const y of [26,59,66.5,75])course(y,1,8.4,8.4,cornice)
  course(76,18,8,0,'#987b53')
  b.rod(gold,.25,[tx,94,tz],[tx,96,tz])
  finish('Basilica di San Nicolò',138,max,119)
}

export default {
  Lecco:{landmarks:sanNicolo},
  'Mandello del Lario':{landmarks:sanLorenzo}
}
