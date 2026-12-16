import {frontGondola} from './simulation.js'
import {elevation} from './elevation.js'
import {landscapeTile} from './shore.js'
import {hillsideMaterial,lakeMaterial} from './landscape.js'
import {townAt} from './towns/plans.js'
import {windAt} from './wind.js'
import * as T from 'three'
import {terrainHeight,waterLevel,noise,landmarks} from './terrain.js'
import {addVillages,createShip,addMooring} from './models.js'

const {min,max,sin,cos,abs,PI}=Math
const rad=PI/180
function randomSource(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// Stream 2 km tiles. Only nearby woods need individual tree meshes.
function hills(scene,water) {
  const ground=hillsideMaterial()
  const woods=new T.MeshLambertMaterial({flatShading:true})
  const fir=new T.ConeGeometry(1,1,5).translate(0,.5,0)
  const oak=new T.IcosahedronGeometry(1).scale(1,.62,1).translate(0,.38,0)
  const green=['#25564a','#376347','#426f43','#4f7a40','#688841','#7c973f','#2f5d4d'].map(c=>new T.Color(c))
  const rock=new T.DodecahedronGeometry(1)
  const limestone=['#aa9984','#e0c297','#867f77','#c4b092'].map(c=>new T.Color(c))
  const matrix=new T.Matrix4()
  const tiles=new Map()
  function scatter(tile){
    const {x,n}=tile
    const random=randomSource(x*913+n+42)
    const towns=landmarks.filter(l=>abs(l.east-x)<1300&&abs(l.north-n)<1300)
    const trees=[[],[]]
    for(let i=0;i<2300;i++){
      const e=x+random()*2000-1000,y=n+random()*2000-1000
      const h=terrainHeight(e,y)
      if(h>1430||townAt(e,y)||waterLevel(e,y)!==null||towns.some(l=>abs(e-l.east)<150&&abs(y-l.north)<150))continue
      if(tile.lake && (waterLevel(e+25,y)!==null||waterLevel(e-25,y)!==null||
        waterLevel(e,y+25)!==null||waterLevel(e,y-25)!==null))continue
      const density=noise(e/142,y/135)*.65+noise(e/47,y/47)*.35
      if(density<.44||random()>density*1.6)continue
      const type=h<340&&random()>.36?1:0
      trees[type].push([e,y,h,12+random()*21,green[Math.floor(random()*green.length)]])
    }
    // Small groups of limestone outcrops at natural banks, clear of quays.
    const rocks=[]
    const {position,bank}=tile.mesh.geometry.attributes
    for(let i=0;i<bank.count;i++){
      if(bank.getX(i)!==0)continue
      const e=position.getX(i),y=-position.getZ(i),h=position.getY(i)
      if(townAt(e,y)||noise(e/93,y/93)<.52||random()<.66)continue
      const radius=3+random()*7
      for(let j=0;j<5;j++){
        const size=radius*(1-j*.17)
        rocks.push([e+(random()-.5)*j*radius,y+(random()-.5)*j*radius,h,size,
          limestone[Math.floor(random()*limestone.length)]])
      }
    }
    if(rocks.length)trees.push(rocks)
    tile.trees=trees.map((list,type)=>{
      const mesh=new T.InstancedMesh([fir,oak,rock][type],woods,list.length)
      list.forEach(([e,y,h,size,c],i)=>{
        const r=size*(type?.45:.28)
        if(type===2)matrix.makeRotationY(random()*PI)
          .scale(new T.Vector3(size,.35*size+random()*.4*size,size*.78)).setPosition(e,h,-y)
        else matrix.makeScale(r,size,r).setPosition(e,h-size*.2,-y)
        mesh.setMatrixAt(i,matrix)
        mesh.setColorAt(i,c)
      })
      scene.add(mesh)
      return mesh
    })
  }
  function build(x,n){
    const {land,bank,street,indices,water:surface,depth}=landscapeTile(x-1000,n-1000)
    const gradient=[]
    for(let i=0;i<land.length;i+=3){
      const e=land[i],y=-land[i+2]
      gradient.push((elevation(e+25,y)-elevation(e-25,y))/50,
        (elevation(e,y-25)-elevation(e,y+25))/50)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(land,3))
    geometry.setAttribute('gradient',new T.Float32BufferAttribute(gradient,2))
    geometry.setAttribute('bank',new T.Float32BufferAttribute(bank,1))
    geometry.setAttribute('street',new T.Float32BufferAttribute(street,1))
    geometry.setIndex(indices)
    const mesh=new T.Mesh(geometry,ground)
    scene.add(mesh)
    let lake
    if(surface.length){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(surface,3))
      g.setAttribute('shore',new T.Float32BufferAttribute(depth,1))
      lake=new T.Mesh(g,water.material)
      water.add(lake)
    }
    return {mesh,lake,x,n}
  }
  return (east,north)=>{
    for(const [key,t] of tiles)if(Math.hypot(east-t.x,north-t.n)>14500){
      for(const m of [t.mesh,t.lake])if(m){m.removeFromParent();m.geometry.dispose()}
      for(const m of t.trees??[]){m.removeFromParent();m.dispose()}
      tiles.delete(key)
    }
    const i=Math.floor(east/2000),j=Math.floor(north/2000)
    for(let a=i-7;a<=i+7;a++)for(let b=j-7;b<=j+7;b++){
      const x=a*2000+1000,n=b*2000+1000,d=Math.hypot(x-east,n-north)
      if(d>13500)continue
      const key=a*100+b
      if(!tiles.has(key))tiles.set(key,build(x,n))
      const tile=tiles.get(key)
      if(d<3700&&!tile.trees)scatter(tile)
    }
    return tiles
  }
}

