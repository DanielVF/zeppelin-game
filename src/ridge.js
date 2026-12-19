// Directional terrain geometry is static. Sample nearby tiles in the two
// bounding wind sectors so moving across a ridge or turning the wind is smooth.
const {abs,atan2,cos,exp,floor,hypot,max,min,PI,sin}=Math
const sectors=24, spacing=200, turn=2*PI
const directions=Array.from({length:sectors},(_,i)=>[cos(i*turn/sectors),sin(i*turn/sectors)])
const lookback=[200,400,700,1050,1500,2100,2750,3450,4200]
const terrainCaches=new WeakMap()
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const ramp=x=>{const f=clamp(x);return f*f*(3-2*f)}
const blend=(a,b,f)=>a+(b-a)*f

function tile(cache,ground,i,j){
  const key=i*65536+j
  let point=cache.get(key)
  if(point)return point
  const e=i*spacing,n=j*spacing
  point={e,n,height:ground(e,n),
    east:(ground(e+150,n)-ground(e-150,n))/300,
    north:(ground(e,n+150)-ground(e,n-150))/300,
    broadEast:(ground(e+480,n)-ground(e-480,n))/960,
    broadNorth:(ground(e,n+480)-ground(e,n-480))/960,
    sectors:[]}
  cache.set(key,point)
  return point
}

function horizon(point,sector,ground){
  const saved=point.sectors[sector]
  if(saved)return saved
  const {e,n,height}=point
  const [u,v]=directions[sector]
  let rise=0,distance=0,score=0
  for(const d of lookback){
    const candidate=ground(e-u*d,n-v*d)-height
    // Prefer a prominent shoulder nearby over a taller ridge on the horizon.
    const rank=(candidate-28)/(1+d/1150)
    if(rank>score){
      score=rank
      rise=candidate
      distance=d
    }
  }
  let relief=0,cross=0,width=0
  if(distance){
    const x=e-u*distance,y=n-v*distance,z=height+rise
    const back=ground(x-u*850,y-v*850)
    relief=max(rise,z-back)
    const shoulder=min(distance*.5,420)
    const sx=x+u*shoulder,sy=y+v*shoulder
    const lateral=ground(sx-v*250,sy+u*250)-ground(sx+v*250,sy-u*250)
    const drop=rise*500/distance
    cross=drop/hypot(drop,lateral)
    width=ramp((min(ground(x-v*500,y+u*500),ground(x+v*500,y-u*500))-height)/rise)
  }
  // Distances and shape factors are weighted by the strength of the source.
  // Feature-free rays then fade the wake without dragging its crest forward.
  const w=ramp((rise-25)/180)
  const crest=max(0,2*height-ground(e-u*300,n-v*300)-ground(e+u*300,n+v*300))
  return point.sectors[sector]=[w,w*distance,w*rise,w*relief,w*cross,w*width,crest]
}

function shape(e,n,angle,ground){
  let cache=terrainCaches.get(ground)
  if(!cache){
    cache=new Map()
    terrainCaches.set(ground,cache)
  }
  const x=e/spacing,y=n/spacing,i=floor(x),j=floor(y)
  const a=x-i,b=y-j
  const sw=tile(cache,ground,i,j),se=tile(cache,ground,i+1,j)
  const nw=tile(cache,ground,i,j+1),ne=tile(cache,ground,i+1,j+1)
  const sector=(angle/turn+1)*sectors
  const k=floor(sector),f=sector-k,k0=k%sectors,k1=(k+1)%sectors
  const sw0=horizon(sw,k0,ground),se0=horizon(se,k0,ground)
  const nw0=horizon(nw,k0,ground),ne0=horizon(ne,k0,ground)
  const sw1=horizon(sw,k1,ground),se1=horizon(se,k1,ground)
  const nw1=horizon(nw,k1,ground),ne1=horizon(ne,k1,ground)
  const plane=(s,w,p,q)=>blend(blend(s,w,a),blend(p,q,a),b)
  const slope=key=>plane(sw[key],se[key],nw[key],ne[key])
  const field=index=>blend(plane(sw0[index],se0[index],nw0[index],ne0[index]),
    plane(sw1[index],se1[index],nw1[index],ne1[index]),f)
  const strength=field(0),norm=1/max(strength,1e-6)
  return {east:slope('east'),north:slope('north'),broadEast:slope('broadEast'),
    broadNorth:slope('broadNorth'),crest:field(6),strength,distance:field(1)*norm,
    rise:field(2)*norm,relief:field(3)*norm,cross:field(4)*norm,width:field(5)*norm}
}

function hash(x,y,seed){
  const n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1274126177)
  const h=Math.imul(n^(n>>>13),1274126177)
  return ((h^(h>>>16))>>>0)/2147483648-1
}

function gust(x,y,seed){
  const i=floor(x),j=floor(y),u=ramp(x-i),v=ramp(y-j)
  return blend(blend(hash(i,j,seed),hash(i+1,j,seed),u),
    blend(hash(i,j+1,seed),hash(i+1,j+1,seed),u),v)
}

function movingGust(x,y,z,u,v,t,seed,shadow,edge,friction,active){
  // Blend consecutive packets. The bounded advection time prevents a changing
  // background current from increasingly distorting a long-running field.
  const phase=t/85,packet=floor(phase),a=phase-packet,f=ramp(a)
  const age=85*a,otherAge=age-85
  const x0=x-u*age,y0=y-v*age,x1=x-u*otherAge,y1=y-v*otherAge
  const key=seed+31*packet
  const sample=(scale,offset,tilt)=>blend(
    gust(x0/scale+tilt,y0/scale,key+offset),
    gust(x1/scale+tilt,y1/scale,key+31+offset),f)
  const broad=sample(610,0,z/540)
  const fine=sample(225,917,-z/280)
  const eddy=edge>.001?edge*sample(90,1423,z/190):0
  const along=active*(.8+.38*friction)*(.78*broad+.27*fine)*(1-.58*shadow)
  const across=active*(.38*sample(430,751,z/500)+(.20+.36*edge)*fine+.22*eddy)
  const up=active*ramp(z/95)*(.30*broad+(.21+.56*edge)*fine+.52*eddy)
  return {along,across,up}
}

