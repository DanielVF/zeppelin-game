// Alto Lario. Quay spans have local x bounds, the water's edge and the
// landward end of the pavement. Leave the central steps free of plane trees.
function quay(left,right,front,back,opening){
  return {left,right,front,back,height:4,opening}
}

const domaso={
  name:'Domaso',east:8430,north:22798,angle:2.73,seed:1831,
  promenade:'Porto vecchio',district:'Borgo dei pescatori',
  waterFront:-88,footprint:[[-148,-67,4,124],[-67,41,16,163],[41,135,-6,135]],
  quays:[quay(-148,-67,4,44),quay(-67,41,16,57,[-16,38]),quay(41,135,-6,43)],
  steps:[[-31,16,21,4]],piers:[[5,16]],sailboats:[[-124,-11,3],[-53,-6,3,13],[60,-25,4]],
  style:{lotWidth:13,floors:[2,4],sideDensity:.55},
  blocks:[[-138,-81,53,107],[-66,-27,62,123],[-16,28,65,106],[49,86,46,122],[98,129,49,91]],
  houses:[
    {x:-116,z:34,width:28,depth:17,levels:3,ornate:true,color:'#e3a678'},
    {x:-87,z:34,width:24,depth:17,levels:4,balconies:[1,2]},
    {x:-46,z:43,width:27,depth:16,levels:3,color:'#fff2da'},
    {x:58,z:24,width:24,depth:17,levels:4,ornate:true},
    {x:87,z:25,width:31,depth:18,levels:3,color:'#df8661',balconies:[2]}
  ],
  churches:[{name:'San Bartolomeo',x:0,z:137,width:23,length:38,tower:38,spire:8}],
  trees:[[-74,84,4],[36,84,5],[111,106,6]],
  views:{water:[0,-448,7,0,60,19,1.65]}
}

const gravedona={
  name:'Gravedona',east:6818,north:22436,angle:-2.39,seed:1879,
  district:'Castello',promenade:'Golfo di Gravedona',
  footprint:[[-210,-78,-50,85],[-78,78,-4,137],[78,190,-36,88]],
  waterFront:-132,
  quays:[quay(-210,-140,-50,9),quay(-140,-78,-24,29),quay(-78,78,-4,49,[2,35]),
    quay(78,134,-17,30,[106,28]),quay(134,190,-36,15)],
  steps:[[16,-4,24,4]],piers:[[-15,-4]],steamers:[[-9,-89]],sailboats:[[-194,-75,4],[98,-45,2]],
  style:{lotWidth:18,floors:[2,4]},
  blocks:[[-195,-147,12,57],[-129,-84,32,78],[-67,-22,52,111],[6,63,55,122],[83,124,35,85],[139,181,19,62]],
  houses:[
    {x:-172,z:-18,width:50,depth:23,levels:4,color:'#c08a65',ornate:true},
    {x:-105,z:4,width:37,depth:18,levels:3,color:'#e5cfa9',balconies:[1]},
    {x:-50,z:26,width:33,depth:19,levels:4,ornate:true},
    {x:54,z:27,width:31,depth:18,levels:3,color:'#f1b595',balconies:[1,2]},
    {x:157,z:-8,width:35,depth:16,levels:3,ornate:true}
  ],
  trees:[[-135,35,4],[-8,86,4],[74,44,5]],
  views:{water:[10,-505,8,0,36,22,1.55],church:[75,-95,25,106,4,20,2.1]}
}

