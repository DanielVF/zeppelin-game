// Local axes follow each landing, except for Perledo's hillside terraces.
const palazzo=(x,z,width,depth,levels,color)=>({
  x,z,width,depth,levels,color,ornate:true,balconies:levels>3?[1,2]:[1]
})
const quay=(left,right,front,back,height,opening)=>({left,right,front,back,height,opening})
const tiles=['#a64836','#b95e45','#974b37','#cb754e']
const slate=['#635e5b','#766963','#925747','#84746c']

// Keep the north end clear of the diversion landing.
const menaggio={
  name:'Menaggio',east:1675,north:8298,angle:-2.69,seed:1913,
  footprint:[[-162,174,0,143],[-199,-41,143,228],[-36,93,143,201]],
  streetHeight:24,waterFront:-90,
  quays:[quay(-162,-56,3,39,5,[-114,25]),quay(-56,48,14,50,5,[-3,38]),quay(48,174,0,40,5,[105,18])],
  steps:[[-35,14,23,5]],sailboats:[[65,-17,5]],
  style:{plaster:['#ffdaa1','#faf0d7','#e8b78d','#ffcb8a'],tiles,floors:[3,4],lotWidth:21},
  houses:[
    palazzo(-122,25,54,21,4,'#fff3da'),palazzo(-77,27,29,19,3,'#edb16f'),
    palazzo(-40,51,24,17,4,'#ffce8f'),palazzo(29,53,28,20,3,'#e58960')
  ],
  // The gap from Piazza Garibaldi through Via Calvi frames Santo Stefano.
  blocks:[[-154,-91,51,115],[-80,-30,72,118],[26,74,77,128],[86,152,52,104],
    [-194,-132,154,209],[-119,-54,143,222],[37,88,148,194]],
  trees:[[-165,87,8],[-88,132,7],[-32,169,6],[26,138,5],[97,124,8],[159,39,7]],
  views:{water:[-40,-455,8,0,55,24,1.8],gondola:[155,-491,130,0,86,22,1.5],
    church:[-6,24,32,-4,148,36,1.7],hotel:[50,-105,23,105,25,16,1.9]}
}

const varenna={
  name:'Varenna',east:5010,north:7340,angle:1.35,seed:1907,
  footprint:[[-139,-68,-35,139],[-68,110,8,109],[-44,27,109,153],[-198,-143,77,193]],
  streetHeight:42,waterFront:-94,
  quays:[quay(-139,-69,-35,4,6,[-112,19]),quay(-69,35,16,48,6,[-15,41]),quay(35,110,8,40,6,[72,19])],
  steps:[[-25,16,21,6]],piers:[[72,8]],sailboats:[[-124,-53,3],[-6,-1,2]],
  style:{plaster:['#df765a','#ffca72','#ec9669','#fff0d0'],tiles,floors:[2,4],lotWidth:13},
  houses:[
    palazzo(-86,-8,21,13,4,'#f4bf69'),
    palazzo(-51,35,19,16,3,'#e36647'),palazzo(-30,35,19,15,4,'#f8e2b2'),
    palazzo(-7,34,21,15,3,'#f6b353'),palazzo(16,35,21,16,4,'#be6546'),
    palazzo(51,29,22,13,3,'#ffd187'),palazzo(87,30,25,15,3,'#ffebd2'),
    // Separate the uphill rows so each foundation follows the rock.
    palazzo(56,62,19,14,3,'#f3b36f'),palazzo(78,62,19,14,2,'#ec9c74'),
    palazzo(65,86,24,13,3,'#f9dba7'),palazzo(88,86,17,13,3,'#e59270'),
    palazzo(-28,119,20,14,2,'#e89b6a'),palazzo(-5,119,22,14,3,'#ffdc9b'),
    palazzo(-16,143,27,14,3,'#edd4ad'),
    palazzo(-172,161,37,22,3,'#ffedc4')
  ],
  blocks:[[-131,-86,16,56],[-68,-41,55,99],[-31,-4,54,99],[8,32,58,102]],
  trees:[[-176,89,6],[-159,91,8],[-149,133,7],[-135,77,6],[-57,119,5],[99,54,6],
    // Break up the cut banks, keeping the two cross streets and clock clear.
    [-143,14,7],[-138,32,6],[-141,54,9],[-126,65,7],[-111,64,6],[-93,68,5],
    [-77,19,5],[-76,43,6],[-73,60,5],[-78,85,6],[-75,101,5],[-36,48,4],
    [1,48,4],[30,45,4],[45,50,4],[71,48,5],[99,39,6],[109,45,8],
    [102,68,7],[110,87,9],[99,105,9],[80,105,8],[65,112,9],[53,119,8],
    [29,119,7],[17,113,7],[12,135,8],[-43,139,6],[-37,155,6],[-79,125,6]],
  views:{water:[-88,-292,9,-15,44,25,1.95],gondola:[-184,-396,135,-28,63,33,1.65],
    church:[-134,-20,52,-98,90,49,1.38],arcades:[-83,-84,15,-112,-9,16,1.85]}
}

