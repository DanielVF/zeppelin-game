// Draw one town to a PNG without a browser, for checking models quickly.
//
//   node scripts/town-render.mjs OUT.png TOWN [VIEW] [--size 1000x700]
//
// VIEW is a survey view (church, object, aerial, gondola), or close,ANGLE,DISTANCE,HEIGHT
// around the church, or object,ANGLE,DISTANCE,HEIGHT around the second building. ANGLE is in
// degrees from its front: 0 front, 90 its +x side, 180 back, 270 its -x side. HEIGHT is the eye
// above the entrance. It shades flat faces and shows terrain, water and the town footprint only.
import {writeFileSync} from 'node:fs'
import {deflateSync,crc32} from 'node:zlib'
import * as T from 'three'
import {landmarks,terrainHeight,waterLevel} from '../src/terrain.js'
import {plans,planSources,townAt,worldPoint} from '../src/towns/plans.js'
import {population} from '../src/towns/population.js'
import {buildTown} from '../src/towns/build.js'
import {townViews} from '../src/towns/views.js'
import {riverAt} from '../src/rivers.js'

const args=process.argv.slice(2),at=args.indexOf('--size')
const [W,H]=(at<0?'1000x700':args.splice(at,2)[1]).split('x').map(Number)
const [out,name,view='church']=args
const plan=plans.get(name)
if(!plan){console.error('No plan for '+name);process.exit(1)}
const details=(await import(`../src/towns/${planSources.get(name)}-details.js`)).default
const town=buildTown(plan,details[name],undefined,population.get(name)?.crowd)
town.updateMatrixWorld(true)

let eye,look,zoom=1.5
const [kind,...spec]=view.split(',')
if(spec.length){
  const o=kind==='object'?plan.other:plan.church
  const [turn,distance,height]=spec.map(Number)
  const a=(o.angle??0)+turn*Math.PI/180
  // The front is at local -z. Turning goes towards local +x.
  const e=worldPoint(plan,o.x+Math.sin(turn*Math.PI/180+0)*distance*Math.cos(o.angle??0)-Math.cos(turn*Math.PI/180)*distance*Math.sin(o.angle??0),
    o.z-Math.cos(turn*Math.PI/180)*distance*Math.cos(o.angle??0)-Math.sin(turn*Math.PI/180)*distance*Math.sin(o.angle??0))
  const p=worldPoint(plan,o.x,o.z),base=terrainHeight(p.east,p.north)
  eye=new T.Vector3(e.east,base+height,-e.north)
  look=new T.Vector3(p.east,base+(o.aim??14),-p.north)
}else{
  const v=townViews(landmarks.find(l=>l.name===name))[view]
  if(!v){console.error('No view '+view);process.exit(1)}
  eye=new T.Vector3(v.east,v.alt,-v.north)
  look=new T.Vector3(...v.target)
  zoom=v.zoom
}
const camera=new T.PerspectiveCamera(58,W/H,1,9000)
camera.position.copy(eye)
camera.lookAt(look)
camera.zoom=zoom
camera.updateProjectionMatrix()
camera.updateMatrixWorld(true)
const matrix=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)

