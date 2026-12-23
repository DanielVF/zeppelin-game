// Quick pictures of the Milan scenery without a browser.
//
//   node scripts/milan-preview.mjs [options] VIEW...
//
// VIEW is a preset from src/milan/views.json (heart, plan-brera, M01), a building or
// block ID (a3-b001), or name=east,north,height,angle,bearing in metres and degrees.
//   --out DIR     default scenery-previews/shots
//   --size WxH    default 960x640
//   --roofs       colour ordinary roofs: green on pitch, red flat, orange off pitch
//   --only        with an ID, leave out every other building
//   --bearing N   with an ID, look toward this bearing (default 20)
//
// The meshes come from the game's own tile builder, so shapes, gaps, missing
// faces and colours are the real ones. Only the drawing is simplified: one sun,
// plain windows, no terrain, sky, forest, haze, shadows or material detail.
// The three trial areas also lack the details placed by hand in city.js: lamps,
// trams, railings, stacks, the bastion and the north church.
// Use milan-shots.mjs for the final look, smoke, water and the lie of the land.
import {mkdirSync,readdirSync,readFileSync,statSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {parseArgs} from 'node:util'
import {deflateSync} from 'node:zlib'
import * as T from 'three'
import {buildTile} from '../src/milan/tile.js'
import {crowns} from '../src/milan/fabric.js'
import {tileDistance} from '../src/milan/stream.js'
import {duomo,galleria,monument} from '../src/milan/landmarks.js'
import {terrainHeight} from '../src/terrain.js'
import {parseView,autoRange} from './milan-shots.mjs'
import {kindOf} from './milan-roofs.mjs'

const root=fileURLToPath(new URL('..',import.meta.url)),data=join(root,'data/milan')
const read=f=>JSON.parse(readFileSync(join(data,f)))
const {photos,presets}=JSON.parse(readFileSync(join(root,'src/milan/views.json')))
const names=['heart','castello','brera','ambrogio','senato','monforte','ospedale','magenta','genova','ticinese','romana','centrale','monumentale','pagano','lazzaretto'],rad=Math.PI/180

// Every scenery file with the ground it covers. The trials join as two or three large tiles.
function sources(){
  const list=readdirSync(join(data,'tiles')).map(file=>{
    const [,name,i,j]=file.match(/^(\w+?)_(-?\d+)_(-?\d+)\.json$/)
    return {name,at:[+i,+j],size:500,load:()=>read('tiles/'+file)}
  })
  const trials=read('trials.json').features,built=read('trial-geometry.json')
  for(const name of Object.keys(built)){
    const mine=trials.filter(f=>f.properties.trial===name)
    const ring=mine.find(f=>f.properties.kind==='extent').geometry.coordinates[0]
    const mid=k=>ring.reduce((a,p)=>a+p[k],0)/ring.length,size=1000
    const lines=mine.filter(f=>['track','tram'].includes(f.properties.kind)).map(f=>({k:f.properties.kind,p:f.geometry.coordinates.flat().map(v=>v*10)}))
    const models=name==='duomo'?[{m:'trial/duomo',e:-2124,n:-53445.5},{m:'trial/galleria',e:-2173.5,n:-53376},{m:'trial/monument',e:-2233.5,n:-53445.5}]:[]
    list.push({name:'trial '+name,at:[mid(0)/size-.5,mid(1)/size-.5],size,load:()=>({...built[name],lines,models})})
  }
  return list
}
async function modelMap(){
  const all={'trial/duomo':duomo,'trial/monument':monument,
    'trial/galleria':k=>galleria(k,{north:-53376+53146,cross:-53376+53284,half:18.5,arm:51,width:13.6})}
  for(const n of [...names,'works'])for(const [k,f] of Object.entries((await import(`../src/milan/districts/${n}.js`)).models))all[n+'/'+k]=f
  return all
}

function png(rgb,w,h){
  const table=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^n>>>1:n>>>1;return n>>>0})
  const crc=b=>{let c=~0;for(const v of b)c=table[(c^v)&255]^c>>>8;return ~c>>>0}
  const chunk=(type,body)=>{
    const b=Buffer.concat([Buffer.from(type),body]),n=Buffer.alloc(4),s=Buffer.alloc(4)
    n.writeUInt32BE(body.length);s.writeUInt32BE(crc(b))
    return Buffer.concat([n,b,s])
  }
  const head=Buffer.alloc(13),rows=Buffer.alloc(h*(w*3+1))
  head.writeUInt32BE(w,0);head.writeUInt32BE(h,4);head[8]=8;head[9]=2
  for(let y=0;y<h;y++)rows.set(rgb.subarray(y*w*3,(y+1)*w*3),y*(w*3+1)+1)
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(rows,{level:4})),chunk('IEND',Buffer.alloc(0))])
}

