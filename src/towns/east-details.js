export default {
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
