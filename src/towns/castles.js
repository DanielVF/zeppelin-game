// Castles at their surveyed positions. Local x runs east and z runs south, so
// the mapped outlines in castles-details.js need no rotation. See data/castles.md.
// Footprints keep woods, farms and generic village houses off the walls.
function castle(name,east,north,seed,footprint,y,[dx,dz],trees=[]){
  const d=Math.hypot(dx,dz)
  const eye=(reach,up,zoom)=>[dx/d*reach,dz/d*reach,y+up,0,0,y+6,zoom]
  return {name,east,north,angle:0,seed,footprint,trees,streetHeight:0,
    views:{gondola:eye(210,75,1.5),aerial:eye(120,190,1.35)}}
}

export default [
  castle('Castel Baradello',-10243,-16761,1158,[[-24,24,-24,30]],215,[1,.8]),
  castle("Castello dell'Innominato",16175,-14427,1428,[[-54,44,-26,18]],171,[-.7,1]),
  castle('Forte di Fuentes',14422,22530,1603,[[-152,0,-60,76],[0,164,-60,56]],67,[-1,.7],
    [[-95,20,5],[-70,-5,6],[60,5,6],[95,-5,5],[120,2,6],[-30,-42,5]]),
  castle('Castello di Carimate',-7936,-26897,1345,[[-40,40,-48,50]],96,[.25,1]),
  // Six metres west of the mapped outline, clear of the simplified Adda.
  castle('Castello di Brivio',17875,-22619,1130,[[-36,42,-52,28]],7,[1,.1]),
  castle('Castello di Monguzzo',613,-18807,1160,[[-34,34,-40,32]],167,[1,-.8],
    [[-27,-6,5],[24,20,6],[26,-24,5],[-22,24,5]]),
  castle('Castello di Casiglio',-1357,-16761,1390,[[-34,34,-48,22]],144,[.5,-1],
    [[-26,-30,5],[-27,-42,6],[25,-30,5]]),
  castle('Castelgrande',-15213,27554,1250,[[-70,112,-96,64],[-168,-70,-42,14]],67,[1,.55]),
  castle('Castello di Montebello',-14841,27365,1310,[[-60,34,-46,38],[34,58,-34,10]],110,[1,.6]),
  castle('Castello di Sasso Corbaro',-14570,27021,1479,[[-30,32,-32,22]],249,[-1,.8]),
  castle('Castello Visconteo di Locarno',-32931,24775,1439,[[-36,28,-30,32]],14,[-.5,1],
    [[14,22,7],[-22,22,6]])
]
