import {Assembly} from './assembly.js'
import * as T from 'three'
import {quayAt} from './towns/plans.js'

// Use the rendered triangles, including the clipped shoreline and street
// surfaces. The survey height alone can put the eye underground on a slope.
// Assembly tags tree vertices with their root. Rigid vertices are all zero.
function isTree({object,face}){
 const sway=object.geometry.attributes.treeSway
 return !!sway&&(sway.getX(face.a)!==0||sway.getY(face.a)!==0)
}

export function walkingSurface(landMesh,settlements){
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,-1,0))
 return (x,n,landing)=>{
   ray.ray.origin.set(x,5000,-n)
   const ground=ray.intersectObject(landMesh(x,n),false)[0]
   const quay=quayAt(x,n)
   if(!ground&&!quay)return
   if(!quay&&Math.abs(ground.face.normal.y)<(landing ? .82 : .65))return
   const base=quay?.q.height??ground.point.y
   const hits=ray.intersectObjects(settlements,false)
   // Walk through trees, but do not land inside one.
   if(landing&&hits[0]&&isTree(hits[0]))return
   const top=hits.find(hit=>!isTree(hit))?.point.y
   if(top==null||top<base)return base
   // Tall structures are obstacles, not walking surfaces.
   if(top-base<1.2)return top
 }
}

function uniform(){
 const body=new Assembly()
 const navy=0x182f49,black=0x101923,gold=0xffbf52,skin=0xd69a70
 const round=new T.CylinderGeometry(.5,.5,1,16).toNonIndexed()
 const rotation=new T.Quaternion()
 body.box(navy,0,1.075,0,.49,.72,.32)
 body.box(0xfff6db,0,1.37,-.163,.105,.13,.012)
 for(const s of [-1,1]){
   body.box(black,s*.125,.41,0,.19,.78,.22)
   body.box(black,s*.125,.065,-.04,.21,.13,.32)
   body.box(navy,s*.315,1.12,0,.14,.58,.23)
   body.box(skin,s*.315,.77,0,.12,.14,.15)
   body.box(gold,s*.315,1.42,0,.15,.035,.2)
   for(const y of [.88,.93])body.box(gold,s*.315,y,0,.145,.024,.235)
   for(const y of [.98,1.12,1.26])body.box(gold,s*.092,y,-.165,.036,.036,.018)
 }
 body.part(new T.IcosahedronGeometry(.56,1),skin,[0,1.59,0],[.36,.4,.35],rotation)
 body.part(round,black,[0,1.71,0],[.41,.105,.41],rotation)
 body.part(round,black,[0,1.68,-.14],[.43,.034,.34],rotation)
 body.part(round,gold,[0,1.7,0],[.423,.02,.423],rotation)
 body.part(round,0xfff9e8,[0,1.81,0],[.52,.13,.52],rotation)
 body.box(gold,0,1.75,-.209,.075,.08,.022)
 return body.mesh()
}

export function shoreCaptains(scene){
 const models=[]
 return poses=>{
   while(models.length<poses.length){
     const model=models.length?models[0].clone():uniform()
     models.push(model);scene.add(model)
   }
   models.forEach((model,i)=>{
     const p=poses[i]
     model.visible=!!p
     if(p){
       model.position.set(p.east,p.height,-p.north)
       model.rotation.y=-p.yaw*Math.PI/180
     }
   })
 }
}
