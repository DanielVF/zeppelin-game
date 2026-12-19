// The long garden front overlooks two descending paths on the ridge.
function serbelloni({b,house,slab,arch,stone,marble,ground,tree,finish}){
  const cream='#fff0c7',tile='#b8573c'
  function terrace(z,y,w,d){
    slab('#b9a382',0,y-17,z,w,17,d)
    slab('#819b52',0,y,z,w,.3,d)
    slab('#efdcac',0,y+.3,z,w-2,.15,2.2)
  }
  terrace(-3,92,74,35)
  terrace(-27,88,68,13)
  terrace(-40,84,62,13)
  house(0,92,0,44,18,3,cream,tile,true)
  for(const z of [-24,-37]){
    for(let i=0;i<10;i++)slab(stone,0,z===-24?88:84,z+3.5-i*.75,5,4.3-i*.4,.8)
  }
  for(const s of [-1,1]){
    house(s*27,92,0,10,22,3,cream,tile,true)
    for(const x of [22,31.6])slab(marble,s*x,92,-11.1,.8,14,.5)
    for(const z of [-19,-31,-44]){
      const x=s*(z===-44?26:30),y=z===-19?92:z===-31?88:84
      slab('#694e34',x,y,z,.8,4,.8)
      for(let i=0;i<8;i++){
        const base=a=>[x+2*Math.cos(a),y+2,z+2*Math.sin(a)]
        b.face('#345a39',base(i*Math.PI/4),[x,y+15,z],base((i+1)*Math.PI/4))
      }
    }
    for(const z of [19,26])tree(39*s,ground(39*s,z),z,6)
  }
  slab(cream,0,92,-9.6,14,4.6,1.2)
  for(const x of [-4.4,0,4.4])arch(x,92,-10.26,3,4.5)
  slab(marble,0,96.6,-9.9,13,.5,2.3)
  finish('Villa Serbelloni')
}
export default {'Villa Serbelloni':{landmarks:serbelloni,catalogBase:82}}