const perledo={
  name:'Perledo',east:6040,north:7540,angle:1.75,seed:1916,
  footprint:[[-128,119,-30,77],[-68,96,77,126],[142,206,-26,38]],
  streetHeight:245,
  style:{plaster:['#e2bb8b','#f2d5b9','#fff1dc','#db9071'],tiles:slate,floors:[2,3],lotWidth:15},
  blocks:[[-119,-67,-19,22],[-102,-51,34,73],[27,70,1,41],[78,115,-19,20],
    [-62,-20,82,121],[8,60,66,105],[151,196,-11,32]],
  houses:[palazzo(-38,2,23,16,3,'#ffe2b4'),palazzo(90,48,26,15,2,'#ffefcf')],
  churches:[{name:'San Martino',x:-11,z:43,width:25,length:37,tower:34,spire:5,cupola:8,color:'#f5dbbb',tile:'#535657'}],
  trees:[[-118,46,6],[-39,40,5],[16,39,4],[71,72,7],[131,8,8],[205,25,6]],
  views:{gondola:[60,-416,310,0,33,225,1.8],aerial:[-12,-134,697,0,34,222,1.4]}
}

// Two banks of the Pioverna. Leave the river corridor open to the quay.
const bellano={
  name:'Bellano',east:6460,north:10948,angle:.55,seed:1911,
  footprint:[[-208,-31,0,158],[17,202,-9,152],[85,180,152,230],[-156,-36,158,212]],
  streetHeight:19,waterFront:-90,
  quays:[quay(-208,-124,4,37,4),quay(-124,-31,12,49,4,[-82,28]),
    quay(17,115,0,37,4,[58,22]),quay(115,202,-9,26,4)],
  piers:[[-83,12]],steps:[[56,0,24,4]],steamers:[[-83,-56]],sailboats:[[102,-28,5]],
  style:{plaster:['#f6b576','#ffe9cb','#e4a091','#d1b39a'],tiles,floors:[3,4],lotWidth:15,sideDensity:.7},
  houses:[
    palazzo(-174,25,38,16,3,'#ffd698'),palazzo(-140,25,26,16,4,'#dd8662'),
    palazzo(-95,36,38,17,4,'#f9edcf'),palazzo(-55,36,32,17,3,'#f5b378'),
    palazzo(42,24,32,18,3,'#f7bb91'),palazzo(79,24,36,18,4,'#ffe9cb'),
    palazzo(138,13,34,17,3,'#df915f')
  ],
  blocks:[[-200,-139,52,98],[-126,-79,60,101],[-69,-34,59,101],[-159,-93,113,164],
    [-81,-38,115,174],[23,69,47,99],[79,134,43,94],[143,195,36,91],
    [104,167,107,150],[91,131,168,222],[141,178,171,211]],
  churches:[{name:'Santi Nazaro e Celso',x:52,z:151,width:28,length:51,tower:44,spire:6,
    color:'#d6c5ae',tile:'#565556'}],
  trees:[[-183,115,6],[-23,41,7],[-20,92,7],[9,68,6],[17,123,7],[181,16,7],[92,123,6]],
  views:{water:[-87,-514,9,0,67,24,1.8],gondola:[186,-517,130,0,97,23,1.5]}
}

