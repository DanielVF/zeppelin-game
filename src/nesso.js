import encoded from './nesso-data.js'

// Decode once in both the browser and flight worker. Quarter metres above lake.
const size=121
function unpack(){
  const bytes=atob(encoded),grid=new Int16Array(size*size)
  let cursor=0
  function bit(){
    if(cursor>=bytes.length*8)throw Error('Truncated Nesso elevation grid')
    const index=cursor++
    return (bytes.charCodeAt(index>>3)>>(7-(index&7)))&1
  }
  for(let i=0;i<grid.length;i++){
    let d=0
    while(!bit())d++
    const left=i%size!==0,above=i>=size
    grid[i]=(left?grid[i-1]:0)+(above?grid[i-size]:0)-(above&&left?grid[i-size-1]:0)
      +(d&&bit()?-d:d)
  }
  if(Math.ceil(cursor/8)!==bytes.length)throw Error('Invalid Nesso elevation grid')
  return grid
}
const grid=unpack()
function smooth(t){
  t=Math.min(1,Math.max(0,t))
  return t*t*(3-2*t)
}
export function detailRadius(x,n){
  return Math.max(Math.abs(x+4825),Math.abs(n+3815))
}
export function nessoElevation(x,n,base){
  const r=detailRadius(x,n)
  if(r>=300)return base
  const u=(x+5125)/5,v=(n+4115)/5,i=Math.floor(u),j=Math.floor(v)
  const k=j*size+i,a=u-i,b=v-j
  const h=((1-b)*((1-a)*grid[k]+a*grid[k+1])+b*((1-a)*grid[k+size]+a*grid[k+size+1]))/4
  return base+(198+carve(x,n,h)-base)*smooth((300-r)/85)
}

// Axes follow the DTM trough. z runs upstream from Ponte della Civera.
export const bridgeEast=-4932,bridgeNorth=-3815
export const angle=Math.atan2(.8,.6)
export function channel(z){
  return 4*Math.sin(z/40)+1.2*Math.sin(z/8)
}
export function bed(z){
  return Math.max(0,z-62)*.18+9*smooth((z-65)/6)+7*smooth((z-91)/6)
    +11*smooth((z-111)/8)+19*smooth((z-124)/10)
}
export function nessoBank(e,n){
  const a=e-bridgeEast,b=n-bridgeNorth
  if(Math.abs(b)>220||Math.abs(a)>190)return
  const x=.6*a+.8*b,z=.8*a-.6*b
  const bend=12*Math.exp(-(((b-60)/25)**2))
  const shore=a-(b<0?.61*b-6+11*smooth((-b-145)/75):-.115*b-4+bend+12*smooth((b-165)/55))
  // Positive distances are dry. Run lake water under the arch to the pool.
  const inlet=Math.max(Math.abs(x-channel(z))-(7.6-2*smooth(z/40)),z-62)
  return Math.min(shore,inlet)
}
function carve(e,n,h){
  const d=nessoBank(e,n)
  if(d===undefined)return h
  const a=e-bridgeEast,b=n-bridgeNorth
  const x=.6*a+.8*b,z=.8*a-.6*b
  const rim=Math.abs(x-channel(z))
  const edge=smooth((220-Math.abs(b))/45)*smooth((190-Math.abs(a))/35)
  const bank=Math.max(h,Math.min(5,d*.72))*smooth(d/4)
  const floor=bed(z)
  const wall=smooth((rim-3.8)/(7.5+1.15*Math.sin(z*.42+x*.2)+.8*Math.sin(z*.83)))
  const cut=floor+(Math.max(floor,bank)-floor)*wall
  const mix=smooth((z-8)/18)*smooth((146-z)/14)*smooth((17-rim)/5)
  return h+edge*(bank+(cut-bank)*mix-h)
}
export function detailStep(e,n,r){
  const a=e-bridgeEast,b=n-bridgeNorth
  const x=.6*a+.8*b,z=.8*a-.6*b
  if(z>-20&&z<150&&Math.abs(x)<23)return 1.6
  if(r<220&&e>bridgeEast-140)return 6.25
  return r<290?12.5:25
}
