import {windAt} from './wind.js'
import * as T from 'three'
import {terrainHeight,shoreline,noise,landmarks,spines,lake as basin} from './terrain.js'
import {addVillages,createShip,addMooring} from './models.js'

const {min,max,sin,cos,abs,PI}=Math
const rad=PI/180
function randomSource(seed) {
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}

function hills(scene) {
  const random=randomSource(42)
  const colors=['#ecd898','#b2bc67','#9eb559','#7f9e50','#628946','#4f7b4a','#356855','#315e52','#727c72','#968e77','#bab09a','#f7f2df'].map(c=>new T.Color(c))
  const ground=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const details=[]
  const woods=new T.MeshLambertMaterial({flatShading:true})
  const fir=new T.ConeGeometry(1,1,5).translate(0,0.5,0)
  const oak=new T.IcosahedronGeometry(1).scale(1,0.62,1).translate(0,0.38,0)
  const green=['#25564a','#376347','#426f43','#4f7a40','#688841','#7c973f','#2f5d4d'].map(c=>new T.Color(c))
  const matrix=new T.Matrix4()
  function scatter(side,start,end) {
    const trees=[[],[]]
    for(let i=0;i<1180;i++){
      const d=12+random()**1.6*1180, n=start+(end-start)*random()
      const x=side?shoreline(side,n)+side*d:shoreline(-1,n)+random()*(shoreline(1,n)-shoreline(-1,n))
      const h=terrainHeight(x,n)
      if(h<8||h>840||landmarks.some(l=>l.side===side&&abs(n-l.north)<235&&d<185))continue
      const density=noise(x/142,n/135)*0.65+noise(x/47,n/47)*0.35
      if(density<0.42 || random()>density*1.6)continue
      const type=h<340 && random()>0.36 ? 1:0
      const size=10+random()*18+min(d*0.018,12)
      trees[type].push({x,n,h,size,c:green[Math.floor(random()*green.length)]})
    }
    trees.forEach((list,type)=>{
      if(!list.length)return
      const mesh=new T.InstancedMesh(type?oak:fir,woods,list.length)
      list.forEach(({x,n,h,size,c},i)=>{
        const r=size*(type?0.45:0.28)
        mesh.setMatrixAt(i,matrix.makeScale(r,size,r).setPosition(x,h-size*0.15,-n))
        mesh.setColorAt(i,c)
      })
      scene.add(mesh)
      details.push({mesh,start,end})
    })
  }

  function tile(side,start,end,across=false){
    const pos=[],col=[],idx=[]
    const inside=start>=basin.south&&end<=basin.north
    const segments=inside?120:40
    const widths=across?Array.from({length:segments+1},(_,i)=>i/segments):[-5,0,4]
    if(!across)for(let d=16;d<24500;d+=max(14,d*0.092))widths.push(d)
    const rows=inside?45:15
    for(let j=0;j<=rows;j++){
      for(let i=0;i<widths.length;i++){
        const n=start+(end-start)*(j+(j&&j<rows&&i>3&&i<widths.length-1?(random()-0.5)*0.6:0))/rows
        const d=widths[i]
        const x=across?shoreline(-1,n)*(1-d)+shoreline(1,n)*d:
          shoreline(side,n)+side*(d+(j&&j<rows&&i>3?(random()-0.5)*max(12,d*0.076):0))
        const elevation=terrainHeight(x,n)
        const h=inside&&((!across&&d<0)||!elevation)?-6:elevation
        pos.push(x,h,-n)
        const dx=(terrainHeight(x+18,n)-terrainHeight(x-18,n))/36
        const dz=(terrainHeight(x,n-18)-terrainHeight(x,n+18))/36
        const slope=Math.hypot(dx,dz)
        const light=(1-dx-0.3*dz)/Math.sqrt((1+slope*slope)*2.09)
        const field=noise(x/150,n/163)*0.68+noise(x/60,n/45)*0.32
        const line=h+field*320
        const shade=line>1770?11:line>1190||slope>1.03? (light<0.23?8:line>1480?10:9):
          h<4?0:field<0.35?2:field<0.45?3:field<0.54?4:field<0.62?5:6
        const c=colors[shade].clone()
        if(light<0.21)c.lerp(colors[7],shade===11?0.2:0.35).multiply(new T.Color(0.42,0.61,0.96))
        else if(light<0.53)c.multiply(new T.Color(0.78,0.88,0.95))
        else if(light>0.81)c.multiply(new T.Color(1.32,1.15,1.03))
        col.push(c.r,c.g,c.b)
        const k=j*widths.length+i,a=k-widths.length
        if(i&&j&&(!inside||!across||h>0||pos[3*a+1]>0||pos[3*a-2]>0||pos[3*k-2]>0))idx.push(a-1,a,k,k,k-1,a-1)
      }
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    geometry.setAttribute('color',new T.Float32BufferAttribute(col,3))
    // Keep the vertices along each shared tile edge, even on the distant mesh.
    const fine=idx.length,stride=5*widths.length
    for(let j=5;j<=rows;j+=5)for(let i=1;i<widths.length;i++){
      const k=j*widths.length+i,a=k-stride
      idx.push(a-1,a,k,k,k-1,a-1)
    }
    geometry.setIndex(idx)
    const mesh=new T.Mesh(geometry,ground)
    scene.add(mesh)
    details.push({mesh,start,end,fine,coarse:idx.length-fine})
    if(inside)scatter(side,start,end)
  }
  const bands=[-27700,-21900,-17600,-14400,basin.south]
  for(let n=-10700;n< -3400;n+=900)bands.push(n)
  bands.push(-3400)
  for(let i=-2500;i<16400;i+=900)bands.push(i)
  bands.push(16400,18200,20500,24600,30600)
  for(let i=1;i<bands.length;i++){
    const a=bands[i-1],b=bands[i]
    tile(-1,a,b)
    tile(1,a,b)
    if(b<=basin.south||a>=basin.north||spines.some(p=>b>=p[0][0]&&a<=p.at(-1)[0]))tile(0,a,b,true)
  }
  return details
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
  const surface=new T.PlaneGeometry(7400,28800,36,144)
  const points=surface.attributes.position
  const breeze=new T.BufferAttribute(new Float32Array(points.count*2),2)
  surface.setAttribute('breeze',breeze)
  let sampleTime=-Infinity
  const water=new T.Mesh(surface,new T.ShaderMaterial({
    uniforms,
    vertexShader:`
    varying vec3 wp;
    attribute vec2 breeze;
    varying vec2 wind;
    void main(){
      wind=breeze;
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
      vec3 c=mix(vec3(.016,.25,.32),vec3(.056,.50,.52),smoothstep(.26,.76,noise(p*.0028)+swell*.17));
      c=mix(c,ref,.26+.38*pow(grazing,3.));
      c+=vec3(.09,.17,.2)*smoothstep(.64,.69,swell*.78+rip*.22);
      c+=vec3(.8,.85,.8)*smoothstep(.86,.92,rip*.78+swell*.22)*(1.-smoothstep(600.,1900.,dist));
      c=mix(c,vec3(.53,.71,.83),smoothstep(700.,6800.,dist));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  water.rotation.x=-PI/2
  water.position.z=-2400
  scene.add(water)
  return (renderer,camera,time,mission)=>{
    if(abs(time-sampleTime)>.45){
      sampleTime=time
      for(let i=0;i<points.count;i++){
        const air=windAt(points.getX(i),2400+points.getY(i),2,time,mission)
        breeze.setXY(i,air.east,-air.north)
      }
      breeze.needsUpdate=true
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
}

export function createWorld(canvas) {
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(49,1,1,49000)
  scene.fog=new T.FogExp2(0xbdd9e8,0.000173)
  const sun=new T.DirectionalLight(0xffeed3,2.05)
  sun.position.set(1,1,.3)
  scene.add(sun,new T.HemisphereLight(0xfff9f1,0xb8cad9,1.85))
  const sky=atmosphere(scene)
  const details=hills(scene)
  const villages=addVillages(scene)
  const reflect=lake(scene)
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
      const bearing=yaw-34*rad
      const elevation=0.029-tilt
      const distance=163*max(1,1.35/camera.aspect)
      camera.position.set(-sin(bearing)*cos(elevation),sin(elevation),cos(bearing)*cos(elevation))
        .multiplyScalar(distance).add(ship.position)
      camera.position.y=max(terrainHeight(camera.position.x,-camera.position.z)+5,camera.position.y)
      camera.lookAt(east,alt-18,-north)
      camera.fov=49
      camera.rotateY(0.081)
    }else{
      camera.position.set(0,-13,-43).applyQuaternion(ship.quaternion).add(ship.position)
      camera.rotation.set(pitch*rad+tilt-.135,-yaw,-roll*rad,'YXZ')
      camera.fov=57
    }
    camera.updateProjectionMatrix()
    sky(camera,time)
    const n=-camera.position.z
    for(const {mesh,start,end,fine,coarse} of details){
      const distance=max(start-n,n-end)
      mesh.visible=!!fine&&distance<18500
      if(fine){
        if(distance>2900)mesh.geometry.setDrawRange(fine,coarse)
        else mesh.geometry.setDrawRange(0,fine)
      }
    }
    reflect(renderer,camera,time,state.mission)
    for (const d of details)if(!d.fine)d.mesh.visible=n>d.start-3100&&n<d.end+3100
    renderer.render(scene,camera)
  }
}
