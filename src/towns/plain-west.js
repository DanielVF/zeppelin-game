import {compact} from './compact.js'

const {PI}=Math

// Angles come from the mapped building outlines. Fronts face north at 0.
export default [
  // The sanctuary’s south front looks over the square. The basilica stands east of it and faces west.
  compact('Busto Arsizio',{angle:PI+.27,seed:5104,blocks:8,houses:18,square:34,
    church:{name:'Santuario di Santa Maria di Piazza',x:0,z:0,width:31,length:21,aim:15},
    other:{name:'Basilica di San Giovanni Battista',x:-62,z:4,width:39,length:57,angle:-PI/2,aim:18}}),
  compact('Legnano',{angle:PI/2,seed:5205,blocks:8,houses:18,square:36,
    church:{name:'Basilica di San Magno',x:0,z:0,width:36,length:40,aim:17},
    other:{name:'Castello Visconteo di Legnano',x:-66,z:16,width:80,length:60,angle:-PI/2,aim:7}}),
  compact('Castano Primo',{angle:PI/2+.08,seed:5306,blocks:7,houses:16,side:-1,square:34,
    church:{name:'San Zenone',x:0,z:0,width:35,length:51,aim:16},
    other:{name:'Villa Rusconi',x:62,z:0,width:62,length:46,angle:PI/2,aim:6}}),
  compact('Cuggiono',{angle:.42,seed:5407,blocks:6,houses:14,side:-1,
    church:{name:'San Giorgio',x:0,z:0,width:26,length:64,aim:20},
    other:{name:'Villa Annoni',x:62,z:34,width:56,length:56,aim:7},
    trees:[[44,70,6],[52,76,7],[74,74,7],[82,69,6]],open:[[34,90,62,84]]}),
  compact('Magenta',{angle:0,seed:5508,blocks:7,houses:16,square:34,
    church:{name:'Basilica di San Martino',x:0,z:0,width:47,length:87,aim:22},
    other:{name:'Ossario di Magenta',x:-66,z:-24,width:14,length:14,aim:16},
    open:[[-90,-42,-48,0]],
    trees:[[-84,-40,5],[-85,-26,6],[-84,-12,5],[-74,-5,6],[-60,-5,5],[-48,-12,6],[-47,-26,5],[-48,-40,6]]}),
  compact('Trecate',{angle:.36,seed:5609,blocks:7,houses:16,side:-1,square:36,
    church:{name:'Santa Maria Assunta',x:0,z:0,width:42,length:62,aim:18},
    other:{name:'Palazzo comunale',x:50,z:-14,width:66,length:20,angle:-PI/2,aim:6},
    open:[[60,82,-47,19]]}),
]
