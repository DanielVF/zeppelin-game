// Unregistered example on the west shore at Argegno. Copy and adapt to the site.
export default {
  name:'Argegno',east:-6920,north:-170,angle:-Math.PI/2,seed:1912,
  footprint:[[-88,88,0,105]],
  waterFront:-95,
  quays:[{left:-86,right:86,front:0,back:36,height:5,opening:[0,18]}],
  steps:[[0,0,28,5]],
  piers:[[48,0]],
  sailboats:[[-70,-14,3]],
  steamers:[[48,-66]],
  style:{
    plaster:['#ffdf9c','#e89972','#ffefce'],tiles:['#bb5034','#a14532'],
    floors:[2,4],lotWidth:20,sideDensity:.7
  },
  blocks:[[-82,-30,42,94],[31,82,42,94]],
  houses:[{x:-50,z:25,width:24,depth:14,levels:3,ornate:true,balconies:[1,2]}],
  churches:[{name:'Parish church',x:0,z:64,width:20,length:38,tower:36,spire:9,cupola:7}],
  trees:[[25,33,4],[-20,32,4]],
  views:{water:[0,-350,8,0,45,22,1.8]}
}
