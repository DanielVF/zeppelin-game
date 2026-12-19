// Paired lights above the south entrance. Leave a real passage under
// the tower and step the arch intrados back into its two stone piers.
function villincino({plot,slab,hip,arch,marble,finish}){
  const {min,max}=plot(-6,6,-5,5)
  const wall='#ae9172'
  for(const s of [-1,1]){
    slab(wall,s*4.5,min-max-1,0,3,max-min+7,10)
    for(let i=0;i<5;i++){
      const inset=3-Math.sqrt(9-(i*.6)**2)
      if(inset)slab(wall,s*(3-inset/2),3+i*.6,0,inset,.6,10)
    }
    for(let i=0;i<6;i++)slab('#dbbd92',s*3.45,i*.55,0,.9,.49,10.4)
    for(const z of [-5.1,5.1]){
      arch(0,8,z,5,5,false,'#785d48')
      arch(s*1.1,8,z*1.02,1.8,4)
      slab(marble,0,8,z,.36,3.45,.55)
      slab(marble,0,7.8,z,5.5,.32,.6)
    }
  }
  slab(wall,0,6,0,12,10,10)
  hip(0,16,0,12,10,3,'#80412d')
  finish('Porta di Villincino',0,max,0)
}

function eufemia({plot,slab,arch,b,hip,finish,cross,stone,clay}){
  const {min,max}=plot(-12,12,-18,17)
  const base=min-max-2,wall='#dbbf93',stonework='#9b846b'
  slab(wall,3,base,0,16,11-base,32)
  for(const z of [-16,16])b.face(wall,[-5,11,z],[11,11,z],[3,15,z])
  for(const s of [-1,1]){
    const x=3+s*8.6
    b.face(clay,[3,15.3,-16.6],[x,11,-16.6],[x,11,16.6],[3,15.3,16.6])
    for(const z of [-9,-1,7])arch(3+s*8.1,5,z,1.9,3,true)
  }
  arch(3,0,-16.1,4.2,5.6)
  arch(3,7,-16.1,3.2,2.8)
  cross(3,15,-14)
  // The campanile gains one light at each successive stage.
  slab(stonework,-8,base,-13,8,41-base,8)
  for(let n=1;n<=3;n++){
    const y=19+n*6
    slab('#bda484',-8,y-1,-13,8.4,.42,8.4)
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*2
      for(const s of [-1,1]){
        arch(-8+u,y,-13+s*4.1,1.55,3.5)
        arch(-8+s*4.1,y,-13+u,1.55,3.5,true)
      }
    }
  }
  slab(stone,-8,41,-13,8.6,.5,8.6)
  hip(-8,41.5,-13,8,8,1.2,'#745044')
  finish('Sant’Eufemia di Incino',0,max,0)
}

function beauharnais({slab,hip,arch,plot,finish,chimney,panel,stone,shadow}){
  const {min,max}=plot(-28,28,-17,22)
  const base=min-max-2
  slab('#c4ad8f',0,base,2,57,-base,41)
  slab('#efc585',0,0,15,56,13,14)
  hip(0,13,15,56,14,4)
  for(let i=-6;i<=6;i++){
    const x=i*4.2
    arch(x,0,7.9,3.45,6)
    panel(shadow,x,8,7.9,1.8,3)
    for(const y of [2,8])panel(shadow,x,y,22.1,2,3)
  }
  for(const s of [-1,1]){
    const x=s*22,h=s<0?13:10
    slab('#ecc99e',x,0,-4.5,12,h,25)
    hip(x,h,-4.5,12,25,3.4,'#994831')
    for(const u of [-3,0,3])for(const y of [1,h-4])panel(shadow,x+u,y,-17.1,1.7,2.8)
    for(let i=0;i<5;i++){
      const z=-14.5+i*5
      arch(s*15.9,0,z,4,h-5,true)
      panel(shadow,s*15.9,h-4,z,2,2.8,true)
      if(s<0)for(const dz of [-.38,.38])slab(stone,-15.6,0,z-2.5+dz,.6,6,.5)
      for(const y of [1,h-4])panel(shadow,s*28.1,y,z,1.9,2.8,true)
    }
    chimney(x,14,15,5)
  }
  finish('Palazzo Beauharnais',0,max,0)
}

export default {
  Erba:{landmarks:villincino},
  Incino:{landmarks:eufemia},
  Pusiano:{landmarks:beauharnais}
}
