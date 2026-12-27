import {nesso,nessoQuays,bridgeDeck,quayDoors,quayHeight} from './east.js'
import {bed,channel} from '../nesso.js'

// Use the downhill face as a cellar and leave a narrow garden above the wall.
function terrace({slab,arch,tree,random,ground},x,z,w,d,low,high){
  const front=z-d/2,top=high-1.2
  slab('#938371',x,low-5,z-1,w+.65,top-low+5,d+3,true)
  slab('#cfb999',x,top,front-1.3,w+1,.44,3.3)
  if(high-ground(x,front-2)>5){
    arch(x,high-5.5,front-2.55,2.5,3.8)
    for(const s of [-1,1])slab('#514d42',x+s*w*.31,high-4,front-2.56,1.1,1.6,.15)
  }
  if(random()<.68)tree(x+w*.37,top,front-1.5,2+random()*2.5)
}
function gardens({ground,slab,tree,random,arch}){
  // Follow the waterfront with short runs of masonry and stone steps.
  for(const [x,front,back,w,h,steps] of nessoQuays){
    const z=(front+back)/2,d=back-front
    slab('#a7967c',x,-2,z,w,h+2,d,true)
    slab('#d3c3a3',x,h,z,w+.15,.38,d+.3)
    if(steps){
      for(let i=0;i<14;i++)slab('#ad9e88',x-w*.25,-1,front-.2-i*.45,2.3,1+h*(14-i)/14,.5)
    }else{
      for(const s of [-1,1]){
        slab('#685341',x+s*w*.34,-1,front-.55,.6,h+2,.6)
        slab('#e0d7b7',x+s*w*.34,h+1,front-.55,.63,.35,.63)
      }
    }
  }
  // Street entrances in the retaining walls below the raised villas.
  for(const [x,z] of quayDoors){
    const y=quayHeight(x)
    if(x===-21)slab('#938371',x,y,z+1.4,2.65,3.25,2.7)
    arch(x,y,z,2.25,3,false,'#bd9f7c')
    arch(x,y,z-.04,1.9,2.8,false,'#392d27')
  }
  for(let i=0;i<185;i++){
    const x=(random()-.5)*310,z=random()*175-35
    if(Math.abs(x)<25||ground(x,z)<6||nesso.houses.some(p=>Math.abs(p.x-x)<8&&Math.abs(p.z-z)<7))continue
    const size=3+random()*5
    if(nesso.crowd.streets.some(street=>street.near(x,z,size*.65+1)))continue
    tree(x,ground(x,z)-2,z,size)
  }
}

function civera({b,finish,slab,ground,tree}){
  // Rough masonry, radial voussoirs and low coping around the single span.
  const arch=x=>.45+6.3*Math.sqrt(Math.max(0,1-(x/8.4)**2))
  const path=bridgeDeck
  for(let i=-24;i<24;i++){
    const x=i*.5,u=x+.5,h=arch(x),k=arch(u),y=path(x),v=path(u)
    b.face('#706452',[x,h,-1.45],[u,k,-1.45],[u,k,1.45],[x,h,1.45])
    b.face('#c6b495',[x,y,-1.45],[u,v,-1.45],[u,v,1.45],[x,y,1.45])
    for(const s of [-1,1]){
      const z=s*1.45
      b.face('#958372',[x,h,z],[u,k,z],[u,v+.74,z],[x,y+.74,z])
      const t=z+s*.025
      b.face(i%3?'#cfb998':'#b5a58c',[x,h,t],[u,k,t],[u,k+.52,t],[x,h+.52,t])
      slab('#d3c5a7',x+.25,y+.63,z,.51,.23,.38)
    }
  }
  for(const s of [-1,1]){
    slab('#847566',s*10.7,-2,0,4.6,7.1,3.2)
    slab('#bcac94',s*11.2,5,0,3,1,3.5)
  }
  finish('Ponte della Civera')
  // Broken ledges project over the stream at irregular heights.
  for(let i=0;i<95;i++){
    const s=i%2?-1:1,z=42+i*.92,x=channel(z)+s*(7.7+1.5*Math.sin(i*3.4))
    const y=ground(x,z),h=Math.max(bed(z)-1,y-3-i%6)
    const front=[x-1.1*s,h,z+1],a=[x+3*s,y-5,z-3],c=[x+2*s,y+3,z+2],d=[x+2*s,y-6,z+4]
    b.face('#79766a',a,c,front)
    b.face('#625e56',front,c,d)
    b.face('#514f49',a,front,d)
  }
  // Short cascades separated by dark pools. Follow the same bed as physics.
  for(let z=61;z<139;z+=.5){
    const width=t=>2.4+.44*Math.sin(t*1.4)+.56*Math.cos(t*.32)
    const p=(t,i)=>[channel(t)+i*width(t),bed(t)+.42+.1*Math.sin(t*2+i*6),t]
    const steep=bed(z+.5)-bed(z)>.22
    for(let i=-4;i<4;i++){
      const c=steep?['#ecf7eb','#92c8c9','#cbe2da']:['#478e91','#689f9b','#b4d8ce']
      b.face(c[Math.abs(Math.floor(z*.45+i*1.6))%3],p(z,i/4),p(z,(i+1)/4),
        p(z+.5,(i+1)/4),p(z+.5,i/4))
    }
  }
  for(let i=0;i<50;i++){
    const z=17+i*2.6+3*Math.sin(i*2),x=(i%2?-1:1)*(12+5*Math.cos(i*.8)+i%7)+channel(z)
    tree(x,ground(x,z)-3,z,2+i%5)
  }
  finish('Orrido di Nesso')
}
export default {
  Nesso:{landmarks:civera,streets:gardens,terrace},
  Blevio:{
    landmarks({slab,arch,hip,finish,stone,marble,ground,plot,cross}){
      // The old parish's freestanding belfry rises above the quay.
      const {min,max}=plot(1,9,37,45)
      slab(marble,0,min-max-2,0,8,37+max-min,8)
      for(const h of [21,25,34])slab(stone,0,h,0,9,.8,9)
      for(const s of [-1,1]){
        arch(0,26,s*4.1,4,7)
        arch(s*4.1,26,0,4,7,true)
      }
      hip(0,35,0,9,9,3,'#817762')
      cross(0,38,0)
      finish('Campanile di Blevio',5,Math.max(max,ground(5,41)),41)
    }
  },
  'Pognana Lario':{
    landmarks({slab,plot,finish,stone}){
      // Stagger retaining walls across the wooded slope below the church.
      for(const [x,z,w] of [[0,132,51],[-8,115,60],[4,98,45]]){
        const {min,max}=plot(x-w/2,x+w/2,z-2,z+2)
        slab('#b8a386',x,min-2,z,w,max-min+5,4)
        slab(stone,x,max+3,z,w+1,.7,4.5)
      }
      finish('Terrazze della Trinità')
    }
  }
}
