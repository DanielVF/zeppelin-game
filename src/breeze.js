import {noise} from './terrain.js'

const {abs,hypot,max,min,floor,sin,cos,sqrt}=Math
const clamp=(x,a,b)=>max(a,min(b,x))
const smooth=x=>{const w=clamp(x,0,1);return w*w*(3-2*w)}
const mix=(a,b,f)=>a+(b-a)*f

// Metres on the flight chart, with the effective half-width of the channel.
// Both southern branches run toward Bellagio. The upper basin runs away from it.
const junction=[3740,5780,1780]
function branch(knots,conductance,arrival,speed){
 const segments=[]
 let length=0
 for(let i=1;i<knots.length;i++){
   const [e,n,width]=knots[i-1]
   const [endE,endN,endWidth]=knots[i]
   const distance=hypot(endE-e,endN-n)
   segments.push({e,n,width,endWidth,u:(endE-e)/distance,v:(endN-n)/distance,distance,along:length})
   length+=distance
 }
 return {segments,conductance,arrival,speed,length}
}
const branches=[
 branch([[-10800,-14400,650],[-10410,-12000,840],[-9340,-10300,960],[-6920,-8980,1570],
   [-5540,-7620,860],[-5370,-6020,560],[-5800,-4580,810],[-5880,-2800,840],
   [-6020,-1330,900],[-5580,-610,1170],[-4820,-70,1520],[-2700,1060,1350],
   [-390,2580,1230],[1200,3850,1240],[2350,4850,1000],junction],.97,10.8,5.4),
 branch([[12950,-10520,670],[12080,-8820,660],[11180,-7500,990],[9340,-6020,1110],
   [7710,-4950,940],[6670,-3630,840],[6310,-1780,1000],[5770,260,990],
   [5100,2100,1220],[4790,4310,990],junction],1.12,11.1,4.6),
 branch([junction,[3280,8050,1660],[3850,10200,2070],[5200,12050,1820],
   [5600,14100,990],[5870,16370,1260],[6160,18400,1570],[7030,20300,1700],
   [8870,21750,2100],[10460,22800,1440],[11270,24280,1150],[12680,25000,610]],1.62,12.5,5.7)
]

function channel(branch,e,n,index){
 let best=4200**2,segment,distance,x,y
 for(const s of branch.segments){
   const dx=e-s.e,dy=n-s.n
   if(abs(dx)>s.distance+4200||abs(dy)>s.distance+4200)continue
   const projection=clamp(dx*s.u+dy*s.v,0,s.distance)
   const offsetE=dx-s.u*projection,offsetN=dy-s.v*projection
   const r2=offsetE*offsetE+offsetN*offsetN
   if(r2>=best)continue
   best=r2
   segment=s
   distance=projection
   x=offsetE
   y=offsetN
 }
 if(!segment)return empty[index]
 const {u,v}=segment
 const width=mix(segment.width,segment.endWidth,distance/segment.distance)
 const across=(x*v-y*u)/width
 const lateral=sqrt(best)/width
 const weight=1-smooth((lateral-.69)/1.17)
 if(!weight)return empty[index]
 const along=segment.along+distance
 const morning=weight*exposure(across,index,along,true)
 const afternoon=weight*exposure(across,index,along,false)
 return [weight,along*weight,u*afternoon,v*afternoon,u*morning,v*morning]
}

// Static geometry is reused by flight, flags and water. Interpolating the
// vectors also smooths changes of tangent at a bend in a branch.
const tile=240
const geometry=new Map()
const empty=branches.map(()=>[0,0,0,0,0,0])
function node(i,j){
 if(i< -68||i>76||j< -75||j>119)return empty
 const key=(i+68)*195+j+75
 let value=geometry.get(key)
 if(!value){
   value=branches.map((branch,index)=>channel(branch,i*tile,j*tile,index))
   geometry.set(key,value)
 }
 return value
}

