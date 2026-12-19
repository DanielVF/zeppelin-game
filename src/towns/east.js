import {street} from './street.js'
import {angle,bridgeEast,bridgeNorth} from '../nesso.js'
// The settlements on the inner shore climb quickly above their landings.
// Keep the deep, wooded intervals between the upper hamlets out of the footprint.
const villa=(x,z,width,depth,levels,color)=>({
  x,z,width,depth,levels,color,ornate:true,balconies:[1]
})
const roofs=['#a4553e','#b85e43','#894a39','#c77350']

const blevio={
  name:'Blevio',east:-9010,north:-11700,angle:1,seed:1903,
  footprint:[[-175,-80,10,65],[-80,115,0,70],[-165,-44,89,147],[-44,-9,77,100],[62,141,95,154]],
  streetHeight:32,waterFront:-90,
  quays:[
    {left:-172,right:-80,front:10,back:39,height:5,opening:[-135,23]},
    {left:-80,right:42,front:0,back:33,height:5,opening:[-20,44]},
    {left:42,right:115,front:7,back:36,height:5,opening:[82,27]}
  ],
  steps:[[-17,0,23,5]],piers:[[30,0]],sailboats:[[-146,-9,3],[66,-11,2]],
  style:{plaster:['#f4dbbd','#fff3dc','#d88462','#f8bb78'],tiles:roofs,floors:[2,3],lotWidth:18},
  houses:[
    villa(-136,25,34,19,3,'#fff2df'),villa(-75,49,25,13,2,'#f9e6cd'),
    villa(67,24,21,15,3,'#e6a866'),villa(93,24,24,15,3,'#ce7958'),
    villa(98,119,31,17,3,'#ffe3be'),villa(-27,88,23,14,2,'#efc588')
  ],
  blocks:[[-153,-94,96,135],[-83,-50,103,143]],
  churches:[{name:'Santi Gordiano ed Epimaco',x:-16,z:41,width:21,length:31,height:15,tower:0}],
  trees:[[-109,43,7],[-49,32,6],[28,50,7],[49,49,8],[74,116,6],[125,129,8]],
  views:{water:[-30,-411,8,0,49,32,1.8],gondola:[112,-427,109,0,55,30,1.6]}
}

const torno={
  name:'Torno',east:-8145,north:-9800,angle:1.7,seed:1911,
  footprint:[[-181,-85,23,112],[-85,-21,1,155],[-70,0,120,155],[-21,45,24,174],[45,162,0,148],[5,110,207,293]],
  waterFront:-96,streetHeight:38,
  quays:[
    {left:-181,right:-85,front:23,back:57,height:4,opening:[-137,23]},
    {left:-85,right:-21,front:1,back:44,height:4,opening:[-53,25]},
    {left:-21,right:45,front:24,back:53,height:4,opening:[10,30]},
    {left:45,right:162,front:0,back:33,height:4,opening:[73,23]}
  ],
  steps:[[11,24,23,4]],piers:[[-54,1]],steamers:[[-54,-67]],sailboats:[[-153,4,3],[-8,4,2],[110,-17,3]],
  style:{plaster:['#e9af8b','#ffda8b','#ffe7c2','#f7c8a1'],tiles:roofs,floors:[2,4],lotWidth:17,sideDensity:.5},
  houses:[
    villa(-139,41,31,18,4,'#fff3e2'),villa(-96,68,22,15,3,'#eabd98'),
    villa(-69,30,22,18,3,'#efa97f'),villa(-42,31,25,17,3,'#ffedce'),
    villa(-9,62,22,16,3,'#efbd63'),villa(17,61,25,15,3,'#f4d6a0'),
    villa(119,41,26,16,3,'#de9063')
  ],
  blocks:[[-173,-117,63,104],[-78,-26,57,103],[-68,-17,114,153],
    [-10,41,81,124],[54,97,74,124],[110,153,65,108],[5,53,135,174],[15,71,235,278]],
  churches:[{name:'Santa Tecla',x:66,z:40,width:23,length:38,tower:36,spire:3,color:'#fff3da'}],
  trees:[[-165,49,8],[-115,41,6],[-90,90,7],[97,36,6],[142,42,8],[118,130,6]],
  views:{water:[-108,-410,7,0,52,24,1.85],gondola:[112,-420,116,0,67,22,1.6],aerial:[0,-154,525,0,99,19,1.32]}
}