// The city material draws both sides, so a reversed face still shows.
const DOUBLE=true
const sun=new T.Vector3(-.45,.72,.53).normalize()
const roofPaint={good:[96,150,84],flat:[214,48,40],off:[240,150,30]}

// A z-buffer at twice the size, averaged down.
class Picture{
  constructor(w,h){
    Object.assign(this,{w:w*2,h:h*2,depth:new Float32Array(w*h*4),rgb:new Uint8Array(w*h*12)})
    for(let i=0;i<this.rgb.length;i+=3)this.rgb.set([174,184,158],i)
  }
  // Corners hold x, y, 1/w, bay/w and height/w on screen.
  triangle(a,b,c,color,facade){
    const {w,h,depth,rgb}=this,area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
    if(!area)return
    const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),x1=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])-.5))
    const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),y1=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])-.5))
    if(x0>x1||y0>y1)return
    const dbx=(c[1]-a[1])/area,dcx=-(b[1]-a[1])/area,dby=-(c[0]-a[0])/area,dcy=(b[0]-a[0])/area
    for(let y=y0;y<=y1;y++){
      let s=(x0+.5-a[0])*dbx+(y+.5-a[1])*dby,t=(x0+.5-a[0])*dcx+(y+.5-a[1])*dcy
      for(let x=x0,i=y*w+x0;x<=x1;x++,i++,s+=dbx,t+=dcx){
        const r=1-s-t
        if(s<0||t<0||r<0)continue
        const z=r*a[2]+s*b[2]+t*c[2]
        if(z<=depth[i])continue
        depth[i]=z
        let shade=1
        if(facade){
          const u=(r*a[3]+s*b[3]+t*c[3])/z,v=(r*a[4]+s*b[4]+t*c[4])/z
          const storey=v/3.6%1,bay=u-Math.floor(u)
          if(v>.6&&v<facade&&bay>.32&&bay<.68&&storey>.25&&storey<.78)shade=.42
        }
        rgb[i*3]=color[0]*shade;rgb[i*3+1]=color[1]*shade;rgb[i*3+2]=color[2]*shade
      }
    }
  }
  save(file){
    const W=this.w/2,H=this.h/2,out=new Uint8Array(W*H*3),{rgb,w}=this
    for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<3;k++){
      const i=(y*2*w+x*2)*3+k
      out[(y*W+x)*3+k]=(rgb[i]+rgb[i+3]+rgb[i+w*3]+rgb[i+w*3+3])/4
    }
    writeFileSync(file,png(out,W,H))
  }
}

