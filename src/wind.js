import {lakeFlow} from './breeze.js'
import {ridgeFlow} from './ridge.js'
import {terrainHeight,noise,waterLevel} from './terrain.js'
import {clamp,smooth as fade} from './math.js'
const {sin,cos,atan2,hypot,abs,PI,min,max,exp,floor}=Math
export const wrapAngle=a=>atan2(sin(a),cos(a))

// Cache static terrain only. The lake renderer also queries thousands of points.
const heights=new Map()
function node(i,j){
  const key=i*65536+j
  let h=heights.get(key)
  if(h===undefined){
    h=terrainHeight(i*80,j*80)
    heights.set(key,h)
  }
  return h
}
function ground(e,n){
  const x=e/80,y=n/80,i=floor(x),j=floor(y),a=x-i,b=y-j
  return (1-b)*((1-a)*node(i,j)+a*node(i+1,j))+
    b*((1-a)*node(i,j+1)+a*node(i+1,j+1))
}

// Cache static terrain geometry per thermal patch separately from dynamic
// solar/cloud heating, so clock ticks never recompute terrain or slopes.
const sites=new Map()
function site(i,j){
  const key=i*65536+j
  let s=sites.get(key)
  if(s!==undefined)return s
  const e=600*(i+.1+.8*noise(i,j)),n=600*(j+.1+.8*noise(i+13,j-37))
  if(waterLevel(e,n)!==null){
    sites.set(key,null)
    return null
  }
  const base=terrainHeight(e,n)
  const dx=(ground(e+100,n)-ground(e-100,n))/200
  const dy=(ground(e,n+100)-ground(e,n-100))/200
  s={e,n,base,dx,dy,invNorm:1/hypot(1,dx,dy),scale:.6+.4*noise(i-41,j+2),
    period:360+300*noise(j,i+17),phase:noise(i+8,j+9),
    second:NaN,profile:undefined,heat:0,depth:0}
  sites.set(key,s)
  return s
}

function updateSource(p,air){
  const {east,south,elevation}=air??{east:1,south:.3,elevation:.62}
  const sun=clamp((elevation-east*p.dx+south*p.dy)*p.invNorm,0,1)
  let heat=0
  if(sun>0){
    // Check the horizon along the sunlight ray for intervening ridges.
    let exposure=1
    for(const d of [160,320,640,1280,2560]){
      const clearance=p.base+elevation*d-ground(p.e+east*d,p.n-south*d)
      exposure=min(exposure,fade(clearance/(.15*d)))
      if(exposure<=0)break
    }
    if(exposure>0)heat=sun*exposure*(air?.beam?.(p.e,p.n,p.base)??1)*p.scale
  }
  // A stable inversion traps convection below its lid. Sources on a
  // mountain above the inversion still release into the upper air.
  const {stability=.5,inversion=Infinity}=air?.profile??{}
  const lid=p.base<inversion?inversion-p.base:Infinity
  p.heat=heat
  p.depth=min(lid,(650+850*heat)*(1.4-.8*stability))
  p.second=air?.second
  p.profile=air?.profile
}

