// The generic church square is built in world axes. Local x runs across the
// square, and local z follows the avenue towards the church on either bank.
export function piazza(site,ground){
  const levels=Array.from({length:5},(_,i)=>Array.from({length:5},(_,j)=>
    ground(site.side*(j*12-24),i*16-52)+.8))
  function point(x,z){
    const u=(x*site.side+24)/12,v=(z+52)/16
    const i=Math.min(3,Math.floor(v)),j=Math.min(3,Math.floor(u))
    const a=u-j,b=v-i
    // Match the two triangles per paving slab in village().
    const y=levels[i][j]*(1-Math.max(a,b))+levels[i+1][j+1]*Math.min(a,b)
      +levels[i][j+1]*Math.max(0,a-b)+levels[i+1][j]*Math.max(0,b-a)
    return {x,y,z}
  }
  const doors=[-2.5,2.5].map(x=>[x,-5.12,point(x,-5.12).y])
  const size=Math.min(8,Math.ceil(Math.sqrt(site.population)/20))
  return {
    radius:55,outside:7+size,total:19+size*4,
    paths:[{start:-20,end:20,point:(s,lane)=>point(s,-32+lane*12),approach:(s,z)=>point(s,z).y,doors,gathering:[[-19,19]]}],
    streets:[{start:-20,end:20,count:3+size,point:(s,lane)=>point(s,-16+lane*4)}]
  }
}
