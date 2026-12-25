import {compact} from './compact.js'

export default [
  // The Pudiga runs through the map point, so the town stands on its east side.
  compact('Bollate',{angle:Math.PI,seed:6316,blocks:7,houses:16,shift:[120,40],side:-1,
    church:{name:'San Martino',x:0,z:0,width:46,length:60,aim:17},
    other:{name:'Villa Arconati',x:68,z:22,width:78,length:76,angle:-Math.PI/2,aim:8},
    trees:[[40,-24,5],[52,-26,6],[64,-24,5]]}),
  compact('Cinisello Balsamo',{seed:6417,blocks:7,houses:16,side:-1,
    church:{name:'Sant’Ambrogio',x:0,z:0,width:28,length:42,aim:13},
    other:{name:'Villa Ghirlanda Silva',x:54,z:20,width:64,length:66,aim:9},
    open:[[30,78,-42,-13]],
    trees:[[40,62,6],[54,66,7],[70,62,6]]}),
  compact('Sesto San Giovanni',{seed:6518,blocks:8,houses:18,side:-1,
    church:{name:'Santo Stefano',x:0,z:0,width:22,length:37,aim:11},
    other:{name:'Stabilimento Campari',x:54,z:4,width:54,length:52,angle:Math.PI,aim:9},
    trees:[[78,38,4],[84,30,5]]}),
  // The Martesana parts the sanctuary from the town and Villa Alari. Only the
  // house row joins the church on the south bank.
  compact('Cernusco sul Naviglio',{seed:6619,blocks:7,houses:16,shift:[0,-150],side:-1,
    church:{name:'Santuario di Santa Maria',x:-181,z:0,width:19,length:34,aim:9},
    other:{name:'Villa Alari',x:-88,z:78,width:62,length:66,angle:Math.PI/2,aim:10},
    open:[[-480,-165,-300,300],[-140,-122,44,112],[-140,300,-320,-105],[-140,300,135,320]],
    trees:[[-126,52,6],[-130,104,6],[-172,34,6],[-176,48,5]]}),
  compact('Gorgonzola',{angle:Math.PI,seed:6720,blocks:6,houses:14,
    church:{name:'Santi Protaso e Gervaso',x:0,z:0,width:64,length:70,aim:18},
    other:{name:'Ospedale Serbelloni',x:-88,z:22,width:94,length:50,aim:9},
    trees:[[-68,-12,7],[-108,-12,7],[-122,-10,5]]}),
  // The palace turns its north front away from the church, as in the real town.
  compact('Melzo',{angle:0,seed:6821,blocks:6,houses:14,side:-1,
    church:{name:'Santi Alessandro e Margherita',x:0,z:0,width:32,length:50,aim:11},
    other:{name:'Palazzo Trivulzio',x:44,z:-82,width:70,length:50,aim:10}}),
]
