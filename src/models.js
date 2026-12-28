import {pointScale,pointGLSL} from './pointLights.js'
import {frontGondola} from './cab.js'
import {population} from './towns/population.js'
import {windSignals} from './windSignals.js'
import {sailWake} from './sailWake.js'
import {Assembly} from './assembly.js'
import {rng} from './math.js'
import {plans,townAt} from './towns/plans.js'
import {buildTown} from './towns/build.js'
import {tileRoof} from './towns/roofs.js'
import {TownAssembly} from './towns/surfaces.js'
import {maxLanterns} from './towns/material.js'
import larioDetails from './towns/lario-details.js'
import leccoDetails from './towns/lecco-details.js'
import northDetails from './towns/north-details.js'
import southComoDetails from './towns/south-como-details.js'
import erbaDetails from './towns/erba-details.js'
import brianzaDetails from './towns/brianza-details.js'
import comoDetails from './towns/como-details.js'
import resortDetails from './towns/resorts-details.js'
import westDetails from './towns/west-details.js'
import eastDetails from './towns/east-details.js'
import tremezzoDetails from './towns/tremezzo-details.js'
import inlandDetails from './towns/inland-details.js'
import centralEstates from './towns/estates-central-details.js'
import eastEstates from './towns/estates-east-details.js'
import bellagioEstates from './towns/estates-bellagio-details.js'
import westEstates from './towns/estates-west-details.js'
import monzaEstates from './towns/estates-monza-details.js'
import castles from './towns/castles-details.js'
import plainWest from './towns/plain-west-details.js'
import plainCanal from './towns/plain-canal-details.js'
import plainNorth from './towns/plain-north-details.js'
import plainSouth from './towns/plain-south-details.js'
import plainAdda from './towns/plain-adda-details.js'
import {windAt,sailStep} from './wind.js'
import * as T from 'three'
import {inRiver} from './rivers.js'
import { terrainHeight, waterLevel, mandello, varenna, sights, dock, havens, destination } from './terrain.js'

const ink = '#283338', brass = '#dd9c54', ivory = '#ffefcd', red = '#bd3728', steel = '#4a6062'
const vec = (...v) => new T.Vector3(...v)
const up = vec(0,1,0)

function campanile(b,x,y,z,side,index){
  const top=y+43+index%3*5
  const tile=index%2?'#45887b':'#b44430'
  const cx=x+18*side
  b.wall(ivory,cx,y+6,z,22,32,45,y)
  tileRoof(b,cx,y+22,z,24,47,9,'#b44a32',ivory)
  b.wall('#ead39f',cx,y+4,z,38,26,16,y)
  for(let dz of [-14,-8,8,14])b.box(steel,cx-side*11,y+14,z+dz,1,7,2)
  b.wall('#ffe3b4',x,(top+y)/2-4,z,10,top-y+8,10,y)
  for(let h of [-13,0,9,10])b.box(h===9?'#93503b':ivory,x,top+h,z,12,1,12)
  for(let s of [-1,1]){
    for(let u of [-2,2]){
      b.box(ink,x+u,top+4.5,z+s*5,2.15,6,1)
      b.box(ink,x+s*5,top+4.5,z+u,1,6,2.15)
    }
    b.rod(ink,3.6,[x+4*s,top-6,z],[x+5.3*s,top-6,z])
    b.rod(ivory,3,[x+5.3*s,top-6,z],[x+5.6*s,top-6,z])
    b.box(ink,x+5.62*s,top-5,z,.2,2.5,.5)
    b.box(ink,x+5.62*s,top-6,z+1,.2,.55,2.2)
    const tip=[x,top+30,z]
    b.face(tile,[x+s*6,top+10,z-6],[x+s*6,top+10,z+6],tip)
    b.face(tile,[x-6,top+10,z+s*6],[x+6,top+10,z+s*6],tip)
  }
  b.box(brass,x,top+31,z,.52,7,.52)
  b.box(brass,x,top+33,z,3.8,.45,.45)
}

