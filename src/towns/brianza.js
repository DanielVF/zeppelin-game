import settlements from '../settlements.js'
import {elevation} from '../elevation.js'

// Keep the village houses individually grounded on the Brianza hills.
function village(name,angle,seed,footprint,rows,trees,blocks=[],churches=[]){
  const [,east,north]=settlements.find(([key])=>key===name)
  const houses=[]
  for(const [left,z,count,pitch=16] of rows){
    for(let i=0;i<count;i++)houses.push({
      x:left+(i+.5)*pitch,z:z+(i%3-1)*1.5,width:pitch-3,depth:13,
      levels:i%5===2?3:2,ornate:pitch>19,balconies:i%3?[1]:[]
    })
    footprint.push([left-4,left+pitch*count+4,z-13,z+13])
  }
  for(const [l,r,f,b] of blocks)footprint.push([l-5,r+5,f-5,b+5])
  const h=elevation(east,north)-198
  const target=name==='Inverigo'?145:0
  const views={gondola:[target-90,-490,h+140,target,0,h+18,1.4]}
  // Fit both the parish and the outlying villa into the survey frame.
  if(name==='Inverigo')views.aerial=[120,-270,h+540,120,30,h+15,1.1]
  return {name,east,north,angle,seed,footprint,houses,trees,blocks,churches,views,
    style:{floors:[2,3],lotWidth:16,plaster:['#ebcd9a','#e9d7ba','#cb966b','#ead4b0'],tiles:['#ac593d','#88513e','#9b583b']}}
}

export default [
  // Broken rows leave a lane winding up to the old church.
  village('Barzanò',Math.PI/2,4011,[[-29,27,-31,24]],
    [[-112,-42,4],[-96,-16,3],[-142,16,6],[36,-23,5],[53,5,4],
     [-68,47,5],[26,42,4],[-23,78,3,22]],
    [[-28,18,5],[23,8,4],[26,-24,5],[-116,-13,5],[17,55,4]]),

  // The rail approach has a clear platform side and a broad forecourt.
  village('Seveso',-Math.PI/2,4023,[[-174,174,-25,22],[-50,50,21,46]],
    [[-173,27,7],[56,27,7],[-40,66,4,20],[-74,148,8],[-152,166,4,22],[76,167,5]],
    [[-38,29,4],[38,29,4],[-32,44,4],[32,44,4],[5,106,5]],
    [[-164,-90,52,130],[-79,-51,55,124],[55,134,54,136],[147,195,58,133]]),

  // La Rotonda occupies its own summit west of the village.
  village('Inverigo',Math.PI,4037,[[275,369,7,101],[-26,32,-23,34]],
    [[-115,-28,5],[-106,3,4],[-81,36,3],[42,5,6],[43,39,4],[-50,72,6],
     [75,87,3,22],[176,67,2,22],[224,92,2,22]],
    [[31,-8,5],[-21,-12,4],[149,37,5],[254,58,5],[370,22,6],[274,28,5]],
    [],[{name:'Sant’Ambrogio',x:0,z:9,width:17,length:32,height:16,tower:36,spire:7}]),

  // Closed courts wrap the villa garden and the adjoining square.
  village('Giussano',Math.PI,4049,[[-56,50,-61,38]],
    [[-45,-76,5,18],[-52,53,6],[-155,116,6],[-25,112,6],[94,110,4]],
    [[-35,-32,5],[35,-32,5],[-35,-48,5],[35,-48,5],[37,32,4]],
    [[-167,-101,-98,-12],[-91,-63,-74,44],[61,126,-80,-12],
     [60,158,6,84],[-158,-106,4,85],[-92,-65,57,98]])
]
