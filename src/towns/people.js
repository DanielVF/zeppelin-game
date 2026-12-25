import * as T from 'three'
import {shipShaded} from '../shipShade.js'
import {column} from '../weather.js'
import {localPoint,worldPoint} from './plans.js'
import {population} from './population.js'
import {makeCrowd} from './crowd.js'

const colors=new Map()

// Batch identical shapes across every visible resident, including moving limbs.
function figures(scene,plan,capacity){
  const root=new T.Group()
  root.name=plan.name+" pedestrians"
  root.position.set(plan.east,0,-plan.north)
  root.rotation.y=plan.angle??0
  scene.add(root)
  const material=shipShaded(new T.MeshLambertMaterial({flatShading:true}))
  const batches=[]
  function batch(shape,n){
    const mesh=new T.InstancedMesh(shape,material,capacity*n)
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    root.add(mesh)
    batches.push(mesh)
    return mesh
  }
  const box=batch(new T.BoxGeometry(),9)
  const round=batch(new T.CylinderGeometry(.5,.5,1,8),2)
  const skirt=batch(new T.CylinderGeometry(.29,.5,1,7),1)
  const head=batch(new T.IcosahedronGeometry(.56),1)
  const body=new T.Object3D(),limb=new T.Object3D(),matrix=new T.Matrix4()
  function part(mesh,c,x,y,z,w,h,d,angle=0,tilt=0){
    limb.position.set(x,y,z)
    limb.scale.set(w,h,d)
    limb.rotation.set(angle,0,tilt)
    limb.updateMatrix()
    mesh.setMatrixAt(mesh.count,matrix.multiplyMatrices(body.matrix,limb.matrix))
    if(!colors.has(c))colors.set(c,new T.Color(c))
    mesh.setColorAt(mesh.count++,colors.get(c))
  }
  function draw(p,time,pixels,ship){
    const h=p.height,phase=time*(3.4+p.phase*.22)+p.phase
    const stride=p.walking?Math.sin(p.pace):0
    const wave=p.watching&&p.wave&&Math.cos(phase*.41)>(p.child?-.35:.55)
    const hop=p.watching&&!p.walking&&p.jump?Math.max(0,Math.sin(phase*1.65)-.58)*.36:0
    body.position.set(p.x,p.y+hop+.035*Math.abs(stride),p.z)
    body.rotation.y=p.heading
    // Shorter children have proportionally broader silhouettes.
    const breadth=p.child ? .72*h+.4 : h
    body.scale.set(breadth,h,breadth)
    body.updateMatrix()
    const top=p.role==='porter'||p.role==='gentleman'
    part(box,p.coat,0,.61,0,.29,.37,.19)
    if(pixels<6){
      part(box,p.dress?p.coat:p.legs,0,.24,0,.24,.48,.17)
      part(box,p.skin,0,.9,0,.2,.2,.2)
      return
    }
    const look=p.watching&&!p.walking?Math.min(.8,Math.atan2(ship.y-p.y,Math.hypot(ship.x-p.x,ship.z-p.z))):0
    part(head,p.skin,0,.89,0,.21,.235,.21,-look)
    part(box,p.hair,0,.925,-.055,.207,.14,.14,-look)
    if(p.hat){
      part(round,p.hat,0,.976,-.06*look,p.dress?.44:.36,.025,.36,-look)
      part(round,p.hat,0,1.026,-.095*look,.22,.09,.22,-look)
    }
    if(top||p.dress)part(box,p.cloth,0,.75,.1,.12,.083,.02)
    if(p.dress)part(skirt,p.coat,0,.31,0,.47,.47,.4)
    for(const sign of [-1,1]){
      const swing=sign*stride*(p.child?.76:.5)
      const leg=p.dress?swing*.42:swing
      part(box,p.legs,sign*.078,.455-.223*Math.cos(leg),.223*Math.sin(leg),.116,.45,.14,-leg)
      const raised=wave&&sign===1
      const angle=raised?2.57+.38*Math.sin(phase*2):.11
      const arm=raised?-.28:swing
      const dx=sign*Math.sin(angle),dy=Math.cos(angle)*Math.cos(arm),dz=Math.cos(angle)*Math.sin(arm)
      part(box,top?p.cloth:p.coat,sign*.177+dx*.155,.732-dy*.155,-dz*.155,.093,.33,.104,arm,sign*angle)
      if(pixels>12)part(box,p.skin,sign*.177+dx*.35,.732-dy*.35,-dz*.35,.09,.092,.09)
    }
  }
  return {root,render(people,time,pixels,ship,detail){
    for(const mesh of batches)mesh.count=0
    for(const p of people)if(p.mode!=='inside'){
      const {east,north}=worldPoint(plan,p.x,p.z)
      if(detail.inFrame(east,north,p.y+1,2))draw(p,time,pixels*p.height,ship)
    }
    for(const mesh of batches)if(mesh.count){
      for(const attribute of [mesh.instanceMatrix,mesh.instanceColor]){
        attribute.clearUpdateRanges()
        attribute.addUpdateRange(0,mesh.count*attribute.itemSize)
        attribute.needsUpdate=true
      }
    }
  }}
}

export function addPeople(scene){
  const towns=Array.from(population.values(),entry=>({...entry}))
  return (state,air,detail,camera,height,previewSeconds)=>{
    const time=previewSeconds??state.time
    const focal=height*camera.projectionMatrix.elements[5]/2
    const active=[]
    for(const town of towns){
      const {plan,crowd,centre}=town
      if(town.models)town.models.root.visible=false
      const range=Math.hypot(plan.east-state.east,plan.north-state.north,state.alt-centre.y)
      const distance=Math.hypot(plan.east-camera.position.x,plan.north+camera.position.z,camera.position.y-centre.y)
      const pixels=focal/Math.max(1,distance-crowd.radius)
      const visible=pixels>=1.6&&detail.inFrame(plan.east,plan.north,centre.y,crowd.radius)
      // Simulate nearby towns even while the pilot looks away. Binoculars can
      // reveal more distant towns without waking every village behind us.
      if(!visible&&range>1050+crowd.radius){
        town.sim=null
        continue
      }
      active.push({town,visible,pixels,range})
    }
    // Give visible towns priority. Survey stills need every model immediately.
    active.sort((a,b)=>b.visible-a.visible||a.range-b.range)
    let budget=previewSeconds==null?1:Infinity,pending=false
    for(const {town,visible,pixels} of active){
      const {plan,crowd}=town
      const reset=!town.sim||time<town.time||time-town.time>120
      if(reset||(visible&&!town.models)){
        if(!budget){
          pending=true
          continue
        }
        budget--
      }
      if(!visible&&!reset&&time-town.time<.1)continue
      const ship={...localPoint(plan,state.east,state.north),y:state.alt}
      if(reset){
        town.sim=makeCrowd(crowd,plan.seed)
        town.time=previewSeconds==null?time:Math.max(0,time-90)
      }
      const rain=Math.max(0,...(air.layers??[]).filter(l=>l.kind==='rain')
        .map(l=>column(l,plan.east,plan.north)?.density??0))
      const activity=(1-.8*air.darkness)*(1-.7*rain)
      const elapsed=time-town.time
      town.sim.advance(previewSeconds==null?Math.min(.25,elapsed):elapsed,ship,activity)
      town.time=time
      if(!visible)continue
      town.models??=figures(scene,plan,town.sim.people.length)
      town.models.root.visible=true
      town.models.render(town.sim.people,time,pixels,ship,detail)
    }
    return pending
  }
}