const S=2,w=W*S,h=H*S
const depth=new Float32Array(w*h).fill(Infinity),pixels=new Uint8Array(w*h*3)
for(let y=0;y<h;y++)for(let x=0;x<w;x++)pixels.set([176,200,214],(y*w+x)*3)
const sun=new T.Vector3(-.5,.75,.45).normalize()
const A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3(),N=new T.Vector3(),E=new T.Vector3(),q=new T.Vector4()
const srgb=v=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055)
let vertices=0
function triangle(color){
  N.subVectors(B,A).cross(E.subVectors(C,A))
  if(!N.lengthSq())return
  N.normalize()
  if(E.subVectors(eye,A).dot(N)<0)N.negate()
  const light=.42+.16*Math.max(0,N.y)+.62*Math.max(0,N.dot(sun))
  const rgb=color.map(v=>Math.min(255,srgb(Math.min(1,v*light))))
  const s=[]
  for(const p of [A,B,C]){
    q.set(p.x,p.y,p.z,1).applyMatrix4(matrix)
    if(q.w<1)return
    s.push([(q.x/q.w+1)*w/2,(1-q.y/q.w)*h/2,1/q.w])
  }
  const [a,b,c]=s,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
  if(!det)return
  const x0=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),x1=Math.min(w-1,Math.ceil(Math.max(a[0],b[0],c[0])))
  const y0=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),y1=Math.min(h-1,Math.ceil(Math.max(a[1],b[1],c[1])))
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const u=((b[0]-x-.5)*(c[1]-y-.5)-(b[1]-y-.5)*(c[0]-x-.5))/det
    const v=((c[0]-x-.5)*(a[1]-y-.5)-(c[1]-y-.5)*(a[0]-x-.5))/det,t=1-u-v
    if(u<0||v<0||t<0)continue
    const d=1/(u*a[2]+v*b[2]+t*c[2]),i=y*w+x
    if(d>=depth[i])continue
    depth[i]=d
    pixels[i*3]=rgb[0];pixels[i*3+1]=rgb[1];pixels[i*3+2]=rgb[2]
  }
}
// Ground on a 10 m grid.
const reach=600,step=10
const ground=(i,j)=>[plan.east+i*step,plan.north+j*step]
const cells=new Map()
const sample=(i,j)=>{
  const key=i*1000+j
  if(!cells.has(key))cells.set(key,terrainHeight(...ground(i,j)))
  return cells.get(key)
}
for(let i=-reach/step;i<reach/step;i++)for(let j=-reach/step;j<reach/step;j++){
  const [e,n]=ground(i+.5,j+.5)
  const wet=waterLevel(e,n)!==null||(riverAt(e,n)?.distance??9)<0
  const color=wet?[.08,.2,.26]:townAt(e,n)===plan?[.5,.34,.2]:[.13,.22,.05]
  const at=(v,a,b)=>{const [x,y]=ground(a,b);v.set(x,sample(a,b),-y)}
  at(A,i,j);at(B,i+1,j);at(C,i+1,j+1);triangle(color)
  at(A,i,j);at(B,i+1,j+1);at(C,i,j+1);triangle(color)
}
town.traverse(m=>{
  if(!m.isMesh)return
  const {position:p,color}=m.geometry.attributes
  vertices+=p.count
  for(let i=0;i<p.count;i+=3){
    A.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld)
    B.fromBufferAttribute(p,i+1).applyMatrix4(m.matrixWorld)
    C.fromBufferAttribute(p,i+2).applyMatrix4(m.matrixWorld)
    triangle([color.getX(i),color.getY(i),color.getZ(i)])
  }
  if(plan.objects?.includes(m.name)){
    m.geometry.computeBoundingBox()
    const {min,max}=m.geometry.boundingBox
    console.log(`${m.name}: ${(max.x-min.x).toFixed(1)} wide, ${(max.z-min.z).toFixed(1)} long, ${max.y.toFixed(1)} high, ${p.count} vertices`)
  }
})
// Average the samples and write the image.
const raw=Buffer.alloc((W*3+1)*H)
for(let y=0;y<H;y++)for(let x=0;x<W;x++)for(let k=0;k<3;k++){
  let v=0
  for(let a=0;a<S;a++)for(let b=0;b<S;b++)v+=pixels[((y*S+a)*w+x*S+b)*3+k]
  raw[y*(W*3+1)+1+x*3+k]=v/(S*S)
}
function chunk(type,data){
  const body=Buffer.concat([Buffer.from(type),data]),head=Buffer.alloc(4),tail=Buffer.alloc(4)
  head.writeUInt32BE(data.length)
  tail.writeUInt32BE(crc32(body)>>>0)
  return Buffer.concat([head,body,tail])
}
const header=Buffer.alloc(13)
header.writeUInt32BE(W,0);header.writeUInt32BE(H,4);header.set([8,2,0,0,0],8)
writeFileSync(out,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))
console.log(`${out}: ${name}, ${vertices} vertices in the town`)
