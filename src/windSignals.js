import * as T from 'three'
import {instanceHaze} from './landscape.js'
import {Assembly} from './assembly.js'
import {windAt} from './wind.js'

const ivory='#fff4d6',red='#cd3524',green='#177356',navy='#173f62'
const {hypot}=Math

// Parameterize each panel from the fixed hoist to the fly.
function panel(kind){
  const b=new Assembly()
  const colours=kind==='pennant'?[navy,ivory,red]:kind==='station'?[red,ivory,red]:[green,ivory,red]
  const at=(u,v)=>[u,kind==='pennant'?(v-.5)*.44*(1-u):-.54*v,0]
  for(let j=0;j<12;j++)for(let i=0;i<3;i++){
    const a=j/12,d=(j+1)/12,c=i/3,e=(i+1)/3
    b.face(colours[kind==='flag'?Math.floor(j/4):i],at(a,c),at(d,c),at(d,e),at(a,e))
  }
  return b.mesh().geometry
}

export function signalResponse(east,north){
  const speed=hypot(east,north)
  return {angle:Math.atan2(north,east),lift:Math.atan(speed/1.35),speed}
}

function batch(scene,kind,sites,light){
  const geometry=panel(kind)
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,flatShading:true,vertexColors:true,fog:false})
  const params=new T.InstancedBufferAttribute(new Float32Array(sites.length*3),3)
  geometry.setAttribute('signal',params.setUsage(T.DynamicDrawUsage))
  material.onBeforeCompile=shader=>{
    instanceHaze(shader,light)
    shader.vertexShader='attribute vec3 signal;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      float u=position.x;
      float lift=signal.x;
      float full=sin(lift);
      float ripple=sin(11.*u-signal.y+position.y*1.6)+.28*sin(19.*u-1.71*signal.y);
      float flutter=u*full*ripple;
      float billow=.14*sin(3.14159*u)*full;
      vec3 transformed=vec3(u*(.055+.945*full),position.y-.78*u*cos(lift)+.033*flutter,
                            billow+.091*flutter+.014*full*u*sin(signal.z+u*7.));
    `)
  }
  const mesh=new T.InstancedMesh(geometry,material,sites.length)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.name='Wind signals — '+kind
  mesh.count=0
  scene.add(mesh)
  const matrix=new T.Matrix4(),scale=new T.Vector3()
  return (time,detail,mission,air,weatherKey)=>{
    const viewer=detail.position
    let count=0
    for(const site of sites){
      const {east,north,alt,length}=site
      if(site.diversion&&mission!==2)continue
      const distance=hypot(east-viewer.x,north+viewer.z)
      if(!detail.binoculars&&distance>detail.zoom*Math.min(3500,400*length))continue
      if(distance>2000&&!detail.inFrame(east,north,alt,2*length))continue
      const wind=windAt(east,north,alt,time,mission,air)
      const dt=time-site.time
      const reset=!(dt>=0&&dt<1)||mission!==site.mission||Math.abs(air.second-site.second)>2||weatherKey!==site.profile
      const follow=reset?1:1-Math.exp(-dt/.31)
      site.u=reset?wind.east:site.u+(wind.east-site.u)*follow
      site.v=reset?wind.north:site.v+(wind.north-site.v)*follow
      const {angle,lift,speed}=signalResponse(site.u,site.v)
      site.phase=reset?east*.31+north*.57:site.phase+dt*(2.8+Math.min(13,speed*1.9))
      site.time=time
      site.second=air.second
      site.profile=weatherKey
      site.mission=mission
      matrix.makeRotationY(angle).scale(scale.setScalar(length)).setPosition(east,alt,-north)
      mesh.setMatrixAt(count,matrix)
      params.setXYZ(count++,lift,site.phase,time*1.5+east)
    }
    mesh.count=count
    if(count)params.needsUpdate=mesh.instanceMatrix.needsUpdate=true
  }
}

export function windSignals(scene,sites,light){
  const batches=[]
  for(const kind of ['flag','pennant','station']){
    const group=sites.filter(s=>s.kind===kind)
    if(group.length)batches.push(batch(scene,kind,group,light))
  }
  return (...args)=>{for(const update of batches)update(...args)}
}
