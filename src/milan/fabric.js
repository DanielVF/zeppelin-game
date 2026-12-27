// Ordinary fabric shared by the trials and the streamed district tiles.
import * as T from 'three'
import {Mesher} from './mesher.js'
import {styles} from './material.js'
import {kit} from './landmarks.js'

const {hypot,PI,sin,cos,round,abs,floor}=Math
const walls={
  house:['#e0bd86','#d9a877','#e9d3a6','#cfa27c','#e3c79c','#d2b48c','#c99b78','#ddc9a6'],
  shops:['#dcc296','#e4d0a8','#d4b88d'],works:['#d8c5a0','#cfb58c','#c6a98a','#ddceae'],
  palace:['#dcb877','#e3cda0','#d5b98b'],portico:['#dcc6a0','#e2cca4','#d8bf98'],civic:['#d7c4a4','#e0cfae']
}
const tiles=['#8f5a45','#835140','#9a6650','#7a4d3f','#94614d','#8a5a4a']
const slate=['#685a51','#725a4d','#78614f']
export const paint={street:'#938a7b',kerb:'#aaa193',gravel:'#b8a681',yard:'#7d7263',ballast:'#776b5e',lawn:'#58793a',edge:'#b5ad9b',
  bank:'#9d917d',water:'#4a6a62',pale:'#cbc2b1',square:'#b3a793'}
const bays={house:3.3,palace:4.5,portico:4.8,works:3.5,shops:3.6,civic:4.6}

// Surfaces sit a few centimetres apart in this order, above the graded plane.
const order=['street','gravel','yard','kerb','ballast','square','pale','edge','lawn','bank','water']
export const layerOf=k=>.10+.035*order.indexOf(k)

function rings(flat,step){
  return flat.map(r=>{
    const p=[]
    for(let i=0;i<r.length;i+=step)p.push(new T.Vector2(r[i]/10,r[i+1]/10))
    return p
  })
}
export function triangulate(flat,step){
  const [outer,...holes]=rings(flat,step)
  const reverse=T.ShapeUtils.isClockWise(outer)
  return {points:[outer,...holes].flat(),faces:T.ShapeUtils.triangulateShape(outer,holes).flat(),reverse}
}


// Author a bespoke model at its own origin, then move it to the map.
export function placer({local,y,to:standard}){
  return (e,n,draw,{angle=0,to=standard,up=0,style=0,plan=1,tall=1}={})=>{
    const m=new Mesher()
    draw(kit(m))
    m.pad()
    const [x,z]=local(e,n),h=y(e,n)+.15+up,c=cos(angle),s=sin(angle)
    to.pad()
    for(let i=0;i<m.p.length;i+=3){
      const [u,v,w]=[m.p[i]*plan,m.p[i+1]*tall,m.p[i+2]*plan]
      to.p.push(x+u*c+w*s,h+v,z+w*c-u*s)
    }
    for(const c of m.c)to.c.push(c)
    for(let i=0;i<m.w.length;i++)to.w.push(i%4===3?m.w[i]||style:m.w[i])
  }
}

export function surface({k,r,canal},{ground,ox,on,y,water}){
  const {points,faces}=triangulate(r,2),lift=layerOf(k)
  // Clear of the terrain mesh, whose 50 m triangles stray from the canal level.
  const level=canal&&water(points)
  ground.triangles(paint[k],points.map((p,i)=>[p.x-ox,canal?level[i]+.35:y(p.x,p.y)+lift,on-p.y]),faces,styles[k])
}