const dervio={
  name:'Dervio',east:6250,north:14450,angle:1.45,seed:1905,
  footprint:[[-129,93,-25,57],[-162,-43,94,171],[42,164,88,163],
    [-104,33,227,322],[32,206,314,431],[72,155,224,315]],
  streetHeight:17,waterFront:-81,
  quays:[quay(-129,-33,-18,13,4),quay(-33,40,-25,8,4,[5,29]),quay(40,93,-14,16,4)],
  steps:[[5,-25,26,4]],sailboats:[[-111,-39,4],[54,-33,2]],
  style:{plaster:['#ffe2ad','#f9efcf','#de9d6d','#e1b694'],tiles:slate,floors:[2,3],lotWidth:19},
  houses:[
    palazzo(-76,19,36,16,2,'#f1c285'),palazzo(-34,30,25,14,3,'#eaad6c'),
    palazzo(59,35,30,19,2,'#fff0df'),palazzo(96,289,29,17,3,'#edb997')
  ],
  blocks:[[-152,-92,100,141],[-85,-46,113,165],[53,112,97,139],[123,162,119,159],
    [-91,-37,240,298],[-26,26,263,316],[79,148,228,272],
    [48,98,327,392],[110,182,322,372],[142,203,385,426]],
  churches:[{name:'Santi Quirico e Giulitta',x:21,z:378,width:17,length:32,height:14,tower:27,spire:4,
    color:'#d6c4ac',tile:'#655c58'}],
  trees:[[-121,38,7],[-64,84,7],[4,73,6],[21,109,8],[129,69,7],[-26,219,8],[58,264,7],[102,406,7]],
  views:{water:[95,-470,7,0,130,16,2],gondola:[-210,-460,141,0,180,17,1.65],
    aerial:[38,-74,630,0,202,15,1.24]}
}

const dorio={
  name:'Dorio',east:7734,north:17423,angle:1.02,seed:1904,
  footprint:[[-61,53,2,36],[-112,8,56,117],[43,117,65,126],[-76,-1,132,189],[55,138,202,263]],
  streetHeight:93,waterFront:-67,
  quays:[quay(-61,53,2,24,5,[-15,25])],
  steps:[[-14,2,17,5]],sailboats:[[15,-17,2]],
  style:{plaster:['#cda682','#ecd3a8','#eedcc6'],tiles:slate,floors:[2,3],lotWidth:14},
  houses:[palazzo(-80,65,22,13,2,'#fcd29b'),palazzo(-47,76,23,13,3,'#e89265'),
    palazzo(81,74,31,15,2,'#ffe8b1'),palazzo(120,243,19,12,2,'#debb96')],
  blocks:[[-29,5,69,109],[50,94,87,125],[-68,-17,138,178]],
  churches:[{name:'San Giorgio di Mandonico',x:75,z:224,width:15,length:24,height:11,tower:19,
    spire:4,color:'#fff6e8',tile:'#615f56'}],
  trees:[[-102,73,6],[-62,110,7],[18,90,5],[31,91,5],[43,94,5],[114,78,6],[55,246,6],[129,211,6]],
  views:{water:[24,-373,8,0,107,55,2.05],gondola:[-149,-341,167,0,111,54,1.7],
    aerial:[0,-148,545,0,113,51,1.4]}
}

const colico={
  name:'Colico',east:11800,north:21410,angle:.37,seed:1908,
  footprint:[[-231,178,-13,112],[-163,-31,112,183],[41,203,112,186],
    [-55,105,201,256],[-211,-103,245,318],[117,192,224,292]],
  streetHeight:21,waterFront:-110,
  quays:[quay(-231,-116,-13,25,4),quay(-116,-31,0,42,4,[-76,26]),
    quay(-31,79,22,58,4,[17,41]),quay(79,178,2,37,4)],
  piers:[[17,22]],steps:[[-76,0,31,4]],steamers:[[17,-47]],sailboats:[[-209,-33,5],[97,-18,4]],
  style:{plaster:['#ffe9c7','#ffc582','#e3ab84','#d09278'],tiles,floors:[2,3],lotWidth:21},
  houses:[
    palazzo(-199,11,47,19,2,'#d69d75'),palazzo(-145,11,45,19,2,'#f4cb97'),
    palazzo(-65,37,32,18,3,'#fff1ce'),palazzo(-18,75,35,21,3,'#f0ab72'),
    palazzo(62,73,36,19,4,'#fbe7c7'),palazzo(133,25,51,19,3,'#efc08b'),
    // The station terminates the long open lane from the landing stage.
    palazzo(24,227,75,19,2,'#ffdb9b')
  ],
  blocks:[[-210,-150,44,94],[-135,-85,52,97],[-156,-94,113,170],[-83,-36,112,165],
    [96,149,57,105],[49,113,119,177],[125,192,121,168],[-198,-126,251,306],[128,186,229,285]],
  trees:[[-222,63,7],[-52,92,8],[44,105,7],[161,74,8],[29,174,6],[-26,227,6],[75,228,7]],
  views:{water:[-135,-537,8,0,58,20,1.74],gondola:[138,-524,140,0,93,19,1.5],
    aerial:[0,-115,585,0,129,14,1.24]}
}

export default [menaggio,varenna,perledo,bellano,dervio,dorio,colico]
