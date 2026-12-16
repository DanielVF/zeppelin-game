import {frontGondola} from './simulation.js'
import {windAt,sailStep} from './wind.js'
import * as T from 'three'
import { terrainHeight, shoreline, landmarks, dock, havens, destination } from './terrain.js'

const ink = '#283338', brass = '#dd9c54', ivory = '#ffefcd', red = '#bd3728', steel = '#4a6062'
const vec = (...v) => new T.Vector3(...v)
const unit = new T.BoxGeometry().toNonIndexed()
const pole = new T.CylinderGeometry(1,1,1,7).toNonIndexed()
const up = vec(0,1,0)
const material = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})

// Bake rigid parts together with per-face colors, one draw per village or assembly.
class Assembly {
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
    g.computeVertexNormals()
    return new T.Mesh(g,material)
  }
}

function linen(){
  const canvas = document.createElement('canvas')
  canvas.width=4096
  canvas.height=2048
  const c=canvas.getContext('2d')
  const fill=(color,x,y,w,h)=>{ c.fillStyle=color; c.fillRect(x,y,w,h) }
  fill('#fff1d4',0,0,4096,2048)
  for(let i=0;i<32;i++){
    fill(i%2?'#e1c6a130':'#ffffff12',0,i*64,4096,64)
    fill('#54453a55',0,i*64,4096,2)
    fill('#fff9ed',0,i*64+2,4096,2)
  }
  for(const x of [0,89,229,410,640,896,1152,1408,1664,1920,2176,2432,2688,2944,3200,3456,3670,3840,3980,4050]){
    fill('#78614b44',x-4,0,8,2048)
    fill('#785c4255',x,0,2,2048)
    fill('#fffae6',x+3,0,3,2048)
  }
  for (const [x,w,color] of [[0,122,ink],[122,14,brass],[798,8,red],[826,98,red],[944,16,red],[3450,18,red],[3490,65,red],[3578,7,red],[3980,10,brass],[3990,106,ink]]) fill(color,x,0,w,2048)
  for(let side=0;side<2;side++){
    c.save()
    c.translate(2048,side?1536:512)
    if(!side)c.rotate(Math.PI)
    fill(ink,-1926,42,1026,24)
    fill(brass,-1926,33,1026,5)
    fill(ink,701,42,1241,24)
    fill(brass,701,33,1241,5)
    c.fillStyle=ink
    c.textAlign='center'
    c.font='bold 169px Georgia,serif'
    c.fillText('M E R I D I A N',60,53,1180)
    c.font='bold 63px sans-serif'
    c.fillText('Z - 01',55,142)
    for(let i of [-1,1])fill(brass,i<0?-330:174,114,265,5)
    c.translate(-723,-4)
    c.strokeStyle=red
    c.lineWidth=13
    c.beginPath()
    c.arc(0,0,89,0,Math.PI*2)
    c.stroke()
    for(let i=0;i<4;i++){
      c.fillStyle=ink
      c.beginPath()
      c.moveTo(0,-147); c.lineTo(22,0); c.lineTo(-22,0); c.fill()
      c.rotate(Math.PI/2)
    }
    c.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  return tex
}

function envelope(){
  const profile=[[-75,.22],[-74.6,2],[-73.2,3.8],[-71,5.4],[-67,7.1],[-62,8.4],[-55,9.6],[-46,10.4],[-35,10.85],[-20,11],[0,11],[14,10.8],[25,10.3],[35,9.55],[44,8.45],[52,7.2],[60,5.6],[67,3.8],[72,2.05],[75,.5]]
  const p=[],uv=[],idx=[]
  for(const [z,r] of profile){
    for(let i=0;i<=32;i++){
      const a=i*Math.PI/16-Math.PI/2
      const k=p.length/3
      p.push(Math.cos(a)*r,Math.sin(a)*r,z)
      uv.push((75-z)/150,i/32)
      if(z>-75 && i)idx.push(k-34,k-33,k,k-34,k,k-1)
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return new T.Mesh(geo,new T.MeshLambertMaterial({map:linen(),flatShading:true}))
}

function empennage(b){
  for(let i=0;i<4;i++){
    const point=(z,h,w=0)=>[[w,h,z],[h,-w,z],[-w,-h,z],[-h,w,z]][i]
    const stations=[[36,8,7],[56,17,5],[60,17.6,4],[62,17.6,4],[63,17.6,3],[69,17.6,2],[70,17.6,1],[74,16,0]]
    for(let j=1;j<stations.length;j++){
      const [a,h,d]=stations[j-1], [z,y,l]=stations[j]
      const color=[null,ivory,ivory,red,ivory,red,ivory,steel][j]
      for(const s of [-.32,.32]) {
        b.face(color,point(a,h,s),point(a,d,s),point(z,l,s),point(z,y,s))
        b.rod(j===7?ink:brass,.075,point(z,l,s),point(z,y,s))
      }
      for(const [u,v] of [[h,y],[d,l]])b.face(ink,point(a,u,-.32),point(a,u,.32),point(z,v,.32),point(z,v,-.32))
      b.rod(ink,.21,point(a,h),point(z,y))
    }
    // Hinges and fabric ribs.
    for (const s of [-.34,.34]) {
      for(let h=3;h<16;h+=2) {
        const a=Math.max(50,36+(h-8)*20/9,75-h*2.9)
        if(a<60)b.rod('#aa9073',.04,point(a,h,s),point(60,h,s))
        b.rod('#912f28',.055,point(Math.max(a,63),h,s),point(69,h,s))
      }
      for(let h of [4.5,10,15.5]) b.rod(ink,.15,point(70,h,s),point(71,h,s))
    }
    b.rod(ink,.35,point(74,16),point(74,0))
    for(let z of [48,55,68]) b.rod(ink,.065,point(z,14),point(z,0,14))
    b.rod(steel,.095,point(37,8),point(57,0,14))
  }
}

function cockpit(b,z,length,y){
  b.box(ink,0,y,z,4.55,3.55,length)
  b.box(steel,0,y-1.38,z,4,1.7,length-.6)
  b.box(brass,0,y-.32,z,4.7,.24,length+.25)
  b.box(brass,0,y+1.8,z,4.7,.2,length+.3)
  for(const side of [-1,1]) {
    for(let k=1;k<length/1.65;k++){
      const dz=z-length/2+k*1.65
      b.box('#9dcace',side*2.28,y+.76,dz,.08,1.32,1.34)
      b.box('#548290',side*2.33,y+.37,dz,.045,.49,1.32)
    }
    for(let x=-1.6;x<=1.6;x+=1.06)b.box('#a8d5df',x,y+.7,z+side*length/2,.86,1.5,.12)
    for(let dz of [-length*.43,0,length*.43]){
      for(let dx of [0,3]) b.rod(ink,.13,[side*2,y+1.9,z+dz],[side*(4+dx),-6,z+dz])
    }
    b.rod(ink,.065,[side*2,y+1,z-length/2],[side*4,-7,z-length/2-10])
  }
}

export function createShip(){
  const g=new T.Group(), b=new Assembly()
  g.add(envelope())
  empennage(b)
  b.rod(brass,.48,[0,0,-76],[0,0,-74])
  b.rod(ink,.11,[0,0,-78],[0,0,-75])
  b.rod(brass,.52,[0,0,74],[0,0,75.3])
  b.box(steel,0,-10.7,-5,1.25,1.1,77)
  cockpit(b,-frontGondola.forward,frontGondola.length,-frontGondola.down)
  cockpit(b,25,12,-13.6)
  for(let side of [1,-1]){
    for(let z=-38;z<30;z+=3) b.rod(steel,.09,[side*.55,-11.15,z],[side*3,-8,z+2])
    b.rod(ink,.08,[side*.51,-11.48,-38],[side*.51,-11.48,31])
  }
  for(let z of [-49,-14,31]){
    b.rod(steel,.15,[0,9,z],[0,13.5,z])
    b.rod(ink,.055,[0,13.5,z],[0,8,z+9])
  }
  b.rod(ink,.05,[0,13.5,-49],[0,13.5,31])
  const rotors=[]
  for(let z of [-19,21]) for(let side of [-1,1]){
    const x=side*13.5,y=-8.8
    for(let a of [-3,3]){
      for(let [u,h] of [[9,-3],[3,-10]])b.rod(ink,.18,[x,y,z+a],[side*u,h,z+a])
      b.rod(ink,.07,[x,y,z+a],[side*8,-4,z-a])
    }
    b.rod(ink,1.37,[x,y,z-3.7],[x,y,z+3.7])
    b.rod(red,1.39,[x,y,z-3.5],[x,y,z-1])
    for(let dz of [-3.6,-1,2.7,3.6])b.rod(brass,1.44,[x,y,z+dz],[x,y,z+dz+.21])
    for(let dz=0;dz<2.5;dz+=.49)b.box(steel,x+side*1.32,y,z+dz,.21,1.03,.23)
    b.rod(brass,.5,[x,y,z+3.75],[x,y,z+5.35])
    const rotor=new Assembly()
    for(let s of [-1,1]){
      rotor.box(ink,0,s*2.07,0,.58,3.72,.17)
      rotor.box(brass,0,s*3.75,0,.6,.37,.2)
    }
    const prop=rotor.mesh()
    prop.position.set(x,y,z+4.8)
    g.add(prop)
    rotors.push(prop)
  }
  g.add(b.mesh())
  let lastTime
  g.userData.update=({time,throttle,fuel})=>{
    const dt=Math.max(0,time-(lastTime??time))
    lastTime=time
    rotors.forEach((p,i)=>{
      const power=fuel>0?throttle[[0,2,1,3][i]]:0
      p.rotation.z+=dt*24*Math.sign(power)*Math.sqrt(Math.abs(power)/100)*(i%2?1:-1)
    })
  }
  return g
}

function roof(b,x,y,z,w,h,d,color){
  const p=[x-w/2,y,z-d/2],q=[x+w/2,y,z-d/2],r=[x+w/2,y,z+d/2],s=[x-w/2,y,z+d/2]
  const u=[x,y+h,z-d*.33],v=[x,y+h,z+d*.33]
  b.face(color,p,q,u)
  b.face(color,q,r,v,u)
  b.face(color,r,s,v)
  b.face(color,s,p,u,v)
  b.box('#874035',x,y-.32,z,w,.68,d)
}

function campanile(b,x,y,z,side,index){
  const top=y+43+index%3*5
  const tile=index%2?'#45887b':'#b44430'
  const cx=x+18*side
  b.box(ivory,cx,y+6,z,22,32,45)
  roof(b,cx,y+22,z,25,9,48,'#b44a32')
  b.box('#ead39f',cx,y+4,z,38,26,16)
  for(let dz of [-14,-8,8,14])b.box(steel,cx-side*11,y+14,z+dz,1,7,2)
  b.box('#ffe3b4',x,(top+y)/2-4,z,10,top-y+8,10)
  for(let h of [-13,0,9,10])b.box(h===9?'#93503b':ivory,x,top+h,z,12,1,12)
  for(let s of [-1,1]){
    for(let u of [-2,2]){
      b.box(ink,x+u,top+4.5,z+s*5,2.15,6,1)
      b.box(ink,x+s*5,top+4.5,z+u,1,6,2.15)
    }
    b.rod(ink,3.6,[x+4*s,top-6,z],[x+5.3*s,top-6,z])
    b.rod(ivory,3,[x+5.3*s,top-6,z],[x+5.6*s,top-6,z])
    b.box(ink,x+5.62*s,top-5,z,.2,2.5,.5)
    b.box(ink,x+5.62*s,top-6,z+1,.2,.55,2.2)
    const tip=[x,top+30,z]
    b.face(tile,[x+s*6,top+10,z-6],[x+s*6,top+10,z+6],tip)
    b.face(tile,[x-6,top+10,z+s*6],[x+6,top+10,z+s*6],tip)
  }
  b.box(brass,x,top+31,z,.52,7,.52)
  b.box(brass,x,top+33,z,3.8,.45,.45)
}

const cypress = new T.OctahedronGeometry(.5,0)
// Distinct silhouettes at the quays give the crew visual fixes from the air.
function waterfront(b,site){
  const {north:n,side:s,name}=site
  const quay=(offset,distance)=>[shoreline(s,n+offset)+s*distance,-n-offset]
  if(name==='San Luca'||name==='Lecco'){
    for(const a of [-1,1]){
      const [x,z]=quay(a*245,185)
      const y=terrainHeight(x,-z)
      b.box('#8f9991',x,y+3,z,57,46,112)
      b.box(ink,x,y+10,z+56.2,45,31,1)
      for(const side of [-1,1]){
        b.face(steel,[x,y+40,z+56],[x,y+40,z-56],[x+side*30,y+26,z-56],[x+side*30,y+26,z+56])
        b.face('#d9ddd6',[x,y+40,z+56*side],[x+30,y+26,z+56*side],[x-30,y+26,z+56*side])
      }
      for(let i=-50;i<=50;i+=10)b.box(brass,x,y+19,z+i,58,2,1)
    }
  }else if(name==='Colico'||name==='Como'){
    for(let i=0;i<3;i++){
      const [x,z]=quay(80+i*38,172)
      const y=terrainHeight(x,-z)
      b.box('#9e4f36',x,y,z,58,48,39)
      roof(b,x,y+24,z,60,7,38,steel)
      b.rod('#a04f39',5,[x,y,z],[x,y+80,z])
      for(let k=0;k<3;k++)b.rod(ivory,5.2,[x,y+55+k*9,z],[x,y+59+k*9,z])
    }
  }else if(name==='Porto Alto'||name==='Domaso'){
    for(const a of [-122,122]){
      const [x,z]=quay(a,-25)
      b.box('#604939',x,1,z,65,3,30)
      for(const k of [-1,1]){
        b.rod(ink,1.4,[x,2,z+10*k],[x,42,z])
        b.rod(steel,.6,[x,48,z],[x+50*k,36,z])
      }
      b.box(brass,x,33,z,100,4,4)
      b.box(steel,x+s*39,30,z,10,7,9)
      b.rod(ink,.4,[x-s*46,34,z],[x-s*46,11,z])
    }
  }else if(name==='Santa Rosa'||name==='Lenno'){
    const [x,z]=quay(0,320),y=terrainHeight(x,-z)
    campanile(b,x,y+16,z,s,1)
    for(let a=-1;a<=1;a+=2){
      b.box('#ddc29a',x,y-6,z+a*41,98,55,25)
      roof(b,x,y+21,z+a*41,100,9,27,red)
    }
    for(let j=0;j<10;j++){
      const [u,v]=quay(-256+j*8,180)
      for(let k=0;k<10;k++){
        const e=u+s*k*7
        b.box('#536423',e,terrainHeight(e,-v)+1,v,8,3,3)
      }
    }
  }else if(name==='Bellagio'||name==='Cadenabbia'){
    const [x,z]=quay(0,200),y=terrainHeight(x,-z)+30
    b.box('#f6deb0',x,y-37,z,42,74,148)
    roof(b,x,y,z,45,12,151,'#467569')
    for(let j=-66;j<70;j+=8)for(let k=5;k<32;k+=7)b.box(steel,x-s*21,y-k,z+j,1,4,3)
    for(let j of [-65,0,65]){
      b.box(ivory,x,y-16,z+j,50,52,24)
      roof(b,x,y+10,z+j,52,12,25,'#467569')
    }
  }else{
    const [x,z]=quay(200,-28)
    b.box('#bba987',x,1,z,65,3,18)
    for(let i=0;i<6;i++)b.rod(i%2?red:ivory,6-i*.45,[x,2+6*i,z],[x,8+6*i,z])
    b.box('#ffcc65',x,40,z,8,5,8)
    b.box(ink,x,44,z,10,2,10)
  }
}

function railPoint(n){
  return [shoreline(1,n)-16,9,-n]
}
function transport(scene){
  const b=new Assembly()
  // Quayside roads and rail viaduct. Stop the rails short of the receiving pier.
  for(const side of [-1,1]){
    const edge=(n,d)=>[shoreline(side,n)+side*d,4.2,-n]
    for(let n=-11000;n<15700;n+=18){
      b.face('#a18e77',edge(n,2),edge(n,10),edge(n+18,10),edge(n+18,2))
    }
  }
  for(let n=6800;n<10400;n+=18){
    const a=railPoint(n),c=railPoint(n+18)
    b.rod(steel,2.4,a,c)
    b.rod('#bfa88a',2.2,[a[0],-2,-n],a)
  }
  for(const [e,n,h] of [[-320,2780,33],[265,3170,51],[-95,3500,24]]){
    const y=terrainHeight(e,n)
    b.rod(ivory,5,[e,y-15,-n],[e,y+h,-n])
    b.rod(red,6,[e,y+h-7,-n],[e,y+h,-n])
    b.box(ink,e,y+h+1,-n,13,2,13)
  }
  scene.add(b.mesh())
  const cars=Array.from({length:6},(_,i)=>{
    const c=new Assembly()
    c.box(i?'#81372a':ink,0,0,0,4,4,14)
    c.box(steel,0,2,0,4.2,.6,14)
    for(let j=-5;j<6;j+=3)c.box('#edcd80',0,.5,j,4.1,1.3,1.6)
    if(!i)c.box(ink,0,3,-4,1.7,3,1.7)
    const mesh=c.mesh()
    scene.add(mesh)
    return mesh
  })
  return t=>cars.forEach((m,i)=>{
    const phase=t*14%6800,dir=phase<3400?1:-1
    const n=6900+Math.min(phase,6800-phase)-dir*i*16
    const [x,y,z]=railPoint(n)
    m.position.set(x,y+4,z)
    m.rotation.y=(dir>0?0:Math.PI)-Math.atan((railPoint(n+6)[0]-railPoint(n-6)[0])/12)
  })
}

function village(site,index,rand){
  const {north,side}=site
  const b=new Assembly()
  const colors=site.name==='Varenna'?['#c95135','#efac38','#e97548','#ffe1ad','#b24934']:['#fff0ce','#fab274','#ffdb95','#f9e0b6','#eca683','#fff3df','#ffcc96']
  const tiles=['#bc462c','#aa4734','#c96339','#d77043','#984334']
  const pick=a=>a[Math.floor(rand()*a.length)]
  waterfront(b,site)
  const plazaN=north
  const plazaX=shoreline(side,plazaN)+side*65
  campanile(b,plazaX,terrainHeight(plazaX,plazaN),-plazaN,side,index)
  // Sloping stone piazza with an avenue from the quay to the church.
  const point=(d,n)=>{
    const x=plazaX+side*d
    return [x,terrainHeight(x,plazaN+n)+.8,-plazaN-n]
  }
  for(let i=0;i<4;i++) {
    const a=-52+i*16
    for(let j=-2;j<2;j++){
      const n=j*12
      b.face((i+j)%2?'#d8b88e':'#d4b58a',point(a,n),point(a,n+12),point(a+16,n+12),point(a+16,n))
    }
  }
  for(let k=0;k<5;k++)for(const n of [-24,24]){
    const [x,y,z]=point(-48+k*8,n)
    b.part(cypress,k%2?'#304f43':'#38654b',[x,y+8,z],[6,22,6],new T.Quaternion())
  }
  const count=index?9:13
  for(let i=-count;i<=count;i++){
    const n=north+i*25
    const edge=shoreline(side,n)
    const path=(k,r,h)=>[shoreline(side,k)+side*r,h,-k]
    b.face('#d7b589',path(n,1,3.2),path(n,12,5),path(n+25,12,5),path(n+25,1,3.2))
    b.face('#a69176',path(n,1,3.2),path(n,1,-1),path(n+25,1,-1),path(n+25,1,3.2))
    if(i%6!==0 && Math.abs(i)%3!==1){
      for(let k=0;k<3;k++){
        const vn=n+k*6
        const vx=shoreline(side,vn)+side*12
        const h=16+Math.cos(k+i)*4
        b.part(cypress,k%2?'#294e3f':'#38654b',[vx,4+h*.44,-vn],[5.5,h,5.5],new T.Quaternion())
      }
    }
    if(i%6===0 && !(i===0&&(north===dock.north||havens.some(h=>h.north===north)))){
      b.box('#825943',edge-side*18,1,-n,52,1.5,6)
      b.box('#956f50',edge-side*40,1,-n,8,1.6,26)
      for(let dz of [-12,12])b.box(ink,edge-side*43,1,-n+dz,1.2,5,1.2)
    }
    for(let row=0;row<6;row++){
      if((row>3 && Math.abs(i)>count*.66)||rand()<.1+Math.max(0,row-3)*.2)continue
      const z=-n+rand()*4
      const x=shoreline(side,-z)+side*(23+row*22+rand()*4)
      if(Math.abs(z+plazaN)<37 && Math.abs(x-plazaX)<44)continue
      const base=terrainHeight(x,-z)
      const h=10+Math.floor(rand()*4)*4
      const w=13+rand()*6,d=14+rand()*7
      b.box(pick(colors),x,base+h/2-7,z,w,h+14,d)
      roof(b,x,base+h,z,w+1.4,3+rand()*3,d+1.5,pick(tiles))
      if(rand()<.5)b.box('#efd0a1',x+w*.19,base+h+3,z+4,1.6,8,2)
      for(let k=3;k<h;k+=5){
        for(let u of [-.31,0,.31]){
          const a=x-side*(w/2+.05),y=base+h-k
          b.face(steel,[a,y,z+d*u-1],[a,y,z+d*u+1],[a,y-2.8,z+d*u+1],[a,y-2.8,z+d*u-1])
          b.face(steel,[x+w*u-1,y,z+d/2+.05],[x+w*u+1,y,z+d/2+.05],[x+w*u+1,y-2.8,z+d/2+.05],[x+w*u-1,y-2.8,z+d/2+.05])
        }
      }
    }
  }
  return b.mesh()
}

function receivingPier(dock){
  const b=new Assembly(), w=dock.halfWidth, l=dock.halfLength
  b.box('#79503b',-110,1,0,148,2,16)
  b.box('#674432',0,1,0,2*w,2,2*l)
  for(let z=-l;z<l;z+=2)b.box(z%4?'#c28c57':'#b47e51',0,2.1,z+1,2*w,.2,1.95)
  for(const side of [-1,1]){
    b.box(ivory,side*(w-4),2.23,0,2,.05,2*l-6)
    b.box(ivory,0,2.23,side*(l-4),2*w-6,.05,2)
    for(let z=-l;z<=l;z+=10){
      b.rod(ink,.85,[side*w,-2,z],[side*w,3,z])
      b.rod(brass,.95,[side*w,3,z],[side*w,3.4,z])
    }
    for(let x=-w;x<=w;x+=8)b.box(x%16?red:ivory,x,1.5,side*l,8,1.5,1)
    const z=side*44
    b.rod(ink,.45,[-w-3,0,z],[-w-3,24,z])

  }
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24
    b.box(ivory,18*Math.cos(a),2.26,18*Math.sin(a),2,.06,2.5,-a)
  }
  b.box(red,0,2.3,0,22,.08,4)
  b.box(red,0,2.3,0,4,.08,22)
  const mesh=b.mesh()
  mesh.position.set(dock.east,0,-dock.north)
  return mesh
}

export function addMooring(scene){
  scene.add(receivingPier(dock))
  const diversion=new T.Group()
  for(const haven of havens){
    const pier=receivingPier(haven)
    if(haven.side>0)pier.rotation.y=Math.PI
    diversion.add(pier)
  }
  scene.add(diversion)
  const ropes=[-1,1].map(side=>{
    const line=new T.Mesh(new T.CylinderGeometry(.18,.18,1,8),new T.MeshLambertMaterial({color:'#503827'}))
    scene.add(line)
    return {line,side}
  })
  return (ship,state)=>{
    diversion.visible=state.mission===2
    const progress=state.mooring,dock=destination(state)
    for(const {line,side} of ropes){
      line.visible=progress>0
      if(!line.visible)continue
      const start=vec(0,-frontGondola.down-2,-frontGondola.forward+side*7).applyQuaternion(ship.quaternion).add(ship.position)
      const delta=vec(dock.east,2.4,-dock.north+side*24).sub(start).multiplyScalar(progress)
      line.position.copy(start).addScaledVector(delta,.5)
      line.scale.y=delta.length()
      line.quaternion.setFromUnitVectors(up,delta.normalize())
    }
  }
}

// Vertices run from the hoist to the free edge. Stripes share the same motion.
function cloth(parent,x,y,z,colors,cols=10){
  const mesh=new Assembly()
  for(let j=0;j<colors.length;j++)for(let i=0;i<cols;i++){
    const a=i/cols,b=(i+1)/cols,c=j/colors.length,d=(j+1)/colors.length
    mesh.face(colors[j],[a,c,0],[a,d,0],[b,d,0],[b,c,0])
  }
  const panel=mesh.mesh()
  panel.position.set(x,y,z)
  parent.add(panel)
  const pos=panel.geometry.attributes.position,uv=pos.array.slice()
  panel.geometry.boundingSphere=new T.Sphere(vec(),25)
  return deform=>{
    for(let i=0;i<pos.count;i++)deform(pos,i,uv[3*i],uv[3*i+1])
    pos.needsUpdate=true
    panel.geometry.computeVertexNormals()
  }
}

function flag(scene,x,n,top,length){
  const fabric=cloth(scene,x,top,-n,[red,ivory,red])
  return (t,viewer,mission)=>{
    const wind=windAt(x,n,top,t,mission),speed=Math.hypot(wind.east,wind.north)
    const angle=Math.atan2(wind.east,wind.north)
    const a=Math.sin(angle),b=Math.cos(angle),lift=Math.atan(speed*1.7)
    fabric((p,i,u,v)=>{
      const along=u*length*Math.sin(lift)
      const wave=length*.105*u*Math.sin(10*u-t*(3+speed*2)+n+v*.5)*Math.sin(lift)
      p.setXYZ(i,along*a+wave*b,-length*(v*.46+u*Math.cos(lift)*.75)+wave*.35,-along*b+wave*a)
    })
  }
}

function rig(hull,accent){
  const main=cloth(hull,0,21,-2,['#fff7db',ivory,ivory,ivory,accent,ivory])
  const jib=cloth(hull,0,18,-2,Array(6).fill(ivory))
  return (b,t)=>{
    const side=Math.sign(b.boom),s=Math.sin(b.boom),c=Math.cos(b.boom)
    main((p,i,u,v)=>{
      const foot=11*u*v
      const curve=Math.sin(Math.PI*u)*v*side*b.fill*1.7
      const flutter=(1-b.fill)*u*v*.4*Math.sin(t*7+v*9)
      p.setXYZ(i,foot*s+curve*c+flutter,-17*v,foot*c-curve*s)
    })
    // Rotate the jib about the sloping forestay from masthead to bow.
    // Its clew starts 8 m aft and 1 m above the tack.
    const js=Math.sin(b.jib),jc=Math.cos(b.jib)
    const radius=(15*8-8)/17
    jib((p,i,u,v)=>{
      const curve=Math.sin(Math.PI*u)*Math.sign(b.jib)*b.fill*1.25
      const lift=radius*u*(1-jc)+curve*js
      const flutter=(1-b.fill)*u*.45*Math.sin(t*8+v*7)
      p.setXYZ(i,v*(radius*u*js+curve*jc+flutter),v*(-15+u+8/17*lift),v*(-8+8*u-15/17*lift))
    })
  }
}

function boat(steamer){
  const b=new Assembly()
  b.box(ink,0,.85,0,5,2.2,16)
  b.box(ivory,0,2,0,5.2,.45,16)
  for(const s of [-1,1]){
    b.face(ink,[s*2.5,0,-8],[s*2.5,2,-8],[0,2.1,-12],[0,0,-11])
    b.face('#a6dcd0',[0,.38,8],[s*2,.38,8],[s*8,.38,32])
    b.face('#e1f3dc',[s*2,.38,3],[s*2,.38,9],[s*6,.38,22])
  }
  if(steamer){
    b.box(ivory,0,3.1,0,4,2.2,12)
    b.box(steel,0,4,0,4.15,1.1,12)
    b.box(ivory,0,4.6,0,5,.4,14)
    b.rod(red,.87,[0,4,1],[0,8,1])
    b.rod(ink,.9,[0,7.5,1],[0,8.5,1])
    b.rod(ink,.12,[0,2,-7],[0,9,-7])
    b.face(red,[0,9,-7],[0,7.5,-7],[0,8.25,-4])
    b.box(steel,0,5.25,-3.8,3.4,1.65,3)
    b.box(ivory,0,6.12,-3.8,3.8,.32,3.5)
    for(let i=-5;i<=5;i+=1.25)b.box(ivory,0,4,i,4.25,1.1,.17)
  }else{
    b.rod(ink,.23,[0,2,-2],[0,22,-2])
  }
  const mesh=b.mesh()
  if(steamer)mesh.scale.set(2.25,1.7,2.45)
  return mesh
}

export function addVillages(scene){
  let seed=101
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const fleet=[-44,44].map(dz=>flag(scene,dock.east-dock.halfWidth-3,dock.north+dz,24,12))
  fleet.push(transport(scene))
  const extra=new T.Group()
  scene.add(extra)
  for(const h of havens)for(const dz of [-44,44])fleet.push(flag(extra,h.east+h.side*(h.halfWidth+3),h.north+dz,24,12))
  landmarks.forEach((site,i)=>{
    scene.add(village(site,i,rand))
    const x=shoreline(site.side,site.north)-site.side*9
    const pole=new Assembly()
    pole.rod(ink,.22,[x,0,-site.north],[x,17,-site.north])
    scene.add(pole.mesh())
    fleet.push(flag(scene,x,site.north,17,7))
    for(let k=0;k<6;k++){
      const m=boat(k===0)
      const n=site.north-245+k*134+rand()*60
      const offset=k===0?300:185+rand()*210
      const dir=k%2?-1:1
      const velocity=k===0?5:1.7+rand()
      const pier=havens.find(h=>h.name===site.name)??dock
      const pos=u=>{
        const clearance=Math.max(0,320-Math.max(0,Math.abs(u-pier.north)-100)*.6)
        return shoreline(site.side,u)-site.side*Math.max(offset,clearance)
      }
      scene.add(m)
      if(k===0){
        fleet.push(t=>{
          const phase=(velocity*t+700)%2800
          const heading=phase<1400?dir:-dir
          const north=n+dir*(Math.min(phase,2800-phase)-700)
          m.position.set(pos(north),.15*Math.sin(t*1.5+n),-north)
          m.rotation.y=(heading<0?Math.PI:0)-Math.atan((pos(north+1)-pos(north-1))*.5)
          m.rotation.z=.034*Math.cos(t+n)
        })
        continue
      }
      const sails=rig(m,k%2?red:steel)
      const initial={east:pos(n),north:n,heading:dir<0?Math.PI:0,speed:0,boom:0,heel:0,fill:0,tack:k%2?1:-1,dir}
      let b={...initial},tick=0
      // Integrate on the shared clock so a late joiner sees the same tacks.
      function advance(state,time,dt,mission){
        if(Math.abs(state.north-n)>480)state.dir=state.north>n?-1:1
        const ahead=state.north+state.dir*110
        const course=Math.atan2(pos(ahead)-state.east,ahead-state.north)
        const offset=(state.east-pos(state.north))*state.dir
        sailStep(state,windAt(state.east,state.north,10,time,mission),course,offset,dt)
      }
      fleet.push((t,viewer,mission)=>{
        m.visible=Math.abs(viewer-n)<3600
        if(!m.visible)return
        if(t<tick/2){b={...initial};tick=0}
        while(tick+1<=t*2){advance(b,tick/2,.5,mission);tick++}
        const now={...b}
        advance(now,tick/2,t-tick/2,mission)
        m.position.set(now.east,.12*Math.sin(1.5*t+n),-now.north)
        m.rotation.set(.012*Math.sin(t+n),-now.heading,-now.heel+.018*Math.cos(t+n),'YXZ')
        sails(now,t)
      })
    }
  })
  const update=(time=0,viewer=0,mission=1)=>{
    extra.visible=mission===2
    fleet.forEach(move=>move(time,viewer,mission))
  }
  update()
  return update
}