const inGalleria=(e,n)=>n>-53377&&(abs(e+2173.5)<8.5||abs(n+53284)<8.5&&abs(e+2173.5)<52||hypot(e+2173.5,n+53284)<20)
const named={'t1-ragione':'#b98463','t1-giureconsulti':'#ddccb0','t2-villa':'#e2d5bb'}
// Walls and roofs go to m. Eaves and household stacks are near detail.
export function building(q,index,m,small,{local,ox,on,y,smoke,arcade}){
  const p=q.walls[0].p,e0=p[0]/10,n0=p[1]/10
  const g=y(e0,n0),palette=walls[q.s],color=palette[q.c%palette.length]
  const special=q.col??named[q.id]??color
  for(const {p,t} of q.walls){
    for(let i=0;i<t.length;i++){
      const j=(i+1)%t.length,a=local(p[i*3]/10,p[i*3+1]/10),c=local(p[j*3]/10,p[j*3+1]/10)
      const party=t[i]===2,style=party?8:t[i]===1?7:styles[q.s]
      const low=party?g+q.sill:g-1.4
      // Glass roofs leave the Galleria passages in shade.
      const e=(p[i*3]+p[j*3])/20,n=(p[i*3+1]+p[j*3+1])/20
      const inside=arcade&&inGalleria(e,n)
      m.wall(inside?'#7d705c':party?'#c4a582':special,a,c,low,g+q.e+p[i*3+2]/10,g+q.e+p[j*3+2]/10,style,bays[q.s],g+q.e,g)
      // Projecting eaves carry the roof slope past the wall, along streets and courts.
      if(!party&&!p[i*3+2]&&!p[j*3+2]){
        const l=hypot(c[0]-a[0],c[1]-a[1])
        if(l<2)continue
        const u=(c[1]-a[1])/l*.7,v=-(c[0]-a[0])/l*.7,h=g+q.e
        small.face('#8a6a50',[a[0]+u,h-.3,a[1]+v],[c[0]+u,h-.3,c[1]+v],[c[0],h,c[1]],[a[0],h,a[1]])
      }
    }
  }
  const roof=(q.s==='works'||q.s==='palace'?slate.concat(tiles):tiles),tint=roof[(q.c*7+index*(['portico','palace','civic'].includes(q.s)?0:3))%roof.length]
  let ridge
  for(const r of q.roof){
    const rise=[]
    for(const ring of r)for(let i=2;i<ring.length;i+=3)rise.push(ring[i]/10)
    const {points,faces}=triangulate(r,3)
    m.triangles(q.s==='portico'?'#8d7a6c':tint,points.map((p,i)=>[p.x-ox,g+q.e+rise[i],on-p.y]),faces,styles.tile)
    const top=rise.reduce((a,c,i)=>c>rise[a]?i:a,0)
    if(!ridge||rise[top]>ridge[2])ridge=[points[top].x,points[top].y,rise[top]]
  }
  // One or two household stacks per roof, close to a ridge.
  if(ridge&&['house','shops','palace'].includes(q.s)){
    const [e,n,h]=ridge,[x,z]=local(e,n)
    small.box('#b98767',x,g+q.e+h+.6,z,1,2.6,1.5)
    small.box('#6d5146',x,g+q.e+h+2,z,1.25,.3,1.75)
    if(index%41===7)smoke.push({east:e,north:n,alt:g+q.e+h+2.2,kind:'chimney'})
  }
}

// Rails keep their mapped centrelines. Gauge is 1.435 m.
// step splits long runs so they follow a surface that is not one plane.
export function rails(kind,line,{ground,ox,on,y},step=Infinity){
  const rail=kind==='track'
  let run=0
  for(let i=1;i<line.length;i++){
    const [a,n]=line[i-1],[e,v]=line[i],whole=hypot(e-a,v-n)
    if(!whole)continue
    const dx=(e-a)/whole,dn=(v-n)/whole,parts=Math.max(1,Math.ceil(whole/step)),l=whole/parts
    for(let part=0;part<parts;part++){
      const A=a+dx*l*part,N=n+dn*l*part,E=A+dx*l,V=N+dn*l
      // The sleeper pattern repeats, so whole periods can be dropped.
      const from=run/.75%1,to=from+l/.75
      const strip=(o,w,lift,color,style)=>{
        const at=(e,n,d)=>{const E=e-dn*d,N=n+dx*d;return [E-ox,y(E,N)+lift,on-N]}
        ground.quad(color,at(A,N,o-w),at(E,V,o-w),at(E,V,o+w),at(A,N,o+w),[[from,0,0,style],[to,0,0,style],[to,0,0,style],[from,0,0,style]])
      }
      if(rail)strip(0,1.3,.52,'#5f5145',styles.sleepers)
      for(const o of [-.72,.72])strip(o,rail?.075:.06,rail?.66:.54,rail?'#a5a49e':'#5f5a54',0)
      run+=l
    }
  }
}

