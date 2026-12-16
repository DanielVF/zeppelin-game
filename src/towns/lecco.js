// The three eastern landings share the lake with the flight's receiving
// piers. Leave gaps in both the moorings and the line of plane trees.
const quay=(left,right,front,back,height,opening)=>({left,right,front,back,height,opening})
const villa=(x,z,width,depth,levels,color)=>({
  x,z,width,depth,levels,color,ornate:true,balconies:[1,2]
})
const tiles=['#a85639','#c46c48','#945140','#af6246']

const lierna={
  name:'Lierna',east:6445,north:1500,angle:1.69,seed:1908,
  footprint:[[-155,-66,12,132],[-66,140,0,132],[143,281,-26,108],[-114,82,134,193]],
  streetHeight:40,waterFront:-110,
  quays:[quay(-155,-66,12,97,4),quay(-66,140,0,109,4,[0,30]),
    quay(143,281,-26,58,5,[201,80])],
  steps:[[-98,12,21,4]],piers:[[76,0]],sailboats:[[-144,-13,2],[110,-16,2]],
  style:{plaster:['#e3c6a3','#ffebcd','#cfae93','#fcd391'],tiles,floors:[2,3],lotWidth:15},
  blocks:[[-150,-67,42,91],[36,113,55,103],[155,211,1,51],[219,269,-12,33],
    [-103,-41,142,186],[-24,74,142,186]],
  houses:[villa(-31,42,35,17,3,'#f9dfa1'),villa(62,32,32,16,2,'#ffe6d3'),
    {x:246,z:52,width:36,depth:16,levels:3,color:'#d2b092'}],
  churches:[{name:'Santi Maurizio e Lazzaro',x:181,z:79,width:14,length:27,height:11,tower:19,spire:4}],
  trees:[[3,42,5],[21,51,4],[135,41,4],[121,79,6],[-39,105,5]],
  views:{water:[80,-450,9,65,49,21,1.55]}
}

const mandello={
  name:'Mandello del Lario',east:7290,north:-3000,angle:1.88,seed:1911,
  footprint:[[-258,-100,6,229],[-100,73,-5,229],[73,227,8,144],[-186,64,233,316],
    [-131,110,486,628]],
  streetHeight:42,waterFront:-120,
  quays:[quay(-258,-100,6,55,5,[-168,22]),quay(-100,73,-5,59,5,[0,35]),
    quay(73,227,8,59,4,[141,14])],
  steps:[[-168,6,32,5],[141,8,19,4]],piers:[[-210,6],[99,8]],
  sailboats:[[-141,-15,4],[156,-12,4]],steamers:[[-210,-68]],
  style:{plaster:['#f9cc82','#f1b698','#fbe9c9','#dbc5a3'],tiles,floors:[2,4],lotWidth:18},
  blocks:[[-247,-178,36,101],[-164,-98,45,102],[37,112,39,107],
    [-250,-151,117,208],[-138,-42,117,192],[-27,65,118,201],
    [-170,-88,243,308],[-73,42,243,311],[-115,-22,500,570],[-7,93,535,607]],
  houses:[villa(-72,31,33,19,3,'#efb27a'),villa(143,56,41,21,3,'#ffddad'),
    villa(189,82,28,25,2,'#fad2b9')],
  trees:[[-44,49,5],[14,55,5],[201,42,6],[178,49,4],[126,93,5],[161,117,7],[-34,216,6]],
  views:{water:[-16,-511,8,-14,71,23,1.5],gondola:[110,-395,128,-12,82,23,1.42],
    church:[26,-54,32,-21,59,26,1.76]}
}

const abbadia={
  name:'Abbadia Lariana',east:8778,north:-5000,angle:Math.PI/2,seed:1914,
  footprint:[[-178,128,0,116],[135,244,-12,87],[-132,61,121,180],[114,229,170,259]],
  streetHeight:38,waterFront:-95,
  quays:[quay(-178,128,0,102,4,[0,24]),quay(135,244,-12,42,4,[193,35])],
  steps:[[193,-12,28,4]],piers:[[-91,0]],sailboats:[[-164,-15,3],[53,-19,4]],
  style:{plaster:['#f4dcaa','#f1c6ab','#ffefda','#d9a577'],tiles,floors:[2,3],lotWidth:22},
  blocks:[[-165,-75,41,98],[50,119,44,96],[-122,-43,127,174],[126,186,189,246]],
  houses:[villa(-37,39,33,19,3,'#fbcb83'),villa(14,54,28,18,2,'#f4ead6'),
    {x:19,z:143,width:76,depth:20,levels:4,color:'#ce9268'},
    {x:37,z:166,width:40,depth:17,levels:3,color:'#e1b181'}],
  churches:[{name:'San Lorenzo di Abbadia',x:190,z:28,tower:28,spire:6,width:23,length:39,height:17}],
  trees:[[146,39,6],[160,26,4],[224,24,6],[235,41,4],[-48,96,5]],
  views:{water:[68,-481,9,32,56,22,1.55]}
}

