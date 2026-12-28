import * as T from 'three'
import {atmosphere} from './optics.js'
import {windAir} from './weather.js'
import {windAt} from './wind.js'
import {clamp,smooth} from './math.js'

const {abs,cos,exp,floor,hypot,max,min,round,sin}=Math
const step=.5, windTicks=6, plumeRange=2350, maxSources=28
const styles={
  chimney:{span:38,interval:2,rise:3.2,radius:.75,spread:.40,density:.44,tone:.40},
  industrial:{span:48,interval:1,rise:5.1,radius:1.7,spread:.52,density:.50,tone:.27},
  train:{span:26,interval:step,rise:4.2,radius:.80,spread:.72,density:.50,tone:.59},
  // Named works carry black plumes for kilometres. Close stacks hand over to
  // one cheaper combined plume per complex as they merge at a distance.
  works:{span:72,interval:step,rise:8,radius:3.6,spread:.78,density:.98,tone:.06,band:[-2,-1,2300,3300]},
  complex:{span:104,interval:2,rise:8,radius:11,spread:.92,density:.98,tone:.06,band:[2300,3300,9500,12500]},
  steamer:{span:35,interval:step,rise:4.4,radius:1.5,spread:.67,density:.44,tone:.41}
}

// Share of a banded plume visible at an apparent distance in metres.
export function plumeShare(kind,apparent){
  const [a,b,c,d]=styles[kind].band
  return smooth((apparent-a)/(b-a))*(1-smooth((apparent-c)/(d-c)))
}

// Wide billows overlap dozens of their neighbours in light winds. Transfer
// the optical depth to every second, fourth, then eighth emission as they
// expand. Choose survivors by birth tick so they never flicker between frames.
function worksWeight(puff,age){
  if(age<=8)return 1
  const speed=hypot(puff.velocity.east,puff.velocity.north)
  const width=age*min(1,8/max(1,speed))
  let weight=1
  for(let stride=2;stride<=8;stride*=2){
    const fade=smooth((width-4*stride)/(2*stride))
    if(!fade)break
    if(puff.tick%stride)return weight*(1-fade)
    weight*=1+fade
  }
  return weight
}

function hash(seed){
  let h=Math.imul(seed^(seed>>>16),0x45d9f3b)
  h=Math.imul(h^(h>>>16),0x45d9f3b)
  return ((h^(h>>>16))>>>0)/4294967296
}

export function chimneyFire(seed,air){
  const cold=air?.profile?.temperature===undefined
    ? air?.winter??0
    : smooth((20-air.profile.temperature)/18)
  return hash(seed)<.14+.40*cold
}

// Each puff carries its own history and samples the wind at its travelled
// position and height. Buoyancy decays as cooler air mixes into the plume.
export function smokeVelocity(puff,style,wind,age,profile){
  const speed=hypot(wind.east,wind.north)
  const lift=style.rise*(.82+.36*puff.phase)*exp(-age/(.48*style.span))/(1+.095*speed)
  const lid=profile?.inversion??Infinity
  const stable=smooth((profile?.stability??.5)*1.8)
  const trapped=puff.base<lid?stable*(1-smooth((lid-puff.alt)/12)):0
  const rise=wind.up+lift
  return {east:wind.east,north:wind.north,up:rise-max(0,rise)*trapped,spread:trapped}
}

function smokeGeometry(capacity){
  const base=new T.PlaneGeometry(2,2)
  const geometry=new T.InstancedBufferGeometry().copy(base)
  base.dispose()
  for(const [name,size] of [['center',3],['shape',4],['shade',3]]){
    geometry.setAttribute(name,new T.InstancedBufferAttribute(new Float32Array(capacity*size),size).setUsage(T.DynamicDrawUsage))
  }
  return geometry
}

