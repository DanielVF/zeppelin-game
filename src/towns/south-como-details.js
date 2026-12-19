// The prominent ridge on the two older parish churches runs to the facade.
function nave({b,slab,clay},width,length,eaves,rise,wall,base){
  const w=width/2,d=length/2
  slab(wall,0,base,0,width,eaves-base,length)
  for(const s of [-1,1]){
    b.face(wall,[-w,eaves,s*d],[w,eaves,s*d],[0,eaves+rise,s*d])
    b.face(clay,[s*w,eaves,-d],[0,eaves+rise,-d],[0,eaves+rise,d],[s*w,eaves,d])
  }
}

export default {
  Camerlata:{
    landmarks({slab,hip,panel,arch,finish,plot,stone,shadow,b}){
      // Three bays across, with a very deep return along the fork.
      const site=plot(1,17,15,73)
      slab('#edd4ad',0,site.min-site.max-1,0,16,site.max-site.min+14,58)
      hip(0,13,0,16,58,4,'#874734')
      slab(stone,0,4,-29,16,.45,.6)
      for(const x of [-5,0,5]){
        arch(x,.1,-29.1,2.6,3.7)
        for(const y of [5,9])panel(shadow,x,y,-29.1,1.8,2.6)
      }
      for(const s of [-1,1])for(let z=-25;z<=25;z+=5)
        for(const y of [1,5,9])panel(shadow,s*8.1,y,z,1.7,2.5,true)
      finish('Casa al bivio',9,site.max,44)

      const yard=plot(65,131,75,129)
      const base=yard.min-yard.max-1
      slab('#d2ac7b',0,base,-18,66,10-base,16)
      hip(0,10,-18,66,16,3,'#855448')
      for(let x=-30;x<=30;x+=4){
        panel(shadow,x,.5,-26.1,2.5,4)
        panel(shadow,x,6,-26.1,2,2.8)
      }
      // North-light workshops behind the office range.
      slab('#bd8665',0,base,8,60,6-base,36)
      for(let z=-10;z<26;z+=9){
        slab('#627577',0,6,z,60,3,.4)
        b.face('#894635',[-30,9,z],[30,9,z],[30,6,z+9],[-30,6,z+9])
        for(const x of [-30,30])b.face('#c69773',[x,6,z],[x,9,z],[x,6,z+9])
      }
      finish('Opificio di Camerlata',98,yard.max,102)
    }
  },
  Albate:{
    landmarks(kit){
      const {slab,arch,panel,hip,drum,cross,pediment,plot,finish,marble,shadow,slate}=kit
      const {min,max}=plot(-14,15,-19,24)
      const base=min-max-1
      nave(kit,14,36,16,4,'#ecd3a2',base)
      pediment(16,-18.25,14,4)
      slab(marble,0,0,-18.25,5,6,.6)
      panel('#684130',0,0,-18.6,3.6,5.2)
      arch(0,9,-18.1,3.2,5)
      for(const s of [-1,1]){
        const x=s*10
        slab('#e0ba8d',x,base,-2,6,10-base,32)
        hip(x,10,-2,6,32,2)
        panel(shadow,x,0,-18.1,2.6,4)
        arch(x,5,-18.1,3.6,2.1)
        for(let z=-13;z<=11;z+=6)arch(s*13.1,4,z,2.5,4,true)
      }
      slab('#dbb98a',0,base,21,12,13-base,6)
      hip(0,13,21,12,6,2.5)
      slab('#ad9983',10,base,18,7,32-base,7)
      for(const y of [14,23,31])slab(marble,10,y,18,7.8,.8,7.8)
      for(const s of [-1,1]){
        arch(10,24,18+s*3.6,4,6.4)
        arch(10+s*3.6,24,18,4,6.4,true)
      }
      drum(10,32,18,3.5,4,'#e3c494',8)
      hip(10,36,18,6,6,3,slate)
      cross(10,38,18)
      finish('Sant’Antonino Martire',0,max,0)
    }
  },
  Grandate:{
    landmarks(kit){
      const {slab,arch,plot,finish,stone,shadow,panel}=kit
      const {min,max}=plot(-8,8,-13,13)
      nave(kit,14,24,11,4,'#c5ad90',min-max-1)
      for(const x of [-6,6])slab(stone,x,0,-12.2,1.1,11,.65)
      for(const s of [-1,1])for(const z of [-9,-3,3,9]){
        slab('#b29879',s*7,min-max-1,z,1.25,max-min+11,1.3)
        arch(s*7.1,5,z+2,1.2,3.2,true)
      }
      arch(0,0,-12.15,4.8,6,false,stone)
      panel('#50382a',0,0,-12.25,3.3,4)
      arch(0,8,-12.1,2.6,3.4,false,shadow)
      finish('San Bartolomeo Vecchio',0,max,0)
    }
  }
}