function drawMesh(picture,camera,geometry,matrix,double,tint,roofs){
  const {position,color,wall}=geometry.attributes,n=position.count,e=matrix.elements
  const view=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(matrix).elements
  const eye=camera.position,near=.5,index=geometry.index
  const {w,h}=picture,array=position.array,step=position.itemSize
  const corner=(i,o)=>{
    const x=array[i*step],y=array[i*step+1],z=array[i*step+2]
    o[0]=view[0]*x+view[4]*y+view[8]*z+view[12]
    o[1]=view[1]*x+view[5]*y+view[9]*z+view[13]
    o[2]=view[3]*x+view[7]*y+view[11]*z+view[15]
    o[3]=wall?wall.getX(i)/32:0
    o[4]=wall?wall.getY(i)/100:0
    o[5]=e[0]*x+e[4]*y+e[8]*z+e[12]
    o[6]=e[1]*x+e[5]*y+e[9]*z+e[13]
    o[7]=e[2]*x+e[6]*y+e[10]*z+e[14]
  }
  const screen=q=>[(q[0]/q[2]+1)*w/2,(1-q[1]/q[2])*h/2,1/q[2],q[3]/q[2],q[4]/q[2]]
  const a=Array(8),b=Array(8),c=Array(8),tri=[a,b,c],paint=[0,0,0],count=index?index.count:n
  for(let f=0;f<count;f+=3){
    const i=index?index.getX(f):f
    corner(i,a);corner(index?index.getX(f+1):f+1,b);corner(index?index.getX(f+2):f+2,c)
    if(a[2]<near&&b[2]<near&&c[2]<near)continue
    if(a[0]>a[2]&&b[0]>b[2]&&c[0]>c[2]||a[0]< -a[2]&&b[0]< -b[2]&&c[0]< -c[2])continue
    if(a[1]>a[2]&&b[1]>b[2]&&c[1]>c[2]||a[1]< -a[2]&&b[1]< -b[2]&&c[1]< -c[2])continue
    const ux=b[5]-a[5],uy=b[6]-a[6],uz=b[7]-a[7],vx=c[5]-a[5],vy=c[6]-a[6],vz=c[7]-a[7]
    let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx
    const l=Math.hypot(nx,ny,nz)
    if(!l)continue
    if(nx*(eye.x-a[5])+ny*(eye.y-a[6])+nz*(eye.z-a[7])<0){
      if(!double)continue
      nx=-nx;ny=-ny;nz=-nz
    }
    const lit=.5+.2*ny/l+.42*Math.max(0,(nx*sun.x+ny*sun.y+nz*sun.z)/l),style=wall?wall.getW(i):0
    if(roofs&&style===20){
      const p=roofPaint[kindOf(Math.acos(Math.min(1,Math.abs(ny/l)))/rad)]
      for(let k=0;k<3;k++)paint[k]=p[k]*lit
    }else for(let k=0;k<3;k++){
      const v=(color?color.array[i*color.itemSize+k]/(color.normalized?255:1):1)*(tint?tint[k]:1)*lit
      // Colours are stored linear.
      paint[k]=255*Math.min(1,v)**(1/2.2)
    }
    // Windows stop below the eave, which the wall data holds.
    const facade=style>=1&&style<=7?wall.getZ(i)/100-.8:0
    if(a[2]>=near&&b[2]>=near&&c[2]>=near)picture.triangle(screen(a),screen(b),screen(c),paint,facade)
    else{
      const poly=[]
      for(let k=0;k<3;k++){
        const p=tri[k],q=tri[(k+1)%3]
        if(p[2]>=near)poly.push([...p])
        if(p[2]>=near!==q[2]>=near){const t=(near-p[2])/(q[2]-p[2]);poly.push(p.map((v,j)=>v+(q[j]-v)*t))}
      }
      const s=poly.map(screen)
      for(let k=2;k<s.length;k++)picture.triangle(s[0],s[k-1],s[k],paint,facade)
    }
  }
}

// The survey's camera rules, so the same numbers give the same framing.
function cameraFor(v,aspect){
  const camera=new T.PerspectiveCamera(57,aspect,.5,30000)
  if(v.photo){
    const [e,n,h]=v.photo.eye,[u,m]=v.photo.toward,alt=terrainHeight(e,n)+h
    camera.fov=v.photo.fov
    camera.position.set(e,alt,-n)
    camera.lookAt(u,alt,-m)
  }else{
    const {east,north,height,angle,heading}=v,ground=terrainHeight(east,north)
    const d=angle===90?0:Math.min(10500,height/Math.tan(angle*rad))
    const e=east-Math.sin(heading*rad)*d,n=north-Math.cos(heading*rad)*d
    camera.position.set(e,Math.max(terrainHeight(e,n)+20,ground+height),-n)
    if(angle===90)camera.rotation.set(-Math.PI/2,-heading*rad,0,'YXZ')
    else camera.lookAt(east,ground,-north)
  }
  camera.updateProjectionMatrix()
  if(v.photo)camera.projectionMatrix.elements[9]+=v.photo.shift
  camera.updateMatrixWorld(true)
  return camera
}

function spotFor(id,bearing){
  for(const n of [...names,'trials']){
    const f=read(n==='trials'?'trials.json':`districts/${n}.json`).features.find(f=>f.id===id)
    if(!f)continue
    const flat=c=>typeof c[0]==='number'?[c]:c.flatMap(flat),p=flat(f.geometry.coordinates)
    const [e0,e1,n0,n1]=[0,1].flatMap(k=>[Math.min(...p.map(q=>q[k])),Math.max(...p.map(q=>q[k]))])
    return {name:id,id,east:(e0+e1)/2,north:(n0+n1)/2,height:Math.max(45,Math.hypot(e1-e0,n1-n0)*.75),angle:48,heading:bearing}
  }
}

