import {compact} from './compact.js'

const {PI}=Math

// The lane to the far bank stops at the water. People keep to the towpath side.
function onBank(plan,edge){
  const [frontages,[square,[x,,,end]]]=plan.walks
  return {...plan,walks:[frontages,[square,[x,edge,x,end]]]}
}

export default [
  // The sanctuary faces west down its avenue. San Vittore faces east and really stands 500 m to the south.
  compact('Rho',{angle:PI/2,seed:5719,square:34,blocks:7,houses:16,open:[[-84,-44,42,68]],
    trees:[[-24,-49,4],[24,-49,4],[-24,-70,4],[24,-70,4]],
    church:{name:'Santuario della Beata Vergine Addolorata',x:0,z:0,width:56,length:84,aim:24},
    other:{name:'San Vittore Martire',x:-64,z:10,width:39,length:64,angle:PI,aim:22}}),
  // The castle and the church face each other across the square.
  compact('Cusago',{angle:PI/2,seed:5811,square:40,blocks:4,houses:12,
    trees:[[-5,-52,4],[49,-52,4]],
    church:{name:'Santi Fermo e Rustico',x:0,z:0,width:16,length:30,aim:10},
    other:{name:'Castello Visconteo di Cusago',x:22,z:-97,width:66,length:82,angle:PI,aim:10}}),
  // The palace stands on the south bank of the Naviglio Grande, opposite the church.
  onBank(compact('Gaggiano',{angle:3.5,shift:[-20,80],seed:5912,square:20,blocks:6,houses:14,
    church:{name:'Sant’Invenzio',x:0,z:0,width:28,length:40,aim:14},
    other:{name:'Palazzo Venini Uboldi',x:-4,z:-97,width:36,length:42,angle:PI,aim:8}}),-36),
  // The church looks west-north-west. The castle gate faces the same way, 300 m beyond in reality.
  compact('Abbiategrasso',{angle:PI/2-.46,seed:6013,square:26,blocks:7,houses:16,
    church:{name:'Santa Maria Nuova',x:0,z:0,width:36,length:84,aim:12},
    other:{name:'Castello Visconteo di Abbiategrasso',x:26,z:84,width:44,length:62,aim:9}}),
  // Streets follow the canal bank and the church turns towards the bridge.
  compact('Corsico',{angle:.91,shift:[-88,84],seed:6114,square:28,blocks:6,houses:14,
    church:{name:'Santi Pietro e Paolo',x:0,z:0,width:31,length:44,angle:-.56,aim:14},
    other:{name:'Cascina Guardia di Sopra',x:-76,z:-50,width:58,length:54,aim:5}}),
  // The castle belongs to Cassino Scanasio, 1.8 km north of the church.
  compact('Rozzano',{angle:PI*.75,seed:6215,side:-1,blocks:4,houses:12,
    church:{name:'Sant’Ambrogio',x:0,z:0,width:20,length:42,aim:14},
    other:{name:'Castello Visconteo di Cassino Scanasio',x:62,z:14,width:58,length:58,aim:7}}),
]