const faggeto={
  // Riva di Palanzo, below the inland municipal centre.
  name:'Faggeto Lario',east:-5310,north:-8900,angle:.85,seed:1914,
  footprint:[[-164,-9,29,103],[-9,113,-7,94],[-125,-31,148,210],[37,140,159,222],[-445,-296,2045,2156]],
  streetHeight:20,waterFront:-91,
  quays:[
    {left:-164,right:-9,front:29,back:61,height:4,opening:[-73,31]},
    {left:-9,right:48,front:0,back:31,height:4,opening:[17,16]},
    {left:48,right:113,front:-7,back:23,height:4}
  ],
  steps:[[-72,29,27,4]],piers:[[17,0]],sailboats:[[-145,11,3],[63,-26,3]],
  style:{plaster:['#f7cf87','#f8e2c5','#edab96'],tiles:roofs,floors:[2,3],lotWidth:16},
  houses:[
    villa(-129,65,29,17,3,'#f4a594'),villa(-87,87,20,13,3,'#fcda91'),
    villa(13,48,25,17,2,'#e3a757'),villa(83,31,31,17,3,'#fff2d7'),
    villa(118,202,25,14,2,'#f8c798')
  ],
  blocks:[[-115,-45,155,194],[46,92,167,206],[43,87,51,90],
    [-437,-388,2055,2094],[-376,-322,2077,2116],[-424,-388,2107,2147]],
  churches:[{name:'San Giuseppe',x:-36,z:67,width:17,length:29,height:14,tower:32,spire:5,tile:'#608984',color:'#efc27d'}],
  trees:[[-153,65,7],[-106,69,6],[-64,64,6],[-5,71,7],[41,29,8],[103,51,7],[25,77,8]],
  views:{water:[22,-389,8,0,78,41,1.7],gondola:[-100,-432,130,0,88,40,1.5],aerial:[50,-160,493,0,95,42,1.3]}
}

const pognana={
  name:'Pognana Lario',east:-4810,north:-6850,angle:1.67,seed:1906,
  footprint:[[-67,63,0,36],[-177,-75,102,170],[-78,63,139,225],[-42,30,93,140],[82,174,111,176]],
  streetHeight:25,waterFront:-82,
  quays:[{left:-67,right:63,front:0,back:20,height:5,opening:[-23,36]}],
  steps:[[-5,0,22,5]],piers:[[-43,0]],sailboats:[[17,-15,3]],
  style:{plaster:['#f9ddab','#e2996a','#ffefdb'],tiles:roofs,floors:[2,3],lotWidth:16},
  houses:[
    {x:-39,z:13,width:23,depth:12,levels:2,color:'#f2c789'},
    villa(-104,126,22,14,2,'#e8ac7b'),villa(45,163,23,14,3,'#f8ce91'),
    villa(143,134,27,14,3,'#fae2b9'),villa(-43,192,21,13,2,'#ffebca')
  ],
  blocks:[[-171,-123,109,148],[-73,-28,141,180],[-15,57,185,224],[87,120,121,161]],
  churches:[{name:'Santissima Trinità',x:0,z:155,width:23,length:35,height:19,tower:41,spire:6,
    color:'#eead4a',tile:'#59817a'}],
  trees:[[-142,163,6],[-85,145,6],[49,143,6],[163,149,7]],
  views:{water:[-82,-432,8,0,94,61,1.68],gondola:[85,-463,159,0,90,60,1.6],aerial:[-60,-150,502,0,116,55,1.3]}
}

const lezzeno={
  name:'Lezzeno',east:-1853,north:150,angle:.12,seed:1920,
  footprint:[[-239,-135,7,87],[-122,-75,-14,76],[-75,102,-37,106],[-55,17,106,171],[-85,-75,14,68],[102,245,-18,79]],
  streetHeight:42,waterFront:-125,
  quays:[
    {left:-239,right:-135,front:7,back:35,height:4,opening:[-182,33]},
    {left:-122,right:-75,front:-14,back:14,height:4},
    {left:-75,right:102,front:-37,back:-6,height:4,opening:[1,36]},
    {left:102,right:245,front:-18,back:12,height:4,opening:[155,39]}
  ],
  steps:[[-14,-37,22,4],[143,-18,19,4]],piers:[[27,-37]],sailboats:[[-222,-12,3],[-66,-54,3],[188,-37,4]],
  style:{plaster:['#ffedcd','#f1ce9c','#ebae8f','#fff3e0'],tiles:roofs,floors:[2,3],lotWidth:18},
  houses:[
    villa(-203,27,26,14,2,'#ffedd3'),villa(-169,26,33,15,2,'#efb582'),
    villa(-49,-12,26,11,3,'#fff3d9'),villa(65,-12,32,11,2,'#f5ddac'),
    villa(135,3,24,13,3,'#f0b08a'),villa(167,2,29,15,2,'#fff5da'),
    villa(213,35,28,15,3,'#edbe9a')
  ],
  blocks:[[-228,-154,43,82],[-114,-82,19,61],[-70,-27,10,49],[-46,13,60,100],
    [33,96,9,49],[48,97,61,101],[116,175,25,67],[-48,8,119,159]],
  churches:[{name:'Santi Quirico e Giulitta',x:-3,z:24,width:21,length:39,tower:39,spire:4,color:'#fff0d7'}],
  trees:[[-145,40,6],[-94,72,6],[23,65,8],[109,37,6],[190,24,6],[233,55,8]],
  views:{water:[146,-540,8,0,12,28,1.7],gondola:[-152,-510,115,0,25,25,1.6]}
}

