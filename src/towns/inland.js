import {elevation} from '../elevation.js'
import settlements from '../settlements.js'

// Rows follow the contours. Give each house its own footing instead of
// levelling an entire hillside to the height of the uppermost building.
const stone={plaster:['#ebdbbf','#cfb095','#d5c9af','#edc78d'],tiles:['#705c55','#825b4c','#99644f']}
const ochre={plaster:['#f3dfb7','#e4a063','#eeb692','#e5cc9d'],tiles:['#a95239','#90452d','#ac6549']}
function parish(name,x,z,tower,spire,options={}){
  return {name,x,z,tower,spire,width:16,length:26,height:14,...options}
}
function town(name,angle,seed,churches,rows,trees,blocks=[],style=stone){
  const [,east,north]=settlements.find(([key])=>key===name)
  const houses=[],footprint=[]
  // Each row gives its left edge, depth coordinate, number of lots and pitch.
  // A larger pitch makes a detached villa or a row of merchants' houses.
  for(const [left,z,count,pitch=16,levels=2] of rows){
    for(let i=0;i<count;i++){
      const villa=pitch>=24
      houses.push({x:left+(i+.5)*pitch,z:z+((i+seed)%3-1)*1.5,
        width:pitch-(villa?5:2),depth:villa?17:13,levels:levels+(i%4===2?1:0),
        ornate:villa,balconies:villa||i%3===1?[1]:[]})
    }
    footprint.push([left-4,left+pitch*count+4,z-13,z+13])
  }
  for(const {x,z,width,length} of churches)
    footprint.push([x-width/2-8,x+width/2+16,z-length/2-14,z+length/2+6])
  for(const [l,r,f,b] of blocks)footprint.push([l-6,r+6,f-6,b+6])
  // Look uphill across the terraces. The elevation grid is relative to sea level.
  const height=elevation(east,north)-198
  const reach=Math.max(325,...footprint.map(([l,r])=>Math.max(-l,r)*2.5))
  const views={gondola:[75,-reach,height+115,0,0,height+15,1.7]}
  return {name,east,north,angle,seed,views,footprint,churches,houses,trees,blocks,
    style:{floors:[2,3],lotWidth:17,...style}}
}

// Reserve the parish and its approach without generating a shared church.
// The dedicated survey view looks up the steps from the valley side.
function intelvi(name,angle,seed,title,x,z,...rows){
  const plan=town(name,angle,seed,[],...rows)
  plan.parish={title,x,z}
  plan.footprint.push([x-17,x+17,z-26,z+17])
  const c=Math.cos(angle),s=Math.sin(angle)
  const height=elevation(plan.east+c*x+s*z,plan.north+s*x-c*z)-198
  const [dx,dz]=name==="Lanzo d'Intelvi"?[75,-61]:[39,-87]
  plan.views.church=[x+dx,z+dz,height+40,x,z,height+18,1.65]
  return plan
}

