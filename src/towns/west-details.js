// Both stream mouths are 24 metres wide. Leave daylight under the arch.
function bridge({b,slab,finish,stone},name,x,z,height){
  const voussoir='#b99a79'
  for(let i=-12;i<12;i++){
    const h=height+3-Math.pow((i+.5)/12,2)*3
    const base=height*Math.sqrt(1-Math.pow((i+.5)/12,2))
    slab(voussoir,i+.5,base,0,1.01,h-base,7)
    for(const edge of [-3,3])slab(stone,i+.5,h,edge,1.01,1,1)
  }
  for(const s of [-1,1])slab(voussoir,s*11,-2,0,2,height+2,7)
  finish(name,x,0,z)
}

export default {
  Argegno:{landmarks(kit){bridge(kit,'Ponte sul Telo',-70,41,4)}},
  'Carate Urio':{landmarks(kit){bridge(kit,'Ponte di Carate',74,27,5)}},
  Brienno:{
    landmarks({slab,hip,arch,finish,drum,smokeOutlet}){
      slab('#d6ae7a',0,-6,0,51,20,20)
      hip(0,14,0,51,20,4,'#995237')
      for(let x=-22;x<=22;x+=4)arch(x,2,-10.1,2.7,10)
      slab('#a96446',20,13,3,5,6,5)
      drum(20,19,3,1.8,19,'#ae6746')
      drum(20,37,3,2.2,1.5,'#804334')
      drum(20,38.5,3,1.4,.03,'#343b3c')
      smokeOutlet(20,38.53,3,'industrial')
      finish('Filanda di Brienno',-130,5,32)
    }
  },
  Laglio:{
    landmarks({b,plot,slab,finish}){
      const {min,max}=plot(174,196,31,53)
      slab('#aaa191',0,min-max-1,0,22,max-min+2,22)
      const corners=[[-10,1,-10],[10,1,-10],[10,1,10],[-10,1,10]]
      for(let i=0;i<4;i++)b.face('#cec4ac',corners[i],corners[(i+1)%4],[0,21,0])
      finish('Piramide di Joseph Frank',185,max,42)
    }
  }
}
