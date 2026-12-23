// On this bank positive x runs towards Como. Distances are metres.
const argegno={
  name:'Argegno',east:-6900,north:-150,angle:-1.86,seed:1907,
  promenade:'Foce del Telo',district:'Piazza Roma',
  footprint:[[-210,-82,8,105],[-82,-58,62,146],[-58,143,-4,151],[143,191,35,99]],
  waterFront:-102,
  quays:[
    {left:-210,right:-146,front:20,back:57,height:4},
    {left:-146,right:-82,front:8,back:55,height:4,opening:[-111,35]},
    {left:-82,right:-58,front:62,back:73,height:4,gap:[-82,-58],bridge:false},
    {left:-58,right:34,front:-4,back:42,height:4,opening:[-12,33]},
    {left:34,right:143,front:11,back:45,height:4,opening:[72,30]}
  ],
  steps:[[-28,-4,23,4]],piers:[[4,-4]],steamers:[[4,-72]],sailboats:[[-186,-8,4],[55,-5,5,14]],
  style:{floors:[2,4],lotWidth:16,sideDensity:.8},
  blocks:[[-203,-154,52,96],[-143,-92,55,99],[-53,-16,43,96],
    [45,99,49,99],[110,141,42,82],[-77,-21,106,145],[2,61,109,148]],
  houses:[
    {x:-123,z:27,width:24,depth:16,levels:3,color:'#eaa071',balconies:[1]},
    {x:-99,z:29,width:19,depth:19,levels:4,ornate:true},
    {x:-40,z:24,width:23,depth:18,levels:4,color:'#f2c17c',ornate:true,balconies:[2,3]},
    {x:60,z:32,width:28,depth:15,levels:3,ornate:true},
    {x:87,z:33,width:22,depth:16,levels:4,color:'#efaa92'},
    {x:164,z:54,width:24,depth:16,levels:3,balconies:[1]}
  ],
  churches:[{name:'Antica Santissima Trinità',x:10,z:72,width:21,length:36,tower:36,spire:7,color:'#f9e3ad'}],
  trees:[[-181,44,5],[-68,92,6],[31,35,5],[121,96,5],[178,78,7]],
  views:{water:[-37,-454,8,-19,47,24,1.65]}
}

const brienno={
  name:'Brienno',east:-6670,north:-3710,angle:-1.69,seed:1924,
  promenade:'Porto della filanda',district:'Via Regina',
  footprint:[[-165,-94,15,87],[-94,113,0,83],[113,174,12,64]],
  waterFront:-80,
  quays:[
    {left:-165,right:-94,front:15,back:49,height:5,opening:[-128,40]},
    {left:-94,right:-30,front:1,back:45,height:5,opening:[-58,32]},
    {left:-30,right:43,front:12,back:54,height:5,opening:[2,38]},
    {left:43,right:113,front:0,back:42,height:5,opening:[79,38]},
    {left:113,right:174,front:12,back:45,height:5}
  ],
  steps:[[-42,1,15,5]],piers:[[-74,1]],sailboats:[[-149,-4,3,15],[61,-15,4,13]],
  style:{floors:[2,3],lotWidth:13,plaster:['#dbbf9a','#d79572','#f0d39d','#ebdeca'],tiles:['#95634b','#aa533b','#914c38']},
  // Separate shallow rows hug the rock above the retaining wall.
  houses:[
    {x:-141,z:62,width:21,depth:13,levels:2},
    {x:-112,z:67,width:24,depth:14,levels:3},
    {x:-77,z:58,width:23,depth:12,levels:3},
    {x:-51,z:59,width:21,depth:13,levels:2},
    {x:-23,z:66,width:18,depth:12,levels:3},
    {x:21,z:68,width:26,depth:14,levels:2},
    {x:55,z:14,width:17,depth:18,levels:4,balconies:[2]},
    {x:76,z:13,width:20,depth:18,levels:3,ornate:true},
    {x:99,z:16,width:21,depth:19,levels:4,color:'#f3d4a4'},
    {x:71,z:57,width:24,depth:14,levels:2},
    {x:99,z:62,width:23,depth:14,levels:3},
    {x:137,z:37,width:28,depth:15,levels:3}
  ],
  churches:[{name:'Santi Nazaro e Celso',x:3,z:33,width:24,length:35,tower:45,spire:5,color:'#fff0d7',tile:'#796455'}],
  trees:[[-91,37,4],[-37,77,4],[38,40,5],[162,39,5]],
  views:{water:[66,-355,8,3,28,29,1.6]}
}