// The narrow houses step up either side of the Coatesa gorge. Individual
// foundations follow the slope without grading a whole block across the stream.
export const nessoQuays=[
    [-18,-8,4,14,5.5],[-34,-7,7,18,5.2,true],[-52,-4,7,18,5.1],[-68,-1,12,14,4],
    [15,-21,3,10,5.4,true],[25,-26,-4,10,5.1],[35,-31,-8,10,5.3],
    [45,-38,-13,10,5.15,true],[53,-46,-21,6,4.8]
  ]
export const bridgeDeck=x=>8.2-.26*Math.abs(x)
export const quayDoors=[[-53,3.90],[-37,2.90],[-21,-1.08],[19.45,-8.58],[37,-17.08],[51,-25.58]]
export function quayHeight(x){
  if(Math.abs(x)<12)return Math.max(bridgeDeck(x),Math.abs(x)>9.7?6:0)
  const q=nessoQuays.find(([centre,,,width])=>Math.abs(x-centre)<=width/2)
  return q[4]+.38
}

// Local x along the waterfront, with enough clearance for passing walkers.
// Each knot gives x, the lake-side walking line and usable depth towards town.
const promenade=[
  [-59,-3,3],[-43,-3,3],[-42,-5.9,5],[-26,-5.9,5],[-24,-6.8,5],
  [-16,-6.8,5],[-13,-.8,1.6],[13,-.8,1.6],[15,-6,3],[18,-19,7],
  [21,-19,7],[24,-24,7],[31,-24,6],[34,-29,7],[41,-29,6],[44,-36,7],
  [51,-36,7],[54,-44,7]
]
function waterfront(x,lane){
  const i=promenade.findIndex(([end],i)=>i>0&&x<=end)
  const [a,z,w]=promenade[i-1],[b,v,d]=promenade[i],t=(x-a)/(b-a)
  return {x,y:quayHeight(x),z:z+(v-z)*t+lane*(w+(d-w)*t)}
}

export const nesso={
  crowd:{outside:17,total:70,radius:145,streets:[
    street(2,[[-108,36,24.3],[-100,36,25],[-92,36,25.2],[-85,38,26.4]]),
    street(4,[[-89,65,45],[-70,65,47],[-60,62.6,46.5],[-53,61,45.4],[-41,59,42.5],[-27,58,40.4]]),
    street(2,[[-74,42,29.2],[-61,41,28.8],[-48,40,28.3]]),
    street(2,[[-50,34,22.8],[-35,34,23.7],[-24,34,25.2]]),
    street(3,[[26,63,32],[31,51,31.1],[39,49,34.3],[55,46,40.7]]),
    street(3,[[24,28,19.8],[31,28,24],[37,27.8,27],[44,25,29.6],[50,22,31.1],
      [51,13,27.8],[61,12,32.2],[62,5,29]]),
    street(3,[[69,36,42],[69,29,40],[76,26.5,43.2],[82,24,46.8],[85,13,43.6],[92,11,47.3]]),
    street(2,[[109,3,55.2],[110,-14,45.3],[115,-25,41.3],[114,-35,34.7]])
  ],paths:[
    {start:-59,end:54,point:waterfront,doors:quayDoors,
      gathering:[[-58,-17],[19,53]]}
  ]},
  name:'Nesso',east:bridgeEast,north:bridgeNorth,angle,seed:1911,
  footprint:[[-128,-10,0,85],[10,85,-30,85],[-22,22,-6,148],[80,138,-84,30]],
  streetHeight:6,
  houses:[
    villa(-21,7,16,11,3,'#f0dbb4'),villa(-37,9,14,12,2,'#e5a26f'),
    villa(-53,10,16,12,3,'#ffedc6'),villa(-68,14,13,12,2,'#eeb477'),
    villa(22,0,16,12,3,'#e4ab78'),villa(37,-8,13,13,3,'#ffedce'),
    villa(51,-17,13,12,2,'#d88b66'),villa(67,-33,15,12,3,'#f5ca82'),
    ...[
      [-27,26],[-42,26],[-59,32],[-76,33],[-88,21],[-104,25],[-118,36],
      [-36,45],[-53,52],[-70,56],[-84,49],[-98,60],[-113,62],
      [-49,72],[-65,78],[-88,81],[-106,84],[-117,101],[-101,109],
      [27,19],[41,14],[53,4],[67,-5],[80,-22],[84,-46],[99,-57],[116,-68],
      [34,40],[48,36],[61,22],[74,15],[89,2],[100,-11],[103,-35],[120,-45],
      [48,59],[65,46],[79,39],[97,26],[116,18],[125,-16],[129,-32]
    ].map(([x,z],i)=>({x,z,width:11+i%3,depth:9+i%4,levels:2+i%2}))
  ],
  trees:[[-16,38,4],[-24,55,6],[-74,72,5],[21,43,5],[57,43,4],[86,-7,5],[111,-22,5]],
  views:{crowd:[29,-128,39,2,-12,9,1.52],streets:[-54,28,122,-62,47,32,1.38],water:[2,-103,9,2,28,20,1.38],gondola:[-70,-260,116,0,30,28,1.45],
    aerial:[26,-115,290,0,40,17,1.4]}
}

export default [nesso,blevio,torno,faggeto,pognana,lezzeno]
