import {pointScale,pointGLSL} from './pointLights.js'
import {frontGondola,hullProfile} from './cab.js'
import {addCabins} from './cabinExterior.js'
import {population} from './towns/population.js'
import {windSignals} from './windSignals.js'
import {sailWake} from './sailWake.js'
import {Assembly} from './assembly.js'
import {rng} from './math.js'
import {plans,townAt} from './towns/plans.js'
import {buildTown} from './towns/build.js'
import {tileRoof} from './towns/roofs.js'
import {TownAssembly} from './towns/surfaces.js'
import {maxLanterns} from './towns/material.js'
import larioDetails from './towns/lario-details.js'
import leccoDetails from './towns/lecco-details.js'
import northDetails from './towns/north-details.js'
import southComoDetails from './towns/south-como-details.js'
import erbaDetails from './towns/erba-details.js'
import brianzaDetails from './towns/brianza-details.js'
import comoDetails from './towns/como-details.js'
import resortDetails from './towns/resorts-details.js'
import westDetails from './towns/west-details.js'
import eastDetails from './towns/east-details.js'
import tremezzoDetails from './towns/tremezzo-details.js'
import inlandDetails from './towns/inland-details.js'
import centralEstates from './towns/estates-central-details.js'
import eastEstates from './towns/estates-east-details.js'
import bellagioEstates from './towns/estates-bellagio-details.js'
import westEstates from './towns/estates-west-details.js'
import monzaEstates from './towns/estates-monza-details.js'
import castles from './towns/castles-details.js'
import plainWest from './towns/plain-west-details.js'
import plainCanal from './towns/plain-canal-details.js'
import plainNorth from './towns/plain-north-details.js'
import plainSouth from './towns/plain-south-details.js'
import plainAdda from './towns/plain-adda-details.js'
import {windAt,sailStep} from './wind.js'
import * as T from 'three'
import {inRiver} from './rivers.js'
import { terrainHeight, waterLevel, mandello, varenna, sights, dock, havens, destination } from './terrain.js'

const ink = '#283338', brass = '#dd9c54', ivory = '#ffefcd', red = '#bd3728', steel = '#4a6062'
const vec = (...v) => new T.Vector3(...v)
const up = vec(0,1,0)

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
    fill(ink,-1926,42,3868,24)
    fill(brass,-1926,33,3868,5)
    c.fillStyle=ink
    c.textAlign='center'
    c.font='bold 63px sans-serif'
    c.fillText('Z - 01',55,142)
    for(let i of [-1,1])fill(brass,i<0?-330:174,114,265,5)
    c.restore()
  }
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=8
  return tex
}

