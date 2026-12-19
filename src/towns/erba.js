import settlements from '../settlements.js'
import {elevation} from '../elevation.js'

// Each run starts at the first house centre. Short diagonal runs let a
// lane turn around a court without cutting a single platform into the hill.
function village(name,seed,angle,footprint,trees,runs){
  const [,east,north]=settlements.find(([key])=>key===name)
  const houses=[]
  for(const [x,z,n,dx,dz,width=14,depth=13] of runs){
    for(let i=0;i<n;i++){
      const villa=width>=20
      houses.push({x:x+i*dx,z:z+i*dz,width,depth,ornate:villa,
        levels:villa||i%4===2?3:2,balconies:villa||i%3===1?[1]:[]})
    }
    const endX=x+(n-1)*dx,endZ=z+(n-1)*dz
    const w=width/2+4,d=depth/2+4
    footprint.push([Math.min(x,endX)-w,Math.max(x,endX)+w,Math.min(z,endZ)-d,Math.max(z,endZ)+d])
  }
  const h=elevation(east,north)-198
  return {name,seed,east,north,angle,footprint,houses,trees,
    style:{plaster:['#eace9c','#cab399','#e1ab7c','#f5deb5'],tiles:['#a6573d','#9d4833','#855343']},
    views:{gondola:[64,-340,h+102,0,5,h+11,1.7]}}
}

export default [
  // South gate, paired internal frontages, then a cross street uphill.
  village('Erba',4881,Math.PI,[[-30,30,-36,98]],
    [[-28,-23,5],[33,-31,4],[53,43,5],[75,47,6],[-59,24,4],[25,95,5]],[
      [-14,3,5,-1,16],[14,3,5,1,16],
      [-43,4,4,0,17,15,14],[40,4,3,16,-1],
      [-79,39,3,-16,2],[-77,68,4,-17,1],
      [39,72,4,16,0],[-60,97,5,16,0],[46,99,3,22,4,18,14],
      [-97,120,3,31,3,21,17],[65,-31,3,29,-4,21,16],
      [-42,-44,4,-17,1],[-16,-61,2,29,0,22,17]
    ]),
  // Open west end of Piazza Sant'Eufemia. The tower is on the north side.
  village('Incino',4927,Math.PI/2,[[-25,25,-86,27]],
    [[-54,-42,5],[-48,-52,4],[51,-64,5],[58,-4,4],[-17,43,5]],[
      [-26,-14,5,-1,-16],[25,-19,4,2,-16],
      [-26,9,4,-17,0],[28,8,3,17,1],[-56,-18,3,-17,0],
      [-63,-74,4,1,-16],[57,-34,3,17,1],[67,-64,4,1,-16],
      [-31,-109,4,16,0],[-73,42,3,17,0],[23,48,4,17,2],
      [-4,73,4,28,1,21,15]
    ]),
  // The small lake sits above Como. Keep the shore intact below the palace.
  village('Pusiano',5083,Math.PI,[[-40,40,-40,35]],
    [[-24,-28,4],[24,-28,4],[-24,-39,4],[24,-39,4],[91,-13,5],[-90,-23,4]],[
      [-45,-5,4,-16,-3],[-45,20,6,-17,1],[46,1,4,17,2],
      [42,28,5,16,2],[13,48,4,16,1],[-21,49,4,-18,-1],
      [-127,-5,2,-25,2,20,14],[136,18,2,23,2,18,14]
    ])
]