const dongo={
  name:'Dongo',east:4875,north:19728,angle:-2.94,seed:1903,
  district:'Piazza Paracchini',promenade:'Porto di Dongo',
  footprint:[[-149,-55,5,179],[-55,86,-5,165],[86,142,-27,94]],
  waterFront:-86,quays:[quay(-149,-55,5,53),quay(-55,86,-5,46,[0,51]),quay(86,129,-27,28)],
  steps:[[-13,-5,34,4]],piers:[[29,-5]],sailboats:[[-121,-14,4],[94,-46,3,12]],
  style:{lotWidth:16,floors:[2,3],tiles:['#784135','#954733','#ba7251']},
  blocks:[[-139,-88,58,119],[-75,-43,53,101],[43,77,49,109],[89,131,52,94],
    [-52,21,111,156],[32,72,120,162]],
  houses:[
    {x:-114,z:36,width:40,depth:19,levels:3,color:'#ebdcb9',balconies:[1]},
    {x:-58,z:29,width:29,depth:21,levels:3,ornate:true},
    {x:65,z:25,width:32,depth:19,levels:3,color:'#ec9c78'},
    // Palazzo Manzi closes the back of the open lakeside square.
    {x:-1,z:76,width:62,depth:25,levels:3,color:'#f5e5c5',ornate:true,balconies:[1]}
  ],
  churches:[{name:'Santa Maria in Martinico',x:-111,z:152,width:15,length:24,tower:24,spire:5,color:'#c69e7e'}],
  trees:[[-33,48,4],[34,48,4],[17,97,5]],
  views:{water:[0,-472,9,0,46,16,1.75]}
}

// The outlying courts of Cremia sit high above the small San Vito landing.
const cremia={
  name:'Cremia',east:4645,north:15658,angle:-1.74,seed:1848,
  promenade:'San Vito',district:'Cremia',
  footprint:[[-124,60,0,89],[60,116,-9,71],[-138,5,353,463]],waterFront:-69,
  quays:[quay(-124,60,0,88,[-9,52]),quay(60,116,-9,75)],
  steps:[[16,0,17,4]],piers:[[39,0]],sailboats:[[-104,-19,3],[72,-26,3,13]],
  style:{floors:[2,3],lotWidth:15,plaster:['#eac692','#e9d2bd','#dec3aa','#d89d73'],sideDensity:.3},
  blocks:[[-112,-69,39,82],[67,106,28,68],[-130,-88,364,409],[-72,-19,401,449]],
  houses:[
    {x:-92,z:24,width:23,depth:13,levels:2},
    {x:29,z:41,width:34,depth:17,levels:3,ornate:true,color:'#ebca7b',balconies:[1]},
    {x:-45,z:372,width:28,depth:19,levels:2,color:'#f1d7bc'}
  ],
  churches:[{name:'San Vito',x:-36,z:34,width:17,length:32,tower:29,spire:8,color:'#c3af93'}],
  trees:[[-57,56,4],[5,46,5],[53,52,4],[-80,382,4]],
  views:{water:[0,-381,8,0,33,17,1.8]}
}

const pianello={
  name:'Pianello del Lario',east:4671,north:17570,angle:-1.56,seed:1893,
  district:'Calozzo',promenade:'Riva di San Martino',
  footprint:[[-144,-67,-10,88],[-67,125,6,143]],waterFront:-77,
  quays:[quay(-144,-67,-10,38),quay(-67,40,6,54,[0,36]),quay(40,125,6,43,[82,33])],
  steps:[[20,6,18,4]],piers:[[-11,6]],sailboats:[[-126,-24,4],[54,-13,4,16]],
  style:{lotWidth:17,floors:[2,3],sideDensity:.52},
  blocks:[[-135,-81,34,78],[-59,-18,65,118],[-3,46,84,133],[62,105,86,127]],
  houses:[
    {x:-91,z:15,width:27,depth:16,levels:2,color:'#e1bb88'},
    {x:-46,z:36,width:30,depth:18,levels:3,balconies:[1]},
    {x:25,z:49,width:38,depth:21,levels:3,color:'#f9c396',ornate:true}
  ],
  churches:[{name:'San Martino',x:80,z:47,width:23,length:38,tower:33,spire:6,color:'#f3e6ce'}],
  trees:[[-69,59,5],[-7,63,4],[53,70,5],[112,56,6]],
  views:{water:[22,-443,7,0,47,20,1.64]}
}

