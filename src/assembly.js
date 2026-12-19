import * as T from 'three'

const vec = (...v) => new T.Vector3(...v)
const unit = new T.BoxGeometry().toNonIndexed()
const pole = new T.CylinderGeometry(1,1,1,7).toNonIndexed()
const up = vec(0,1,0)
const material = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})

// Bake rigid parts together with per-face colors, one draw per village or assembly.
export class Assembly {
  lights = []
  trees = []
  treeFrom(start,x,y,z,height,bend){
    this.trees.push({start,end:this.p.length,x,y,z,height,bend})
  }
  clear(){this.trees.length=this.lights.length=this.p.length=this.c.length=0}
  p = []
  c = []
  tint = new T.Color()
  part(geometry, color, center, scale, rot) {
    this.tint.set(color)
    const m = new T.Matrix4().compose(vec(...center),rot,vec(...scale))
    const p = vec()
    const a = geometry.attributes.position
    for(let i=0;i<a.count;i++){
      p.fromBufferAttribute(a,i).applyMatrix4(m)
      p.toArray(this.p,this.p.length)
      this.tint.toArray(this.c,this.c.length)
    }
  }
  box(color,x,y,z,w,h,d,angle=0){
    this.part(unit,color,[x,y,z],[w,h,d],new T.Quaternion().setFromAxisAngle(up,angle))
  }
  rod(color,r,start,end){
    const a = vec(...start), b = vec(...end), dir = b.clone().sub(a)
    this.part(pole,color,a.lerp(b,.5).toArray(),[r,dir.length(),r],new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
  }
  face(color,...vertices) {
    this.tint.set(color)
    for(let i=2;i<vertices.length;i++) {
      this.p.push(...vertices[0],...vertices[i-1],...vertices[i])
      for(let j=0;j<3;j++) this.tint.toArray(this.c,this.c.length)
    }
  }
  mesh(){
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    if(this.trees.length){
      // Preserve batching. Rigid vertices have zero deflection.
      const sway=new Float32Array(this.p.length)
      for(const {start,end,x,y,z,height,bend} of this.trees){
        for(let i=start;i<end;i+=3){
          sway[i]=x
          sway[i+1]=z
          sway[i+2]=bend*Math.max(0,(this.p[i+1]-y)/height)**2
        }
      }
      g.setAttribute('treeSway',new T.BufferAttribute(sway,3))
    }
    g.computeVertexNormals()
    const mesh=new T.Mesh(g,material)
    if(this.lights.length)mesh.userData.lights=this.lights.slice()
    return mesh
  }
}