const cypress = new T.OctahedronGeometry(.5,0)
function village(site,index,rand,record){
  const {north,side}=site
  const b=new TownAssembly(),smokeSources=[]
  const colors=site.name==='Varenna'?['#c95135','#efac38','#e97548','#ffe1ad','#b24934']:['#fff0ce','#fab274','#ffdb95','#f9e0b6','#eca683','#fff3df','#ffcc96']
  const tiles=['#bc462c','#aa4734','#c96339','#d77043','#984334']
  const pick=a=>a[Math.floor(rand()*a.length)]
  const plazaN=north
  const plazaX=site.east
  const elevation=terrainHeight(plazaX,plazaN)
  campanile(b,plazaX,elevation,-plazaN,side,index)
  b.uplight(0,elevation)
  for(const [x,z,y] of population.get(site.name).crowd.paths[0].doors){
    b.box('#433831',plazaX+side*z,y+1.35,-plazaN-side*x,.22,2.7,1.95)
  }
  record?.(b,0,'Church','Village church',elevation)
  // Sloping stone piazza with an avenue from the quay to the church.
  const point=(d,n)=>{
    const x=plazaX+side*d
    return [x,terrainHeight(x,plazaN+n)+.8,-plazaN-n]
  }
  for(let i=0;i<4;i++) {
    const a=-52+i*16
    for(let j=-2;j<2;j++){
      const n=j*12
      b.face((i+j)%2?'#d8b88e':'#d4b58a',point(a,n),point(a,n+12),point(a+16,n+12),point(a+16,n))
    }
  }
  for(let k=0;k<5;k++)for(const n of [-24,24]){
    const [x,y,z]=point(-48+k*8,n)
    const start=b.p.length
    b.part(cypress,k%2?'#304f43':'#38654b',[x,y+8,z],[6,22,6],new T.Quaternion())
    b.treeFrom(start,x,y,z,19,1.8)
  }
  // A small representative block, even for the largest cities.
  const count=Math.min(6,Math.ceil(Math.sqrt(site.population)/14))
  for(let i=-count;i<=count;i++){
    for(let row=-count;row<=count;row++){
      if(i*i+row*row>(count+.4)**2||rand()<.13)continue
      const z=-north+i*26+rand()*4
      const x=site.east+row*25+rand()*4
      if(waterLevel(x,-z)!==null||inRiver(x,-z,13))continue
      if(Math.abs(z+plazaN)<37 && Math.abs(x-plazaX)<44)continue
      if(townAt(x,-z)){
        // Leave castle grounds clear without moving any other house.
        for(let k=0;k<7;k++)rand()
        continue
      }
      const start=b.p.length
      const base=terrainHeight(x,-z)
      const h=10+Math.floor(rand()*4)*4
      const w=13+rand()*6,d=14+rand()*7
      const color=pick(colors),detail=rng(Math.floor(x*731+z*441))
      b.wall(color,x,base+h/2-7,z,w,h+14,d,base)
      tileRoof(b,x,base+h,z,w,d,2.7+rand()*2.1,pick(tiles),detail()<.45?color:null)
      if(rand()<.5){
        const east=x+w*.19,north=-z-4
        b.box('#efd0a1',east,base+h+3,-north,1.6,8,2)
        smokeSources.push({east,north,alt:base+h+7})
      }
      const levels=Math.round(h/4.6),pigment=detail()<.5?'#34574d':'#534439'
      for(const sideWall of [true,false])for(const sign of [-1,1]){
        for(let k=0;k<levels;k++)for(const u of [-.31,0,.31]){
          const X=x+(sideWall?sign*(w/2+.1):w*u),Z=z+(sideWall?d*u:sign*(d/2+.1))
          const entrance=sideWall&&sign===-side&&!u&&!k
          const y=base+.85+k*h/levels
          const shut=detail()<.24,r=shut?.96:1.58
          const point=(a,v)=>[X+(sideWall?0:a),y+v,Z+(sideWall?a:0)]
          if(entrance){
            b.box('#623c2b',X,base+1.78,Z,.3,3.56,2.6)
            b.box(ivory,X,base+3.62,Z,.5,.27,3.2)
          }else{
            const opening=b.p.length
            b.face(pigment,point(-r,0),point(r,0),point(r,2.8),point(-r,2.8))
            const room=b.opening(opening,false,shut)
            if(room)b.lights.push(X+(sideWall?sign*.25:0),y+1.4,Z+(sideWall?0:sign*.25),-room)
          }
        }
      }
      b.houseLights(start,x,base,z)
      record?.(b,start,'House',null,base)
    }
  }
  if(!record){
    const model=b.mesh()
    model.userData.smokeSources=smokeSources
    return model
  }
}