export default [
  intelvi('Dizzasco',2.77,112,'Santi Pietro e Paolo',-14,6,
    [[-92,-9,4], [18,9,4,15],[-54,35,6],[59,-26,1,27]],
    [[-28,-22,4],[7,-17,5],[51,34,4]]),
  // Leave a break between the clusters either side of the steep ravine.
  intelvi('Schignano',-.18,235,'Santa Maria Assunta',10,0,
    [[-146,-26,5],[-112,-3,6,15],[-87,19,4],[-24,34,6,15],
     [48,-14,5,15],[76,10,4],[117,37,2,17],[-138,36,1,24]],
    [[-48,-24,5],[31,-19,4],[55,12,5],[100,32,4]]),
  intelvi('Pigra',-2.40,346,'Santa Margherita',-54,-16,
    [[-29,4,6,14],[-72,26,4],[-2,31,5,15],[16,-24,2,19],[71,1,1,25]],
    [[-75,-11,5],[-28,-27,4],[60,-21,5]]),
  town('Zelbio',1.84,461,[parish('Conversione di San Paolo',24,8,26,6)],
    [[-69,-8,4,15],[-37,18,3,14],[-18,41,4],[57,-8,1,24]],
    [[0,-15,5],[51,24,4],[-52,21,5]],[],ochre),
  intelvi("Lanzo d'Intelvi",-1.74,534,'San Siro',0,0,
    [[-138,4,3,26],[-106,-34,4,19],[37,-28,4,16],[81,2,2,28],
     [13,44,4,23],[-4,-61,2,27]], [[-76,29,5],[24,-25,5],[75,22,5],[113,-27,5]],
    [[-59,-20,-5,54],[29,65,-6,32]],ochre),
  town('Pellio Intelvi',-.54,659,[parish('San Michele',-66,-23,28,7),parish('Santa Maria',75,43,24,5)],
    [[-134,-34,3],[-109,5,6,15],[-39,-21,3],[19,18,5],[9,46,3],[105,40,2,17]],
    [[-82,-15,4],[-4,25,5],[67,68,4],[117,17,5]]),
  intelvi("Casasco d'Intelvi",-1.78,733,'San Maurizio',-9,12,
    [[-92,-19,5,15],[-80,5,3],[24,-9,4,14],[22,15,3],[-38,42,3]],
    [[-31,27,4],[7,-16,5],[85,19,4]]),
  intelvi('San Fedele Intelvi',2.60,862,'Sant’Antonio Abate',-21,2,
    [[-118,19,4,18],[-102,43,5],[-60,-37,5,18],[51,-24,2,26],[76,29,3,17]],
    [[-49,-9,5],[5,-21,6],[68,3,4],[0,52,5]],[[11,55,-3,49]],ochre),

  // The Ceresio shore is 73 m above Como. Retain its natural water mask.
  {...town('Porlezza',Math.PI*.75,974,[parish('San Vittore',-8,7,38,9,{width:21,length:37,height:19})],
    [[-161,-85,3,26,3],[-77,-56,2,25,3],[13,-56,4,22,3],[66,41,2,18],
     [-111,56,4,19],[41,75,3,17]], [[-17,-58,5],[50,-34,5],[-126,-67,4],[-17,54,6]],
    [[-166,-107,-57,0],[-96,-36,-26,31],[29,81,-18,24],[-151,-119,16,68]],ochre),
    views:{water:[-30,-480,81,-27,-13,99,1.8]}},
  town('Carlazzo',-1.74,1048,[parish('Santi Giacomo e Fedele',27,6,31,5)],
    [[-135,-19,5,17],[-97,5,5,16],[-58,31,4],[54,-6,4,18],
     [96,22,2,23],[10,51,4],[91,-36,1,27]], [[-116,6,6],[5,-11,4],[71,24,5],[0,54,5]]),
  town('Claino con Osteno',.58,1191,[parish('San Vincenzo',-28,7,27,4)],
    [[-93,-11,3],[-5,-19,5],[4,5,3,14],[56,13,2,17],[-47,39,6,15]],
    [[-62,16,5],[-12,-16,4],[91,-13,5]],[],ochre),

  town('Premana',2.51,1280,[parish('San Dionigi',-13,-4,33,7)],
    [[-132,-5,6,15,3],[-104,18,4,14],[-68,41,9,14,3],
     [-57,-38,6,15],[22,-8,7,14,3],[45,15,6,15],[97,-39,3]],
    [[-88,-27,4],[15,19,5],[78,-34,4],[96,40,5]]),
  town('Dubino',2.31,1393,[parish('San Pietro',33,1,30,7)],
    [[-131,-31,3,19],[-104,-6,6,17],[-71,23,4,15],[12,37,5],[65,-20,3,18]],
    [[-119,7,6],[-34,-34,5],[16,-21,5],[93,9,6]]),
  town('Novate Mezzola',1.54,1465,[parish('Santissima Trinità',-39,-4,34,6)],
    [[-139,-12,4,19],[-104,24,6],[3,-29,4,22],[71,10,4,19],[43,60,3]],
    [[-66,-31,4],[-12,-22,5],[56,12,5],[103,-24,6]],[[0,39,0,45]]),
  town('Valbrona',.12,1534,[parish('Santi Apollinare e Materno',18,1,29,4),
    parish('Assunta di Visino',-149,35,23,5,{width:13,length:22})],
    [[-199,11,4,17],[-119,32,4],[-79,-5,4],[-39,27,3],[51,10,5],
     [60,-18,3,19],[-33,-34,3,18]], [[-119,3,4],[-96,10,5],[36,-24,5],[103,35,5]],[],ochre),
  town('Magreglio',-2.54,1641,[parish('Madonna del Ghisallo',65,-18,18,4,
    {width:12,length:20,height:10,color:'#eed7af'})],
    [[-77,13,4],[-30,-10,4,15],[0,20,2,19],[-52,46,1,25]],
    [[-49,-12,5],[42,-27,5],[88,-16,6],[62,10,5]]),

  // Broad valley floors allow deeper courts and larger public squares.
  town('Civate',-1.44,1785,[parish('Santi Vito e Modesto',-5,-16,34,8),
    parish('San Calocero',86,66,21,4,{length:38,tile:'#975c40'})],
    [[-121,-26,5],[-90,48,4],[37,-47,4,21],[101,11,2,25]],
    [[-20,9,5],[20,-34,4],[85,22,5],[56,62,6]],
    [[-126,-45,-3,35],[35,74,-16,32],[-6,24,28,78]],ochre),
  town('Canzo',-3.09,1853,[parish('Santo Stefano',9,2,39,6,{width:24,length:40,height:21})],
    [[-156,4,3,24],[-105,-41,4,17],[44,-35,5,16],[-54,61,5,21],[97,41,2,24]],
    [[-12,-24,5],[31,-24,4],[-78,53,5],[111,16,5]],
    [[-69,-24,-16,34],[45,90,-11,35],[-5,54,-85,-47]]),
  town('Albese con Cassano',2.98,1970,[parish('Santa Margherita',-17,3,36,7),
    parish('San Pietro',148,-26,20,3,{width:12,length:22,height:11})],
    [[-171,-16,4,21],[-125,11,5],[-83,37,7],[-49,-33,6],[95,1,3,19],[58,45,4]],
    [[-139,9,5],[15,8,5],[89,-26,6],[171,-12,5]],[[33,79,-10,28]],ochre),
  {...town('Oggiono',2.60,2081,[parish('Sant’Eufemia',18,0,40,9,{width:24,length:44,height:21}),
    parish('Battistero di San Giovanni',-18,-19,0,0,{width:14,length:14,height:9,cupola:7})],
    [[-144,-53,4,22],[-28,-64,5,21],[64,64,4,19],[-166,49,2,24]],
    [[-18,8,5],[90,-54,5],[136,31,4],[-121,17,5]],
    [[-108,-43,-22,23],[-81,-22,41,98],[54,114,-30,26],[0,44,48,89]],ochre),
    views:{water:[350,600,34,0,0,113,2]}},
  town('Calolziocorte',2.10,2158,[parish('San Martino',0,13,42,5,{width:25,length:40,height:22})],
    [[-181,14,3,22],[-68,-48,5,18],[106,-29,4,21],[-70,78,6],[99,57,3,23]],
    [[-100,-46,6],[-22,-16,5],[29,-19,5],[95,28,5]],
    [[-99,-42,-21,39],[43,81,-36,21],[41,83,37,90],[112,169,-6,33],[-8,74,-116,-69]],ochre),
  town('Chiasso',.76,2272,[parish('San Vitale',-26,7,34,9,{length:34})],
    [[-180,-54,4,22],[9,-55,5,19],[104,66,3,25],[-137,86,5,20]],
    [[-5,-21,5],[44,47,5],[173,-40,6],[-126,48,5]],
    [[-173,-113,-22,34],[-99,-56,-26,28],[12,82,-20,32],[102,163,-24,40],
     [-22,76,66,121],[-75,-10,-115,-60]]),
  town('Cantù',1.35,2357,[parish('San Paolo',-4,0,50,9,{width:25,length:43,height:24}),
    parish('Sant’Ambrogio',132,79,0,0,{width:22,length:23,height:17,cupola:10})],
    [[-159,-97,4,24,3],[-41,-60,4,23,3],[146,-62,3,23],[-49,118,5,25],
     [-216,44,3,19],[157,114,3,20],[175,38,2,27]],
    [[-32,25,6],[30,-26,5],[124,50,5],[-133,51,6],[84,105,5]],
    [[-204,-143,-52,15],[-119,-49,-43,27],[-129,-69,59,121],[-46,24,48,96],
     [49,104,-28,32],[50,102,46,89],[122,164,-24,33],[68,123,-111,-50],
     [-42,42,-145,-88],[175,217,-38,9],[-227,-160,80,136]],
    {...ochre,floors:[2,4],lotWidth:16}),
]