export function smokeMaterial(uniforms,cloudShader=""){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms,depthTest:!cloudShader,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      ${atmosphere}
      varying vec3 veil,ink;
      attribute vec3 center;
      attribute vec4 shape;
      attribute vec3 shade;
      varying vec2 disk;
      varying vec2 density;
      varying float pattern;
      void main(){
        vec4 mvPosition=modelViewMatrix*vec4(center,1.);
        float c=cos(shape.z),s=sin(shape.z);
        mvPosition.xy+=mat2(c,s,-s,c)*(position.xy*shape.xy);
        gl_Position=projectionMatrix*mvPosition;
        #include <logdepthbuf_vertex>
        disk=position.xy;
        density=shade.yz;
        pattern=shape.w;
        // Haze is affine in colour and identical across a billboard.
        vec3 p=(modelMatrix*vec4(center,1.)).xyz;
        float d=distance(cameraPosition,p);
        vec3 tint=shade.x*vec3(1.,.965,.918)*mix(.055,1.,daylight);
        veil=haze(vec3(0.),p,d);
        ink=haze(tint,p,d)-veil;
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      ${cloudShader?atmosphere:""}
      ${cloudShader}
      varying vec3 veil,ink;
      varying vec2 disk;
      varying vec2 density;
      varying float pattern;
      float hash(vec2 p){
        return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);
      }
      float billow(vec2 p){
        vec2 cell=floor(p),u=fract(p);
        u=u*u*(3.-2.*u);
        return mix(mix(hash(cell),hash(cell+vec2(1,0)),u.x),
          mix(hash(cell+vec2(0,1)),hash(cell+vec2(1,1)),u.x),u.y);
      }
      void main(){
        #include <logdepthbuf_fragment>
        float r2=dot(disk,disk);
        if(r2>=1.)discard;
        vec2 cell=disk*3.5+12.*pattern;
        float turbulence=.7*billow(cell)+.3*billow(cell*2.3-3.);
        float body=1.-smoothstep(.04,1.,r2+.42*turbulence);
        float fadeEdge=1.-smoothstep(.68,1.,length(disk));
        float opacity=body*fadeEdge*density.x;
        if(opacity<=0.)discard;
        if(density.y!=1.)opacity=1.-pow(1.-min(1.,opacity),density.y);
        vec3 color=veil+ink*(.83+.35*turbulence+.15*disk.y);
        ${cloudShader?'color=throughCloud(color);':''}
        gl_FragColor=vec4(color,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`
  })
}

function smokeMesh(light){
  const mesh=new T.Mesh(smokeGeometry(maxSources*160),smokeMaterial({...light,daylight:{value:1}}))
  mesh.frustumCulled=false
  mesh.visible=false
  return mesh
}

export function createSmoke(scene,{sampleWind=windAt,ambient=windAir,light,budget=Infinity}={}){
  const mesh=smokeMesh(light)
  scene.add(mesh)
  const sources=[],visible=[],particles=[],bridges=[],airCache=new Map(),windCache=new Map()
  let lastTick,origin,missionId,profile,profileKey,hasAir

  function addSource(spec){
    const {kind='chimney',domestic=kind==='chimney',seed=round(spec.east*7+spec.north*11)}=spec
    const base=styles[kind],variety=hash(seed+47)
    const style=domestic?{...base,rise:base.rise*(.66+.66*variety),density:base.density*(.56+.52*variety)}:base
    sources.push({...spec,kind,domestic,seed,style,puffs:[],active:false,tick:undefined})
  }

  function weatherAt(tick){
    if(!hasAir)return
    let air=airCache.get(tick)
    if(!air){
      const time=tick*step
      air=ambient({time,worldTime:origin+time*1000,worldStart:origin,mission:missionId,weather:profile})
      airCache.set(tick,air)
    }
    return air
  }

  // Resume history one half-second at a time. A camera cut can expose
  // dozens of stacks with over a minute of wind history apiece.
  function integrate(source,first,last,deadline){
    const {style,puffs}=source
    // Distant industrial plumes are already combined across a whole site.
    const spacing=source.kind==='complex'?160:40
    const vertical=source.kind==='complex'?60:12
    for(let tick=first;tick<=last;tick++){
      if(performance.now()>=deadline)return
      const time=tick*step
      const snapshot=floor(tick/windTicks)*windTicks
      const air=weatherAt(snapshot)
      let winds=windCache.get(snapshot)
      if(!winds){
        winds=new Map()
        windCache.set(snapshot,winds)
      }
      function flow(puff){
        const x=round(puff.east/spacing)*spacing,n=round(puff.north/spacing)*spacing
        const h=max(12,round(puff.alt/vertical)*vertical)
        const key=(x*262144+n)*16384+h
        let wind=winds.get(key)
        if(!wind){
          wind=sampleWind(x,n,h,snapshot*step,missionId,air)
          winds.set(key,wind)
        }
        return wind
      }

      while(puffs.length&&(tick-puffs[0].tick)*step>=style.span)puffs.shift()
      const interval=style.interval/step
      if((tick+abs(source.seed))%interval===0&&(!source.domestic||chimneyFire(source.seed,air))){
        const birth=source.locate?source.locate(time,missionId):source
        if(birth){
          const {east,north,alt}=birth
          let strength=birth.strength??1
          // Stokers fire in rounds, so neighbouring stacks breathe out of step.
          if(style.band)strength*=.74+.26*sin(time/(9+source.seed%7)+source.seed)
          const phase=hash(source.seed+tick*11)
          puffs.push({east,north,alt,base:alt,tick,phase,strength})
        }
      }
      for(const puff of puffs){
        const age=(tick-puff.tick)*step
        // Velocities start at the birth position. Later steps use the
        // position resulting from the previous local atmosphere sample.
        if(age){
          puff.east+=puff.velocity.east*step
          puff.north+=puff.velocity.north*step
          puff.alt+=puff.velocity.up*step
        }
        puff.velocity=smokeVelocity(puff,style,flow(puff),age,air?.profile)
      }
      source.tick=tick
    }
  }

  function update(time,mission,air,viewer,worldTime,view){
    const end=floor(time/step), remainder=time-end*step
    const start=worldTime==null?(air?.second??0)*1000-floor(time)*1000:round(worldTime-time*1000)
    const key=JSON.stringify(air?.profile)
    if(lastTick===undefined||lastTick>end||abs(start-origin)>1800||mission!==missionId||key!==profileKey||!!air!==hasAir){
      lastTick=undefined
      origin=start
      missionId=mission
      profile=air?.profile
      profileKey=key
      hasAir=!!air
      airCache.clear()
      windCache.clear()
      for(const source of sources){
        source.puffs.length=0
        source.tick=undefined
        source.active=false
      }
    }
    visible.length=0
    for(const source of sources){
      const point=source.locate?source.locate(time,mission):source
      const anchor=point??source.lastPoint
      source.outlet=point
      if(point&&source.locate)source.lastPoint=point
      // Keep past smoke visible as a train enters a tunnel. At a late
      // join, find the most recent exposed portion of its route.
      if(!anchor&&source.locate){
        for(let age=step;age<source.style.span;age+=step){
          const previous=source.locate(time-age,mission)
          if(previous){
            source.lastPoint=previous
            break
          }
        }
      }
      const current=anchor??source.lastPoint
      if(!current||source.domestic&&!chimneyFire(source.seed,air)&&!source.puffs.length)continue
      source.distance=hypot(viewer.x-current.east,viewer.z+current.north,viewer.y-current.alt)
      // Keep all plumes in the binocular field, including the edge of a
      // plume whose chimney is just outside it. Depth testing still applies.
      if(view?.binoculars){
        if(view.inFrame(current.east,current.north,current.alt+32,240))visible.push(source)
      }else if(source.distance<(source.style.band?.[3]??plumeRange)*(view?.zoom??1)&&
        !(source.style.band&&source.distance<source.style.band[0]*(view?.zoom??1)))visible.push(source)
    }
    // Reserve slots for named works before nearer household chimneys and trains.
    visible.sort((a,b)=>!!b.style.band-!!a.style.band||a.distance-b.distance)
    const maxSpan=max(0,...visible.map(source=>source.style.span))
    if(!view?.binoculars)visible.length=min(maxSources,visible.length)
    for(const source of sources){
      if(source.tick!==undefined&&!visible.includes(source)){
        source.tick=undefined
        source.active=false
        source.puffs.length=0
      }
    }
    const first=end-maxSpan/step+1
    // Keep running plumes moving before spending spare time on new ones.
    const deadline=performance.now()+budget
    for(const active of [true,false])for(const source of visible){
      if(source.active!==active)continue
      const oldest=end-source.style.span/step+1
      if(source.tick!==undefined&&source.tick<oldest-1){
        source.puffs.length=0
        source.tick=undefined
        source.active=false
        if(active)continue
      }
      integrate(source,source.tick===undefined?oldest:source.tick+1,end,deadline)
      if(source.tick===end)source.active=true
    }
    lastTick=end
    const oldestSnapshot=floor(first/windTicks)*windTicks
    for(const tick of airCache.keys())if(tick<oldestSnapshot)airCache.delete(tick)
    for(const tick of windCache.keys())if(tick<oldestSnapshot)windCache.delete(tick)

    particles.length=0
    let bridgeCount=0
    function draw(puff){
      puff.depth=(puff.drawX-viewer.x)**2+(puff.drawY-viewer.y)**2+(puff.drawZ-viewer.z)**2
      particles.push(puff)
    }
    function fillGap(a,b){
      const gap=hypot(a.drawX-b.drawX,a.drawY-b.drawY,a.drawZ-b.drawZ)
      const count=min(4,Math.ceil(gap/(a.radius+b.radius)*1.5)-1)
      for(let j=1;j<=count;j++){
        const puff=bridges[bridgeCount]??(bridges[bridgeCount]={})
        bridgeCount++
        const f=j/(count+1)
        const between=(x,y)=>x+(y-x)*f
        puff.drawX=between(a.drawX,b.drawX)
        puff.drawY=between(a.drawY,b.drawY)
        puff.drawZ=between(a.drawZ,b.drawZ)
        puff.radius=between(a.radius,b.radius)*1.05
        puff.trapping=between(a.trapping,b.trapping)
        puff.tone=between(a.tone,b.tone)
        puff.opacity=.62*between(a.opacity,b.opacity)
        puff.phase=(a.phase+.37*j)%1
        draw(puff)
      }
    }
    for(const source of visible){
      if(!source.active)continue
      const {style,puffs,distance,outlet}=source
      const apparent=distance/(view?.zoom??1)
      const detail=style.band?plumeShare(source.kind,apparent):view?.binoculars?1:1-smooth((apparent-850)/(plumeRange-850))
      if(!detail)continue
      let previous
      for(const puff of puffs){
        const age=(end-puff.tick)*step+remainder
        if(age>=style.span)continue
        puff.weight=source.kind==='works'?worksWeight(puff,age):1
        if(!puff.weight)continue
        const {phase,velocity}=puff
        const expansion=style.spread*age*(.76+.49*phase)
        puff.radius=style.radius+expansion
        puff.drawX=puff.east+remainder*velocity.east+sin(age*.75+phase*9)*expansion*.14
        puff.drawY=puff.alt+remainder*velocity.up+cos(age*.55+phase*13)*expansion*.10
        puff.drawZ=-puff.north-remainder*velocity.north+cos(age*.64+phase*9)*expansion*.14
        // Heavy coal smoke stays dense for the first quarter of its life.
        const fade=style.band?(age/style.span-.25)/.75:age/style.span
        puff.opacity=puff.strength*style.density*detail*(1-smooth(fade))*(.72+.28*phase)
        puff.tone=style.tone*(.86+.26*phase)
        // One distant puff represents four overlapping half-second emissions.
        if(source.kind==='complex')puff.opacity=1-(1-clamp(puff.opacity))**4
        puff.trapping=velocity.spread
        draw(puff)
        // Bridge the dense core between consecutive emissions. Leave older,
        // diffusing sections free to separate as they encounter local gusts.
        if(previous&&age<8&&(puff.tick-previous.tick)*step===style.interval)fillGap(previous,puff)
        previous=puff
      }
      if(outlet&&previous&&(end-previous.tick)*step+remainder<style.interval){
        fillGap(previous,{drawX:outlet.east,drawY:outlet.alt,drawZ:-outlet.north,
          radius:style.radius,trapping:0,tone:style.tone,opacity:previous.opacity})
      }
    }
    particles.sort((a,b)=>b.depth-a.depth)
    if(particles.length>mesh.geometry.attributes.center.count){
      mesh.geometry.dispose()
      mesh.geometry=smokeGeometry(2**Math.ceil(Math.log2(particles.length)))
    }
    const {center,shape,shade}=mesh.geometry.attributes
    particles.forEach((puff,i)=>{
      const trapping=puff.trapping
      const angle=(puff.phase-.5)*2
      center.setXYZ(i,puff.drawX,puff.drawY,puff.drawZ)
      shape.setXYZW(i,puff.radius*(1+.65*trapping),puff.radius*(.82-.28*trapping),angle*(1-trapping),puff.phase)
      shade.setXYZ(i,puff.tone,puff.opacity,puff.weight??1)
    })
    for(const attribute of [center,shape,shade]){
      attribute.clearUpdateRanges()
      attribute.addUpdateRange(0,particles.length*attribute.itemSize)
      attribute.needsUpdate=true
    }
    mesh.geometry.instanceCount=particles.length
    mesh.material.uniforms.daylight.value=air?.daylight??1
    mesh.visible=particles.length>0
    return visible.some(source=>source.tick!==end)
  }

  // Rebuild every plume from its recent history on the next update.
  function reset(){lastTick=undefined}
  return {addSource,update,reset,mesh}
}
