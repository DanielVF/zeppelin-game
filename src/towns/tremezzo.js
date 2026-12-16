// Local x increases southwest along this shore. Keep the long lake facades
// separate from the short, staggered rows that climb the hillside.
function house(x,z,width,depth,levels,color,balconies=[]){
  return {x,z,width,depth,levels,color,balconies,ornate:balconies.length>0}
}
function quay(left,right,front,back,height,opening){
  return {left,right,front,back,height,opening}
}
const apricot='#e99a70',cream='#fff0cc',rose='#dc8776',ochre='#efbd69'
const tiles=['#b45938','#a64f37','#c67249','#934a38']
const colonno={
  name:'Colonno',east:-4791,north:1412,angle:-2.65,seed:1916,
  footprint:[[-170,175,-7,60],[-110,120,60,121]],
  waterFront:-50,
  quays:[quay(-164,-52,4,36,5,[-98,70]),quay(-52,44,0,40,5,[0,36]),quay(44,170,-6,34,5,[126,65])],
  steps:[[-6,0,23,5]],sailboats:[[-143,-10,4,15],[60,-24,3,14]],
  style:{plaster:[apricot,cream,rose,'#e5cd9e'],tiles,floors:[2,3],lotWidth:13,sideDensity:.35},
  houses:[house(-150,19,18,16,3,rose),house(-129,20,21,18,4,cream,[1,2]),
    house(-109,18,15,16,3,ochre),house(-78,21,24,16,4,apricot,[2]),
    house(-38,27,16,15,2,cream),house(74,20,20,16,3,rose,[1]),
    house(95,18,19,17,4,cream),house(114,16,16,18,3,ochre),house(150,22,26,16,3,cream,[1])],
  blocks:[[-103,-53,45,84],[-41,-9,51,91],[62,105,42,81],[4,48,78,117]],
  churches:[{name:'San Michele Arcangelo',x:20,z:32,width:19,length:32,height:15,tower:32,spire:6,color:'#f5dfa7'}],
  trees:[[-58,36,4],[-16,33,4],[52,48,5],[112,67,5]],
  views:{water:[0,-390,8,0,32,20,1.65]}
}
const sala={
  name:'Sala Comacina',east:-3765,north:2210,angle:-2.35,seed:1903,
  footprint:[[-141,-64,57,132],[-65,109,-2,130],[-30,65,119,163]],
  waterFront:-69,
  quays:[quay(-135,-65,62,95,4,[-98,32]),quay(-65,-19,32,67,4,[-40,23]),
    quay(-19,38,0,43,4,[5,21]),quay(38,106,23,56,4,[73,30])],
  steps:[[-88,62,18,4]],piers:[[9,0]],sailboats:[[-127,34,3,13],[-52,7,2,14],[53,6,3,15]],
  style:{plaster:[cream,ochre,'#eab695','#cf8469'],tiles,floors:[2,3],lotWidth:16,sideDensity:.58},
  houses:[house(-119,81,20,16,3,ochre,[1]),house(-80,84,19,18,2,cream),
    house(-45,53,26,17,3,apricot,[1,2]),house(19,32,21,15,3,cream),
    house(58,44,19,18,3,rose),house(83,46,25,16,2,ochre,[1])],
  blocks:[[-60,-19,75,114],[42,84,67,111],[-21,37,121,161]],
  churches:[{name:'San Bartolomeo',x:5,z:79,width:20,length:37,height:17,tower:36,spire:7,color:cream}],
  trees:[[-96,94,5],[-12,42,4],[35,60,5],[93,91,6],[-43,123,4]],
  views:{water:[-65,-320,7,0,52,19,1.85]}
}
const ossuccio={
  name:'Ossuccio',east:-3122,north:2558,angle:2.79,seed:1906,
  footprint:[[-216,-136,-26,78],[-136,132,-13,118],[132,205,12,92],[-92,62,369,475]],
  waterFront:-76,
  quays:[quay(-212,-136,-24,15,4),quay(-136,-56,-12,23,4,[-82,19]),
    quay(-56,76,0,45,5,[0,43]),quay(76,127,-7,26,5)],
  steps:[[-83,-12,22,4]],sailboats:[[-186,-40,3,20],[65,-25,3,16]],
  style:{plaster:['#e6ceab','#eedaa8',cream,apricot],tiles,floors:[2,3],lotWidth:19,sideDensity:.4},
  houses:[house(-175,5,35,17,3,cream,[1]),house(-112,14,23,14,2,ochre),
    house(-66,34,18,16,3,cream),house(54,34,30,16,2,'#d8bc93'),house(159,40,30,19,3,apricot,[1,2])],
  blocks:[[-127,-83,49,92],[-65,-24,65,107],[73,113,46,88],[5,43,75,115],[-79,-26,388,427],[-13,48,413,457]],
  churches:[{name:'Santa Maria Maddalena',x:-12,z:27,width:15,length:27,height:11,tower:0,color:'#d4ba97'}],
  trees:[[-198,28,6],[-147,30,5],[-49,21,5],[-36,35,6],[26,41,4],[52,56,5],[122,47,5],[139,33,5],[186,48,6]],
  views:{water:[25,-250,7,0,23,19,1.18],gondola:[36,-285,105,0,32,23,1.15],aerial:[40,-153,440,0,34,12,1.25]}
}
const lenno={
  name:'Lenno',east:-1692,north:3038,angle:-1.75,seed:1919,
  footprint:[[-165,-81,-45,106],[-81,88,-19,175],[88,165,-36,132],[-66,108,309,476]],
  waterFront:-77,
  quays:[quay(-161,-114,-44,4,4),quay(-114,-71,-19,29,4),quay(-71,80,0,50,4,[5,36]),
    quay(80,125,-16,34,4),quay(125,164,-35,13,4)],
  steps:[[7,0,32,4]],piers:[[-137,-44]],steamers:[[-137,-110]],sailboats:[[-91,-36,3,16],[93,-37,2,14],[134,-57,2,15]],
  style:{plaster:[cream,'#efe2be','#e2af84',ochre],tiles,floors:[2,4],lotWidth:18,sideDensity:.68},
  houses:[house(-138,-10,29,18,4,cream,[1,2,3]),house(-94,16,28,18,3,apricot,[1]),
    house(-53,35,24,18,3,ochre,[2]),house(61,36,28,18,3,cream,[1]),
    house(109,17,24,16,2,rose),house(146,1,22,18,3,cream,[1])],
  blocks:[[-157,-109,25,78],[-94,-45,59,104],[55,117,58,115],[-67,-9,119,164],[5,44,127,171],[128,158,43,87],
    [-52,12,322,378],[-41,26,402,463],[42,99,380,436]],
  churches:[{name:'Santo Stefano',x:-10,z:78,width:26,length:45,height:19,tower:39,spire:5,color:'#f4e5c0'}],
  trees:[[-101,44,6],[-36,68,5],[40,90,6],[81,36,5],[135,27,6],[63,134,6]],
  views:{water:[-32,-372,8,0,30,18,1.45],gondola:[-100,-458,106,0,40,20,1.55],aerial:[70,-210,483,0,49,13,1.3]}
}
const tremezzo={
  name:'Tremezzo',east:43,north:4133,angle:3.1,seed:1910,
  footprint:[[-261,-95,-90,63],[-95,-37,-67,115],[-40,120,0,159],[120,239,16,139]],
  waterFront:-164,
  quays:[quay(-256,-123,-89,-26,5,[-187,26]),quay(-123,-85,-67,-22,5),
    quay(-85,-37,-43,5,5),quay(-37,115,0,45,5,[2,39]),quay(115,232,19,59,5,[172,22])],
  steps:[[-186,-89,30,5],[0,0,28,5]],piers:[[32,0]],steamers:[[32,-68]],
  sailboats:[[-111,-82,2,14],[81,-17,2,18],[135,-4,4,21]],
  style:{plaster:[cream,'#f9dd99',rose,'#e9b486'],tiles,floors:[3,4],lotWidth:20,sideDensity:.72},
  houses:[house(-105,-33,24,18,3,cream,[1]),house(-63,-8,31,18,4,rose,[1,2]),
    house(-22,34,23,16,3,ochre,[1]),house(45,33,30,18,4,cream,[1,2]),
    house(80,32,36,18,3,apricot,[2]),house(211,47,31,18,3,cream,[1,2])],
  blocks:[[-83,-44,25,76],[-33,25,61,114],[38,98,55,107],[2,57,119,158],[185,228,78,127]],
  churches:[{name:'San Lorenzo',x:146,z:75,width:28,length:47,height:21,tower:42,spire:9,color:'#cd8866'}],
  trees:[[-251,-37,4],[-235,-10,6],[-206,2,6],[-164,6,6],[-131,-6,5],[-99,9,4],
    [104,43,5],[121,56,6],[118,84,6],[170,112,6],[179,52,4]],
  views:{water:[-30,-565,9,-15,15,23,1.6]}
}
export default [colonno,sala,ossuccio,lenno,tremezzo]
