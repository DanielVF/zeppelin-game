import {windAt} from './wind.js'
import * as T from 'three'
import {terrainHeight,waterLevel,noise,landmarks} from './terrain.js'
import {addVillages,createShip,addMooring} from './models.js'

const {min,max,sin,cos,abs,PI}=Math
const rad=PI/180
function randomSource(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

// Stream 2 km tiles around the ship. Land, flight physics and water use the
// same 50 m sample points. Only nearby woods need individual tree meshes.
function hills(scene,water) {
  const colors=['#e6cc94','#b2bc67','#a6b961','#8fa755','#709349','#557e48','#396951','#315e52','#727c72','#968e77','#bab09a','#f7f2df'].map(c=>new T.Color(c))
  const ground=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const woods=new T.MeshLambertMaterial({flatShading:true})
  const fir=new T.ConeGeometry(1,1,5).translate(0,.5,0)
  const oak=new T.IcosahedronGeometry(1).scale(1,.62,1).translate(0,.38,0)
  const green=['#25564a','#376347','#426f43','#4f7a40','#688841','#7c973f','#2f5d4d'].map(c=>new T.Color(c))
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
      if(h>1430||waterLevel(e,y)!==null||towns.some(l=>abs(e-l.east)<150&&abs(y-l.north)<150))continue
      const density=noise(e/142,y/135)*.65+noise(e/47,y/47)*.35
      if(density<.44||random()>density*1.6)continue
      const type=h<340&&random()>.36?1:0
      trees[type].push([e,y,h,12+random()*21,green[Math.floor(random()*green.length)]])
    }
    tile.trees=trees.map((list,type)=>{
      const mesh=new T.InstancedMesh(type?oak:fir,woods,list.length)
      list.forEach(([e,y,h,size,c],i)=>{
        const r=size*(type?.45:.28)
        mesh.setMatrixAt(i,matrix.makeScale(r,size,r).setPosition(e,h-size*.2,-y))
        mesh.setColorAt(i,c)
      })
      scene.add(mesh)
      return mesh
    })
  }
  function build(x,n){
    const pos=[],col=[],idx=[],wet=[],surface=[]
    for(let j=0;j<=40;j++)for(let i=0;i<=40;i++){
      const e=x+i*50-1000,y=n+j*50-1000
      const level=waterLevel(e,y),h=terrainHeight(e,y)
      wet.push(level)
      pos.push(e,level===null?h:h-8,-y)
      const dx=(terrainHeight(e+25,y)-terrainHeight(e-25,y))/50
      const dz=(terrainHeight(e,y-25)-terrainHeight(e,y+25))/50
      const slope=Math.hypot(dx,dz)
      const light=(1-dx-.3*dz)/Math.sqrt((1+slope*slope)*2.09)
      const field=noise(e/205,y/180)*.68+noise(e/78,y/74)*.32
      const line=h+field*320
      const shade=line>2020?11:line>1450||slope>1.03?(light<.23?8:line>1720?10:9):
        level!==null?0:field<.32?2:field<.43?3:field<.54?4:field<.62?5:6
      const c=colors[shade].clone()
      if(light<.21)c.lerp(colors[7],shade===11?.2:.35).multiply(new T.Color(.42,.61,.96))
      else if(light<.53)c.multiply(new T.Color(.78,.88,.95))
      else if(light>.81)c.multiply(new T.Color(1.32,1.15,1.03))
      col.push(c.r,c.g,c.b)
      if(!i||!j)continue
      const k=j*41+i,a=k-41
      idx.push(a-1,a,k,k,k-1,a-1)
      const l=wet[k]??wet[k-1]??wet[a]??wet[a-1]
      if(l!==null)surface.push(e-50,l,50-y,e,l,50-y,e,l,-y,e,l,-y,e-50,l,-y,e-50,l,50-y)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(col,3))
    geometry.setIndex(idx)
    const mesh=new T.Mesh(geometry,ground)
    scene.add(mesh)
    let lake
    if(surface.length){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(surface,3))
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
  water.material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
    varying vec3 wp;
    uniform sampler2D breeze;
    uniform vec2 center;
    varying vec2 wind;
    void main(){
      wind=(texture2D(breeze,(position.xz-center)/12800.+.5).rg*255.-128.)/16.;
      wp=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:`
    varying vec3 wp;
    varying vec2 wind;
    uniform vec2 size;
    uniform float time;
    uniform sampler2D reflection;
    float hash(vec2 p) {
      vec3 p3=fract(vec3(p.xyx)*.1031);
      p3+=dot(p3,p3.yzx+33.33);
      return fract((p3.x+p3.y)*p3.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
    }
    float wave(vec2 p){
      return mix(noise(p*vec2(.09,.58)),noise(p*vec2(.58,.09)),
        abs(wind.x)/max(.01,abs(wind.x)+abs(wind.y)));
    }
    void main(){
      float dist=length(wp-cameraPosition);
      float grazing=1.-normalize(cameraPosition-wp).y;
      vec2 p=wp.xz;
      float strength=smoothstep(.12,2.4,length(wind));
      // Crossfade two moving patches so a change of wind never snaps the waves back.
      float phase=fract(time*.16);
      float a=wave(p-wind*(phase-.5)*4.);
      float b=wave(p-wind*(fract(phase+.5)-.5)*4.);
      float rip=.5+(.2+strength)*(mix(a,b,abs(phase*2.-1.))-.5);
      float swell=noise(p*vec2(.016,.076)-time*.095);
      vec2 uv=gl_FragCoord.xy/size+vec2(.01,.045)*(rip-.5)+vec2(.002,.02)*(swell-.5);
      vec3 ref=texture2D(reflection,uv).rgb;
      vec3 c=mix(vec3(.008,.135,.205),vec3(.025,.36,.405),smoothstep(.26,.76,noise(p*.0028)+swell*.17));
      c=mix(c,ref,.14+.39*pow(grazing,3.));
      c+=vec3(.045,.085,.1)*smoothstep(.64,.69,swell*.78+rip*.22);
      c+=vec3(.8,.85,.8)*smoothstep(.86,.92,rip*.78+swell*.22)*(1.-smoothstep(600.,1900.,dist));
      c=mix(c,vec3(.53,.71,.83),smoothstep(700.,6800.,dist));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  })
  scene.add(water)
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
    if(abs(time-lastTime)<0.4&&camera.position.distanceTo(last.position)<5&&
      camera.quaternion.angleTo(last.quaternion)<0.01&&camera.zoom===last.zoom&&
      camera.aspect===last.aspect&&camera.fov===last.fov)return
    last.copy(camera)
    lastTime=time
    water.visible=false
    scene.scale.y=-1
    renderer.setRenderTarget(mirror)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    scene.scale.y=1
    water.visible=true
  }
  return {water,reflect}
}

export function createWorld(canvas) {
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
  const ship=createShip()
  const moor=addMooring(scene)
  scene.add(ship)
  let previousFrame
  return (state,view)=>{
    const {east,north,alt,heading,pitch,roll,time,speed}=state
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const pixelRatio=min(devicePixelRatio,1.6,Math.sqrt(2400000/(w*h)))
    const width=Math.round(w*pixelRatio), height=Math.round(h*pixelRatio)
    const frame=[width,height,east,north,alt,heading,pitch,roll,time,speed,state.mission,state.mooring,view.external,view.yaw,view.pitch,view.zoom]
    if(previousFrame&&frame.every((v,i)=>v===previousFrame[i]))return
    previousFrame=frame
    if(width!==canvas.width||height!==canvas.height)renderer.setSize(width,height,false)
    camera.aspect=w/h
    camera.zoom=view.zoom||1
    ship.position.set(east,alt,-north)
    ship.rotation.set(pitch*rad,-heading*rad,-roll*rad,'YXZ')
    ship.userData.update(state)
    moor(ship,state)
    villages(time,north,state.mission)
    const yaw=(heading+(view.yaw||0))*rad,tilt=(view.pitch||0)*rad
    ship.visible=view.external
    if(view.external){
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