// The caller provides a cached height function. Positions and heights are
// metres, t is flight seconds, and the velocity components are m/s.
export function ridgeFlow(e,n,height,t,u,v,air,ground,trace){
  const h=ground(e,n),agl=max(0,height-h),speed=hypot(u,v)
  if(speed<.02)return {east:u,north:v,up:0}
  const ue=u/speed,un=v/speed
  const terrain=shape(e,n,atan2(v,u),ground)
  const {distance,rise,relief,cross,width,strength}=terrain
  const stability=clamp(air?.profile?.stability??.68-.46*(air?.heat??.5))
  const stableLayer=air?.profile?.inversion??1800
  const stable=stability*(.40+.60*ramp((stableLayer-height+360)/720))
  const roughness=.28+.38*ramp(h/32),friction=1-roughness*exp(-agl/45)

  // Stable air with insufficient across-ridge momentum turns along contours.
  const near=.64*exp(-agl/230),broad=.36*exp(-agl/780)
  const dx=near*terrain.east+broad*terrain.broadEast
  const dy=near*terrain.north+broad*terrain.broadNorth
  const slope=hypot(dx,dy)
  const normal=(ue*dx+un*dy)/max(.05,slope)
  const buoyancy=.007+.021*stable
  const froude=speed*abs(normal)/(buoyancy*clamp(relief+600*slope,160,1000))
  const over=1-(.20+.64*stable)*(1-ramp((froude-.18)/.9))
  const steer=(1-over)*speed*normal*ramp(slope/.22)
  const lift=friction*over*(u*dx+v*dy)/(1+.55*slope)
  const crest=.26*ramp(terrain.crest/140)*exp(-agl/300)

  const wakeLength=clamp((740+2.35*relief+75*speed)*(.68+.32*width+.22*stable),580,4200)
  const ratio=distance/wakeLength
  const entry=ramp((distance-75)/430),recovery=ramp((1-ratio)/.48)
  const depth=max(80,rise*(1-.68*ramp(ratio)))
  const z=agl/depth
  const belowShear=1-ramp((z-.64)/.85)
  const separation=strength*cross*ramp((rise-32)/180)*entry*recovery
  const shadow=separation*belowShear*(.58+.42*ramp(speed/4))
  const edge=separation*ramp(z/.45)*(1-ramp((z-.85)/.75))

  // A recirculation cell from a streamfunction proportional to
  // -sin²(πx/L)sin²(πz/depth). Multiply by the same envelope in both
  // directions, and damp vertical impulses close to the terrain.
  const rotor=separation*ramp((speed*cross-4.2)/6)
  const cx=PI*clamp(ratio),cz=PI*clamp(z)
  const sx=sin(cx),sz=sin(cz)
  const roll=-.52*speed*rotor*sx*sx*sin(2*cz)
  const rollUp=.52*speed*rotor*(depth/wakeLength)*sin(2*cx)*sz*sz
  const sink=-.23*speed*edge*(.65+.35*over)

  // Stable flow produces terrain-anchored waves around crest height beyond
  // the first wake. Phase advances in the downwind direction and with height.
  const waveStart=wakeLength*.60,waveDistance=max(0,distance-waveStart)
  const wavelength=clamp(1200+1.2*relief+45*speed,1350,3600)
  const waveEnvelope=stable*strength*cross*ramp((speed*cross-5)/5)
    *ramp(waveDistance/440)*exp(-waveDistance/2400)
    *exp(-abs(agl-rise)/max(160,.65*relief))
  const waves=.24*speed*waveEnvelope*sin(turn*waveDistance/wavelength-.8*(agl-rise)/max(100,relief))

  // Infer the departure day from the shared clock. Blend across midnight
  // since the conditions clock is rounded down to seconds.
  const origin=((air?.second??t)-t)/86400
  const day=floor(origin)
  const dateBlend=ramp((origin-day)*96)
  const seed=(air?.profile?.seed??42)+Math.imul(day,1013)
  const active=ramp(speed/3)*min(2.8,.16*speed+.65)*(1+.3*edge)
  const eddies=movingGust(e,n,agl,u,v,t,seed,shadow,edge,friction,active)
  if(air?.second!==undefined&&dateBlend<1){
    const previous=movingGust(e,n,agl,u,v,t,seed-1013,shadow,edge,friction,active)
    eddies.along=blend(previous.along,eddies.along,dateBlend)
    eddies.across=blend(previous.across,eddies.across,dateBlend)
    eddies.up=blend(previous.up,eddies.up,dateBlend)
  }
  // The cloud renderer needs to distinguish standing lift from transient
  // vertical gusts. Expose existing components without changing the forces.
  if(trace){
    trace.wave=waves
    trace.rotor=rotor*max(0,rollUp)
    trace.crest=h+rise
  }
  const gain=friction*(1+crest-.70*shadow+.16*edge)
  const along=speed*gain+roll*ramp(agl/30)+eddies.along
  return {
    east:ue*along-un*eddies.across-gain*steer*dx/max(.05,slope),
    north:un*along+ue*eddies.across-gain*steer*dy/max(.05,slope),
    up:clamp(ramp(agl/65)*(lift+rollUp+sink+waves)+eddies.up,-5.5,5.5)
  }
}