function envelope(){
  const p=[],uv=[],idx=[]
  for(const [z,r] of hullProfile){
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

function empennage(b,g){
  const surfaces=[]
  for(let i=0;i<4;i++){
    const flap=new Assembly()
    const point=(z,h,w=0)=>[[w,h,z],[h,-w,z],[-w,-h,z],[-h,w,z]][i]
    const stations=[[36,8,7],[56,17,5],[60,17.6,4],[62,17.6,4],[63,17.6,3],[69,17.6,2],[70,17.6,1],[74,16,0]]
    for(let j=1;j<stations.length;j++){
      const [a,h,d]=stations[j-1], [z,y,l]=stations[j]
      const color=[null,ivory,ivory,red,ivory,red,ivory,steel][j]
      const panel=j>4?flap:b
      for(const s of [-.32,.32]) {
        panel.face(color,point(a,h,s),point(a,d,s),point(z,l,s),point(z,y,s))
        panel.rod(j===7?ink:brass,.075,point(z,l,s),point(z,y,s))
      }
      for(const [u,v] of [[h,y],[d,l]])panel.face(ink,point(a,u,-.32),point(a,u,.32),point(z,v,.32),point(z,v,-.32))
      panel.rod(ink,.21,point(a,h),point(z,y))
    }
    // Hinges and fabric ribs.
    for (const s of [-.34,.34]) {
      for(let h=3;h<16;h+=2) {
        const a=Math.max(50,36+(h-8)*20/9,75-h*2.9)
        if(a<60)b.rod('#aa9073',.04,point(a,h,s),point(60,h,s))
        flap.rod('#912f28',.055,point(Math.max(a,63),h,s),point(69,h,s))
      }
      for(let h of [4.5,10,15.5]) flap.rod(ink,.15,point(70,h,s),point(71,h,s))
    }
    flap.rod(ink,.35,point(74,16),point(74,0))
    for(let z of [48,55,62]) b.rod(ink,.065,point(z,14),point(z,0,14))
    b.rod(steel,.095,point(37,8),point(57,0,14))
    const hinge=flap.mesh()
    hinge.geometry.translate(0,0,-63)
    hinge.position.z=63
    hinge.name=i%2?'Elevator':'Rudder'
    g.add(hinge)
    surfaces.push(hinge)
  }
  return surfaces
}

export function createShip(){
  const g=new T.Group(), b=new Assembly()
  g.add(envelope())
  const surfaces=empennage(b,g)
  b.rod(brass,.48,[0,0,-76],[0,0,-74])
  b.rod(ink,.11,[0,0,-78],[0,0,-75])
  b.rod(brass,.52,[0,0,74],[0,0,75.3])
  b.box(steel,0,-10.7,-5,1.25,1.1,77)
  const front=new Assembly()
  addCabins(b,front)
  g.userData.controlCar=front.mesh()
  g.add(g.userData.controlCar)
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
  g.userData.update=({time,mooring,propSpeed,rudderAngle=0,elevatorAngle=0})=>{
    for(const [i,hinge] of surfaces.entries()){
      if(i%2)hinge.rotation.x=-elevatorAngle*Math.PI/180
      else hinge.rotation.y=rudderAngle*Math.PI/180
    }
    // Flight time freezes when the ropes catch, but the props coast on.
    time+=3*(mooring??0)
    const dt=Math.max(0,time-(lastTime??time))
    lastTime=time
    rotors.forEach((p,i)=>{
      const speed=propSpeed[[0,2,1,3][i]]
      p.rotation.z+=dt*24*speed*(i%2?1:-1)
    })
  }
  return g
}

function campanile(b,x,y,z,side,index){
  const top=y+43+index%3*5
  const tile=index%2?'#45887b':'#b44430'
  const cx=x+18*side
  b.wall(ivory,cx,y+6,z,22,32,45,y)
  tileRoof(b,cx,y+22,z,24,47,9,'#b44a32',ivory)
  b.wall('#ead39f',cx,y+4,z,38,26,16,y)
  for(let dz of [-14,-8,8,14])b.box(steel,cx-side*11,y+14,z+dz,1,7,2)
  b.wall('#ffe3b4',x,(top+y)/2-4,z,10,top-y+8,10,y)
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
function village(site,index,rand,record){
  const {north,side}=site
  const b=new TownAssembly(),smokeSources=[]
  const colors=site.name==='Varenna'?['#c95135','#efac38','#e97548','#ffe1ad','#b24934']:['#fff0ce','#fab274','#ffdb95','#f9e0b6','#eca683','#fff3df','#ffcc96']
  const tiles=['#bc462c','#aa4734','#c96339','#d77043','#984334']
  const pick=a=>a[Math.floor(rand()*a.length)]
  const plazaN=north
  const plazaX=site.east
  const elevation=terrainHeight(plazaX,plazaN)
  campanile(b,plazaX,elevation,-plazaN,side,index)
  b.uplight(0,elevation)
  for(const [x,z,y] of population.get(site.name).crowd.paths[0].doors){
    b.box('#433831',plazaX+side*z,y+1.35,-plazaN-side*x,.22,2.7,1.95)
  }
  record?.(b,0,'Church','Village church',elevation)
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
    const start=b.p.length
    b.part(cypress,k%2?'#304f43':'#38654b',[x,y+8,z],[6,22,6],new T.Quaternion())
    b.treeFrom(start,x,y,z,19,1.8)
  }
  // A small representative block, even for the largest cities.
  const count=Math.min(6,Math.ceil(Math.sqrt(site.population)/14))
  for(let i=-count;i<=count;i++){
    for(let row=-count;row<=count;row++){
      if(i*i+row*row>(count+.4)**2||rand()<.13)continue
      const z=-north+i*26+rand()*4
      const x=site.east+row*25+rand()*4
      if(waterLevel(x,-z)!==null||inRiver(x,-z,13))continue
      if(Math.abs(z+plazaN)<37 && Math.abs(x-plazaX)<44)continue
      if(townAt(x,-z)){
        // Leave castle grounds clear without moving any other house.
        for(let k=0;k<7;k++)rand()
        continue
      }
      const start=b.p.length
      const base=terrainHeight(x,-z)
      const h=10+Math.floor(rand()*4)*4
      const w=13+rand()*6,d=14+rand()*7
      const color=pick(colors),detail=rng(Math.floor(x*731+z*441))
      b.wall(color,x,base+h/2-7,z,w,h+14,d,base)
      tileRoof(b,x,base+h,z,w,d,2.7+rand()*2.1,pick(tiles),detail()<.45?color:null)
      if(rand()<.5){
        const east=x+w*.19,north=-z-4
        b.box('#efd0a1',east,base+h+3,-north,1.6,8,2)
        smokeSources.push({east,north,alt:base+h+7})
      }
      const levels=Math.round(h/4.6),pigment=detail()<.5?'#34574d':'#534439'
      for(const sideWall of [true,false])for(const sign of [-1,1]){
        for(let k=0;k<levels;k++)for(const u of [-.31,0,.31]){
          const X=x+(sideWall?sign*(w/2+.1):w*u),Z=z+(sideWall?d*u:sign*(d/2+.1))
          const entrance=sideWall&&sign===-side&&!u&&!k
          const y=base+.85+k*h/levels
          const shut=detail()<.24,r=shut?.96:1.58
          const point=(a,v)=>[X+(sideWall?0:a),y+v,Z+(sideWall?a:0)]
          if(entrance){
            b.box('#623c2b',X,base+1.78,Z,.3,3.56,2.6)
            b.box(ivory,X,base+3.62,Z,.5,.27,3.2)
          }else{
            const opening=b.p.length
            b.face(pigment,point(-r,0),point(r,0),point(r,2.8),point(-r,2.8))
            const room=b.opening(opening,false,shut)
            if(room)b.lights.push(X+(sideWall?sign*.25:0),y+1.4,Z+(sideWall?0:sign*.25),-room)
          }
        }
      }
      b.houseLights(start,x,base,z)
      record?.(b,start,'House',null,base)
    }
  }
  if(!record){
    const model=b.mesh()
    model.userData.smokeSources=smokeSources
    return model
  }
}

function receivingPier(dock,record){
  const b=new Assembly(), w=dock.halfWidth, l=dock.halfLength
  b.box('#79503b',-(dock.reach+36)/2,1,0,dock.reach-36,2,16)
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
  if(record)return record(b,0,'Pier','Receiving pier',0)
  const mesh=b.mesh()
  mesh.position.set(dock.east,0,-dock.north)
  return mesh
}

export function addMooring(scene){
  for(const site of [dock,mandello,varenna]){
    const mesh=receivingPier(site)
    mesh.rotation.y=Math.PI
    scene.add(mesh)
  }
  const diversion=new T.Group()
  for(const haven of havens){
    if(haven===dock)continue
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
      const target=vec(dock.east,2.4,-dock.north+side*24)
      const delta=target.sub(start).multiplyScalar(progress)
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
    if(!steamer)continue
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

const details={Como:comoDetails,...resortDetails,...westDetails,...eastDetails,...tremezzoDetails,...larioDetails,...northDetails,...leccoDetails,
  ...inlandDetails,...southComoDetails,...erbaDetails,...brianzaDetails,
  ...centralEstates,...eastEstates,...westEstates,...bellagioEstates,...monzaEstates,...castles,
  ...plainWest,...plainCanal,...plainNorth,...plainSouth,...plainAdda}
export function buildSettlements(scene,recorder,material,smoke,signals){
  const rand=rng(101)
  sights.forEach((site,i)=>{
    const plan=plans.get(site.name)
    const record=recorder?.(site,plan)
    const model=plan?buildTown(plan,details[site.name],record,population.get(site.name)?.crowd):village(site,i,rand,record)
    if(material)model.traverse(item=>{if(item.isMesh)item.material=material})
    scene?.add(model)
    if(signals)signals.push(...(model.userData.windSignals??[]))
    if(smoke)for(const source of model.userData.smokeSources??[])smoke.addSource(source)
    if(record){
      const pier=[mandello,varenna,...havens].find(p=>p.name===site.name)
      if(pier)receivingPier(pier,record)
    }
  })
}

// Batch window centres and promenade lamps in world space once. A stable
// threshold per window lets households go dark independently after dinner.
function townLights(scene,light){
  const globes=[],nearby=[]
  light.lanterns={value:Array.from({length:maxLanterns},()=>new T.Vector3())}
  light.lanternCount={value:0}
  const positions=[],threshold=[],point=new T.Vector3()
  scene.updateMatrixWorld()
  scene.traverse(mesh=>{
    const lights=mesh.userData.lights
    if(!lights)return
    for(let i=0;i<lights.length;i+=4){
      point.fromArray(lights,i).applyMatrix4(mesh.matrixWorld)
      const h=Math.sin(point.x*7+point.y*17+point.z*31)*43758
      positions.push(point.x,point.y,point.z)
      // Positive marks a lamp. Textured windows supply their own negative
      // threshold and untextured landmark lights use the world position.
      const type=lights[i+3]
      if(type>0)globes.push(point.clone())
      // The integer part distinguishes an emissive pane from a point alone.
      threshold.push(type>0?-1:type<0?1-type:h-Math.floor(h))
    }
    delete mesh.userData.lights
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('threshold',new T.Float32BufferAttribute(threshold,1))
  const uniforms={pointScale,magnification:{value:1},darkness:{value:0},occupancy:{value:0}}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      ${pointGLSL}
      attribute float threshold;
      uniform float occupancy,darkness,magnification;
      varying float brightness;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mv;
        #include <logdepthbuf_vertex>
        float room=fract(threshold);
        float lit=threshold<0.?min(1.,occupancy*2.):smoothstep(room,room+.07,occupancy);
        // Up close, let the emissive glass define the shape of the light.
        if(threshold>1.)lit*=mix(.14,1.,smoothstep(110.,460.,-mv.z/magnification));
        brightness=darkness*lit*(1.-smoothstep(600.,5400.,-mv.z/magnification));
        float dimming;
        gl_PointSize=pointSize(clamp(5600.*magnification/max(1.,-mv.z),3.,42.),3.,dimming);
        brightness*=dimming;
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      varying float brightness;
      void main(){
        #include <logdepthbuf_fragment>
        vec2 p=gl_PointCoord-.5;
        float r=length(p);
        float pane=1.-smoothstep(.115,.18,max(abs(p.x)*1.28,abs(p.y)));
        gl_FragColor=vec4(vec3(1.,.69,.29),brightness*(pane+.68*exp(-23.*r*r)));
      }`
  })
  const lamps=new T.Points(geometry,material)
  scene.add(lamps)
  return (air,detail)=>{
    uniforms.magnification.value=detail?.zoom??1
    light.lanternCount.value=0
    lamps.visible=!!air?.darkness&&air.occupancy>0
    if(!lamps.visible)return
    uniforms.darkness.value=air.darkness
    uniforms.occupancy.value=air.occupancy
    if(!detail)return
    // Local pools use the lamp positions already batched for the distant
    // glows. Keep the cost bounded even in a view across several towns.
    const eye=detail.position
    nearby.length=0
    for(const p of globes){
      if(eye.distanceToSquared(p)<900**2&&detail.inFrame(p.x,-p.z,p.y,28))nearby.push(p)
    }
    if(nearby.length>maxLanterns)nearby.sort((a,b)=>eye.distanceToSquared(a)-eye.distanceToSquared(b))
    light.lanternCount.value=Math.min(maxLanterns,nearby.length)
    for(let i=0;i<light.lanternCount.value;i++)light.lanterns.value[i].copy(nearby[i])
  }
}

export function addVillages(scene,water,material,smoke,light){
  const sites=[]
  for(const h of [mandello,varenna,...havens])for(const dz of [-44,44]){
    sites.push({east:h.east+h.side*(h.halfWidth+3),north:h.north+dz,alt:24,
      length:12,kind:'station',diversion:h!==dock&&h!==mandello&&h!==varenna})
  }
  buildSettlements(scene,null,material,smoke,sites)
  const signals=windSignals(scene,sites,light)
  const illuminate=townLights(scene,light)
  const moveFleet=addFleet(scene,water,smoke)
  const update=(time=0,viewer=0,mission=1,air,detail,weatherKey)=>{
    illuminate(air,detail)
    if(detail)signals(time,detail,mission,air,weatherKey)
    moveFleet(time,viewer,mission,air,detail)
  }
  update()
  return update
}

export function addFleet(scene,water,smoke){
  const fleet=[]
  // Short stretches of deep water, clear of the new piers.
  for(const center of [[-5800,-1700],[-5450,-6600],[-9700,-11400],[3270,7150],[5550,900],[6100,-2350]]){
    const [east,north]=center
    for(let k=0;k<5;k++){
      const m=boat(k===0)
      const n=north-220+k*114
      const dir=k%2?-1:1
      const x=east+(k-2)*95
      scene.add(m)
      if(k===0){
        const funnelHeight=8.5*1.7,funnelOffset=2.45
        function location(time){
          const phase=((5*time+700)%2800+2800)%2800
          const heading=phase<1400?dir:-dir
          const north=n+dir*(Math.min(phase,2800-phase)-700)
          const heave=.15*Math.sin(time*1.5+n),roll=.034*Math.cos(time+n)
          return {north,heading,heave,roll,visible:waterLevel(x,north)===0}
        }
        smoke?.addSource({kind:'steamer',seed:Math.round(n),locate:time=>{
          const {north,heading,heave,roll,visible}=location(time)
          if(visible)return {east:x-heading*funnelHeight*Math.sin(roll),north:north-heading*funnelOffset,
            alt:heave+funnelHeight*Math.cos(roll)}
        }})
        fleet.push(time=>{
          const {north,heading,heave,roll,visible}=location(time)
          m.visible=visible
          m.position.set(x,heave,-north)
          m.rotation.y=heading<0?Math.PI:0
          m.rotation.z=roll
        })
        continue
      }
      const wake=sailWake(water)
      const sails=rig(m,k%2?red:steel)
      const initial={east:x,north:n,heading:dir<0?Math.PI:0,speed:0,boom:0,heel:0,fill:0,tack:k%2?1:-1,dir}
      let b={...initial},last,origin,sampleTime
      let wind
      function advance(state,dt){
        if(Math.abs(state.north-n)>480)state.dir=state.north>n?-1:1
        const ahead=state.north+state.dir*110
        const course=Math.atan2(x-state.east,ahead-state.north)
        const offset=(state.east-x)*state.dir
        sailStep(state,wind,course,offset,dt)
      }
      fleet.push((t,viewer,mission,air,detail)=>{
        m.visible=Math.abs(viewer-n)<3600||
          (detail?.zoom>1&&detail.inFrame(x,n,10,650))
        wake.mesh.visible=false
        if(!m.visible)return
        const start=air?air.second-Math.floor(t):0
        // Freeze distant boats. Never reconstruct wind or wakes for missed time.
        if(last===undefined||t<last||Math.abs(origin-start)>2){
          b={...initial}
          origin=start
          last=undefined
        }
        if(last===undefined||t-last>1){
          wake.reset()
          sampleTime=t
          wind=undefined
          last=t
        }
        if(!wind||t-sampleTime>=.5)wind=windAt(b.east,b.north,10,t,mission,air)
        advance(b,t-last)
        last=t
        if(t-sampleTime>=.5){
          wake.sample(b,t)
          sampleTime=t
        }
        m.visible=waterLevel(b.east,b.north)===0
        m.position.set(b.east,.12*Math.sin(1.5*t+n),-b.north)
        m.rotation.set(.012*Math.sin(t+n),-b.heading,-b.heel+.018*Math.cos(t+n),'YXZ')
        sails(b,t)
        wake.draw(b,t,m.visible)
      })
    }
  }
  return (time,viewer,mission,air,detail)=>{
    for(const move of fleet)move(time,viewer,mission,air,detail)
  }
}
