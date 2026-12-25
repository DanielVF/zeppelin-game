import {compact} from './compact.js'

// Church axes follow the mapped buildings. See data/plain-south.md.
export default [
  compact('Chiaravalle Milanese',{angle:1.257,seed:4999,blocks:6,houses:14,square:24,side:-1,
    church:{name:'Abbazia di Chiaravalle',x:0,z:0,width:43,length:70,aim:24},
    other:{name:'Portale dell’abbazia e San Bernardo',x:4,z:-84,width:36,length:44,aim:7}}),
  compact('Opera',{angle:3.194,seed:6922,blocks:4,houses:12,side:-1,
    church:{name:'Santuario della Madonna dell’Aiuto',x:0,z:0,width:20,length:34,aim:12},
    other:{name:'Abbazia di Mirasole',x:46,z:32,width:78,length:50,angle:-Math.PI/2,aim:7}}),
  compact('San Giuliano Milanese',{angle:2.234,seed:7023,blocks:6,houses:14,side:-1,
    church:{name:'San Giuliano Martire',x:0,z:0,width:16,length:38,aim:12},
    other:{name:'Abbazia di Viboldone',x:46,z:18,width:36,length:52,aim:15}}),
  compact('Peschiera Borromeo',{angle:1.693,seed:7124,blocks:6,houses:14,side:-1,
    church:{name:'Santi Cosma e Damiano',x:0,z:0,width:20,length:30,aim:12},
    other:{name:'Castello Borromeo',x:52,z:28,width:66,length:60,angle:Math.PI/2,aim:10}}),
  compact('Paullo',{angle:1.71,seed:7225,blocks:4,houses:12,side:-1,
    church:{name:'Santa Maria in Pratello',x:0,z:0,width:20,length:28,aim:8},
    other:{name:'Palazzo comunale di Paullo',x:34,z:4,width:28,length:22,aim:5}}),
  compact('Pandino',{angle:Math.PI/2,seed:7326,blocks:6,houses:14,side:-1,
    church:{name:'Santa Margherita',x:0,z:0,width:30,length:46,aim:12},
    other:{name:'Castello Visconteo di Pandino',x:66,z:26,width:67,length:78,angle:Math.PI/2,aim:11}}),
]
