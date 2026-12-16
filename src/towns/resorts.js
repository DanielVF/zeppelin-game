// Lake-facing hotel terraces and the smaller hillside settlements behind them.
const moltrasio={
  name:'Moltrasio',east:-8820,north:-9250,angle:-2.35,seed:1914,
  footprint:[[-142,160,-43,90],[-112,33,90,156],[30,194,90,216],[198,317,215,315]],streetHeight:36,
  waterFront:-122,
  quays:[
    {left:-142,right:-42,front:-43,back:2,height:6,opening:[-92,21]},
    {left:-42,right:40,front:-6,back:44,height:5,opening:[-10,21]},
    {left:40,right:160,front:26,back:67,height:5,opening:[80,16]}
  ],
  piers:[[-92,-43]],steps:[[-10,-6,25,5]],sailboats:[[55,7,5,19]],
  style:{floors:[2,3],plaster:['#ece0ce','#ffc783','#ffdba8','#cd8469'],tiles:['#855043','#79605a','#af6249']},
  houses:[
    {x:-93,z:-16,width:64,depth:17,levels:4,color:'#ffefcc',ornate:true,balconies:[1,3]},
    {x:-54,z:27,width:18,depth:13,levels:3},
    {x:-19,z:23,width:30,depth:18,levels:3,ornate:true},
    {x:15,z:26,width:24,depth:16,levels:4,color:'#ecae65',balconies:[2]},
    {x:72,z:53,width:27,depth:15,levels:3,balconies:[1]},
    {x:133,z:55,width:36,depth:18,levels:2,color:'#fff3de',ornate:true},
    {x:-81,z:65,width:34,depth:16,levels:2},{x:-26,z:87,width:22,depth:15,levels:3},
    {x:-65,z:126,width:26,depth:16,levels:2},{x:10,z:123,width:27,depth:16,levels:3}
  ],
  blocks:[[38,96,88,126],[122,177,105,144],[123,185,161,202],[208,256,226,267],[265,311,257,302]],
  churches:[{name:'Santi Martino e Agata',x:68,z:178,width:24,length:39,tower:42,spire:5,tile:'#706258'}],
  trees:[[-134,-13,6],[-36,56,6],[37,64,5],[100,56,6],[106,84,8],[101,161,7],[38,192,6]],
  views:{water:[0,-430,8,0,52,45,1.65],gondola:[60,-460,135,0,80,45,1.65],aerial:[0,-150,520,0,80,20,1.45]}
}

const cernobbio={
  name:'Cernobbio',east:-10825,north:-11525,angle:-Math.PI/2,seed:1908,
  footprint:[[-260,268,-24,142],[-145,218,140,241],[-407,-226,-78,62]],streetHeight:20,
  waterFront:-154,
  quays:[
    {left:-407,right:-309,front:-78,back:-16,height:5},
    {left:-309,right:-226,front:-39,back:22,height:5},
    {left:-226,right:-95,front:-24,back:43,height:5,opening:[-142,35]},
    {left:-95,right:87,front:-8,back:58,height:5,opening:[5,24]},
    {left:87,right:268,front:8,back:49,height:4,opening:[152,22]}
  ],
  steps:[[5,-8,38,5]],piers:[[152,8]],steamers:[[152,-59]],sailboats:[[-211,-43,5],[190,-14,4]],
  style:{floors:[3,4],lotWidth:22,sideDensity:.6,plaster:['#ffdf9b','#fff1d5','#f8b88a','#e19471','#ffc66c']},
  blocks:[[-218,-173,59,107],[-158,-83,59,123],[-64,15,78,134],[34,118,74,140],[136,198,56,118],
    [-131,-43,151,213],[-24,53,157,226],[73,153,168,215],[168,212,137,206]],
  houses:[
    {x:-197,z:10,width:35,depth:21,levels:3,color:'#df8161'},
    {x:-87,z:26,width:36,depth:21,levels:3,ornate:true},
    {x:54,z:33,width:52,depth:22,levels:4,color:'#f5b561',ornate:true,balconies:[1,2]},
    {x:106,z:36,width:34,depth:19,levels:3,balconies:[1]},
    {x:233,z:84,width:38,depth:22,levels:3,color:'#fff4da',ornate:true}
  ],
  churches:[{name:'San Vincenzo',x:-146,z:16,width:26,length:43,height:21,tower:46,spire:5,color:'#fff1d5',tile:'#958778'}],
  trees:[[-298,32,10],[-266,7,9],[-247,40,8],[-231,107,9],[-68,60,6],[14,53,6],
    [147,36,6],[173,37,6],[202,39,7],[242,48,8],[252,122,10],[158,157,5]],
  views:{water:[-60,-590,8,-56,52,23,1.3],gondola:[-220,-600,143,-60,66,21,1.3],aerial:[-65,-200,700,-64,60,10,1.15]}
}

