// The two cliffside villas need level shelves on the coarse terrain grid.
// The remaining sites use the existing hillside, without changing the shore.
function views(y){
  return {
    water:[0,-320,9,0,0,y,2.4],
    gondola:[-85,-195,y+55,0,0,y,1.85],
    aerial:[62,-80,y+140,0,0,y,1.45]
  }
}

export default [
  {
    name:'Villa Pliniana',east:-6100,north:-9650,angle:0,seed:1573,
    footprint:[[-56,56,-20,52]],waterFront:-42,
    quays:[{left:-56,right:56,front:-20,back:52,height:6,opening:[0,41]}],
    trees:[[-34,25,6],[32,27,7],[40,36,5]],views:views(14)
  },
  {
    name:'Villa Troubetzkoy',east:-9500,north:-12300,angle:Math.PI/2,seed:1850,
    footprint:[[-52,52,-25,52]],waterFront:-54,
    quays:[{left:-52,right:52,front:-25,back:52,height:9,opening:[0,34]}],
    trees:[[28,18,6],[-29,23,7],[-21,29,6]],views:views(18)
  },
  {
    name:'Villa Giulia',east:3529,north:3433,angle:-1.48,seed:1806,
    footprint:[[-49,49,-38,58]],
    trees:[[-39,-17,6],[38,-17,5],[-41,23,7],[41,23,6],[40,38,6],[-40,38,6]],
    views:views(49)
  },
  {
    name:'Castello di Corenno Plinio',east:7196,north:16120,angle:1.3,seed:1370,
    footprint:[[-31,31,-25,26]],trees:[[-26,17,6],[24,-19,5]],views:views(42)
  },
  {
    name:'Castello di Rezzonico',east:4608,north:13960,angle:-1.98,seed:1363,
    footprint:[[-35,35,-32,27]],trees:[[-31,-16,6],[24,-24,5],[32,13,6]],views:views(37)
  }
]
