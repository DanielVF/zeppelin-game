const rubble='#aa9176', roof='#8e4834', ivory='#f2dfbe'

function canonica({b,slab,arch,hip,plot,finish}){
  const {min,max}=plot(-13,8,-12,12)
  const foot=min-max-1
  slab('#dfc69f',0,foot,0,14,11-foot,23)
  for(const s of [-1,1]){
    b.face(ivory,[-7,11,s*11.5],[7,11,s*11.5],[0,14.5,s*11.5])
    b.face('#675149',[0,14.5,-12],[0,14.5,12],[7.6*s,10.8,12],[7.6*s,10.8,-12])
    arch(s*1.6,8,-11.6,.9,1.5)
    for(const z of [-4,3,8])arch(s*7.1,6,z,1.2,2.6,true)
  }
  arch(0,11,-11.6,1,1.6)
  arch(0,0,-11.6,4.8,7,false,rubble)
  arch(0,0,-11.7,3,5.8)
  slab(rubble,-9.5,foot,-6,6,19-foot,6)
  for(const s of [-1,1]){
    arch(-9.5,14,-6+s*3.1,2.9,4)
    arch(-9.5+s*3.1,14,-6,2.9,4,true)
  }
  slab('#a6583c',-9.5,19,-6,6.5,.7,6.5)
  hip(-9.5,19.7,-6,6,6,1.4,roof)
  finish('Canonica di San Salvatore',0,max,0)
}

function station({slab,arch,hip,plot,finish,chimney}){
  const {min,max}=plot(-24,24,-14,12)
  slab('#d2bb9b',0,min-max-1,0,49,max-min+1,26)
  slab('#e4c396',0,0,0,44,10,14)
  hip(0,10,0,44,14,3,roof)
  slab('#efd3a8',0,0,0,26,11,20)
  hip(0,11,0,26,20,3.6,roof)
  for(const s of [-1,1]){
    slab(ivory,0,5,s*10,26,.6,1)
    chimney(s*9,12,2,3)
    for(const x of [-18,-9,-3,3,9,18]){
      const z=Math.abs(x)>13?7:10
      for(const y of [0,6]){
        arch(x,y,s*(z+.1),3.7,y?3.7:4.6,false,ivory)
        arch(x,y,s*(z+.2),2.7,y?3.2:4.1)
      }
    }
  }
  finish('Stazione di Seveso',0,max,0)
}

function rotonda({slab,drum,hip,dome,pediment,arch,finish,plot}){
  const {min,max}=plot(287,357,30,80)
  slab(rubble,0,min-max-1,0,69,max-min+5,50)
  slab(ivory,0,4,0,70,1,51)
  slab('#e7cb9e',0,5,0,43,17,32)
  hip(0,22,0,43,32,3,roof)
  for(const s of [-1,1]){
    for(let x=-18;x<=18;x+=4){
      arch(x,6,s*16.1,2.1,5)
      arch(x,14,s*16.1,2.1,5)
      drum(x,5,s*20,.9,15,ivory,8)
    }
    slab(ivory,0,20,s*19,43,2,6)
    for(let x=-30;x<=30;x+=5)arch(x,-1,s*25.1,3,4)
  }
  pediment(22,-22.1,43,4)
  drum(0,23,0,12,5,ivory)
  dome(0,28,0,12,7)
  drum(0,35,0,2,2,ivory)
  finish('La Rotonda',322,max,55)
}

function sartirana({slab,hip,panel,arch,finish,plot,shadow}){
  const {min,max}=plot(-28,28,-21,21)
  const foot=min-max-1
  for(const s of [-1,1]){
    slab('#d9b987',s*22,foot,0,11,8-foot,22)
    hip(s*22,8,0,11,22,3,roof)
    slab('#edd5a8',0,foot,s*15,55,10-foot,11)
    hip(0,10,s*15,55,11,3,roof)
    for(let x=-24;x<=24;x+=6){
      panel(shadow,x,6,s*20.6,2,2.7)
      if(x)panel(shadow,x,1,s*20.6,2,3)
    }
    arch(0,0,s*20.7,5,5)
    slab(ivory,0,5,s*21,8,.5,2)
  }
  finish('Villa Sartirana',0,max,0)
}

export default {
  'Barzanò':{landmarks:canonica},
  Seveso:{landmarks:station},
  Inverigo:{landmarks:rotonda},
  Giussano:{landmarks:sartirana}
}