const griante={
  name:'Griante',east:1640,north:5550,angle:-Math.PI/2,seed:1903,
  promenade:'Cadenabbia',footprint:[[-216,201,-20,110],[-117,22,132,205],[-74,172,194,315]],streetHeight:22,
  waterFront:-108,
  quays:[
    {left:-216,right:-93,front:13,back:73,height:5},
    {left:-93,right:26,front:0,back:51,height:5,opening:[-33,21]},
    {left:26,right:139,front:-20,back:35,height:5,opening:[77,17]},
    {left:139,right:201,front:-5,back:33,height:5}
  ],
  steps:[[77,-20,26,5]],piers:[[-33,0]],sailboats:[[-184,-10,4],[100,-36,5]],
  style:{floors:[2,3],lotWidth:19,plaster:['#ffe5b6','#faebdc','#df9564','#f5ca86']},
  houses:[
    {x:-154,z:48,width:92,depth:24,levels:5,color:'#f2c161',ornate:true,balconies:[1,3]},
    {x:-59,z:34,width:38,depth:19,levels:4,color:'#fff1cc',ornate:true},
    {x:116,z:65,width:45,depth:22,levels:3,color:'#fff3d7',ornate:true,balconies:[1]},
    {x:173,z:22,width:29,depth:16,levels:2},
    {x:-63,z:167,width:48,depth:23,levels:3,ornate:true}
  ],
  blocks:[[-62,-8,250,297],[36,89,206,247],[104,164,214,258],[66,142,269,309]],
  trees:[[-204,91,10],[-96,59,8],[-20,44,7],[8,32,7],[72,48,9],[83,69,7],[143,32,6],[165,72,9],[-12,160,9],[48,281,6]],
  views:{water:[0,-500,7,0,50,27,1.55],gondola:[-230,-495,155,0,93,35,1.4],aerial:[0,-136,605,0,130,22,1.3]}
}

// Keep the existing receiving pier at north 4500 and its shore end outside the works.
const bellagio={
  name:'Bellagio',east:3280,north:4740,angle:Math.PI/2,seed:1916,
  footprint:[[-190,210,-7,152],[-155,105,152,217]],streetHeight:38,
  waterFront:-100,
  quays:[
    {left:-190,right:-62,front:2,back:56,height:5,opening:[-138,18]},
    {left:-62,right:132,front:-7,back:53,height:5,opening:[-14,23]},
    {left:132,right:210,front:12,back:67,height:5}
  ],
  piers:[[-138,2]],steps:[[-14,-7,37,5]],steamers:[[-138,-66]],sailboats:[[36,-24,5],[151,-8,3]],
  style:{floors:[3,4],lotWidth:17,plaster:['#ffeba5','#ffce85','#e99a83','#fff5d9','#e5b69a']},
  blocks:[[-180,-112,67,111],[-97,-40,61,109],[-20,34,72,115],[52,103,83,127],
    [-148,-73,130,173],[-55,0,143,190],[15,76,164,207]],
  houses:[
    {x:-163,z:34,width:36,depth:22,levels:4,ornate:true,balconies:[1]},
    {x:-115,z:36,width:42,depth:19,levels:3,ornate:true},
    {x:-68,z:33,width:37,depth:25,levels:4,color:'#f7b45a',ornate:true,balconies:[2,3]},
    {x:-35,z:31,width:24,depth:19,levels:4,color:'#e48c69'},
    {x:17,z:27,width:31,depth:21,levels:4,ornate:true,balconies:[1,2]}
  ],
  churches:[{name:'San Giacomo',x:138,z:115,width:24,length:42,height:20,tower:44,spire:7,color:'#b49d83',tile:'#67594d'}],
  trees:[[-103,122,5],[-30,76,5],[1,53,5],[116,77,6],[175,84,8],[187,112,10],[105,144,8]],
  views:{water:[0,-470,8,0,42,34,1.5],gondola:[-246,-515,120,-32,68,30,1.45],aerial:[0,-140,560,0,97,18,1.35]}
}

export default [moltrasio,cernobbio,griante,bellagio]