function receivingPier(dock,record){
  const b=new Assembly(), w=dock.halfWidth, l=dock.halfLength
  b.box('#79503b',-(dock.reach+36)/2,1,0,dock.reach-36,2,16)
  b.box('#674432',0,1,0,2*w,2,2*l)
  for(let z=-l;z<l;z+=2)b.box(z%4?'#c28c57':'#b47e51',0,2.1,z+1,2*w,.2,1.95)
  for(const side of [-1,1]){
    b.box(ivory,side*(w-4),2.23,0,2,.05,2*l-6)
    b.box(ivory,0,2.23,side*(l-4),2*w-6,.05,2)
    for(let z=-l;z<=l;z+=10){
      b.rod(ink,.85,[side*w,-2,z],[side*w,3,z])
      b.rod(brass,.95,[side*w,3,z],[side*w,3.4,z])
    }
    for(let x=-w;x<=w;x+=8)b.box(x%16?red:ivory,x,1.5,side*l,8,1.5,1)
    const z=side*44
    b.rod(ink,.45,[-w-3,0,z],[-w-3,24,z])

  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24
    b.box(ivory,18*Math.cos(a),2.26,18*Math.sin(a),2,.06,2.5,-a)
  }
  b.box(red,0,2.3,0,22,.08,4)
  b.box(red,0,2.3,0,4,.08,22)
  if(record)return record(b,0,'Pier','Receiving pier',0)
  const mesh=b.mesh()
  mesh.position.set(dock.east,0,-dock.north)
  return mesh
}

export function addMooring(scene){
  for(const site of [dock,mandello,varenna]){
    const mesh=receivingPier(site)
    mesh.rotation.y=Math.PI
    scene.add(mesh)
  }
  const diversion=new T.Group()
  for(const haven of havens){
    if(haven===dock)continue
    const pier=receivingPier(haven)
    if(haven.side>0)pier.rotation.y=Math.PI
    diversion.add(pier)
  }
  scene.add(diversion)
  const ropes=[-1,1].map(side=>{
    const line=new T.Mesh(new T.CylinderGeometry(.18,.18,1,8),new T.MeshLambertMaterial({color:'#503827'}))
    scene.add(line)
    return {line,side}
  })
  return (ship,state)=>{
    diversion.visible=state.mission===2
    const progress=state.mooring,dock=destination(state)
    for(const {line,side} of ropes){
      line.visible=progress>0
      if(!line.visible)continue
      const start=vec(0,-frontGondola.down-2,-frontGondola.forward+side*7).applyQuaternion(ship.quaternion).add(ship.position)
      const target=vec(dock.east,2.4,-dock.north+side*24)
      const delta=target.sub(start).multiplyScalar(progress)
      line.position.copy(start).addScaledVector(delta,.5)
      line.scale.y=delta.length()
      line.quaternion.setFromUnitVectors(up,delta.normalize())
    }
  }
}

// Vertices run from the hoist to the free edge. Stripes share the same motion.
function cloth(parent,x,y,z,colors,cols=10){
  const mesh=new Assembly()
  for(let j=0;j<colors.length;j++)for(let i=0;i<cols;i++){
    const a=i/cols,b=(i+1)/cols,c=j/colors.length,d=(j+1)/colors.length
    mesh.face(colors[j],[a,c,0],[a,d,0],[b,d,0],[b,c,0])
  }
  const panel=mesh.mesh()
  panel.position.set(x,y,z)
  parent.add(panel)
  const pos=panel.geometry.attributes.position,uv=pos.array.slice()
  panel.geometry.boundingSphere=new T.Sphere(vec(),25)
  return deform=>{
    for(let i=0;i<pos.count;i++)deform(pos,i,uv[3*i],uv[3*i+1])
    pos.needsUpdate=true
    panel.geometry.computeVertexNormals()
  }
}