function background(e,n,height,t,smooth=false,mission=1,air){
  if(air){
    const flow=lakeFlow(e,n,height,t,mission,air)
    // Local slope drainage fills the gaps between the stronger valley jets.
    // Near lake level, shoreline roughness reduces the wind on approaches
    // to any bay, without a special case for a mission's target pier.
    if(air.drainage||height<145){
      const west=ground(e-420,n),east=ground(e+420,n)
      const south=ground(e,n-420),north=ground(e,n+420)
      const agl=max(0,height-ground(e,n))
      const drainage=(air.drainage??0)*exp(-agl/225)/330
      const bank=fade(max(west,east,south,north)/20)
      const shelter=1-.78*bank*fade((145-height)/100)
      flow.u=shelter*(flow.u+drainage*(west-east))
      flow.v=shelter*(flow.v+drainage*(south-north))
    }
    return flow
  }
  // Unclocked flight exercises have a fixed, repeatable practice field.
  const gust=smooth?0:noise(e/310-t/54,n/420-t/65)-.5
  const phase=n/1250-t/86
  const flow=1.65*cos(phase)+.9*sin(t/41+e/750)+gust
  const cross=1.1*sin(.8*phase+t/60)+.42*cos(n/320+t/29)+gust*.85
  // Blend the valley breeze into a stronger westerly above the valley.
  const layer=fade((height-250)/1450)
  const u=cross*(1-layer)+layer*(5+1.5*sin(n/3900-t/440))
  const v=flow*(1-layer)+layer*(2+cos(e/2800+t/370))
  // Exposure changes across the two arms. The eastern channel funnels
  // the valley breeze while the western bluffs shelter the low lake.
  const fork=fade((n-4100)/1200)*fade((10100-n)/1300)*fade((850-height)/670)
  const eastArm=fade((e+700)/1250)
  const shelter=1-.45*fork*(1-eastArm)
  const channel=1+.65*fork*eastArm
  if(mission===2){
    // The southern basin and the last few metres above the lake are sheltered.
    const exposure=.42+.58*fade((n+1800)/3300)
    const upper=fade((height-240)/340)
    const low=(1.25+2*fade(height/160))*exposure
    return {u:shelter*low*(1-upper)-.65*upper+.38*cross,v:channel*.36*flow+3.6*upper}
  }
  return {u:shelter*u,v:channel*v}
}

export function thermalAt(e,n,height,t,mission,air){
  let up=0,de=0,dn=0
  // The tilt is bounded to 255 m. With a 345 m outer radius, only the
  // surrounding eight cells and the current cell can contribute.
  if((height<=0&&height<=terrainHeight(e,n))||air?.heat===0)return {east:0,north:0,up:0}
  const x=floor(e/600),y=floor(n/600)
  for(let i=x-1;i<=x+1;i++)for(let j=y-1;j<=y+1;j++){
    const p=site(i,j)
    if(!p)continue
    const z=height-p.base
    if(z<=0)continue
    if(p.second!==air?.second||p.profile!==air?.profile)updateSource(p,air)
    if(!p.heat||z>=p.depth)continue
    const age=z/(2+2*p.heat)
    // Use one steering wind for the whole cross-section, sampled halfway
    // through the ascent so a local gust cannot split the plume.
    const {u:east,v:north}=background(p.e,p.n,p.base+z/2,t-age/2,true,mission,air)
    const drift=age/(1+age*hypot(east,north)/255)
    const dx=e-p.e-drift*east,dy=n-p.n-drift*north
    const radius=55+50*z/p.depth
    const r2=(dx*dx+dy*dy)/(radius*radius)
    if(r2>=10)continue
    // A delayed pulse travels up the plume. Entrainment widens the core.
    const pulse=.5+.5*cos(2*PI*((t-age)/p.period+p.phase))
    const strength=4*(air?.heat??1)*p.heat*pulse*pulse*fade(z/110)*fade((p.depth-z)/350)
    // Integral of (1-r²) exp(-r²) over the plane is zero. The surrounding
    // sink returns the core flow. Radial inflow reverses near the cap.
    const core=strength*exp(-r2)*fade(10-r2)
    up+=core*(1-r2)
    const radial=core*(2*z/p.depth-1)*.55/radius
    de+=dx*radial
    dn+=dy*radial
  }
  return {east:de,north:dn,up}
}