function atmosphere(scene) {
  const random=randomSource(300)
  const sky=new T.Mesh(new T.SphereGeometry(33000,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`
    varying vec3 look;
    void main(){look=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`
    varying vec3 look;
    void main(){
      vec3 d=normalize(look);
      float h=smoothstep(-0.05,0.37,pow(max(0.,d.y),0.67));
      vec3 blue=mix(vec3(1.0,0.84,0.68),vec3(0.068,0.38,0.78),h);
      float sun=max(0.,dot(d,normalize(vec3(1.,0.62,0.3))));
      blue=mix(blue,vec3(0.035,0.23,0.58),smoothstep(.25,.94,d.y));
      gl_FragColor=vec4(blue+vec3(1.,.85,.54)*(.55*pow(sun,9.)+3.*pow(sun,240.)+smoothstep(.999,.9995,sun)),1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.renderOrder=100
  scene.add(sky)
  const clouds=new T.Group()
  const cloudMaterial=new T.ShaderMaterial({
    vertexShader:`varying vec3 wp;
    void main(){
      vec4 p=modelMatrix*instanceMatrix*vec4(position,1.);
      wp=p.xyz;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader:`varying vec3 wp;
    void main(){
      vec3 n=normalize(cross(dFdx(wp),dFdy(wp)));
      float l=dot(n,normalize(vec3(0.76,1.,0.13)));
      vec3 c=l<-.4?vec3(.57,.70,.81):l<.06?vec3(.8,.84,.85):vec3(1.,.98,.89);
      gl_FragColor=vec4(mix(c,vec3(.79,.9,1.),smoothstep(4500.,29500.,length(wp-cameraPosition))),1.);
      #include <colorspace_fragment>
    }`
  })
  const puff=new T.SphereGeometry(1,10,7)
  for(let i=0;i<72;i++){
    const cloud=new T.InstancedMesh(puff,cloudMaterial,13)
    const scale=150+random()*360
    cloud.position.set(random()*26000-13000,960+random()*1420,random()*40000-27000)
    for(let j=0;j<13;j++){
      const offset=(random()-0.5)*4
      const h=(0.32+random()*0.93)*(1-abs(offset)*0.38)
      cloud.setMatrixAt(j,new T.Matrix4().makeScale(scale*(0.7+random()),scale*h,scale)
        .setPosition(offset*scale,scale*h*0.6,random()*scale*1.4))
    }
    clouds.add(cloud)
  }
  scene.add(clouds)
  return (camera,time)=>{
    sky.position.copy(camera.position)
    clouds.position.x=sin(time/500)*920
  }
}

function lake(scene){
  const mirror=new T.WebGLRenderTarget(480,270)
  const last=new T.PerspectiveCamera()
  let lastTime=-Infinity
  const uniforms={reflection:{value:mirror.texture},time:{value:0},size:{value:new T.Vector2()}}
  const water=new T.Group()
  // Sample the local breeze at 200 m intervals around the viewer.
  const field=new T.DataTexture(new Uint8Array(64*64*4),64,64)
  field.magFilter=field.minFilter=T.LinearFilter
  uniforms.breeze={value:field}
  uniforms.center={value:new T.Vector2()}
  let sampled=-Infinity
  water.material=lakeMaterial(uniforms)
  scene.add(water)
  // Keep the inverted lake bed from blocking the reflected shoreline.
  const belowSurface=[new T.Plane(new T.Vector3(0,-1,0),0)]
  const reflect=(renderer,camera,time,mission)=>{
    if(abs(time-sampled)>.45){
      sampled=time
      const center=uniforms.center.value.set(Math.round(camera.position.x/200)*200,Math.round(camera.position.z/200)*200)
      for(let i=0;i<4096;i++){
        const x=center.x+(i%64-31.5)*200,n=-center.y-(Math.floor(i/64)-31.5)*200
        const air=windAt(x,n,(waterLevel(x,n)??0)+2,time,mission)
        field.image.data[i*4]=Math.round(128+16*air.east)
        field.image.data[i*4+1]=Math.round(128-16*air.north)
      }
      field.needsUpdate=true
    }
    uniforms.time.value=time
    renderer.getDrawingBufferSize(uniforms.size.value)
    // The lake samples the mirror in screen space, so even small view changes move it.
    if(abs(time-lastTime)<0.4&&camera.position.equals(last.position)&&
      camera.quaternion.equals(last.quaternion)&&camera.projectionMatrix.equals(last.projectionMatrix))return
    last.copy(camera)
    lastTime=time
    water.visible=false
    scene.scale.y=-1
    const planes=renderer.clippingPlanes
    renderer.clippingPlanes=belowSurface
    renderer.setRenderTarget(mirror)
    renderer.render(scene,camera)
    renderer.clippingPlanes=planes
    renderer.setRenderTarget(null)
    scene.scale.y=1
    water.visible=true
  }
  return {water,reflect}
}

export function createWorld(canvas,{preview=false}={}) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(49,1,1,49000)
  scene.fog=new T.FogExp2(0xbdd9e8,0.000173)
  const sun=new T.DirectionalLight(0xffeed3,2.05)
  sun.position.set(1,1,.3)
  scene.add(sun,new T.HemisphereLight(0xfff9f1,0xb8cad9,1.85))
  const sky=atmosphere(scene)
  const {water,reflect}=lake(scene)
  const terrain=hills(scene,water)
  const villages=addVillages(scene)
  const ship=preview?new T.Group():createShip()
  const moor=addMooring(scene)
  scene.add(ship)
  let previousFrame
  return (state,view)=>{
    const {east,north,alt,heading,pitch,roll,time,speed}=state
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const pixelRatio=min(devicePixelRatio,1.6,Math.sqrt(2400000/(w*h)))
    const width=Math.round(w*pixelRatio), height=Math.round(h*pixelRatio)
    const frame=[width,height,east,north,alt,heading,pitch,roll,time,speed,state.mission,state.mooring,view.external,view.yaw,view.pitch,view.zoom,view.side]
    if(!preview&&previousFrame&&frame.every((v,i)=>v===previousFrame[i]))return
    previousFrame=frame
    if(width!==canvas.width||height!==canvas.height)renderer.setSize(width,height,false)
    camera.aspect=w/h
    camera.zoom=view.zoom||1
    ship.position.set(east,alt,-north)
    ship.rotation.set(pitch*rad,-heading*rad,-roll*rad,'YXZ')
    if(!preview)ship.userData.update(state)
    moor(ship,state)
    villages(time,north,state.mission)
    const yaw=(heading+(view.yaw||0))*rad,tilt=(view.pitch||0)*rad
    ship.visible=view.external||!!view.side
    camera.near=view.side ? .12 : 1
    if(preview){
      camera.position.set(east,alt,-north)
      camera.lookAt(...view.target)
      camera.fov=57
    }else if(view.side){
      const {forward,down,length}=frontGondola
      camera.position.set(view.side*3.1,-down+.65,-forward+length/2-1.8).applyQuaternion(ship.quaternion).add(ship.position)
      camera.rotation.set(tilt,-yaw,0,"YXZ")
      camera.fov=68
    }else if(view.external){
      const bearing=yaw+81*rad
      const elevation=0.085-tilt
      const distance=163*max(1,1.35/camera.aspect)
      camera.position.set(-sin(bearing)*cos(elevation),sin(elevation),cos(bearing)*cos(elevation))
        .multiplyScalar(distance).add(ship.position)
      camera.position.y=max(terrainHeight(camera.position.x,-camera.position.z)+5,camera.position.y)
      camera.lookAt(east,alt-18,-north)
      camera.fov=49
      camera.rotateY(-0.055)
    }else{
      camera.position.set(0,-13,-43).applyQuaternion(ship.quaternion).add(ship.position)
      camera.rotation.set(pitch*rad+tilt-.135,-yaw,-roll*rad,'YXZ')
      camera.fov=57
    }
    camera.updateProjectionMatrix()
    sky(camera,time)
    const tiles=terrain(east,north)
    for(const t of tiles.values())for(const tree of t.trees??[])tree.visible=false
    reflect(renderer,camera,time,state.mission)
    for(const t of tiles.values())for(const tree of t.trees??[])tree.visible=Math.hypot(t.x-east,t.n-north)<3700
    renderer.render(scene,camera)
  }
}