const atmospheres=new WeakMap()
function atmosphere(air){
 let state=atmospheres.get(air)
 if(state)return state
 const profile=air.profile
 const stability=profile?.stability??.45
 const inversion=profile?.inversion??2400
 const day=(air.second??0)/86400,seed=profile?.seed??42
 const pressure=2*noise(day*.47,seed*.061)-1
 const contrast=profile?clamp(((profile.temperature??15)-(profile.lake??12)-3)/16,-.4,.48):0
 // Use integrated sun exposure over the basin, rather than causing the
 // pressure head to switch at each individual cloud shadow.
 let shade=1
 for(const layer of air.layers??profile?.layers??[]){
   if(layer.kind==='deck'||layer.kind==='rain'){
     const share=layer.radius?min(1,layer.radius/8500):1
     shade*=1-.55*share*layer.coverage
   }
 }
 const heating=(.42+.58*(air.laggedHeat??air.heat??1))*(.26+.74*shade*(profile?.solar??1))
 const afternoon=(air.breva??0)*heating*(1+contrast+.11*pressure)
 const morning=(air.tivano??0)*(1-.27*(1-shade)+.12*pressure)
 // A shared junction pressure closes the flux balance through the three
 // connections. Local thickness and fronts can exchange air vertically.
 const incoming=[1,1,-1]
 function flux(end){
   const total=branches.reduce((sum,b)=>sum+b.conductance,0)
   const centre=branches.reduce((sum,b,j)=>sum+b.conductance*end[j],0)/total
   return end.map((value,j)=>incoming[j]*(value-centre))
 }
 state={
   breva:flux([1.55*afternoon,1.72*afternoon,-.56*afternoon]),
   tivano:flux([-.27*morning,-.49*morning,2.04*morning]),
   pressure,stability,
   depth:min(inversion,350+(1-stability)*960+170*heating),
   coolDepth:min(inversion,310+(1-stability)*340+95*max(0,contrast)),
   hour:air.hour??(air.clock?Number(air.clock.slice(0,2))+Number(air.clock.slice(3,5))/60:15)
 }
 atmospheres.set(air,state)
 return state
}

function exposure(across,j,along,morning){
 const centre=1-smooth((abs(across)-.19)/.8)
 // The west shore of the Argegno–Brienno reach loses its shelter quickly
 // at the bend. Tivano and Breva leave the headland's lee on opposite sides.
 const reach=j===0?smooth((along-11100)/650)*(1-smooth((along-15200)/390)):0
 const lee=reach*smooth((-across-.32)/.49)
 return .49+.91*centre-lee*(morning?.11:.19)
}

// Distance behind the Breva nose on this particular branch, in metres.
function behindFront(branch,along,state){
 return (state.hour-branch.arrival-.18*state.pressure)*3600*branch.speed-along
}

function behindTivano(k,along,state){
 const distance=k===2?branches[k].length-along:branches[2].length+branches[k].length-along
 return (state.hour-4.25)*3600*7.6-distance
}

// Aerosols gather at the shallow leading edge. Sample the same channel
// support and travel distances as the velocity field, including the fork.
export function windVeil(e,n,air,morning=false){
 const state=atmosphere(air)
 const x=e/tile,y=n/tile,i=floor(x),j=floor(y),a=x-i,b=y-j
 const sw=node(i,j),se=node(i+1,j),nw=node(i,j+1),ne=node(i+1,j+1)
 let density=0
 for(let k=0;k<branches.length;k++){
   const sample=m=>mix(mix(sw[k][m],se[k][m],a),mix(nw[k][m],ne[k][m],a),b)
   const support=sample(0)
   if(support<.001)continue
   const along=sample(1)/support
   const front=morning?behindTivano(k,along,state):behindFront(branches[k],along,state)
   const speed=morning?-state.tivano[k]:state.breva[k]
   const nose=morning?smooth((front+600)/1250)*(1-smooth((front-650)/1750)):smooth((front+420)/730)*(1-smooth((front-310)/1550))
   density=max(density,support*nose*smooth(speed/1.8))
 }
 return density
}

function channelVelocity(e,n,height,state){
 const x=e/tile,y=n/tile,i=floor(x),j=floor(y),a=x-i,b=y-j
 const sw=node(i,j),se=node(i+1,j),nw=node(i,j+1),ne=node(i+1,j+1)
 const swWeight=(1-a)*(1-b),seWeight=a*(1-b),nwWeight=(1-a)*b,neWeight=a*b
 const {depth,coolDepth}=state
 const low=1-smooth((height-.23*coolDepth)/(.77*coolDepth))
 let u=0,v=0,weight=0
 for(let k=0;k<branches.length;k++){
   const s=sw[k],r=se[k],l=nw[k],q=ne[k]
   const sample=index=>swWeight*s[index]+seWeight*r[index]+nwWeight*l[index]+neWeight*q[index]
   const support=sample(0)
   weight+=support
   if(support<.00001||(!state.breva[k]&&!state.tivano[k]))continue
   const branch=branches[k]
   const along=sample(1)/support
   // Front has a shallow nose. Behind it the mixed layer deepens.
   const front=behindFront(branch,along,state)
   const frontDepth=depth*(.46+.54*smooth(front/3800))
   const deep=1-smooth((height-.23*frontDepth)/(.77*frontDepth))
   const breva=state.breva[k]*deep*smooth((front+420-height*.8)/1050)
   const morningFront=behindTivano(k,along,state)
   const tivano=state.tivano[k]*low*smooth((morningFront+600-height*2.4)/1900)
   u+=breva*sample(2)+tivano*sample(4)
   v+=breva*sample(3)+tivano*sample(5)
 }
 return {u:u/max(1,weight),v:v/max(1,weight),coverage:min(1,weight)}
}