// Velocity towards east, north and up (m/s). Height is above lake level.
export function windAt(e,n,height,t,mission=1,air,trace){
  const {u,v,w=0}=background(e,n,height,t,false,mission,air)
  if(air){
    const flow=ridgeFlow(e,n,height,t,u,v,air,ground,trace)
    const thermal=thermalAt(e,n,height,t,mission,air)
    return {east:flow.east+thermal.east,north:flow.north+thermal.north,
      up:clamp(flow.up+w+thermal.up,-7,7)}
  }
  const h=ground(e,n),agl=max(0,height-h)
  const speed=hypot(u,v),scale=1/max(.2,speed)
  const ue=u*scale,un=v*scale

  // Short terrain features decay faster with clearance than broad ridges.
  const near=.65*exp(-agl/180)/240,far=.35*exp(-agl/620)/900
  const dx=near*(ground(e+120,n)-ground(e-120,n))+far*(ground(e+450,n)-ground(e-450,n))
  const dy=near*(ground(e,n+120)-ground(e,n-120))+far*(ground(e,n+450)-ground(e,n-450))
  const slope=hypot(dx,dy),rise=u*dx+v*dy
  const obstacle=ground(e-430*ue,n-430*un)-h
  const ridge=ground(e-950*ue,n-950*un)-h
  const lee=max(fade(obstacle/170)*exp(-agl/260),.55*fade(ridge/370)*exp(-agl/440))
  const crest=fade((2*h-ground(e+260*ue,n+260*un)-ground(e-260*ue,n-260*un))/160)
  const friction=1-(.28+.35*fade(h/30))*exp(-agl/38)
  const gain=friction*(1-.65*lee+.35*crest*exp(-agl/180))
  // Divert part of the normal component along contours. The remainder
  // climbs or descends the terrain. Rough air advects into the wake.
  const divert=.8*rise/(.035+slope*slope)
  const wake=lee*speed*(noise(e/95-t/43,n/95-t/67)-.5)
  const thermal=thermalAt(e,n,height,t,mission,air)
  // Advected gusts with a length scale comparable to the hull. Keep the
  // sheltered pier approaches calm. All craft see the same moving field.
  const strength=fade(agl/130)*min(1.6,.6+.36*speed)
  const gust=(x,y)=>strength*(noise(x/145-t/19,y/180+t/26)-.5)
  return {
    east:gust(e,n)+(u-dx*divert)*gain-un*wake+thermal.east,
    north:gust(e+631,n-391)+(v-dy*divert)*gain+ue*wake+thermal.north,
    up:clamp(.72*fade((650-agl)/350)*gust(e-719,n+245)+rise/(1+slope)+.85*wake+thermal.up,-4,4)
  }
}

const close=PI*.27
// Angles clockwise from north. Keep the current tack until across the lane.
export function sailStep(b,wind,course,offset,dt){
  const from=atan2(-wind.east,-wind.north)
  const relative=wrapAngle(course-from)
  let target=course
  if(abs(relative)<close){
    if(offset>65)b.tack=-1
    if(offset< -65)b.tack=1
    target=from+b.tack*close
  }else b.tack=Math.sign(relative)
  b.heading+=max(-.28*dt,min(.28*dt,wrapAngle(target-b.heading)))
  const angle=abs(wrapAngle(b.heading-from))
  const drive=min(1,max(0,(angle-.55)/.7))*(.58+.38*sin(angle))
  b.speed+=(drive*hypot(wind.east,wind.north)-b.speed)*(1-Math.exp(-dt/3))
  const dx=sin(b.heading)*b.speed,dn=cos(b.heading)*b.speed
  b.east+=dx*dt
  b.north+=dn*dt
  const x=wind.east-dx,y=wind.north-dn
  const across=x*cos(b.heading)-y*sin(b.heading)
  const forward=x*sin(b.heading)+y*cos(b.heading)
  const apparent=atan2(across,-forward)
  // Keep the boom on its current side through small shifts around dead astern.
  const side=forward>0&&abs(across)<forward*.12
    ? Math.sign(b.boom)||Math.sign(across)||1 : Math.sign(across)
  const angleOffBow=abs(apparent)
  const trim=side*min(1.46,max(.06,angleOffBow*.56-.21))
  // Pole the jib out wing-and-wing on a run. Use separate entry and exit
  // angles so gusts near the transition don't keep flipping the sail.
  b.running=angleOffBow>(b.running?2.48:2.68)
  const jibTrim=b.running?-side*1.42:side*min(1.1,max(.12,angleOffBow*.51-.09))
  const ease=1-Math.exp(-dt*1.8)
  b.boom+=(trim-b.boom)*ease
  b.jib??=0
  b.jib+=(jibTrim-b.jib)*ease
  b.heel+=(max(-.23,min(.23,across*.085))-b.heel)*ease
  b.fill=min(1,abs(across)*.5+max(0,forward)*.55)
}
