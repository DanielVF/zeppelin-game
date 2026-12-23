import * as T from 'three'
import {Assembly} from '../assembly.js'

// Packed vertices. Positions are Int16 steps on a lattice of powers of two,
// so neighbouring tiles place a shared corner identically. The material
// divides the facade data by the same scale.
export const wallScale=[32,100,100,1]
const limit=32767
export function lattice(low,high,finest){
  let step=finest
  for(;;step*=2){
    const middle=Math.round((low+high)/2/step)*step
    if((high-middle)/step<=limit-1&&(middle-low)/step<=limit-1)return {step,middle}
  }
}
export function pack(p,c,w){
  const count=p.length/3,axes=[0,1,2].map(k=>{
    let low=Infinity,high=-Infinity
    for(let i=k;i<p.length;i+=3){
      if(p[i]<low)low=p[i]
      if(p[i]>high)high=p[i]
    }
    return lattice(low,high,k===1?1/512:1/256)
  })
  // Fourth components keep the attributes aligned to four bytes.
  const position=new Int16Array(count*4),color=new Uint8Array(count*4),wall=new Int16Array(count*4)
  let reach=0
  const middle=axes.map(a=>a.middle)
  for(let i=0;i<count;i++){
    let d=0
    for(let k=0;k<3;k++){
      const v=p[i*3+k]-middle[k]
      position[i*4+k]=Math.round(v/axes[k].step)
      d+=v*v
      color[i*4+k]=Math.round(Math.min(1,c[i*3+k])*255)
    }
    color[i*4+3]=255
    reach=Math.max(reach,d)
    for(let k=0;k<4;k++)wall[i*4+k]=Math.max(-limit,Math.min(limit,Math.round((w[i*4+k]??0)*wallScale[k])))
  }
  return {position,color,wall,middle,step:axes.map(a=>a.step),radius:Math.sqrt(reach)}
}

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
    const {position,color,wall,middle,step,radius}=pack(this.p,this.c,this.w)
    // Flat shading derives normals from the surface, so none are stored.
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(position,4))
    g.setAttribute('color',new T.BufferAttribute(color,4,true))
    g.setAttribute('wall',new T.BufferAttribute(wall,4))
    // The renderer scales this sphere by the largest matrix axis.
    g.boundingSphere=new T.Sphere(new T.Vector3(),radius/Math.max(...step)+1)
    const mesh=new T.Mesh(g,material)
    mesh.position.fromArray(middle)
    mesh.scale.fromArray(step)
    mesh.updateMatrix()
    mesh.matrixAutoUpdate=false
    this.clear()
    return mesh
  }
}