const sanSiro={
  name:'San Siro',east:3989,north:13224,angle:-1.38,seed:1865,
  district:'Santa Maria',promenade:'Riva di Santa Maria',
  footprint:[[-132,-48,-12,106],[-48,93,7,145],[93,124,-10,100]],waterFront:-83,
  quays:[quay(-132,-48,-12,40),quay(-48,93,7,51,[-13,34]),quay(93,124,-10,64)],
  steps:[[2,7,19,4]],piers:[[-27,7]],sailboats:[[-115,-34,4],[33,-14,3,15]],
  style:{floors:[2,4],lotWidth:14,tiles:['#866047','#9e6250','#833f30']},
  blocks:[[-124,-64,45,97],[-37,16,84,134],[31,79,96,139],[83,110,54,94]],
  houses:[
    {x:-98,z:16,width:38,depth:18,levels:3,color:'#f7ddb9',ornate:true},
    {x:-63,z:17,width:21,depth:17,levels:4,balconies:[2,3]},
    {x:-16,z:52,width:32,depth:16,levels:3,balconies:[1]}
  ],
  churches:[{name:'Santa Maria Assunta',x:41,z:54,width:24,length:43,tower:35,spire:6}],
  trees:[[-47,66,5],[10,65,4],[73,71,5]],
  views:{water:[-26,-453,8,0,53,23,1.64]}
}

// Keep the meadows between the ports and the two northern village centres.
const gera={
  name:'Gera Lario',east:11942,north:24784,angle:-2.79,seed:1908,
  district:'Gera',promenade:'Porticciolo di Gera',
  footprint:[[-121,96,0,73],[-153,58,221,386]],waterFront:-81,
  quays:[quay(-121,-35,0,37),quay(-35,31,13,46,[0,35]),quay(31,96,0,35)],
  steps:[[13,13,16,4]],piers:[[-15,13]],sailboats:[[-102,-21,5,13],[44,-16,3]],
  style:{floors:[2,3],lotWidth:15,sideDensity:.35},
  blocks:[[-143,-90,242,287],[-77,-32,228,291],[-123,-63,315,365],[-51,12,311,379]],
  houses:[
    {x:-78,z:44,width:31,depth:16,levels:2,color:'#ecc589'},
    {x:55,z:38,width:25,depth:18,levels:2,balconies:[1]},
    {x:-19,z:269,width:14,depth:19,levels:3,ornate:true}
  ],
  churches:[{name:'San Vincenzo',x:21,z:258,width:23,length:38,tower:29,spire:7,color:'#e1caaa'}],
  trees:[[-34,59,5],[-10,142,6],[-24,175,5],[24,228,5],[-117,300,5]],
  views:{water:[0,-394,8,-33,155,19,2]}
}

const sorico={
  name:'Sorico',east:12555,north:25011,angle:3.03,seed:1887,
  district:'Sorico',promenade:'Approdo del Mera',
  footprint:[[-72,87,1,68],[-107,132,155,294]],waterFront:-58,
  quays:[quay(-72,26,1,39,[-7,26]),quay(26,87,7,38)],
  steps:[[-7,1,18,4]],sailboats:[[-61,-14,2],[35,-12,3]],
  style:{lotWidth:17,floors:[2,3],plaster:['#d7ae8e','#fbe7bd','#da9771','#efcca0']},
  blocks:[[-99,-52,178,227],[-36,17,163,206],[-44,14,238,287],[69,120,222,274]],
  houses:[
    {x:42,z:42,width:32,depth:15,levels:2,color:'#dfc093'},
    {x:-77,z:264,width:27,depth:20,levels:3,balconies:[1]},
    {x:99,z:183,width:39,depth:19,levels:3,color:'#fac885',ornate:true}
  ],
  churches:[{name:'Santo Stefano',x:41,z:213,width:22,length:41,tower:33,spire:9}],
  trees:[[-53,45,5],[24,96,5],[39,112,6],[-65,156,5],[62,253,5]],
  views:{water:[250,-400,7,0,140,14,1.95]}
}

export default [sanSiro,cremia,pianello,dongo,gravedona,domaso,gera,sorico]