function stale(){
  const time=f=>statSync(join(data,f)).mtimeMs
  for(const n of names){
    const tiles=readdirSync(join(data,'tiles')).filter(f=>f.startsWith(n+'_'))
    if(!tiles.length||Math.min(...tiles.map(f=>time('tiles/'+f)))<time(`districts/${n}.json`))
      console.log(`! ${n} changed after its tiles were built. Run python3 scripts/build-milan-districts.py ${n}`)
  }
}

async function main(){
  const {values:o,positionals}=parseArgs({allowPositionals:true,options:{out:{type:'string'},size:{type:'string',default:'960x640'},
    roofs:{type:'boolean'},only:{type:'boolean'},bearing:{type:'string',default:'20'},help:{type:'boolean'}},
    args:process.argv.slice(2).map(a=>/^-\d/.test(a)?'='+a:a)})
  if(o.help||!positionals.length)return console.log(readFileSync(fileURLToPath(import.meta.url),'utf8').split('\nimport')[0].replace(/^\/\/ ?/gm,''))
  const size=o.size.match(/^(\d+)x(\d+)$/)?.slice(1).map(Number)
  if(!size)throw Error('--size takes WxH')
  const known=Object.fromEntries(Object.entries(presets).map(([k,[name,east,north,height,angle,heading]])=>[k,{east,north,height,angle,heading}]))
  // A mistyped view is reported and skipped, the others are still drawn.
  const views=positionals.map(p=>p.replace(/^=/,'')).flatMap(p=>{
    if(Object.hasOwn(photos,p))return {name:p,photo:photos[p]}
    try{
      const v=spotFor(p,+o.bearing)??parseView(p,known,10)
      return {...known[v.view],...v}
    }catch(e){
      console.error('! '+e.message)
      process.exitCode=1
      return []
    }
  })
  if(o.only&&views.some(v=>!v.id))throw Error('--only needs building or block IDs')
  const out=resolve(o.out??join(root,'scenery-previews/shots'))
  mkdirSync(out,{recursive:true})
  stale()
  const material=new T.MeshBasicMaterial(),leaves={material,shapes:crowns()},models=await modelMap(),list=sources()
  const built=new Map(),matrix=new T.Matrix4(),tint=new T.Color(),sphere=new T.Sphere()
  for(const v of views){
    const begin=performance.now(),aspect=v.photo?.aspect??size[0]/size[1]
    const picture=new Picture(Math.round(size[1]*aspect),size[1]),camera=cameraFor(v,aspect)
    const reach=autoRange(v),x=camera.position.x,n=-camera.position.z
    const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    let used=0,triangles=0
    for(const s of list){
      const d=tileDistance(s.at,s.size,x,n)
      if(d>reach)continue
      const middle=new T.Vector3((s.at[0]+.5)*s.size,camera.position.y-v.height||0,-(s.at[1]+.5)*s.size)
      if(!v.photo&&!frustum.intersectsSphere(sphere.set(middle,s.size*.72+120)))continue
      const key=s.name+s.at+(o.only?v.id:'')
      if(!built.has(key)){
        const tile=s.load()
        if(o.only){
          tile.buildings=(tile.buildings??[]).filter(b=>b.id===v.id)
          tile.models=tile.trees=[]
        }
        built.set(key,buildTile(s.at,s.size,tile,material,leaves,models))
      }
      const {group,near}=built.get(key)
      used++
      group.traverse(m=>{
        if(!m.isMesh||m.parent===near&&d>1700)return
        m.updateWorldMatrix(true,false)
        if(m.isInstancedMesh){
          if(m.userData.far!==d>300)return
          for(let i=0;i<m.count;i++){
            m.getMatrixAt(i,matrix)
            matrix.premultiply(m.matrixWorld)
            sphere.set(new T.Vector3().setFromMatrixPosition(matrix),20)
            if(!frustum.intersectsSphere(sphere))continue
            m.getColorAt(i,tint)
            drawMesh(picture,camera,m.geometry,matrix,true,tint.toArray())
            triangles+=m.geometry.attributes.position.count/3
          }
          return
        }
        if(!frustum.intersectsSphere(sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)))return
        drawMesh(picture,camera,m.geometry,m.matrixWorld,DOUBLE,undefined,o.roofs)
        triangles+=m.geometry.attributes.position.count/3
      })
    }
    const file=join(out,v.name+'.png')
    picture.save(file)
    console.log(`${file}  ${((performance.now()-begin)/1e3).toFixed(1)} s · ${used} tiles · ${(triangles/1e6).toFixed(2)} M triangles`)
  }
}
await main().catch(e=>{console.error(e.message);process.exit(1)})
