// Shared survey geometry only. Keep the research layers out of flight bundles.
import extent from '../data/milan/extent.json' with {type:'json'}

export const cityLimit=extent.features.find(f=>f.id==='milan-v1').geometry.coordinates[0]
const east=cityLimit.map(p=>p[0]),north=cityLimit.map(p=>p[1])
export const bounds={
  west:Math.min(...east),east:Math.max(...east),
  south:Math.min(...north),north:Math.max(...north)
}

// Inclusive even-odd test in project metres. Reject remote tiles cheaply.
export function inMilan(x,n){
  if(x<bounds.west||x>bounds.east||n<bounds.south||n>bounds.north)return false
  let inside=false
  for(let i=1;i<cityLimit.length;i++){
    const [a,b]=cityLimit[i-1],[c,d]=cityLimit[i]
    if(n<Math.min(b,d)||n>Math.max(b,d))continue
    const cross=(c-a)*(n-b)-(d-b)*(x-a)
    if(Math.abs(cross)<1e-7&&x>=Math.min(a,c)&&x<=Math.max(a,c))return true
    if((b>n)!==(d>n)&&(cross>0)===(d>b))inside=!inside
  }
  return inside
}

export const milanStarts=[
  {name:'Milan · north approach',east:-1600,north:-47600,heading:180,alt:420},
  {name:'Milan · Duomo',east:-2054,north:-53446,heading:307,alt:150},
  {name:'Milan · southern circuit',east:-2600,north:-59000,heading:0,alt:850}
]