// Montivi drain out of separate tributaries after sunset. The mouths are
// fixed while their strength pulses at different times.
const mouths=[
 [-6830,-130,1,-.1,1300,460],
 [-6380,-5600,.9,.44,1150,350],
 [6710,10400,-.94,.34,2100,660],
 [6510,14920,-1,.06,1860,510],
 [7390,-2850,-.97,-.24,1600,490]
]
function montivi(e,n,height,air){
 let u=0,v=0
 const dusk=(air.drainage??0)*(1-smooth(height/580))
 if(!dusk)return {u,v}
 for(let i=0;i<mouths.length;i++){
   const [x,y,east,north,length,width]=mouths[i]
   const along=(e-x)*east+(n-y)*north
   if(along<=-300||along>=length)continue
   const across=(n-y)*east-(e-x)*north
   const fan=1-smooth(abs(across)/(width+.18*max(0,along)))
   if(!fan)continue
   const pulse=.38+.62*noise(i*3.17,(air.second??0)/(265+35*i))
   const strength=4.9*dusk*pulse*fan*smooth((along+300)/650)*(1-smooth((along-250)/(length-250)))
   u+=strength*east
   v+=strength*north
 }
 return {u,v}
}

function rainFlow(e,n,height,air){
 let u=0,v=0,w=0
 for(const layer of air.layers??[]){
   if(layer.kind!=='rain'||layer.rain<=0||layer.coverage<=0||height>=layer.top)continue
   const {east,north,base,top,rain,coverage}=layer
   const dx=e-east,dy=n-north
   const radius=layer.radius||2.6*layer.scale
   const distance=hypot(dx,dy)
   if(distance>=radius*1.36)continue
   const r=distance/radius
   const shaft=(1-smooth((r-.33)/.64))*smooth((height-base+75)/170)*(1-smooth((height-.7*top)/(.3*top)))
   const surface=1-smooth((height-65)/min(480,top*.64))
   const reachesGround=1-smooth(base/325)
   const spread=5.8*surface*reachesGround*smooth(r/.54)*(1-smooth((r-.81)/.55))
   const power=rain*coverage
   const speed=power*spread/max(1,distance)
   u+=dx*speed
   v+=dy*speed
   w-=2.9*power*shaft
 }
 return {u,v,w}
}

// Height is above lake level. t is elapsed flight time, in seconds. Winds
// are east, north and up in metres per second.
export function lakeFlow(e,n,height,t,mission,air){
 const state=atmosphere(air)
 const channel=channelVelocity(e,n,height,state)
 const dusk=montivi(e,n,height,air)
 const rain=rainFlow(e,n,height,air)
 const training=mission===2
 const mixHeight=min(1620,state.depth*1.32)
 const trainingLayer=training?smooth((height-240)/340):0
 const layer=training?trainingLayer:smooth((height-.42*mixHeight)/(.58*mixHeight))
 const pressure=state.pressure
 const upperEast=training?-.65+1.5*pressure:5.9+3.4*pressure
 const upperNorth=training?3.6+.7*pressure:1.7-2.9*pressure
 const exposedRidge=(1-channel.coverage)*smooth((height-170)/610)
 const upper=max(layer,exposedRidge)
 const exposure=.42+.58*smooth((n+1800)/3300)
 const cross=training?(1.25+2*smooth(height/160))*exposure*(1-layer):0
 const background=.36+.34*(air.heat??0)
 const phase=n/2200-e/4100-t/220
 // Menaggino spreads from the western opening toward Varenna when the
 // gradient is strong enough to carry westerlies down into the basin.
 const opening=smooth((e-850)/600)*(1-smooth((e-5500)/2200))
 const axis=n-(6920+.32*(e-1800))
 const jet=7.8*smooth((pressure-.16)/.38)*opening*(1-smooth(abs(axis)/1180))
   *(1-smooth(height/840))*(.55+.45*sin(t/120+e/1600+.32*n/1600)**2)
 return {
   u:(1-trainingLayer)*channel.u+dusk.u+rain.u+cross+upper*upperEast+jet+background*sin(phase*.75+.4),
   v:(1-trainingLayer)*channel.v+dusk.v+rain.v+upper*upperNorth+.32*jet+background*cos(phase),
   w:rain.w
 }
}