const lecco={
  name:'Lecco',east:13120,north:-10200,angle:1.36,seed:1905,
  footprint:[[-326,-161,-12,315],[-161,78,0,364],[78,241,28,402],
    [241,304,8,366],[-225,57,372,513],[78,310,420,537]],
  streetHeight:52,waterFront:-130,
  quays:[quay(-326,-161,-12,64,5,[-265,18]),quay(-161,78,0,74,6,[-37,38]),
    quay(78,241,28,105,6,[148,25]),quay(241,304,8,79,6)],
  steps:[[-265,-12,22,5],[-37,0,51,6],[148,28,37,6]],piers:[[-191,-12],[35,0],[212,28]],
  sailboats:[[-310,-31,2],[-146,-18,4],[86,5,3],[252,-14,3]],steamers:[[-191,-82],[35,-72]],
  style:{plaster:['#ffd39e','#f3e6d1','#eaa17d','#d6b1a0','#ffeda9'],tiles,floors:[3,5],lotWidth:25,sideDensity:.95},
  blocks:[[-312,-241,33,115],[-224,-142,45,119],[-125,-71,81,158],[2,81,90,158],
    [194,290,74,151],[-315,-227,134,209],[-210,-145,135,208],
    [-124,-70,179,249],[2,98,176,251],[117,196,179,246],[211,288,177,273],
    [-303,-197,228,298],[-175,-72,270,351],[-45,61,266,345],[91,188,271,377],[209,287,292,353],
    [-211,-124,389,495],[-101,47,395,468],[96,182,436,516],[210,301,448,524]],
  houses:[villa(-107,49,61,25,4,'#f7c07c'),villa(25,52,57,28,4,'#ffdfc2'),
    villa(77,64,35,22,3,'#f3bfaa'),villa(264,42,47,21,3,'#ffe2af')],
  trees:[[-58,71,6],[-14,78,5],[95,117,5],[96,136,5],[179,92,5],[-54,175,6],[-16,174,5]],
  views:{water:[42,-582,9,24,90,43,1.25],basilica:[45,-93,64,141,116,49,1.78],gondola:[-113,-605,131,12,147,34,1.24],
    aerial:[0,-153,690,0,223,14,1.1]}
}

const malgrate={
  name:'Malgrate',east:12220,north:-10230,angle:-.92,seed:1918,
  footprint:[[-169,-58,16,109],[-58,74,-5,126],[74,164,12,126],[-76,63,128,182]],
  streetHeight:37,waterFront:-89,
  quays:[quay(-169,-58,16,103,5),quay(-58,74,-5,116,5,[2,21]),quay(74,164,12,106,5)],
  steps:[[1,-5,33,5]],piers:[[-87,16]],sailboats:[[52,-22,4]],
  style:{plaster:['#ffc082','#ffe3ac','#de9377','#efe7cf'],tiles,floors:[2,4],lotWidth:16},
  blocks:[[-157,-82,51,98],[-70,-27,32,84],[32,78,39,86],[93,150,47,101],[-62,43,134,176]],
  houses:[villa(4,39,40,18,3,'#ffdaa2'),villa(56,106,37,19,2,'#f1d3ca')],
  churches:[{name:'San Leonardo',x:-2,z:92,width:20,length:38,height:18,tower:32,spire:7}],
  trees:[[-53,104,5],[27,100,4],[86,115,5]],
  views:{water:[-24,-382,7,-1,49,25,1.66]}
}

const oliveto={
  name:'Oliveto Lario',east:4590,north:600,angle:-1.29,seed:1907,
  footprint:[[-133,-46,13,103],[-46,81,0,103],[81,141,9,103],[178,264,33,94]],
  streetHeight:62,waterFront:-97,
  quays:[quay(-133,-46,13,93,4),quay(-46,81,0,100,4,[4,31]),quay(81,141,9,91,4)],
  steps:[[6,0,38,4]],piers:[[64,0]],sailboats:[[-115,-11,4]],
  style:{plaster:['#e5b67c','#fff0c8','#e4d0b2','#edb79c'],tiles,floors:[2,3],lotWidth:16},
  blocks:[[-119,-41,42,89],[73,125,43,86]],
  houses:[villa(48,44,26,19,3,'#f5d283'),villa(52,83,25,18,2,'#ece1c1'),
    villa(199,51,27,15,2,'#ffdaa2'),villa(245,68,26,14,2,'#ffd6bd')],
  churches:[{name:'Santi Nazaro e Celso',x:-7,z:55,width:21,length:37,tower:32,spire:5,height:16}],
  trees:[[-31,34,4],[24,34,4],[27,72,5],[95,29,4],[119,29,4]],
  views:{water:[50,-414,8,27,44,25,1.67],gondola:[-30,-506,121,0,50,22,1.5],
    aerial:[0,-221,511,46,73,28,1.4]}
}

const valmadrera={
  name:'Valmadrera',east:10875,north:-10972,angle:-.74,seed:1910,
  footprint:[[-212,107,-126,137],[117,251,-81,90],[-87,126,161,238]],
  streetHeight:68,
  style:{plaster:['#eaba8b','#fff2d4','#db986d','#d1bca2'],tiles,floors:[2,3],lotWidth:21},
  blocks:[[-203,-129,-112,-22],[-112,-44,-102,-26],[39,94,-109,-36],
    [-196,-103,-1,64],[-86,-38,2,80],[53,97,-16,85],[124,206,-49,19],
    [-189,-105,82,126],[-71,9,174,229],[26,110,172,226]],
  houses:[villa(-46,112,55,21,3,'#f8d294'),villa(65,111,58,22,3,'#ffedcd'),
    {x:184,z:58,width:97,depth:24,levels:3,color:'#cc9166'}],
  churches:[{name:'Sant’Antonio Abate',x:7,z:49,width:49,length:67,height:28,tower:0,cupola:17}],
  trees:[[-24,-39,5],[18,-39,5],[-24,-14,5],[18,-14,5],[-24,10,5],[38,6,5]],
  views:{gondola:[-66,-583,167,0,31,54,1.6]}
}

export default [lierna,mandello,abbadia,lecco,malgrate,oliveto,valmadrera]
