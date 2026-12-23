import * as T from 'three'
import source from '../../data/milan/trials.json'
import derived from '../../data/milan/trial-geometry.json'
import {terrainHeight} from '../terrain.js'
import {Mesher} from './mesher.js'
import {cityMaterial,treeMaterial,styles} from './material.js'
import {kit,duomo,galleria,monument,lamps,giureconsulti,casello,church,stack,shed,tram} from './landmarks.js'

export const features=new Map(source.features.map(f=>[f.id,f]))
const {atan2,hypot,PI,sin,cos,round,max}=Math
const walls={
  house:['#e0bd86','#d9a877','#e9d3a6','#cfa27c','#e3c79c','#d2b48c','#c99b78','#ddc9a6'],
  shops:['#dcc296','#e4d0a8','#d4b88d'],works:['#d8c5a0','#cfb58c','#c6a98a','#ddceae'],
  palace:['#dcb877','#e3cda0','#d5b98b'],portico:['#dcc6a0','#e2cca4','#d8bf98'],civic:['#d7c4a4','#e0cfae']
}
const tiles=['#8f5a45','#835140','#9a6650','#7a4d3f','#94614d','#8a5a4a']
const slate=['#685a51','#725a4d','#78614f']
const paint={street:'#938a7b',kerb:'#aaa193',gravel:'#b8a681',yard:'#7d7263',ballast:'#776b5e',lawn:'#58793a',edge:'#b5ad9b',
  bank:'#9d917d',water:'#4a6a62',pale:'#cbc2b1',square:'#b3a793'}
const bays={house:3.3,palace:4.5,portico:4.8,works:3.5,shops:3.6,civic:4.6}

// Surfaces sit a few centimetres apart in this order, above the graded plane.
const order=['street','gravel','yard','kerb','ballast','square','pale','edge','lawn','bank','water']
const layerOf=k=>.10+.035*order.indexOf(k)

function rings(flat,step){
  return flat.map(r=>{
    const p=[]
    for(let i=0;i<r.length;i+=step)p.push(new T.Vector2(r[i]/10,r[i+1]/10))
    return p
  })
}
function triangulate(flat,step){
  const [outer,...holes]=rings(flat,step)
  const reverse=T.ShapeUtils.isClockWise(outer)
  return {points:[outer,...holes].flat(),faces:T.ShapeUtils.triangulateShape(outer,holes).flat(),reverse}
}

