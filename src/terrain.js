import region from './region.json' with {type:'json'}
import {nessoBank} from './nesso.js'
import {railTerrain,raceStation} from './railways.js'
import {quayAt,estates,estateGround} from './towns/plans.js'
import {elevation} from './elevation.js'
import {milanGround} from './milanGrade.js'
import lakes from './lakes.js'
import {riverGround} from './rivers.js'
import towns from './settlements.js'
export {lakes,region}
const {floor}=Math
// Heights and flight instruments use Lake Como (198 m ASL) as zero.
// Rasterize horizontal slices once, retaining islands via even-odd fill.
const levels=[2,0,2,0,0,-5,73,73,73,40,26,26,60,61,83,176,252]
const rows=Array.from({length:(region.north-region.south)/25+1},()=>[])
lakes.forEach((rings,i)=>{
  const edges=new Map()
  for(const ring of rings)for(let j=1;j<ring.length;j++){
    const [a,b]=ring[j-1],[x,y]=ring[j]
    for(let k=Math.ceil(Math.min(b,y)/25);k*25<Math.max(b,y);k++){
      if(!edges.has(k))edges.set(k,[])
      edges.get(k).push(a+(x-a)*(k*25-b)/(y-b))
    }
  }
  for(const [k,list] of edges){
    list.sort((a,b)=>a-b)
    for(let j=0;j<list.length;j+=2)rows[k-region.south/25]?.push(list[j],list[j+1],levels[i])
  }
})
export function waterLevel(x,n){
  const quay=quayAt(x,n)
  if(quay)return quay.z<quay.q.front?0:null
  const bank=nessoBank(x,n)
  if(bank!==undefined)return bank<=0?0:null
  const row=rows[Math.round(n/25)-region.south/25]
  if(row)for(let i=0;i<row.length;i+=3)if(x>=row[i]&&x<row[i+1])return row[i+2]
  return null
}
// The regional survey with every construction grade, before rail and rivers.
export const surveyGround=(x,n)=>estateGround(x,n,milanGround(x,n,elevation(x,n)-198))
// Lakes only. Rivers slope, so terrainHeight carries their surface and
// riverAt in rivers.js gives the distance to the bank.
export function terrainHeight(x,n){
  const quay=quayAt(x,n)
  if(quay)return quay.z<quay.q.front?0:quay.q.height
  return waterLevel(x,n)??railTerrain(x,n,riverGround(x,n,surveyGround(x,n)))
}

export const home=[-6250,-260]
const raceStart=[raceStation.x-140,raceStation.n]
const passStart=[-12043,25870]
export const departure=mission=>mission===4?passStart:mission===3?raceStart:home
const pier=(name,east,north,side)=>{
  let reach=40
  while(reach<400&&waterLevel(east+reach*side,north)===0)reach+=5
  return {name,east,north,side,reach:reach+10,halfWidth:40,halfLength:60}
}
export const dock=pier('Como',-10840,-14100,1)
export const mandello=pier('Mandello del Lario',7100,-3000,1)
export const varenna=pier('Varenna',4800,7430,1)
export const havens=[
  pier('Bellagio',3050,4500,1),pier('Menaggio',1830,8300,-1),
  pier('Lierna',6240,1500,1),pier('Abbadia Lariana',8595,-5000,1),dock
]
export const destination=s=>s.divert?havens[s.haven??0]:s.mission===4?varenna:s.mission===2?mandello:dock
export const tracks=[
  [home,[-5900,-2600],[-5860,-4200],[-5300,-6000],[-5610,-7650],[-6800,-8860],
   [-8800,-9910],[-9530,-11250],[-10600,-12500],[-11180,-13400],[dock.east,dock.north]],
  [home,[-2500,1200],[0,2580],[2170,4820],[3100,5840],[4130,5860],[4900,4820],
   [5350,1900],[5900,0],[6360,-2050],[mandello.east,mandello.north]]
]
export const landmarks=towns.map(([name,east,north,population])=>{
  // Move centers that fall in the simplified water mask to nearby dry ground.
  for(let r=0;r<=1000;r+=40){
    for(let i=0;i<12;i++){
      const x=Math.round(east+r*Math.cos(i*Math.PI/6)),y=Math.round(north+r*Math.sin(i*Math.PI/6))
      if([[0,0],[35,0],[-35,0],[0,35],[0,-35]].every(([a,b])=>waterLevel(x+a,y+b)===null))
        return {name,east:x,north:y,population,side:x<0?-1:1}
    }
  }
  throw Error('No town site for '+name)
})
// Existing sight indices in saved flights must stay stable. The first sixteen
// estates follow the original towns. Later ones go after them, and the
// two object towns of the plain after those. The castles come last.
const added=landmarks.findIndex(t=>t.name==='Nesso')
const plain=landmarks.findIndex(t=>t.name==='Busto Arsizio')
export const sights=[...landmarks.slice(0,added),...estates.slice(0,16),...landmarks.slice(added,plain),...estates.slice(16,17),
  ...landmarks.slice(plain),...estates.slice(17)]
function hash(i,j){
  let v = Math.imul(i,374761393)+Math.imul(j,668265263)
  v=Math.imul(v^(v>>>13),1274126177)
  return ((v^(v>>>16))>>>0)/4294967296
}
export function noise(x,y) {
  const i=floor(x), j=floor(y), a=x-i,b=y-j
  const s=a*a*(3-2*a),t=b*b*(3-2*b)
  return ((1-s)*hash(i,j)+s*hash(i+1,j))*(1-t)+((1-s)*hash(i,j+1)+s*hash(i+1,j+1))*t
}
