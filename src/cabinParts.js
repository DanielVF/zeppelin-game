import * as T from 'three'

const cube=new T.BoxGeometry()
const rod=new T.CylinderGeometry(1,1,1,12)
const wire=new T.CylinderGeometry(1,1,1,6,1,true)
// Angle sections and strips end inside a joint, where no one sees the cut.
const sleeve=new T.BoxGeometry()
sleeve.setIndex([...sleeve.index.array].filter((_,i)=>Math.floor(i/6)!==2&&Math.floor(i/6)!==3))
// Six facets with rounded shading pass for a dome at this size.
const dome=new T.ConeGeometry(1,1,6,1,true).translate(0,.5,0)
{
 const {position,normal}=dome.attributes
 for(let i=0;i<position.count;i++){
   const top=position.getY(i)>.5
   normal.setXYZ(i,...new T.Vector3(top?0:position.getX(i),top?1:.35,top?0:position.getZ(i)).normalize())
 }
 dome.userData.tiny=true
}
const Y=new T.Vector3(0,1,0)
export const vec=(x,y,z)=>new T.Vector3(x,y,z)

export function roundedRect(path,x,y,w,h,r){
 path.moveTo(x+r,y)
 path.lineTo(x+w-r,y);path.absarc(x+w-r,y+r,r,-Math.PI/2,0)
 path.lineTo(x+w,y+h-r);path.absarc(x+w-r,y+h-r,r,0,Math.PI/2)
 path.lineTo(x+r,y+h);path.absarc(x+r,y+h-r,r,Math.PI/2,Math.PI)
 path.lineTo(x,y+r);path.absarc(x+r,y+r,r,Math.PI,Math.PI*1.5)
 return path
}

// A sheet metal plate pierced by rounded openings, lying in the XY plane.
export function sheet(outline,holes,thickness,segments=6){
 outline.holes.push(...holes)
 return new T.ExtrudeGeometry(outline,{depth:thickness,bevelEnabled:false,curveSegments:segments})
}

// Collects a riveted structure. cabinBatch.js later joins several of them.
export function builder(){
 const repeated=new Map(),solid=new Map()
 let base=new T.Matrix4()
 function repeat(shape,material,matrix){
   const key=material.uuid+shape.uuid
   if(!repeated.has(key))repeated.set(key,{shape,material,matrices:[]})
   repeated.get(key).matrices.push(matrix.premultiply(base))
 }
 // Lay a unit shape's Y axis along a line, with X across and Z on the normal.
 function along(a,b,normal,sx,sz){
   const y=b.clone().sub(a),length=y.length()
   y.divideScalar(length)
   const z=normal.clone().addScaledVector(y,-normal.dot(y)).normalize()
   const x=y.clone().cross(z)
   return new T.Matrix4().makeBasis(x,y,z).scale(vec(sx,length,sz))
     .setPosition(a.clone().add(b).multiplyScalar(.5))
 }
 const build={
   within(matrix,fn){
     const outer=base
     base=outer.clone().multiply(matrix)
     fn(build)
     base=outer
   },
   box(material,x,y,z,w,h,d){
     repeat(cube,material,new T.Matrix4().makeScale(w,h,d).setPosition(x,y,z))
   },
   bar(material,a,b,width,thickness,normal,shape=cube){
     repeat(shape,material,along(a,b,normal,width,thickness))
   },
   rod(material,a,b,r){
     const line=b.clone().sub(a)
     const side=Math.abs(line.y)>.9*line.length()?vec(1,0,0):Y
     repeat(r<.003?wire:rod,material,along(a,b,side,r,r))
   },
   rivet(point,normal,material,r=.0042){
     const turn=new T.Quaternion().setFromUnitVectors(Y,normal)
     repeat(dome,material,new T.Matrix4().compose(point,turn,vec(r,r*.7,r)))
   },
   add(material,geometry,matrix){
     if(matrix)geometry.applyMatrix4(matrix)
     geometry.applyMatrix4(base)
     if(!solid.has(material))solid.set(material,[])
     solid.get(material).push(geometry)
   },
   // Bicycle chain, with alternate links turned a little narrower.
   chain(material,a,b,normal,pitch=.017){
     const count=Math.round(a.distanceTo(b)/pitch),step=b.clone().sub(a).divideScalar(count)
     for(let i=0;i<count;i++){
       const from=a.clone().addScaledVector(step,i-.12),to=a.clone().addScaledVector(step,i+1.12)
       build.bar(material,from,to,i%2?.0055:.0085,i%2?.0075:.0045,normal)
     }
   },
   // A bent pipe or hose through a list of points.
   pipe(material,points,r,segments=points.length*7){
     build.add(material,new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,9))
   },
   // Angle section corners joined by thin diagonal strips, as in the ship's
   // own ring girders. `normal` points out of the back towards the room.
   girder(material,a,b,normal,{width=.1,depth=.08,pitch=.1,tri=false,cross=false,chord=.017,strip=.0095,rivets=material}={}){
     const axis=b.clone().sub(a),length=axis.length()
     axis.divideScalar(length)
     const n=normal.clone().addScaledVector(axis,-normal.dot(axis)).normalize()
     const s=axis.clone().cross(n)
     const at=([u,v],t)=>a.clone().addScaledVector(axis,t*length).addScaledVector(s,u).addScaledVector(n,v)
     const w=width/2
     const corners=tri?[[-w,0],[w,0],[0,depth]]:[[-w,0],[w,0],[w,depth],[-w,depth]]
     corners.forEach(([u,v],i)=>{
       if(tri&&i===2)return build.bar(material,at([u,v],0),at([u,v],1),chord*.8,chord*.8,n,sleeve)
       const inner=-Math.sign(u)*chord/2,deep=(v?-1:1)*chord/2
       build.bar(material,at([u+inner,v],0),at([u+inner,v],1),chord,.0025,n,sleeve)
       build.bar(material,at([u,v+deep],0),at([u,v+deep],1),chord,.0025,s,sleeve)
     })
     const count=Math.max(1,Math.round(length/pitch))
     corners.forEach((p,i)=>{
       const q=corners[(i+1)%corners.length]
       const face=s.clone().multiplyScalar(q[1]-p[1]).addScaledVector(n,p[0]-q[0]).normalize()
       if(face.dot(s)*(p[0]+q[0])+face.dot(n)*(p[1]+q[1]-depth*(tri?2/3:1))<0)face.negate()
       const inset=.13
       const mix=(t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]
       const near=mix(inset),far=mix(1-inset)
       const showy=!tri&&i===2||tri&&i>0
       for(let k=0;k<count;k++)for(const side of cross&&showy?[0,1]:[0]){
         const [from,to]=side?[far,near]:[near,far],lift=face.clone().multiplyScalar(side*.0018)
         const start=at(from,k/count).add(lift),middle=at(to,(k+.5)/count).add(lift),end=at(from,(k+1)/count).add(lift)
         build.bar(material,start,middle,strip,.0016,face,sleeve)
         build.bar(material,middle,end,strip,.0016,face,sleeve)
         if(showy)for(const point of [start,middle])build.rivet(point.addScaledVector(face,.0012),face,rivets,.0036)
       }
     })
   },
   finish(parent){
     for(const {shape,material,matrices} of repeated.values()){
       const mesh=new T.InstancedMesh(shape,material,matrices.length)
       matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
       mesh.computeBoundingSphere()
       parent.add(mesh)
     }
     for(const [material,parts] of solid)for(const part of parts)parent.add(new T.Mesh(part,material))
     return parent
   }
 }
 return build
}
