// Bearings follow the local shoreline. The marker sits on the residence,
// inland of the garden wall at the plan origin.
function villa(name,east,north,angle,seed,radius,depth,height,z,top){
  return {
    name,east,north,angle,seed,marker:[0,z],
    footprint:[[-radius,radius,0,depth]],waterFront:-26,
    quays:[{left:-radius,right:radius,front:0,back:depth,height,opening:[0,radius]}],
    steps:[[0,0,12,height]],
    views:{
      water:[0,-205,7,0,z,top,1.55],
      gondola:[-112,-158,90,0,z,top,1.4],
      aerial:[26,-52,212,0,z,top,1.45]
    }
  }
}

export default [
  villa('Villa del Balbianello',-1220,2205,Math.PI,1802,36,67,6,46,23),
  villa('Villa Carlotta',1065,4545,-2.43,1803,48,93,7,72,30),
  villa('Villa Melzi',2685,3790,1.05,1810,53,56,6,37,14),
  villa('Villa Monastero',5220,7090,2.72,1897,46,40,7,24,13),
  {
    name:'Castello di Vezio',east:5330,north:7320,angle:1.9,seed:1908,
    footprint:[[-30,30,-24,24]],
    views:{water:[0,-680,9,0,0,180,3],gondola:[-90,-128,238,0,0,180,1.6],aerial:[32,-40,322,0,0,175,1.6]}
  }
]