// Shared crown shapes and one draw per tree class. The near and far
// meshes share their instances.
const greens=['#4c6f35','#5b7f3c','#44652f','#6a8a42','#557338','#3f5f34'].map(c=>new T.Color(c))
const darks=['#2f4a33','#38553a'].map(c=>new T.Color(c))
export function planting(list,{shapes,material},{local,y,group,near}){
  const matrix=new T.Matrix4(),size=new T.Vector3(),classes=[[],[],[]]
  for(const t of list)classes[t[5]].push(t)
  classes.forEach((trees,kind)=>{
    if(!trees.length)return
    const mesh=new T.InstancedMesh(shapes[kind][0],material,trees.length)
    trees.forEach(([e,n,r,h,lift],i)=>{
      const [x,z]=local(e,n),a=(e*7+n*3)%6.28
      matrix.makeRotationY(a).scale(size.set(r,h,r)).setPosition(x,y(e,n)+lift+.15,z)
      mesh.setMatrixAt(i,matrix)
      const v=abs(round(e*13+n*7))%greens.length
      mesh.setColorAt(i,kind===1?darks[v%2]:greens[v])
    })
    mesh.computeBoundingSphere()
    mesh.userData.far=false
    ;(kind===2?near:group).add(mesh)
    if(kind===2)return
    const far=new T.InstancedMesh(shapes[kind][1],material,0)
    far.count=trees.length
    far.instanceMatrix=mesh.instanceMatrix
    far.instanceColor=mesh.instanceColor
    far.boundingSphere=mesh.boundingSphere
    far.userData.far=true
    far.userData.shapes=shapes[kind]
    group.add(far)
  })
}

export function measure(group){
  let triangles=0,bytes=0
  group.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry,count=(g.index?.count??g.attributes.position.count)/3
    if(o.userData.far)return
    triangles+=count*(o.count??1)
    // Crown shapes are shared by the whole city.
    if(!o.isInstancedMesh)for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
    bytes+=(o.instanceMatrix?.array.byteLength??0)+(o.instanceColor?.array.byteLength??0)
  })
  return {triangles:round(triangles),bytes}
}

// Unit crowns: radius 1, height 1. The far version keeps the same outline.
export function crowns(){
  // Garden palms and yuccas, as tufts of arching leaves.
  const fronds=()=>{
    const p=[]
    for(let i=0;i<11;i++){
      const a=i*2*PI/11,c=cos(a),s=sin(a),h=i%2?.95:.7
      const at=(r,y,w)=>[c*r-s*w,y,s*r+c*w]
      p.push(...at(0,.05,-.08),...at(.6,h,-.13),...at(.6,h,.13),...at(.6,h,.13),...at(.6,h,-.13),...at(1.1,h*.62,0))
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(p.map(()=>1),3))
    g.setAttribute('leaf',new T.Float32BufferAttribute(Array(p.length/3).fill(.4),1))
    g.computeVertexNormals()
    return g
  }
  const make=(lobes,detail,trunk)=>{
    const p=[],c=[],leaf=[]
    for(const [x,y,z,r,h] of lobes){
      const g=detail<0?new T.OctahedronGeometry(1):new T.IcosahedronGeometry(1,detail),a=g.attributes.position
      for(let i=0;i<a.count;i++){
        const u=a.getX(i),v=a.getY(i),w=a.getZ(i),n=1+.10*sin(u*9+w*7+v*5)
        p.push(x+u*r*n,y+v*h,z+w*r*n)
        c.push(1,1,1)
        leaf.push(1)
      }
    }
    if(trunk){
      const g=new T.CylinderGeometry(.045,.075,.5,5,1,true).toNonIndexed(),a=g.attributes.position
      for(let i=0;i<a.count;i++){
        p.push(a.getX(i),a.getY(i)+.25,a.getZ(i))
        c.push(.55,.42,.42)
        leaf.push(0)
      }
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(c,3))
    g.setAttribute('leaf',new T.Float32BufferAttribute(leaf,1))
    g.computeVertexNormals()
    return g
  }
  const broad=[[-.3,.60,.16,.68,.24],[.36,.62,-.18,.64,.25],[.02,.76,.10,.60,.24]]
  const conifer=[[0,.34,0,.92,.24],[0,.58,0,.66,.24],[0,.80,0,.36,.20]]
  // Keep the trunk and all three lobes into the middle distance, dropping
  // the subdivisions once each lobe spans only a handful of pixels.
  // At several kilometres a crown spans only a few pixels. Keep the
  // canopy height and widen the diamond to compensate for its tapered sides.
  return [[make(broad,1,true),make(broad,0,true),make([[0,.67,0,.96,.33]],0,false),make([[0,.67,0,1.14,.33]],-1,false)],
    [make(conifer,1,true),make(conifer,0,true),make([[0,.55,0,.72,.45]],0,false),make([[0,.55,0,.85,.45]],-1,false)],[fronds()]]
}