const laglio={
  name:'Laglio',east:-6110,north:-7130,angle:-1.89,seed:1899,
  promenade:'Riva di Laglio',district:'Piazza San Giorgio',
  footprint:[[-206,-120,16,90],[-120,73,-6,125],[73,145,-16,96],[145,218,8,85]],
  waterFront:-89,
  quays:[
    {left:-119,right:-47,front:0,back:39,height:4,opening:[-77,21]},
    {left:-47,right:55,front:14,back:48,height:4,opening:[-6,26]},
    {left:55,right:141,front:-6,back:31,height:4,opening:[99,31]}
  ],
  steps:[[-7,14,22,4]],piers:[[-77,0]],sailboats:[[18,-1,3,12],[92,-21,2]],
  style:{floors:[2,3],lotWidth:18,sideDensity:.35,plaster:['#f7dca7','#f3b38d','#fff2ca','#cf9474']},
  blocks:[[-103,-54,51,95],[26,71,48,89],[-42,10,81,120]],
  houses:[
    {x:-168,z:49,width:35,depth:20,levels:3,ornate:true,balconies:[1]},
    {x:-76,z:30,width:29,depth:14,levels:3,color:'#fbdaa3'},
    {x:-40,z:48,width:15,depth:19,levels:3},
    {x:42,z:38,width:23,depth:13,levels:3,ornate:true},
    {x:103,z:19,width:42,depth:20,levels:3,color:'#fff0cf',ornate:true,balconies:[1,2]},
    {x:131,z:50,width:20,depth:17,levels:2}
  ],
  churches:[{name:'San Giorgio',x:-10,z:54,width:21,length:37,tower:39,spire:6,color:'#fbe2a5'}],
  trees:[[-195,37,7],[-189,65,6],[-144,72,7],[-129,38,6],[-111,46,5],
    [74,21,6],[82,41,5],[94,58,7],[110,47,6],[136,12,5],[151,31,7],[162,56,5],[209,62,6]],
  views:{water:[-15,-410,7,0,34,23,1.55]}
}

const carate={
  name:'Carate Urio',east:-7810,north:-8510,angle:-2.62,seed:1917,
  promenade:'Molo di Carate',district:'Carate e Urio',
  footprint:[[-237,-125,4,104],[-125,62,-18,115],[62,86,38,80],[86,243,13,112]],
  waterFront:-92,
  quays:[
    {left:-235,right:-125,front:8,back:46,height:5},
    {left:-125,right:-28,front:4,back:45,height:5,opening:[-80,31]},
    {left:-28,right:62,front:-15,back:40,height:5,opening:[16,45]},
    {left:62,right:86,front:38,back:56,height:5,opening:[74,20]},
    {left:86,right:165,front:13,back:60,height:5,opening:[117,36]},
    {left:165,right:243,front:20,back:59,height:5}
  ],
  steps:[[-57,4,19,5],[145,13,14,5]],piers:[[-99,4]],sailboats:[[-211,-7,4],[2,-32,3,14],[177,4,3]],
  style:{floors:[2,4],lotWidth:17,sideDensity:.5,plaster:['#efab88','#f1cb92','#ffefc9','#f7e1b1']},
  blocks:[[-220,-171,50,91],[-111,-52,46,91],[-30,18,47,86],[107,157,66,105],[180,218,63,101]],
  houses:[
    {x:-196,z:36,width:36,depth:15,levels:3,ornate:true,balconies:[1]},
    {x:-127,z:64,width:17,depth:16,levels:3},
    {x:-79,z:29,width:25,depth:17,levels:4},
    {x:-40,z:29,width:17,depth:15,levels:3,balconies:[2]},
    {x:45,z:29,width:20,depth:15,levels:4,ornate:true},
    {x:44,z:66,width:21,depth:15,levels:3},
    {x:177,z:46,width:20,depth:16,levels:4},
    {x:206,z:45,width:31,depth:16,levels:3,ornate:true}
  ],
  churches:[
    {name:'Santi Giacomo e Filippo',x:5,z:10,width:24,length:39,tower:37,spire:4,tile:'#885843'},
    {name:'Santi Quirico e Giulitta',x:113,z:39,width:20,length:34,tower:31,spire:7,color:'#f3c495'}
  ],
  trees:[[-231,60,5],[-156,39,6],[-146,63,7],[-136,82,6],[-35,94,5],[72,54,6],[92,69,7],[166,83,6],[232,50,5]],
  views:{water:[27,-498,8,3,28,28,1.45]}
}

export default [argegno,brienno,laglio,carate]
