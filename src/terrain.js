// All map coordinates are metres east and north of San Luca departure.
const {sin,cos,abs,max,min,floor}=Math
export const region={west:-17500,east:17500,south:-17600,north:22400}
export const lake={south:-11600,north:16400}
const fade=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
function profile(points,n,column){
  let i=1
  while(i<points.length-1&&n>points[i][0])i++
  const a=points[i-1],b=points[i]
  return a[column]+(b[column]-a[column])*fade((n-a[0])/(b[0]-a[0]))
}

// Outer banks, measured upstream. Preserve the two approaches at Porto and Colico.
const banks=[
 [-11600,-2200,1640],[-9600,-3260,1920],[-7800,-2790,2950],
 [-6100,-1580,3130],[-4700,-2080,1510],[-3200,-1250,1100],
 [-1800,-1020,860],[2500,-670,940],[3500,-1380,1440],
 [4650,-1840,2280],[5800,-2780,1930],[6970,-3150,1450],
 [8100,-2180,2160],[8950,-2410,2580],[10000,-1600,1510],
 [10900,-800,450],[12100,-1450,780],[13000,-1000,1030],
 [14100,-890,970],[15100,-1960,1350],[16400,-680,560]
]
export function shoreline(side,n){
  const original=side<0?-640+260*cos((n-450)/880)+135*cos((n-450)/293)
    +116*sin((n-450)/1760)+42*sin((n-450)/155)
    :710+225*cos(n/1200)+132*sin(n/410)+43*sin(n/171)+215*sin(n/2140)
  const blend=fade((-n-1400)/2000)+fade((n-2570)/1030)*(1-fade((n-10000)/830))
    +fade((n-11100)/850)*(1-fade((n-12100)/1080))+fade((n-14300)/710)
  if(!blend)return original
  const bank=profile(banks,n,side<0?1:2)+86*sin(n/194+side)+32*cos(n/77)
  return original+(bank-original)*blend
}

// Each spine gives northing, centre, half-width and crest elevation.
// Both the paper chart and the 3D ground use these exact cross-sections.
export const spines=[
 [[-11600,-50,1210,870],[-9350,-530,1440,1260],[-7650,390,1150,510],
  [-6150,765,920,960],[-4860,90,610,420],[-3650,-230,0,0]],
 [[4150,110,0,0],[4830,180,565,390],[5720,-120,926,860],
  [6260,-420,1030,735],[6950,-520,840,435],[7740,-60,880,930],
  [8420,250,1040,1180],[9280,70,680,620],[10000,-160,0,0]],
 [[2620,-350,0,0],[2780,-320,116,40],[2930,-365,0,0]],
 [[2940,230,0,0],[3170,265,173,95],[3390,200,0,0]],
 [[3330,-160,0,0],[3500,-95,145,64],[3700,-70,0,0]],
 [[14700,-190,0,0],[15400,0,320,27],[16400,-35,190,12]],
 [[15000,670,0,0],[15400,640,110,12],[16100,330,0,0]]
]
export function innerBank(spine,n,side){
  return profile(spine,n,1)+side*profile(spine,n,2)*(1+.058*sin(n/108+side)+.031*cos(n/51))
}
function interior(x,n){
  for(const spine of spines){
    if(n<spine[0][0]||n>spine.at(-1)[0])continue
    const center=profile(spine,n,1),edge=innerBank(spine,n,x<center?-1:1)
    if(abs(x-center)>=abs(edge-center))continue
    const ramp=1-abs((x-center)/(edge-center))
    const detail=(noise(x/145,n/188)-.5)*.26+(noise(x/56,n/51)-.5)*.09
    return 2+profile(spine,n,3)*ramp**.82*(1+detail*(1-ramp))
  }
  return 0
}

// Recommended tracks run south to north. Pilots can cross between the arms.
export const tracks=[
 [[0,2000],[-40,3150],[-420,3400],[-820,4550],[-1790,5900],[-2150,6950],[-1320,8250],[-1140,9250],[0,10900],[-670,12100],[0,13100]],
 [[0,2000],[-40,3150],[1140,4880],[870,6730],[1710,8460],[1230,9300],[0,10900],[-670,12100],[0,13100]]
]
export const landmarks=[
  ['San Luca',-1,450], ['Varenna',1,2150], ['Punta Verde',-1,3860],
  ['Bellagio',1,5960], ['Santa Rosa',-1,8360], ['Colico',1,10900],
  ['Porto Alto',-1,14000],['Lenno',-1,-4850],['Cadenabbia',1,-6300],
  ['Como',-1,-10400],['Lecco',1,-9840],['Baia Serena',-1,12020],['Domaso',1,14830]
].map(([name,side,north])=>({name,side,north,east:shoreline(side,north)+side*65}))

export const sights=[...landmarks,...[
  ['Three Sisters',265,3170],['The Saddle',-520,6950],['Black Peak',250,8420],
  ['South Pass',390,-7650],['River delta',0,15500]
].map(([name,east,north])=>({name,east,north}))]

const porto = landmarks.find(l=>l.name==='Porto Alto')
export const dock = {
  name:porto.name,side:porto.side,north:porto.north, east:shoreline(porto.side,porto.north)+180,
  halfWidth:40, halfLength:60
}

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
export function terrainHeight(x,n) {
  const d=max(x-shoreline(1,n),shoreline(-1,n)-x, lake.south-n,n-lake.north)
  if(d<0)return interior(x,n)
  const slope=0.235+0.258*noise(n/270, x/450)
  const ridge=(s)=>1-abs(2*noise((x+777)/s,(n-519)/s)-1)
  const peak=0.55*ridge(1780)+0.28*ridge(860)+0.12*ridge(395)+0.05*ridge(156)
  const rough=0.26*noise(x/110,n/100)+0.14*noise(x/41,n/40)
  const foothills=(0.24+peak+rough)*slope
  const ht=2.5+min(d,110)*(0.06+rough*0.22)+max(d-110,0)*foothills
  return min(ht,(0.32+peak)*min(2520,920+d*0.22)+rough*300)
}

export const havens=['Colico','Santa Rosa','Bellagio','Baia Serena','Como','Lecco'].map(name=>{
  const {north,side}=landmarks.find(l=>l.name===name)
  return {...dock,name,north,side,east:shoreline(side,north)-side*180}
})
export const destination=s=>s.divert?havens[s.haven??0]:dock
export const departure=s=>s.mission===2?-2600:0