function rig(hull,accent){
  const main=cloth(hull,0,21,-2,['#fff7db',ivory,ivory,ivory,accent,ivory])
  const jib=cloth(hull,0,18,-2,Array(6).fill(ivory))
  return (b,t)=>{
    const side=Math.sign(b.boom),s=Math.sin(b.boom),c=Math.cos(b.boom)
    main((p,i,u,v)=>{
      const foot=11*u*v
      const curve=Math.sin(Math.PI*u)*v*side*b.fill*1.7
      const flutter=(1-b.fill)*u*v*.4*Math.sin(t*7+v*9)
      p.setXYZ(i,foot*s+curve*c+flutter,-17*v,foot*c-curve*s)
    })
    // Rotate the jib about the sloping forestay from masthead to bow.
    // Its clew starts 8 m aft and 1 m above the tack.
    const js=Math.sin(b.jib),jc=Math.cos(b.jib)
    const radius=(15*8-8)/17
    jib((p,i,u,v)=>{
      const curve=Math.sin(Math.PI*u)*Math.sign(b.jib)*b.fill*1.25
      const lift=radius*u*(1-jc)+curve*js
      const flutter=(1-b.fill)*u*.45*Math.sin(t*8+v*7)
      p.setXYZ(i,v*(radius*u*js+curve*jc+flutter),v*(-15+u+8/17*lift),v*(-8+8*u-15/17*lift))
    })
  }
}

function boat(steamer){
  const b=new Assembly()
  b.box(ink,0,.85,0,5,2.2,16)
  b.box(ivory,0,2,0,5.2,.45,16)
  for(const s of [-1,1]){
    b.face(ink,[s*2.5,0,-8],[s*2.5,2,-8],[0,2.1,-12],[0,0,-11])
    if(!steamer)continue
    b.face('#a6dcd0',[0,.38,8],[s*2,.38,8],[s*8,.38,32])
    b.face('#e1f3dc',[s*2,.38,3],[s*2,.38,9],[s*6,.38,22])
  }
  if(steamer){
    b.box(ivory,0,3.1,0,4,2.2,12)
    b.box(steel,0,4,0,4.15,1.1,12)
    b.box(ivory,0,4.6,0,5,.4,14)
    b.rod(red,.87,[0,4,1],[0,8,1])
    b.rod(ink,.9,[0,7.5,1],[0,8.5,1])
    b.rod(ink,.12,[0,2,-7],[0,9,-7])
    b.face(red,[0,9,-7],[0,7.5,-7],[0,8.25,-4])
    b.box(steel,0,5.25,-3.8,3.4,1.65,3)
    b.box(ivory,0,6.12,-3.8,3.8,.32,3.5)
    for(let i=-5;i<=5;i+=1.25)b.box(ivory,0,4,i,4.25,1.1,.17)
  }else{
    b.rod(ink,.23,[0,2,-2],[0,22,-2])
  }
  const mesh=b.mesh()
  if(steamer)mesh.scale.set(2.25,1.7,2.45)
  return mesh
}

const details={Como:comoDetails,...resortDetails,...westDetails,...eastDetails,...tremezzoDetails,...larioDetails,...northDetails,...leccoDetails,
  ...inlandDetails,...southComoDetails,...erbaDetails,...brianzaDetails,
  ...centralEstates,...eastEstates,...westEstates,...bellagioEstates,...monzaEstates,...castles,
  ...plainWest,...plainCanal,...plainNorth,...plainSouth,...plainAdda}
export function buildSettlements(scene,recorder,material,smoke,signals){
  const rand=rng(101)
  sights.forEach((site,i)=>{
    const plan=plans.get(site.name)
    const record=recorder?.(site,plan)
    const model=plan?buildTown(plan,details[site.name],record,population.get(site.name)?.crowd):village(site,i,rand,record)
    if(material)model.traverse(item=>{if(item.isMesh)item.material=material})
    scene?.add(model)
    if(signals)signals.push(...(model.userData.windSignals??[]))
    if(smoke)for(const source of model.userData.smokeSources??[])smoke.addSource(source)
    if(record){
      const pier=[mandello,varenna,...havens].find(p=>p.name===site.name)
      if(pier)receivingPier(pier,record)
    }
  })
}

