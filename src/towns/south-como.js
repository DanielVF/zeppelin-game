import settlements from '../settlements.js'
import {elevation} from '../elevation.js'

// Lots follow each side of a lane, with an optional lateral step at each plot.
function village(name,angle,seed,footprint,trees,lanes){
  const [,east,north]=settlements.find(([place])=>place===name)
  const houses=[]
  for(const [x,z,count,dx,dz,levels=2] of lanes){
    const along=Math.abs(dx)>Math.abs(dz)
    const pitch=along?Math.abs(dx):Math.abs(dz)
    for(let i=0;i<count;i++){
      const u=x+dx*i,v=z+dz*i
      const width=along?pitch-2:14,depth=along?14:pitch-2
      houses.push({x:u,z:v,width,depth,levels:levels+(i%5===3?1:0),
        ornate:pitch>=22,balconies:i%3===1?[1]:[]})
      footprint.push([u-width/2-4,u+width/2+4,v-depth/2-4,v+depth/2+4])
    }
  }
  const h=elevation(east,north)-198
  return {name,east,north,angle,seed,footprint,trees,houses,
    views:{gondola:[-85,-330,h+125,0,25,h+9,1.5]},
    style:{plaster:['#f2ddb5','#d8ae78','#ead1a4','#e5bb94','#ccc0ae'],
      tiles:['#984a34','#ad6240','#815849','#ad5034']}}
}

export default [
  // Looking south from Como. Two long frontages diverge beyond the piazza.
  village('Camerlata',.12,1884,[[-64,58,-26,76],[57,137,63,142]],[
    [-53,-18,5],[-38,-17,6],[-23,-16,5],[38,0,4],[55,4,5],[61,7,5],
    [40,103,7],[22,125,5],[-90,130,6],[-70,125,5]
  ],[
    [-123,20,5,17,0,3],[-126,49,5,17,0],[-53,76,7,-2,17],
    [-20,24,6,0,17,3],[6,88,6,1,17,3],[38,26,5,19,6],
    [150,79,5,3,18],[-103,80,4,0,22],
    [-112,-42,4,18,0],[77,-30,3,21,0]
  ]),
  // The forecourt opens across the lane, with courts beyond the church.
  village('Albate',1.42,1822,[[-41,44,-62,36]],[
    [-22,-23,4],[21,-24,4],[21,-37,4],[22,-50,4],[-53,78,6],
    [64,89,6],[83,91,6],[102,93,6],[-93,-4,5]
  ],[
    [-129,-57,5,19,0],[48,-57,6,18,-2],[-104,-29,5,17,0],
    [41,-27,5,19,0],[-34,0,4,0,17],[40,0,4,0,17],
    [-106,3,4,16,0],[-105,24,3,0,17],[-82,58,3,16,0],
    [-15,53,3,17,0],[65,15,4,22,1],[126,41,3,0,17],
    [-72,-88,6,20,0]
  ]),
  // Small hill village with the old parish at the bend and an outlying court.
  village('Grandate',-.46,1089,[[-27,25,-39,32]],[
    [16,-15,4],[17,-27,4],[-16,17,4],[-31,47,6],[57,-56,5],
    [72,-54,5],[86,-53,6],[74,45,5]
  ],[
    [-102,-20,5,17,-1],[-87,6,4,17,0],[32,-19,4,17,4],
    [34,9,4,0,17],[-7,46,3,0,17],[-76,-50,4,18,0],
    [-114,72,3,16,0],[-114,94,3,16,0],[81,26,2,23,0]
  ])
]
