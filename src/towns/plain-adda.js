import {compact} from './compact.js'

export default [
  // The church faces west. The keep stands north-east of it on the edge of the gorge.
  compact("Trezzo sull'Adda",{seed:7427,shift:[150,60],side:-1,blocks:7,houses:16,
    church:{name:'Santi Gervasio e Protasio',x:0,z:0,width:30,length:56,aim:24},
    other:{name:'Castello Visconteo di Trezzo',x:62,z:72,width:42,length:36,angle:Math.PI,aim:14}}),
  // The church faces north. The castle stands east of it above the Adda.
  compact("Cassano d'Adda",{seed:7528,angle:.21,shift:[130,-60],side:-1,blocks:7,houses:16,
    church:{name:'Santa Maria Immacolata e San Zeno',x:0,z:0,width:32,length:72,aim:20},
    other:{name:'Castello Borromeo',x:94,z:8,width:64,length:58,angle:Math.PI/2,aim:10}}),
  // The palace faces the basilica from the far side of the square.
  compact("Rivolta d'Adda",{seed:7629,side:-1,blocks:7,houses:16,
    church:{name:'Santa Maria e San Sigismondo',x:0,z:0,width:29,length:49,aim:17},
    other:{name:'Palazzo Celesia',x:-20,z:-82,width:46,length:44,angle:Math.PI,aim:6}}),
  // San Martino faces west. The sanctuary across the square turns its front to the south.
  compact('Treviglio',{seed:7734,angle:1.8,side:-1,blocks:8,houses:18,
    church:{name:'San Martino di Treviglio',x:0,z:0,width:29,length:58,aim:28},
    other:{name:'Santuario della Madonna delle Lacrime',x:52,z:-82,width:36,length:66,angle:Math.PI/2,aim:16}}),
  // The sanctuary lies about two kilometres off and is brought to the edge of the town.
  compact('Caravaggio',{seed:7831,angle:1.66,side:1,blocks:7,houses:16,
    church:{name:'Santi Fermo e Rustico di Caravaggio',x:0,z:0,width:40,length:58,aim:26},
    other:{name:'Santuario di Santa Maria del Fonte',x:-62,z:-122,width:35,length:95,angle:-.63,aim:22}}),
  // The church faces north to the square and the castle beyond it.
  compact('Urgnano',{seed:7932,angle:0,shift:[0,-60],side:1,blocks:6,houses:14,
    church:{name:'Santi Nazario e Celso di Urgnano',x:0,z:0,width:47,length:70,aim:24},
    other:{name:'Rocca Albani',x:-4,z:-100,width:56,length:56,aim:9}})
]