// Batch window centres and promenade lamps in world space once. A stable
// threshold per window lets households go dark independently after dinner.
function townLights(scene,light){
  const globes=[],nearby=[]
  light.lanterns={value:Array.from({length:maxLanterns},()=>new T.Vector3())}
  light.lanternCount={value:0}
  const positions=[],threshold=[],point=new T.Vector3()
  scene.updateMatrixWorld()
  scene.traverse(mesh=>{
    const lights=mesh.userData.lights
    if(!lights)return
    for(let i=0;i<lights.length;i+=4){
      point.fromArray(lights,i).applyMatrix4(mesh.matrixWorld)
      const h=Math.sin(point.x*7+point.y*17+point.z*31)*43758
      positions.push(point.x,point.y,point.z)
      // Positive marks a lamp. Textured windows supply their own negative
      // threshold and untextured landmark lights use the world position.
      const type=lights[i+3]
      if(type>0)globes.push(point.clone())
      // The integer part distinguishes an emissive pane from a point alone.
      threshold.push(type>0?-1:type<0?1-type:h-Math.floor(h))
    }
    delete mesh.userData.lights
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('threshold',new T.Float32BufferAttribute(threshold,1))
  const uniforms={pointScale,magnification:{value:1},darkness:{value:0},occupancy:{value:0}}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      ${pointGLSL}
      attribute float threshold;
      uniform float occupancy,darkness,magnification;
      varying float brightness;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        #include <logdepthbuf_vertex>
        float room=fract(threshold);
        float lit=threshold<0.?min(1.,occupancy*2.):smoothstep(room,room+.07,occupancy);
        // Up close, let the emissive glass define the shape of the light.
        if(threshold>1.)lit*=mix(.14,1.,smoothstep(110.,460.,-mv.z/magnification));
        brightness=darkness*lit*(1.-smoothstep(600.,5400.,-mv.z/magnification));
        float dimming;
        gl_PointSize=pointSize(clamp(5600.*magnification/max(1.,-mv.z),3.,42.),3.,dimming);
        brightness*=dimming;
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      varying float brightness;
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p=gl_PointCoord-.5;
        float r=length(p);
        float pane=1.-smoothstep(.115,.18,max(abs(p.x)*1.28,abs(p.y)));
        gl_FragColor=vec4(vec3(1.,.69,.29),brightness*(pane+.68*exp(-23.*r*r)));
      }`
  })
  const lamps=new T.Points(geometry,material)
  scene.add(lamps)
  return (air,detail)=>{
    uniforms.magnification.value=detail?.zoom??1
    light.lanternCount.value=0
    lamps.visible=!!air?.darkness&&air.occupancy>0
    if(!lamps.visible)return
    uniforms.darkness.value=air.darkness
    uniforms.occupancy.value=air.occupancy
    if(!detail)return
    // Local pools use the lamp positions already batched for the distant
    // glows. Keep the cost bounded even in a view across several towns.
    const eye=detail.position
    nearby.length=0
    for(const p of globes){
      if(eye.distanceToSquared(p)<900**2&&detail.inFrame(p.x,-p.z,p.y,28))nearby.push(p)
    }
    if(nearby.length>maxLanterns)nearby.sort((a,b)=>eye.distanceToSquared(a)-eye.distanceToSquared(b))
    light.lanternCount.value=Math.min(maxLanterns,nearby.length)
    for(let i=0;i<light.lanternCount.value;i++)light.lanterns.value[i].copy(nearby[i])
  }
}

export function addVillages(scene,water,material,smoke,light){
  const sites=[]
  for(const h of [mandello,varenna,...havens])for(const dz of [-44,44]){
    sites.push({east:h.east+h.side*(h.halfWidth+3),north:h.north+dz,alt:24,
      length:12,kind:'station',diversion:h!==dock&&h!==mandello&&h!==varenna})
  }
  buildSettlements(scene,null,material,smoke,sites)
  const signals=windSignals(scene,sites,light)
  const illuminate=townLights(scene,light)
  const moveFleet=addFleet(scene,water,smoke)
  const update=(time=0,viewer=0,mission=1,air,detail,weatherKey)=>{
    illuminate(air,detail)
    if(detail)signals(time,detail,mission,air,weatherKey)
    moveFleet(time,viewer,mission,air,detail)
  }
  update()
  return update
}

export function addFleet(scene,water,smoke){
  const fleet=[]
  // Short stretches of deep water, clear of the new piers.
  for(const center of [[-5800,-1700],[-5450,-6600],[-9700,-11400],[3270,7150],[5550,900],[6100,-2350]]){
    const [east,north]=center
    for(let k=0;k<5;k++){
      const m=boat(k===0)
      const n=north-220+k*114
      const dir=k%2?-1:1
      const x=east+(k-2)*95
      scene.add(m)
      if(k===0){
        const funnelHeight=8.5*1.7,funnelOffset=2.45
        function location(time){
          const phase=((5*time+700)%2800+2800)%2800
          const heading=phase<1400?dir:-dir
          const north=n+dir*(Math.min(phase,2800-phase)-700)
          const heave=.15*Math.sin(time*1.5+n),roll=.034*Math.cos(time+n)
          return {north,heading,heave,roll,visible:waterLevel(x,north)===0}
        }
        smoke?.addSource({kind:'steamer',seed:Math.round(n),locate:time=>{
          const {north,heading,heave,roll,visible}=location(time)
          if(visible)return {east:x-heading*funnelHeight*Math.sin(roll),north:north-heading*funnelOffset,
            alt:heave+funnelHeight*Math.cos(roll)}
        }})
        fleet.push(time=>{
          const {north,heading,heave,roll,visible}=location(time)
          m.visible=visible
          m.position.set(x,heave,-north)
          m.rotation.y=heading<0?Math.PI:0
          m.rotation.z=roll
        })
        continue
      }
      const wake=sailWake(water)
      const sails=rig(m,k%2?red:steel)
      const initial={east:x,north:n,heading:dir<0?Math.PI:0,speed:0,boom:0,heel:0,fill:0,tack:k%2?1:-1,dir}
      let b={...initial},last,origin,sampleTime
      let wind
      function advance(state,dt){
        if(Math.abs(state.north-n)>480)state.dir=state.north>n?-1:1
        const ahead=state.north+state.dir*110
        const course=Math.atan2(x-state.east,ahead-state.north)
        const offset=(state.east-x)*state.dir
        sailStep(state,wind,course,offset,dt)
      }
      fleet.push((t,viewer,mission,air,detail)=>{
        m.visible=Math.abs(viewer-n)<3600||
          (detail?.zoom>1&&detail.inFrame(x,n,10,650))
        wake.mesh.visible=false
        if(!m.visible)return
        const start=air?air.second-Math.floor(t):0
        // Freeze distant boats. Never reconstruct wind or wakes for missed time.
        if(last===undefined||t<last||Math.abs(origin-start)>2){
          b={...initial}
          origin=start
          last=undefined
        }
        if(last===undefined||t-last>1){
          wake.reset()
          sampleTime=t
          wind=undefined
          last=t
        }
        if(!wind||t-sampleTime>=.5)wind=windAt(b.east,b.north,10,t,mission,air)
        advance(b,t-last)
        last=t
        if(t-sampleTime>=.5){
          wake.sample(b,t)
          sampleTime=t
        }
        m.visible=waterLevel(b.east,b.north)===0
        m.position.set(b.east,.12*Math.sin(1.5*t+n),-b.north)
        m.rotation.set(.012*Math.sin(t+n),-b.heading,-b.heel+.018*Math.cos(t+n),'YXZ')
        sails(b,t)
        wake.draw(b,t,m.visible)
      })
    }
  }
  return (time,viewer,mission,air,detail)=>{
    for(const move of fleet)move(time,viewer,mission,air,detail)
  }
}
