// Origins mark the principal house. The park terraces follow the hillside
// except at Pizzo and Oleandra, where the water stairs need a level apron.
function estate(name,east,north,angle,seed,width,front,back,y){
  return {
    name,east,north,angle,seed,streetHeight:0,footprint:[[-width,width,front,back]],
    trees:[[-width+5,5,6],[width-6,8,7],[-width+12,back-5,5],[width-13,back-6,6]],
    views:{water:[0,-285,9,0,0,y+6,2.2],gondola:[92,-180,y+65,0,0,y,1.6],aerial:[-35,-90,y+160,0,0,y,1.45]}
  }
}
function landing(height,width,x){
  return {waterFront:-45,quays:[{left:-width,right:width,front:-22,back:19,height,opening:[0,25]}],
    steps:[[x,-22,11,height]]}
}
export default [
  estate('Villa Erba',-10920,-11884,-1.57,1901,56,-55,36,14),
  {...estate('Villa Pizzo',-10108,-11037,-3.1,1902,48,-22,50,12),...landing(12,34,-12)},
  estate('Villa Fontanelle',-9940,-10447,-1.57,1903,41,-33,20,34),
  estate('Villa Passalacqua',-9225,-9391,-2.35,1904,49,-84,19,43),
  {...estate('Villa Oleandra',-6240,-7400,-2.2,1905,37,-22,23,11),...landing(11,30,0)}
]
