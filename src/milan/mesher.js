import * as T from 'three'
import {Assembly} from '../assembly.js'

// Assembly plus the per-vertex facade data used by the city material.
export class Mesher extends Assembly {
  w=[]
  pad(){while(this.w.length<this.p.length/3*4)this.w.push(0)}
  quad(color,a,b,c,d,walls){
    this.pad()
    this.face(color,a,b,c,d)
    for(const i of [0,1,2,0,2,3])this.w.push(...walls[i])
  }
  // Vertical wall between two ground points, tops may follow a gable.
  wall(color,[x,z],[u,v],low,topA,topB,style,bay,eave=topA,floor=0){
    const length=Math.hypot(u-x,v-z)
    const bays=length<1.8?0:Math.max(1,Math.round(length/bay))
    if(!bays)style=8
    this.quad(color,[x,low,z],[u,low,v],[u,topB,v],[x,topA,z],
      [[0,low-floor],[bays,low-floor],[bays,topB-floor],[0,topA-floor]].map(([a,b])=>[a,b,eave-floor,style]))
  }
  triangles(color,points,indices,style){
    this.pad()
    this.tint.set(color)
    const c=this.tint.toArray()
    for(const i of indices){
      this.p.push(...points[i])
      this.c.push(...c)
      this.w.push(0,0,0,style)
    }
  }
  clear(){super.clear();this.w.length=0}
  build(material){
    this.pad()
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
    // Colours fit in normalized bytes. Keep the facade coordinates at full precision.
    const c=new Uint8Array(this.c.length)
    for(let i=0;i<c.length;i++)c[i]=Math.round(Math.min(1,this.c[i])*255)
    g.setAttribute('color',new T.BufferAttribute(c,3,true))
    g.setAttribute('wall',new T.Float32BufferAttribute(this.w,4))
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const mesh=new T.Mesh(g,material)
    mesh.matrixAutoUpdate=false
    this.clear()
    return mesh
  }
}
