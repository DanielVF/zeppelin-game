import * as T from 'three'
import {shipShaded} from './shipShade.js'

const vec = (...v) => new T.Vector3(...v)
const unit = new T.BoxGeometry().toNonIndexed()
const pole = new T.CylinderGeometry(1,1,1,7).toNonIndexed()
const up = vec(0,1,0)
const material = shipShaded(new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true}))

// Bake rigid parts together with per-face colors, one draw per village or assembly.
export class Assembly {
  // Parts of the airship also carry a surface: roughness and metalness by
  // colour, from a map. See shipSkin.js.
  constructor(surfaces){
    if(surfaces){
      this.surfaces=surfaces
      this.s=[]
    }
  }
  polish(color,count){
    const surface=this.surfaces.get(color.isColor?'glass':color)??this.surfaces.get('other')
    for(let i=0;i<count;i++)this.s.push(...surface)
  }
  lights = []
  uplights = []
  uplight(start,base,strength=1){
    this.uplights.push({start,end:this.p.length,base,strength})
  }
  houseLights(start,x,base,z,ornate=false){
    // Stable selection without advancing the town layout's random sequence.
    const h=Math.sin(x*17.31+z*53.79+base)*43758
    if(ornate||h-Math.floor(h)<.14)this.uplight(start,base,ornate ? .52 : .32)
  }
  trees = []
  treeFrom(start,x,y,z,height,bend){
    this.trees.push({start,end:this.p.length,x,y,z,height,bend})
  }
  clear(){this.uplights.length=this.trees.length=this.lights.length=this.p.length=this.c.length=0;if(this.s)this.s.length=0}
  p = []
  c = []
  tint = new T.Color()
  part(geometry, color, center, scale, rot) {
    this.tint.set(color)
    const m = new T.Matrix4().compose(vec(...center),rot,vec(...scale))
    const p = vec()
    const a = geometry.attributes.position
    if(this.s)this.polish(color,a.count)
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
    if(this.s)this.polish(color,3*(vertices.length-2))
    for(let i=2;i<vertices.length;i++) {
      this.p.push(...vertices[0],...vertices[i-1],...vertices[i])
      for(let j=0;j<3;j++) this.tint.toArray(this.c,this.c.length)
    }
  }
  mesh(){
    const g = new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
    if(this.s)g.setAttribute('surface',new T.Float32BufferAttribute(this.s,2))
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
    if(this.uplights.length){
      // Decimetres above the entrance and relative intensity in percent.
      const light=new Int16Array(this.p.length/3*2)
      const normals=g.attributes.normal
      for(const {start,end,base,strength} of this.uplights){
        for(let i=start;i<end;i+=3){
          const v=i/3
          if(Math.abs(normals.getY(v))>.1)continue
          light[v*2]=Math.round((this.p[i+1]-base)*10)
          light[v*2+1]=Math.round(strength*100)
        }
      }
      for(const {start,end} of this.trees)light.fill(0,start/3*2,end/3*2)
      g.setAttribute('uplight',new T.BufferAttribute(light,2))
    }
    const mesh=new T.Mesh(g,material)
    if(this.lights.length)mesh.userData.lights=this.lights.slice()
    return mesh
  }
}