function buildTrial(name,material,leaves){
  const data=derived[name],list=source.features.filter(f=>f.properties.trial===name)
  const extent=list.find(f=>f.properties.kind==='extent').geometry.coordinates[0]
  const ox=round(extent.reduce((a,p)=>a+p[0],0)/extent.length),on=round(extent.reduce((a,p)=>a+p[1],0)/extent.length)
  const group=new T.Group(),near=new T.Group(),smoke=[]
  group.name='Milan '+name
  group.add(near)
  const y=(e,n)=>terrainHeight(e,n)
  const b=new Mesher(),small=new Mesher(),ground=new Mesher()
  const local=(e,n)=>[e-ox,-(n-on)]
  const finish=(mesher,parent)=>{if(mesher.p.length)parent.add(mesher.build(material))}
  // Author a bespoke model at its own origin, then move it to the map.
  const place=(e,n,draw,{angle=0,to=b,up=0,style=0,plan=1,tall=1}={})=>{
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

  for(const {k,r} of data.surfaces){
    const {points,faces}=triangulate(r,2),lift=layerOf(k)
    ground.triangles(paint[k],points.map(p=>[p.x-ox,y(p.x,p.y)+lift,on-p.y]),faces,styles[k])
  }

  // Cull in 260 m cells. Every building has one owner cell.
  const cells=new Map()
  data.buildings.forEach((q,index)=>{
    const p=q.walls[0].p,e0=p[0]/10,n0=p[1]/10
    const key=Math.floor(e0/260)+','+Math.floor(n0/260)
    if(!cells.has(key))cells.set(key,new Mesher())
    const m=cells.get(key),g=y(e0,n0),palette=walls[q.s],color=palette[q.c%palette.length]
    const special=q.id==='t1-ragione'?'#b98463':q.id==='t1-giureconsulti'?'#ddccb0':q.id==='t2-villa'?'#e2d5bb':color
    for(const {p,t} of q.walls){
      for(let i=0;i<t.length;i++){
        const j=(i+1)%t.length,a=local(p[i*3]/10,p[i*3+1]/10),c=local(p[j*3]/10,p[j*3+1]/10)
        const party=t[i]===2,style=party?8:t[i]===1?7:styles[q.s]
        const low=party?g+q.sill:g-1.4
        // Glass roofs leave the Galleria passages in shade.
        const e=(p[i*3]+p[j*3])/20,n=(p[i*3+1]+p[j*3+1])/20
        const inside=name==='duomo'&&n>-53377&&(Math.abs(e+2173.5)<8.5||Math.abs(n+53284)<8.5&&Math.abs(e+2173.5)<52||hypot(e+2173.5,n+53284)<20)
        m.wall(inside?'#7d705c':party?'#c4a582':special,a,c,low,g+q.e+p[i*3+2]/10,g+q.e+p[j*3+2]/10,style,bays[q.s],g+q.e,g)
        // Projecting eaves catch the light along streets and courts.
        if(!party&&!p[i*3+2]&&!p[j*3+2]){
          const l=hypot(c[0]-a[0],c[1]-a[1])
          if(l<2)continue
          const u=(c[1]-a[1])/l*.7,v=-(c[0]-a[0])/l*.7,h=g+q.e
          for(const s of [1])small.face('#8a6a50',[a[0]+u*s,h,a[1]+v*s],[c[0]+u*s,h,c[1]+v*s],[c[0],h+.3,c[1]],[a[0],h+.3,a[1]])
        }
      }
    }
    const roof=(q.s==='works'||q.s==='palace'?slate.concat(tiles):tiles),tint=roof[(q.c*7+index*(q.s==='portico'?0:3))%roof.length]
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
  })
  for(const m of cells.values())finish(m,group)

  // Rails keep their mapped centrelines. Gauge is 1.435 m.
  for(const f of list)if(['track','tram'].includes(f.properties.kind)){
    const line=f.geometry.coordinates,rail=f.properties.kind==='track'
    let run=0
    for(let i=1;i<line.length;i++){
      const [a,n]=line[i-1],[e,v]=line[i],l=hypot(e-a,v-n),dx=(e-a)/l,dn=(v-n)/l
      const strip=(o,w,lift,color,style)=>{
        const at=(e,n,d)=>{const E=e-dn*d,N=n+dx*d;return [E-ox,y(E,N)+lift,on-N]}
        ground.quad(color,at(a,n,o-w),at(e,v,o-w),at(e,v,o+w),at(a,n,o+w),[[run/.75,0,0,style],[(run+l)/.75,0,0,style],[(run+l)/.75,0,0,style],[run/.75,0,0,style]])
      }
      if(rail)strip(0,1.3,.52,'#5f5145',styles.sleepers)
      for(const o of [-.72,.72])strip(o,rail?.075:.06,rail?.66:.54,rail?'#a5a49e':'#5f5a54',0)
      run+=l
    }
  }

  const site=id=>features.get(id)
  if(name==='duomo'){
    place(-2124,-53445.5,duomo,{style:styles.tracery})
    place(-2173.5,-53376,k=>galleria(k,{north:-53376+53146,cross:-53376+53284,half:18.5,arm:51,width:13.6}))
    place(-2233.5,-53445.5,monument,{plan:.72,tall:.85})
    // Octagonal railing and the lamp standards of M01.
    place(-2233.5,-53445.5,({b,slab})=>{
      const p=Array.from({length:9},(_,i)=>[12.3*cos(PI/8+i*PI/4),12.3*sin(PI/8+i*PI/4)])
      for(let i=0;i<8;i++){
        const [x,z]=p[i],[u,v]=p[i+1],l=hypot(u-x,v-z)
        slab('#cfc3ae',(x+u)/2,0,(z+v)/2,l,.45,.5,-atan2(v-z,u-x))
        for(const h of [.95,1.6])b.rod('#2d3636',.05,[x,h,z],[u,h,v])
        for(let j=0;j<l;j+=1)b.rod('#2d3636',.03,[x+(u-x)*j/l,.4,z+(v-z)*j/l],[x+(u-x)*j/l,1.75,z+(v-z)*j/l])
      }
    },{to:small})
    const posts=[[-2256,-53404],[-2272,-53486],[-2190,-53393],[-2195,-53486],[-2272,-53445],[-2184,-53424],[-2193,-53459],[-2150,-53402],[-2150,-53489],
      [-2110,-53398],[-2070,-53390],[-2030,-53391],[-2100,-53495],[-2060,-53500],[-2010,-53500],[-2310,-53388],[-2322,-53396],[-2345,-53377],[-2236,-53394],[-2236,-53496]]
    place(ox,on,k=>lamps(k,posts.map(([e,n])=>[e-ox,0,on-n])),{to:small})
    place(ox,on,k=>{
      for(const [e,n,a,c] of [[-2205,-53390.5,0,'#a63a28'],[-2262,-53391.5,.05,'#c98a2f'],[-2100,-53497.5,0,'#c98a2f']])
        tram(k,e-ox,y(e,n)-y(ox,on)+.35,on-n,a,c)
    })
    // Flower ornament in the south-west bed, prominent in the M01 foreground.
    place(-2256,-53463,({b})=>{
      for(let i=0;i<5;i++){
        const a=-.6+i*.62,c=cos(a),s=sin(a),r=6.4
        b.face(i%2?'#8d3b2d':'#b98a3e',[0,.5,0],[c*r*.6-s*1.4,.52,s*r*.6+c*1.4],[c*r,.5,s*r],[c*r*.6+s*1.4,.52,s*r*.6-c*1.4])
      }
    },{to:small})
    const street=[[-2368.5,-53334.5],[-2303,-53371.5]].map(([e,n])=>[e+2368.5,-53334.5-n])
    place(-2368.5,-53334.5,k=>giureconsulti(k,...street))
  }
  if(name==='venezia'){
    for(const id of ['t2-casello-w','t2-casello-e']){
      const p=site(id).geometry.coordinates[0]
      const e=(p[0][0]+p[2][0])/2,n=(p[0][1]+p[2][1])/2
      place(e,n,k=>casello(k,atan2(p[1][1]-p[0][1],p[1][0]-p[0][0])))
    }
    const f=site('t2-bastione'),line=f.geometry.coordinates,w=f.properties.width/2
    const crest=f.properties.crest,wall='#a58a6d'
    let last
    line.forEach(([e,n],i)=>{
      const [a,c]=line[Math.max(0,i-1)],[u,v]=line[Math.min(line.length-1,i+1)],l=hypot(u-a,v-c)
      const nx=-(v-c)/l,nn=(u-a)/l,h=crest[Math.min(i,crest.length-1)]
      const at=(d,lift)=>{const E=e+nx*d,N=n+nn*d;return [E-ox,y(E,N)+lift,on-N]}
      const row={out:at(w,-.3),top:at(w-1,h+.02),lip:at(w-1,h+1),inner:at(w-1.6,h+1),deck:at(w-1.6,h+.06),back:at(-w+7,h+.06),foot:at(-w,.05)}
      if(last){
        // Brick face to the ring road, planted slope toward the gardens.
        b.face(wall,last.out,row.out,row.lip,last.lip)
        b.face('#cbbd9f',last.lip,row.lip,row.inner,last.inner)
        b.face(wall,last.inner,row.inner,row.deck,last.deck)
        ground.quad(paint.gravel,last.deck,row.deck,row.back,last.back,Array(4).fill([0,0,0,styles.gravel]))
        ground.quad(paint.lawn,last.back,row.back,row.foot,last.foot,Array(4).fill([0,0,0,styles.lawn]))
      }else b.face(wall,row.out,row.lip,row.back,row.foot)
      last=row
    })
    b.face(wall,last.out,last.lip,last.back,last.foot)
    // A solid wall encloses the Villa garden. The public garden has an open rail.
    const fence=(ring,close,h,t,color,to,skip=()=>false)=>{
      for(let i=1;i<ring.length;i++){
        const [a,n]=ring[i-1],[e,v]=ring[i]
        if(skip(a,n,e,v))continue
        const [x,z]=local((a+e)/2,(n+v)/2),l=hypot(e-a,v-n)
        to.box(color,x,y((a+e)/2,(n+v)/2)+h/2,z,l,h,t,atan2(v-n,e-a))
      }
    }
    fence(site('t2-villa-garden').geometry.coordinates[0],true,3,.5,'#cdb48c',b,(a,n,e,v)=>n>-52515&&v>-52515&&a>-1440&&e>-1440)
    const park=site('t2-giardini').geometry.coordinates[0]
    fence(park,true,.6,.45,'#bdb09a',b,(a,n,e,v)=>(n+v)/2>-52300&&(a+e)/2>-1420)
    fence(park,true,2,.1,'#38413d',small,(a,n,e,v)=>(n+v)/2>-52300&&(a+e)/2>-1420)
    const posts=[]
    for(let i=0;i<13;i++)posts.push([-1243+i*18+11,-52640+i*27.5-8])
    posts.push([-1050,-52300],[-1015,-52335],[-985,-52290],[-1025,-52275])
    place(ox,on,k=>lamps(k,posts.map(([e,n])=>[e-ox,0,on-n]),6),{to:small})
    const t=(e,n,c)=>k=>tram(k,e-ox,.3,on-n,.98,c)
    place(ox,on,k=>{t(-1108,-52467,'#c98a2f')(k);t(-1200,-52601,'#a63a28')(k)})
  }
  if(name==='north'){
    for(const f of list)if(f.properties.kind==='stack'){
      const [e,n]=f.geometry.coordinates,{height,radius}=f.properties
      place(e,n,k=>stack(k,height,radius))
      smoke.push({east:e,north:n,alt:y(e,n)+height+.6,kind:'works',strength:height>40?1:.72,seed:round(-e*3-n)})
    }
    smoke.push({east:-1488,north:-51270,alt:y(-1488,-51270)+42,kind:'complex',seed:5126})
    const s=site('t3-shed'),[a,n,e,v]=s.properties.axis
    place(a,n,k=>shed(k,hypot(e-a,v-n),33,s.properties.height,9),{angle:atan2(v-n,e-a)})
    const c=site('t3-gioachino').geometry.coordinates[0]
    const m=c.slice(1).reduce(([x,z],p)=>[x+p[0]/(c.length-1),z+p[1]/(c.length-1)],[0,0])
    place(...m,k=>church(k,-.42))
    // Standing goods stock beside the yard sheds and coaches by the station.
    const [p,q]=[site('t3-main-1'),site('t3-main-4')].map(f=>f.geometry.coordinates)
    const train=(line,start,count,gap,color)=>{
      let run=-start
      for(let i=1;i<line.length;i++){
        const [a,n]=line[i-1],[e,v]=line[i],l=hypot(e-a,v-n)
        for(;run<l&&count;run+=gap){
          if(run<0)continue
          const E=a+(e-a)*run/l,N=n+(v-n)*run/l,r=atan2(v-n,e-a),[x,z]=local(E,N)
          b.box('#2b2d2c',x,y(E,N)+1.3,z,gap-1.4,.5,2.4,r)
          b.box(color[count%color.length],x,y(E,N)+2.75,z,gap-1.8,2.4,2.7,r)
          b.box('#6b645b',x,y(E,N)+4.05,z,gap-1.6,.25,2.8,r)
          count--
        }
        run-=l
      }
    }
    train(p,60,14,8.6,['#6d3f30','#5b4a3c','#7a5236'])
    train(q,150,7,13,['#4c5a3a','#7d3b28'])
  }
  finish(b,group)
  finish(small,near)
  finish(ground,group)

  // Two shared crown shapes and one draw per tree class.
  const matrix=new T.Matrix4(),color=new T.Color(),greens=['#4c6f35','#5b7f3c','#44652f','#6a8a42','#557338','#3f5f34']
  const classes=[[],[],[]]
  for(const t of data.trees)classes[t[5]].push(t)
  classes.forEach((trees,kind)=>{
    if(!trees.length)return
    for(const far of kind===2?[false]:[false,true]){
      const mesh=new T.InstancedMesh(leaves.shapes[kind][far?1:0],leaves.material,trees.length)
      trees.forEach(([e,n,r,h,lift],i)=>{
        const [x,z]=local(e,n),a=(e*7+n*3)%6.28
        matrix.makeRotationY(a).scale(new T.Vector3(r,h,r)).setPosition(x,y(e,n)+lift+.15,z)
        mesh.setMatrixAt(i,matrix)
        const v=Math.abs(round(e*13+n*7))%greens.length
        mesh.setColorAt(i,color.set(kind===1?['#2f4a33','#38553a'][v%2]:greens[v]))
      })
      mesh.computeBoundingSphere()
      mesh.userData.far=far
      ;(kind===2?near:group).add(mesh)
    }
  })
  group.position.set(ox,0,-on)
  group.updateMatrixWorld(true)
  let triangles=0,bytes=0
  group.traverse(o=>{
    if(!o.isMesh)return
    const g=o.geometry,count=(g.index?.count??g.attributes.position.count)/3
    if(!o.userData.far)triangles+=count*(o.count??1)
    for(const a of Object.values(g.attributes))bytes+=a.array.byteLength
    bytes+=(o.instanceMatrix?.array.byteLength??0)+(o.instanceColor?.array.byteLength??0)
  })
  return {name,group,near,smoke,ox,on,radius:max(...extent.map(([e,n])=>hypot(e-ox,n-on))),
    stats:{buildings:data.buildings.length,trees:data.trees.length,triangles:round(triangles),bytes}}
}

// Unit crowns: radius 1, height 1. The far version keeps the same outline.
function crowns(){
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
      const g=new T.IcosahedronGeometry(1,detail),a=g.attributes.position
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
  return [[make(broad,1,true),make([[0,.67,0,.96,.33]],1,false)],
    [make(conifer,1,true),make([[0,.55,0,.72,.45]],0,false)],[fronds()]]
}

export function createCity(scene,light,smoke){
  const material=cityMaterial(light),leaves={material:treeMaterial(light),shapes:crowns()}
  const trials=Object.keys(derived).map(name=>buildTrial(name,material,leaves))
  for(const t of trials){
    scene.add(t.group)
    for(const s of t.smoke)smoke?.addSource(s)
  }
  let shown=true
  return {
    trials,
    setVisible(on){shown=on},
    update(viewer,detail,overlay){
      material.setOverlay(overlay)
      for(const t of trials){
        const d=max(0,hypot(viewer.x-t.ox,viewer.z+t.on)-t.radius*.55)/detail.zoom
        t.group.visible=shown&&d<15000
        t.near.visible=d<1700
        for(const o of [...t.group.children])if(o.isInstancedMesh)o.visible=o.userData.far===(d>1100)
      }
    }
  }
}
