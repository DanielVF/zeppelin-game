import * as T from 'three'
import {Assembly} from './assembly.js'
import {railways,atDistance,service,trainTime} from './railways.js'

const iron='#252c2c',trim='#ddbd78',stone='#a2927a',cap='#d9c6a8'
const round=new T.CylinderGeometry(1,1,1,16).toNonIndexed()
function cylinder(b,color,x,y,z,r,length,axis='z'){
  const rotation=new T.Quaternion().setFromEuler(new T.Euler(axis==='z'?Math.PI/2:0,0,axis==='x'?Math.PI/2:0))
  b.part(round,color,[x,y,z],[r,length,r],rotation)
}

function station(large){
  const b=new Assembly(),bays=large?7:5,w=bays*4
  b.box(stone,0,-.6,6,66,2.4,8)
  b.box(cap,0,.6,6,66,.16,8.2)
  b.box('#ecc483',0,5,11,w,10,9)
  for(const y of [1,5.3,9.8])b.box(cap,0,y,11,w+.5,.4,9.5)
  for(const side of [-1,1]){
    const z=11+side*4.55
    b.face('#994431',[-w/2-.7,10,11+side*5.3],[w/2+.7,10,11+side*5.3],
      [w/2-3,12.4,11],[-w/2+3,12.4,11])
    const x=side*(w/2+.7)
    b.face('#bc5c3b',[x,10,5.7],[x,10,16.3],[x-side*3.7,12.4,11])
    b.box('#ad6949',side*(w/2-4),12,12,1.1,3,1.1)
    for(let i=0;i<bays;i++){
      const u=(i-(bays-1)/2)*4
      for(const y of [2.3,7.4]){
        const h=y<4?3.4:2.1
        b.box(cap,u,y,z,2,h+.4,.25)
        b.box('#364341',u,y,z+.16*side,1.55,h,.13)
        b.box(trim,u,y,z+.25*side,.09,h,.08)
        if(y<4){
          cylinder(b,cap,u,4,z,1,.3)
          cylinder(b,iron,u,4,z+.17*side,.78,.16)
        }else for(const s of [-1,1])b.box('#466259',u+s*1.25,y,z+.14*side,.69,h,.15)
      }
      b.rod(iron,.07,[u,3.3,6.2],[u,4.65,3.2])
      b.rod(iron,.07,[u,4.65,6.2],[u,4.65,2.5])
    }
  }
  b.box('#425552',0,4.8,4.4,w+3,.22,4.3)
  b.box(iron,0,4.65,2.3,w+3,.32,.15)
  for(const x of [-14,14]){
    b.rod(iron,.08,[x,.7,3],[x,4.7,3])
    cylinder(b,iron,x,3.8,3,.65,.21)
    cylinder(b,'#fff2cb',x,3.8,2.88,.54,.08)
    b.rod(iron,.04,[x,4.2,2.82],[x,3.8,2.82])
    b.rod(iron,.04,[x,3.8,2.82],[x+.29,3.7,2.82])
  }
  return b.mesh()
}

// Soft additive lamp halos preserve visibility at flight distances.
function halos(positions){
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  return new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{power:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying float fade;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(2200./max(1.,-p.z),3.,64.);
        fade=1.-smoothstep(900.,4000.,-p.z);
      }`,
    fragmentShader:`
      uniform float power;
      varying float fade;
      void main(){
        vec2 v=gl_PointCoord-.5;
        gl_FragColor=vec4(1.,.66,.24,power*fade*exp(-25.*dot(v,v)));
      }`
  }))
}

function vehicle(kind){
  const b=new Assembly(),lights=new Assembly()
  const lamps=[]
  const engine=kind==='engine',coach=kind==='coach'
  const length=engine?8:coach?12:9
  b.box(iron,0,.94,0,length,.44,2.7)
  for(const side of [-1,1]){
    b.box(engine?'#a43c24':iron,side*length/2,1,0,.2,.42,2.85)
    for(const z of [-.92,.92])cylinder(b,iron,side*(length/2+.27),1,z,.18,.5,'x')
    const r=engine?.73:.48
    for(const x of [-length*.28,length*.28]){
      cylinder(b,iron,x,r,side*.77,r,.23)
      cylinder(b,'#767770',x,r,side*.89,r*.91,.05)
      cylinder(b,iron,x,r,side*.93,r*.79,.05)
      cylinder(b,'#9a6340',x,r,side*.99,.17,.1)
    }
    if(engine){
      b.box('#aa9b85',0,.64,side*1.06,4.8,.16,.14)
      b.box('#243b32',-.15,1.84,side*1.03,5.7,1.24,.56)
      b.box(trim,-.15,2.39,side*1.32,5.6,.055,.03)
      b.box(iron,-2.7,2.9,side*1.16,1.35,1,.1)
      b.box('#97783c',-2.7,2.9,side*1.23,1.1,.74,.08)
      cylinder(b,iron,3.84,1.58,side*.97,.27,.43,'x')
      lamps.push(4.17,1.58,side*.97)
      cylinder(lights,'white',4.07,1.58,side*.97,.215,.04,'x')
    }else if(coach){
      for(let i=-5;i<=5;i++){
        const x=i*.94,z=side*1.36
        b.box(trim,x,2.65,z,.84,1.18,.06)
        lamps.push(x,2.65,z+side*.11)
        lights.box('white',x,2.65,z+side*.04,.71,1.02,.04)
        b.box('#513824',x,2.89,z+side*.07,.72,.055,.03)
      }
    }else{
      const z=side*1.38
      for(let i=-4;i<=4;i++)b.box('#563731',i,2.22,z,.11,2.28,.12)
      for(const x of [-3,3])b.rod('#442e29',.09,[x-1,1.15,z],[x+1,3.33,z])
      b.box('#994932',0,2.2,z,2.4,2.16,.15)
      for(const y of [1.22,3.19])b.box(iron,0,y,z+side*.1,2.6,.11,.1)
    }
  }
  if(engine){
    cylinder(b,iron,.7,2.12,0,.86,5.9,'x')
    for(const x of [-1,.65,2.55,3.61])cylinder(b,'#57554a',x,2.12,0,.89,.1,'x')
    cylinder(b,iron,3.69,2.12,0,.72,.12,'x')
    cylinder(b,trim,3.78,2.12,0,.18,.1,'x')
    cylinder(b,iron,2.91,3.45,0,.27,1.5,'y')
    cylinder(b,iron,2.91,4.21,0,.36,.14,'y')
    cylinder(b,'#997a43',.45,3.12,0,.42,.75,'y')
    b.box('#243b32',-2.7,2.29,0,2.33,2.35,2.3)
    b.box(iron,-2.7,3.58,0,2.7,.24,2.85)
  }else{
    b.box(coach?'#863e24':'#804235',0,2.2,0,length-.65,2.32,2.7)
    if(coach)b.box('#b48741',0,2.61,0,length-.63,1.37,2.71)
    for(let j=-4;j<4;j++){
      const roof=(x,k)=>[x,3.72-.022*k*k,k*.37]
      const u=length/2-.16
      b.face(coach?'#60504a':'#716867',roof(-u,j),roof(u,j),roof(u,j+1),roof(-u,j+1))
      for(const x of [-u,u])b.face('#52372c',[x,3.33,0],roof(x,j),roof(x,j+1))
    }
  }
  const model=b.mesh()
  if(engine||coach){
    const glass=lights.mesh()
    glass.material=new T.MeshBasicMaterial()
    model.add(glass,halos(lamps))
  }
  return model
}

function portal(){
  const b=new Assembly()
  b.box(stone,-7,3.4,0,18,9,10)
  b.box(cap,0,8,0,4.5,.55,10.7)
  b.box('#111719',2.05,1.72,0,.15,4,5.4)
  cylinder(b,'#111719',2.05,3.65,0,2.7,.16,'x')
  for(const s of [-1,1])b.box(cap,2.15,1.65,s*3,.5,4,.58)
  for(let j=0;j<15;j++){
    const p=(i,r)=>[2.32,3.65+r*Math.sin(i*Math.PI/15),r*Math.cos(i*Math.PI/15)]
    b.face(j%2?cap:'#c4ae91',p(j,2.7),p(j,3.3),p(j+1,3.3),p(j+1,2.7))
  }
  return b.mesh()
}

// A span crosses two sampling intervals. Follow both chords so the
// keystone stays under the parapet even around a curved headland.
function viaduct(b,start,middle,end){
  const steps=14
  const section=(t,z,y)=>{
    const a=t<.5?start:middle,c=t<.5?middle:end
    const v=c(z,y),f=t<.5?2*t:2*t-1
    return a(z,y).map((x,j)=>x+f*(v[j]-x))
  }
  const arch=(j,z,r)=>section(.5-.41*Math.cos(j*Math.PI/steps),z,-9.6+r*Math.sin(j*Math.PI/steps))
  for(const z of [-2.85,2.85]){
    for(let j=0;j<steps;j++){
      const crown=k=>section(.5-.41*Math.cos(k*Math.PI/steps),z,-.21)
      b.face(j%2?cap:'#bda88a',arch(j,z,7.5),arch(j+1,z,7.5),arch(j+1,z,8.3),arch(j,z,8.3))
      b.face(stone,arch(j,z,8.3),arch(j+1,z,8.3),crown(j+1),crown(j))
      if(z>0)b.face('#706359',arch(j,z,7.5),arch(j+1,z,7.5),arch(j+1,-z,7.5),arch(j,-z,7.5))
    }
    for(const t of [.09,.91]){
      const f=t<.5?start:end
      const edge=y=>section(t,z,y)
      b.face(stone,f(z,-.21),edge(-.21),edge(-45),f(z,-45))
      if(z>0)b.face('#817360',edge(-9.6),section(t,-z,-9.6),section(t,-z,-45),edge(-45))
    }
  }
}

// Local x points along the rails. Use the same cross sections for the
// deck and both walls so they meet even on sharp curves.
function permanentWay(scene,line){
  const {points}=line,gate=portal()
  const b=new Assembly()
  const sections=points.map((p,i)=>{
    const a=points[i-1]??p,c=points[i+1]??p
    const angle=Math.atan2(c.n-a.n,c.x-a.x)
    return (z,y)=>[p.x+z*Math.sin(angle),p.h+y,-p.n+z*Math.cos(angle)]
  })
  const elevated=p=>p&&!p.station&&p.h-p.ground>10
  let lastArch=0
  for(let i=1;i<points.length;i++){
    const a=points[i-1],c=points[i]
    if(a.tunnel&&c.tunnel)continue
    if(a.tunnel||c.tunnel){
      const p=a.tunnel?a:c,entry=gate.clone()
      entry.position.set(p.x,p.h,-p.n)
      entry.rotation.y=Math.atan2(c.n-a.n,c.x-a.x)+(a.tunnel?0:Math.PI)
      scene.add(entry)
    }
    const u=sections[i-1],v=sections[i]
    const strip=(color,z,y,w,h)=>b.face(color,u(z,y),v(z,y),v(w,h),u(w,h))
    strip('#766d60',-2.85,-.22,2.85,-.22)
    if(i>lastArch&&elevated(a)&&elevated(c)&&elevated(points[i+1])){
      viaduct(b,u,v,sections[i+1])
      lastArch=i+1
    }
    const arch=i<=lastArch
    for(const side of [-1,1]){
      const z=side*2.85
      strip('#b5afa0',side*.65,0,side*.81,0)
      strip(iron,side*.72,0,side*.72,-.23)
      strip(cap,z,-.2,z+side*.36,-.2)
      strip(stone,z+side*.36,-.2,z+side*.36,-.74)
      if(!arch)strip('#948673',z,-.22,z+side*2,-46)
      if(!a.station&&a.h-a.ground>3){
        strip(stone,z,-.22,z,.65)
        strip(cap,z,.65,z-side*.32,.65)
        strip(stone,z-side*.32,.65,z-side*.32,-.22)
      }
    }
    if(i%100===0||i===points.length-1){
      scene.add(b.mesh())
      b.clear()
    }
  }
  // A short-radius detail layer keeps the thousands of timber sleepers
  // out of distant views.
  const timber=new T.BoxGeometry(.23,.12,2.52)
  const oak=new T.MeshLambertMaterial({color:'#45362c'})
  const matrix=new T.Matrix4()
  for(let i=0;i<line.length;i+=500){
    const ties=new T.InstancedMesh(timber,oak,626)
    let count=0
    for(let s=i;s<Math.min(i+500,line.length);s+=.8){
      const p=atDistance(line,s)
      if(!p.tunnel)ties.setMatrixAt(count++,matrix.makeRotationY(p.angle).setPosition(p.x,p.h-.17,-p.n))
    }
    if(!count)continue
    ties.count=count
    const lod=new T.LOD()
    ties.computeBoundingSphere()
    lod.position.copy(ties.boundingSphere.center)
    ties.position.copy(lod.position).negate()
    lod.addLevel(ties,0)
    lod.addLevel(new T.Group(),600)
    scene.add(lod)
  }
}

// Reconstruct each puff from the shared clock so spectators and late
// joiners see the same wake, including when the engine is standing still.
function steam(scene,line){
  const count=24,positions=new T.BufferAttribute(new Float32Array(count*3),3)
  const ages=new T.BufferAttribute(new Float32Array(count),1)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',positions)
  geometry.setAttribute('age',ages)
  const plume=new T.Points(geometry,new T.ShaderMaterial({
    uniforms:{light:{value:1},exhaust:{value:1}},transparent:true,depthWrite:false,
    vertexShader:`
      attribute float age;
      varying float alpha;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp((850.+7300.*age)/max(1.,-p.z),1.,160.);
        alpha=.48*(1.-age)*(1.-smoothstep(700.,3000.,-p.z));
      }`,
    fragmentShader:`
      varying float alpha;
      uniform float light,exhaust;
      void main(){
        vec2 v=gl_PointCoord-.5;
        gl_FragColor=vec4(vec3(.86,.84,.8)*light,exhaust*alpha*(1.-smoothstep(.01,.25,dot(v,v))));
      }`
  }))
  plume.frustumCulled=false
  scene.add(plume)
  return (time,darkness,mission)=>{
    for(let i=0;i<count;i++){
      const age=(time+i*.2)%4.8
      const {s,direction}=service(line,time-age)
      const p=atDistance(line,s+direction*24.91)
      positions.setXYZ(i,p.x+age*.6,p.h+4.25+age*2.3,-p.n+Math.sin(time-age)*age*.38)
      ages.setX(i,p.tunnel?1:age/4.8)
    }
    const travel=Math.abs(service(line,time).s-service(line,time-.5).s)
    plume.material.uniforms.exhaust.value=.14+.11*travel
    plume.material.uniforms.light.value=1-.93*darkness
    positions.needsUpdate=ages.needsUpdate=true
  }
}

export function addRailways(scene){
  const small=station(false),large=station(true)
  const engine=vehicle('engine'),coach=vehicle('coach'),goods=vehicle('goods')
  const trains=railways.map(line=>{
    permanentWay(scene,line)
    for(const stop of line.stops){
      const p=atDistance(line,stop.s)
      const building=(stop===line.stops[0]||stop===line.stops.at(-1)?large:small).clone()
      building.position.set(p.x,p.h,-p.n)
      building.rotation.y=p.angle
      scene.add(building)
    }
    const cars=[engine,coach,coach,goods,goods].map(model=>model.clone())
    scene.add(...cars)
    return {cars,puff:steam(scene,line)}
  })
  const dark=new T.Color('#273936'),lamp=new T.Color('#fff4cd'),pane=new T.Color('#ffce76')
  return (time,darkness,mission)=>{
    engine.children[0].material.color.copy(dark).lerp(lamp,darkness)
    coach.children[0].material.color.copy(dark).lerp(pane,darkness)
    engine.children[1].material.uniforms.power.value=darkness
    coach.children[1].material.uniforms.power.value=.45*darkness
    trains.forEach(({cars,puff},i)=>{
      const clock=trainTime(i,time,mission)
      puff(clock,darkness)
      const line=railways[i]
      const {s,direction}=service(line,clock)
      cars.forEach((car,j)=>{
        const d=s+direction*[22,11,-2,-13.5,-23.5][j]
        const p=atDistance(line,d)
        car.position.set(p.x,p.h,-p.n)
        const a=atDistance(line,d-3),b=atDistance(line,d+3)
        const yaw=Math.atan2(direction*(b.n-a.n),direction*(b.x-a.x))
        car.rotation.set(0,yaw,direction*Math.atan2(b.h-a.h,6),'YXZ')
        car.visible=!(a.tunnel&&b.tunnel)
      })
    })
  }
}
