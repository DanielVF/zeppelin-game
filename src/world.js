import {onshore} from './onshore.js'
import {shoreCaptains,walkingSurface} from './shoreScene.js'
import {lensPosition,lensFov} from './plate.js'
import {plateOptics} from './plateOptics.js'
import {addBirds} from './birds.js'
import {addPeople} from './towns/people.js'
import {addBarges} from './barges.js'
import {farmTile,cascina,finish} from './farms.js'
import {detailRadius} from './nesso.js'
import {helm,helmSeat,engine,elevator,seatFov,tripodEye} from './bridgeWalk.js'
import {bridgeEye,captainGaze,helmGaze,createBridge} from './gondola.js'
import {addRailways} from './trains.js'
import {createSmoke} from './smoke.js'
import {woodland,forestRenderer,forestDetailLayer} from './forest.js'
import {configureSceneTarget,scattering} from './optics.js'
import {createClouds} from './clouds.js'
import {weatherMaps} from './weatherMaps.js'
import {starfield} from './starfield.js'
import {moonAt,observer} from './astronomy.js'
import {windAir} from './weather.js'
import {createAltitude} from './altitude.js'
import {frontGondola} from './simulation.js'
import {riverRaster,texels} from './rivers.js'
import {landscapeTile} from './shore.js'
import {instanceHaze,hillsideMaterial,lakeMaterial,settlementMaterial} from './landscape.js'
import {shipUniforms,castShip} from './shipShade.js'
import {pointScale} from './pointLights.js'
import {cloudUniforms} from './cloudShade.js'
import {createTownShadows} from './townShadows.js'
import {townAt} from './towns/plans.js'
import {detailView} from './detailView.js'
import {vegetationWind,foliageGLSL,reedGeometry} from './vegetation.js'
import {lakeWind} from './lakeWind.js'
import * as T from 'three'
import {terrainHeight,surveyGround,noise} from './terrain.js'
import {bounds as milan} from './milan.js'
import {addVillages,addMooring} from './models.js'
import {createShip} from './airship.js'
import {skinUniforms} from './shipSkin.js'
import {rng as randomSource} from './math.js'

const {min,max,sin,cos,abs,PI}=Math
const rad=PI/180

// A shared crown and tapered boughs let the lowland trees shed their
// leaves without rebuilding streamed tiles when the clock changes.
function oakGeometry(){
  const crown=new T.IcosahedronGeometry(1).scale(1,.62,1).translate(0,.38,0)
  const vertices=Array.from(crown.attributes.position.array)
  const count=crown.attributes.position.count
  function limb(x,y,z,dx,dy,dz,width){
    const direction=new T.Vector3(dx,dy,dz)
    const cone=new T.ConeGeometry(width,direction.length(),4,1,true)
    cone.translate(0,direction.length()/2,0)
      .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction.normalize()))
      .translate(x,y,z)
    vertices.push(...cone.toNonIndexed().attributes.position.array)
  }
  limb(0,0,0,0,1,0,.084)
  for(let i=0;i<7;i++){
    const y=.32+.068*i,x=cos(i*2.4)*(.94-y),z=sin(i*2.4)*(.94-y)
    limb(0,y,0,x,.31,z,.051)
    limb(x*.52,y+.16,z*.52,x*.12-z*.3,.22,z*.12+x*.3,.027)
  }
  const tree=new T.BufferGeometry()
  tree.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  tree.setAttribute('branch',new T.BufferAttribute(new Float32Array(vertices.length/3).fill(1,count),1))
  tree.userData.crownCount=count
  tree.computeVertexNormals()
  return tree
}

// Stream 2 km tiles. Only nearby woods need individual tree meshes.
function hills(scene,water,light,preview) {
  const forestZoom={value:1}
  let activeOverlay
  const ground=hillsideMaterial({...light,forestZoom})
  const forest=forestRenderer(scene,{...light,forestZoom},ground.uniforms.grain.value)
  const stone=new T.MeshLambertMaterial({flatShading:true,fog:false})
  stone.onBeforeCompile=shader=>instanceHaze(shader,light)
  const courtyard=cascina(),farmMaterial=stone.clone()
  farmMaterial.side=T.DoubleSide
  farmMaterial.vertexColors=true
  farmMaterial.onBeforeCompile=stone.onBeforeCompile
  const woods=stone.clone()
  woods.onBeforeCompile=shader=>{
    instanceHaze(shader,light)
    shader.vertexShader=`
      ${foliageGLSL}
      uniform vec3 seasonTint;
      uniform float snowline,autumn,winter;
      #ifdef BROADLEAF
        attribute float branch;
      #endif
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      #ifdef BROADLEAF
        float shed=smoothstep(.23,.92,winter);
        if(branch<.5)transformed=mix(position,vec3(0.,.6,0.),shed);
        else transformed*=smoothstep(0.,.35,winter);
      #endif
      #ifdef REEDS
        float flexibility=.61,rate=3.9;
      #elif defined(BROADLEAF)
        float flexibility=.135,rate=2.1;
      #else
        float flexibility=.085,rate=1.52;
      #endif
      float height=max(0.,(transformed.y-.2)*1.25);
      vec2 bend=bendAt(instanceMatrix[3].xz,flow,rate+fract(instanceMatrix[3].x*.13));
      transformed.xz+=bend*flexibility*height*height*instanceMatrix[1].y/instanceMatrix[0].x;
    `).replace('#include <color_vertex>',`
      #include <color_vertex>
      vec3 flow=foliageFlow(instanceMatrix[3].xz);
      float snow=smoothstep(snowline-100.,snowline+100.,instanceMatrix[3].y);
      vec3 foliage=vColor.rgb*seasonTint;
      #ifdef BROADLEAF
        vec2 pos=instanceMatrix[3].xz;
        float grove=.5+.22*sin(pos.x*.042+pos.y*.017)+.18*cos(pos.y*.064);
        float leaf=grove+vColor.g-.16;
        vec3 oak=mix(vec3(.13,.17,.039),vec3(.62,.29,.033),smoothstep(.18,.52,leaf));
        oak=mix(oak,vec3(.36,.068,.019),smoothstep(.54,.92,leaf));
        foliage=mix(foliage,oak,autumn);
        foliage=mix(foliage,mix(vec3(.066,.045,.035),vec3(.24,.17,.106),leaf),winter);
        if(branch>.5)foliage=vec3(.115,.078,.06);
      #else
        foliage=mix(foliage,foliage*vec3(.82,.75,.86),autumn);
        foliage=mix(foliage,vec3(.018,.043,.029)+vColor.rgb*.21,winter);
        // Snow lies on the tips, leaving dark gaps between the pines.
        snow*=mix(1.,.14+.86*position.y,winter);
      #endif
      #ifdef REEDS
        foliage=mix(vColor.rgb,vec3(.39,.25,.09),max(autumn,winter));
      #endif
      foliage*=1.+flow.z*.42*(1.-.77*winter);
      vColor.rgb=mix(foliage,vec3(.63,.76,.83),snow*.83);
    `)
  }
  const broadleaf=woods.clone()
  broadleaf.defines={BROADLEAF:1}
  broadleaf.onBeforeCompile=woods.onBeforeCompile
  const reeds=woods.clone()
  reeds.defines={REEDS:1}
  reeds.side=T.DoubleSide
  reeds.onBeforeCompile=woods.onBeforeCompile
  const tuft=reedGeometry()
  const oak=oakGeometry()
  const green=['#25564a','#376347','#426f43','#4f7a40','#688841','#7c973f','#2f5d4d'].map(c=>new T.Color(c))
  const rock=new T.DodecahedronGeometry(1)
  const limestone=['#aa9984','#e0c297','#867f77','#c4b092'].map(c=>new T.Color(c))
  const matrix=new T.Matrix4()
  const tiles=new Map()
  const dryLand=new T.DataTexture(new Uint8Array([255,128,128,0]),1,1)
  dryLand.needsUpdate=true
  const unsown=new T.DataTexture(new Uint8Array(2),1,1,T.RGFormat)
  unsown.needsUpdate=true
  // Store the local canopy height in a tile-aligned texture. Tree bases
  // stay anchored as the sun turns and when the lake mirrors the slope.
  function canopy(tile,trees){
    const size=384,scale=size/2000
    const heights=new Uint8Array(size*size)
    function stamp(e,n,h){
      const x=(e-tile.x+1000)*scale-.5,y=(n-tile.n+1000)*scale-.5
      const r=h*.38*scale
      for(let j=Math.max(0,Math.ceil(y-r));j<=Math.min(size-1,y+r);j++){
        for(let i=Math.max(0,Math.ceil(x-r));i<=Math.min(size-1,x+r);i++){
          const weight=1-((i-x)**2+(j-y)**2)/(r*r)
          const k=j*size+i
          heights[k]=Math.max(heights[k],Math.round(weight*h*7))
        }
      }
    }
    for(const [e,n,,h] of trees)stamp(e,n,h)
    tile.forest.shadows(stamp)
    const map=new T.DataTexture(heights,size,size,T.RedFormat)
    map.minFilter=map.magFilter=T.LinearFilter
    map.needsUpdate=true
    return map
  }
  function scatter(tile){
    const {x,n}=tile
    const random=randomSource(x*913+n+42)
    const trees=[]
    const courts=[]
    tile.farms.scatter(
      // Poplars along the ditches are taller and narrower than the mulberries.
      (e,y,h,poplar)=>trees.push([e,y,h,(8+random()*4)*(poplar?1.7:1),green[3+Math.floor(random()*3)],poplar?.25:.45]),
      (e,y,h,angle)=>courts.push([e,y,h,angle]))
    tile.canopy=canopy(tile,trees)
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
    // Seed beds along actual shoreline edges, never across a masonry quay.
    const beds=[],reedRandom=randomSource(x*41+n+73)
    const indices=tile.mesh.geometry.index
    for(let i=0;tile.lakes.length&&i<indices.count;i+=3){
      const a=indices.getX(i),b=indices.getX(i+1),c=indices.getX(i+2)
      const edge=[a,b,c].filter(k=>bank.getX(k)===0)
      if(edge.length!==2)continue
      const [u,v]=edge,e=position.getX(u),y=-position.getZ(u),h=position.getY(u)
      if(townAt(e,y)||noise(e/75,y/75)<.50||Math.max(position.getY(a),position.getY(b),position.getY(c))-h>9)continue
      const dx=position.getX(v)-e,dn=-position.getZ(v)-y
      const count=Math.ceil(Math.hypot(dx,dn)/1.45)
      for(let j=0;j<count;j++){
        const f=(j+reedRandom())/count,size=1.8+reedRandom()*2.3
        beds.push([e+dx*f+reedRandom()-.5,y+dn*f+reedRandom()-.5,h,size,
          green[Math.floor(reedRandom()*green.length)]])
      }
    }
    tile.trees=[trees,rocks,beds].map((list,type)=>{
      if(!list.length)return null
      const mesh=new T.InstancedMesh([oak,rock,tuft][type],[broadleaf,stone,reeds][type],list.length)
      list.forEach(([e,y,h,size,c,girth=.45],i)=>{
        const r=size*girth
        if(type===1)matrix.makeRotationY(random()*PI)
          .scale(new T.Vector3(size,.35*size+random()*.4*size,size*.78)).setPosition(e,h,-y)
        else matrix.makeScale(r,size,r).setPosition(e,h-size*.2,-y)
        mesh.setMatrixAt(i,matrix)
        mesh.setColorAt(i,c)
      })
      scene.add(mesh)
      return mesh
    }).filter(Boolean)
    if(courts.length){
      const mesh=new T.InstancedMesh(courtyard,farmMaterial,courts.length)
      courts.forEach(([e,y,h,angle],i)=>mesh.setMatrixAt(i,matrix.makeRotationY(angle).setPosition(e,h,-y)))
      tile.trees.push(mesh)
      scene.add(mesh)
    }
  }
  function* parcelMap(farms,size){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
    for(const _ of farms.painting(ctx)){
      // Reading a pixel makes the canvas draw what it has queued so far.
      if(size>384)ctx.getImageData(0,0,1,1)
      yield
    }
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=8
    map.flipY=false
    return map
  }
  // Nearby fields get sharper edges and the bearing of their rows.
  function* cultivate(tile){
    const size=1024
    tile.sharp=yield* parcelMap(tile.farms,size)
    yield
    const {data,margin}=yield* tile.farms.sowing(size)
    const sown=new T.DataTexture(data,size,size,T.RGFormat)
    const balks=new T.DataTexture(margin,size,size,T.RedFormat)
    balks.magFilter=balks.minFilter=T.LinearFilter
    sown.needsUpdate=balks.needsUpdate=true
    tile.fields={sown,balks}
  }
  function fallow(tile){
    for(const map of [tile.sharp,tile.fields?.sown,tile.fields?.balks])map?.dispose()
    tile.sharp=tile.fields=tile.work=undefined
  }
  function build(x,n){
    const {land,bank,street,indices,water:surface,depth}=landscapeTile(x-1000,n-1000)
    const gradient=[],fields=[],cover=[],farms=farmTile(x,n),woods=woodland(x,n)
    for(let i=0;i<land.length;i+=3){
      const e=land[i],y=-land[i+2]
      fields.push(farms.cover(e,y,land[i+1]))
      // Slopes come from the ground beside a river, not from its cut.
      const step=detailRadius(e,y)<300?2:25
      const dx=(surveyGround(e+step,y)-surveyGround(e-step,y))/(2*step)
      const dz=(surveyGround(e,y-step)-surveyGround(e,y+step))/(2*step)
      gradient.push(dx,dz)
      cover.push(...woods.cover(e,y,land[i+1],Math.hypot(dx,dz),bank[i/3],fields[i/3]))
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.Float32BufferAttribute(land,3))
    geometry.setAttribute('wood',new T.Float32BufferAttribute(cover,2))
    geometry.setAttribute('gradient',new T.Float32BufferAttribute(gradient,2))
    geometry.setAttribute('bank',new T.Float32BufferAttribute(bank,1))
    geometry.setAttribute('cultivation',new T.Float32BufferAttribute(fields,1))
    geometry.setAttribute('street',new T.Float32BufferAttribute(street,1))
    geometry.setIndex(indices)
    const mesh=new T.Mesh(geometry,ground)
    scene.add(mesh)
    // A single tile can contain shores at different elevations. Each
    // triangle from landscapeTile lies entirely on one water plane.
    const layers=new Map()
    for(let i=0;i<surface.length;i+=9){
      const level=surface[i+1]
      if(!layers.has(level))layers.set(level,{positions:[],shore:[]})
      const {positions,shore}=layers.get(level)
      for(let j=i;j<i+9;j+=3){
        positions.push(surface[j],level,surface[j+2])
        shore.push(depth[j/3])
      }
    }
    const lakes=[]
    for(const [level,{positions,shore}] of layers){
      const g=new T.BufferGeometry()
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
      g.setAttribute('shore',new T.Float32BufferAttribute(shore,1))
      g.computeBoundingBox()
      const lake=new T.Mesh(g,water.materialAt(level))
      water.add(lake)
      lakes.push(lake)
    }
    const tile={mesh,lakes,x,n,farms,woods}
    tile.forest=forest(tile)
    if(fields.some(value=>value>0)){
      tile.parcels=finish(parcelMap(farms,384))
    }
    const channel=riverRaster(x,n)
    if(channel){
      const map=new T.DataTexture(channel,texels,texels)
      map.magFilter=T.LinearFilter
      map.minFilter=T.LinearMipmapLinearFilter
      map.anisotropy=8
      map.generateMipmaps=map.needsUpdate=true
      tile.rivers=map
    }
    mesh.onBeforeRender=()=>{
      ground.uniforms.rivers.value=tile.rivers??dryLand
      ground.uniforms.parcels.value=tile.sharp??tile.parcels??null
      ground.uniforms.sown.value=tile.fields?.sown??unsown
      ground.uniforms.balks.value=tile.fields?.balks??unsown
      ground.uniforms.canopy.value=tile.canopy??null
      ground.uniforms.tileCentre.value.set(x,n)
      ground.uniformsNeedUpdate=true
    }
    return tile
  }
  function landMesh(east,north){
    const i=Math.floor(east/2000),j=Math.floor(north/2000),key=i*100+j
    if(!tiles.has(key))tiles.set(key,build(i*2000+1000,j*2000+1000))
    return tiles.get(key).mesh
  }
  function stream(east,north,detail,overlay){
    // Compile the extra sampler only when a survey is requested.
    if(activeOverlay!==overlay){
      activeOverlay=overlay
      if(overlay){
        Object.assign(ground.uniforms,overlay)
        ground.defines.SURVEY=1
      }else delete ground.defines.SURVEY
      ground.needsUpdate=true
    }
    forestZoom.value=min(3,detail.zoom)
    // Skip the branch vertices entirely while the summer canopy is full.
    oak.setDrawRange(0,light.winter.value>0?Infinity:oak.userData.crownCount)
    for(const [key,t] of tiles)if(Math.hypot(east-t.x,north-t.n)>14500){
      for(const m of [t.mesh,...t.lakes])if(m){m.removeFromParent();m.geometry.dispose()}
      for(const m of t.trees??[]){m.removeFromParent();m.dispose()}
      t.forest.dispose()
      t.canopy?.dispose()
      t.parcels?.dispose()
      fallow(t)
      t.rivers?.dispose()
      tiles.delete(key)
    }
    for(const t of tiles.values())t.showTrees=false
    // On a jump the whole 13.5 km disc may be missing. Build nearby
    // ground first, then favour tiles in the current field of view.
    const missing=[]
    const i=Math.floor(east/2000),j=Math.floor(north/2000)
    for(let a=i-7;a<=i+7;a++)for(let b=j-7;b<=j+7;b++){
      const x=a*2000+1000,n=b*2000+1000,d=Math.hypot(x-east,n-north)
      if(d>13500)continue
      const key=a*100+b
      if(!tiles.has(key)){
        const priority=d<3000||detail.inFrame(x,n,650,2000)?d:d+13500
        missing.push({key,x,n,priority})
      }
    }
    missing.sort((a,b)=>a.priority-b.priority)
    const begin=performance.now()
    let pending=false
    for(const {key,x,n} of missing){
      tiles.set(key,build(x,n))
      if(!preview&&performance.now()-begin>=4){
        pending=true
        break
      }
    }
    const plough=performance.now()
    for(const tile of tiles.values()){
      const {x,n}=tile,d=Math.hypot(x-east,n-north)
      if(d>13500)continue
      tile.forest.update(detail)
      tile.showTrees=detail.woodedTile(x,n,d)
      if(tile.showTrees&&!tile.trees)scatter(tile)
      if(tile.showTrees&&tile.parcels&&!tile.fields){
        tile.work??=cultivate(tile)
        while(!tile.fields&&(preview||performance.now()-plough<3))tile.work.next()
        if(!tile.fields)pending=true
      }else if(!tile.showTrees&&d>5200)fallow(tile)
    }
    return {tiles,pending}
  }
  return {stream,landMesh}
}

function lighting(scene,sun,ambient){
  const moonLamp=new T.DirectionalLight(0xc4d7ff,0)
  scene.add(moonLamp)
  const light={homeLight:{value:new T.Vector2()},facadeLight:{value:0},hazeScale:{value:1},moonDir:{value:new T.Vector3()},moonlight:{value:0},moonRadius:{value:0},sunDir:{value:new T.Vector3()},daylight:{value:1},twilight:{value:0},
    hazeColor:{value:scene.fog.color},tint:{value:new T.Color()},seasonTint:{value:new T.Color()},autumn:{value:0},winter:{value:0},snowline:{value:0}}
  const mix=(out,night,day,dusk,a)=>out.set(night).lerp(new T.Color(day),a.daylight).lerp(new T.Color(dusk),a.twilight*.72)
  function update(a,site){
    const {east,south,elevation,daylight,twilight,winter,spring,autumn}=a
    const moon=moonAt(site)
    const up=moon.direction[1]
    const glow=a.darkness*moon.fraction**2.5*Math.sqrt(max(0,up))
    light.moonDir.value.fromArray(moon.direction)
    light.moonRadius.value=moon.radius
    light.moonlight.value=glow
    moonLamp.position.copy(light.moonDir.value)
    moonLamp.intensity=.54*glow
    light.homeLight.value.set(a.darkness,a.occupancy)
    light.facadeLight.value=a.darkness*Math.min(1,a.occupancy*2)
    light.daylight.value=daylight
    light.twilight.value=twilight
    light.snowline.value=a.snowline
    light.sunDir.value.set(east,elevation,south)
    light.autumn.value=autumn
    light.winter.value=winter
    light.seasonTint.value.setRGB(1+spring*.19,1+spring*.18,1)
    mix(light.tint.value,0x080c18,0xffffff,0xff9868,a)
    mix(scene.fog.color,0x0a101e,0xbdd9e8,0x8591ab,a)
    // Low winter sun warms the peaks while most of the valley stays cool.
    light.tint.value.lerp(new T.Color(0xffdfcd),winter*twilight*.61)
    scene.fog.color.lerp(new T.Color(0xb6c6dd),winter*daylight*.68)
    light.tint.value.lerp(new T.Color(0x435e91),glow)
    scene.fog.color.lerp(new T.Color(0x304569),glow)
    sun.position.copy(light.sunDir.value)
    sun.color.set(0xffeed3).lerp(new T.Color(0xff8343),twilight)
    sun.intensity=2.05*daylight
    ambient.color.set(0x7899e7).lerp(new T.Color(0xfff9f1),daylight)
    ambient.intensity=.012+.32*glow+1.838*daylight
  }
  return {light,update}
}

const skyUniforms=`
 uniform vec3 sunDir,hazeColor,tint,moonDir;
 uniform float moonlight,moonRadius;
 uniform float daylight,twilight,winter;
`
function atmosphere(scene,light) {
  const stars=starfield(scene,light)

  const sky=new T.Mesh(new T.SphereGeometry(33000,32,16),new T.ShaderMaterial({
    uniforms:light,side:T.BackSide,depthWrite:false,
    vertexShader:`
    #include <common>
    #include <logdepthbuf_pars_vertex>
    varying vec3 look;
    void main(){
      look=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      #include <logdepthbuf_vertex>
    }`,
    fragmentShader:`
    #include <logdepthbuf_pars_fragment>
    ${skyUniforms}
    ${scattering}
    varying vec3 look;
    void main(){
      #include <logdepthbuf_fragment>
      vec3 d=normalize(look);
      vec3 blue=skyRadiance(d);
      // Intersect the apparent disk with a unit sphere. The true solar
      // direction sets the tilt and curvature of the illuminated limb.
      vec3 offset=(d-moonDir)/moonRadius;
      float r=length(offset);
      float edge=clamp(fwidth(r)*.55,.016,.6);
      float disk=1.-smoothstep(1.-edge,1.+edge,r);
      vec3 normal=offset-moonDir*sqrt(max(0.,1.-r*r));
      float lit=smoothstep(-edge,edge,dot(normal,sunDir));
      float horizon=smoothstep(-.01,.065,d.y);
      blue+=vec3(.22,.30,.46)*moonlight*(exp(-r*.12)*.28+exp(-r*.8));
      vec3 lunar=mix(vec3(1.,.63,.33),vec3(.96,.97,1.),smoothstep(.02,.3,d.y));
      if(r<1.){
        vec3 pole=normalize(cross(moonDir,vec3(0.,1.,0.)));
        vec2 uv=vec2(dot(offset,pole),dot(offset,cross(pole,moonDir)));
        float maria=sin(8.*uv.x+sin(11.*uv.y))+sin(9.*uv.y-uv.x*3.)+.5*sin(18.*(uv.x+uv.y));
        lunar*=1.-.24*smoothstep(.45,1.5,maria)-.13*r*r;
        blue*=1.-.78*disk*(1.-daylight);
      }
      blue=mix(blue,lunar,lit*disk*horizon*(1.-.78*daylight));
      gl_FragColor=vec4(blue,1.);
      #include <colorspace_fragment>
    }`
  }))
  sky.renderOrder=100
  scene.add(sky)
  return (camera,time,site)=>{
    stars(camera,site)
    sky.position.copy(camera.position)
  }
}

export function lake(scene,light,reflectedClouds,background=false){
  const mirrors=new Map()
  const frustum=new T.Frustum(),projection=new T.Matrix4()
  let previousFields,previousSecond
  const last=new T.PerspectiveCamera()
  let lastTime=-Infinity
  const flow=lakeWind(background)
  const uniforms={...light,...flow.uniforms,time:{value:0},size:{value:new T.Vector2()},
    shower:{value:null},farShower:{value:null},rainArea:{value:new T.Vector3()},farRainArea:{value:new T.Vector3()}}
  const water=new T.Group()
  water.materialAt=level=>{
    if(!mirrors.has(level)){
      const target=new T.WebGLRenderTarget(1,1,{
        generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
      })
      const material=lakeMaterial({...uniforms,reflection:{value:target.texture}})
      mirrors.set(level,{target,material})
    }
    return mirrors.get(level).material
  }
  scene.add(water)
  // Keep the inverted lake bed from blocking the reflected shoreline.
  const belowSurface=[new T.Plane(new T.Vector3(0,-1,0),0)]
  const reflect=(renderer,camera,state,air,fields,weatherKey)=>{
    const {time}=state
    // The survey changes the sun and foliage without advancing flight time.
    if(fields!==previousFields||previousSecond!==air.second)lastTime=-Infinity
    previousSecond=air.second
    previousFields=fields
    const rain=fields.find(f=>f.kind==='rain'&&f.base<5&&f.rain>0)
    uniforms.shower.value=rain?.texture??null
    uniforms.farShower.value=rain?.far.texture??null
    if(rain)uniforms.farRainArea.value.set(rain.far.east,rain.far.north,rain.far.span)
    uniforms.rainArea.value.set(rain?.east??0,rain?.north??0,rain?.span??0)
    flow.update(camera.position,state,air,weatherKey)
    uniforms.time.value=time
    const size=uniforms.size.value
    const resized=size.x!==renderer.domElement.width||size.y!==renderer.domElement.height
    renderer.getDrawingBufferSize(size)
    // Keep square reflection pixels across aspect ratios and cap the cost per lake.
    const scale=min(.5,Math.sqrt(320000/(size.x*size.y)))
    const width=max(1,Math.round(size.x*scale)),height=max(1,Math.round(size.y*scale))
    // The lake samples the mirror in screen space, so even small view changes move it.
    if(!resized&&abs(time-lastTime)<0.4&&camera.position.equals(last.position)&&
      camera.quaternion.equals(last.quaternion)&&camera.projectionMatrix.equals(last.projectionMatrix))return
    last.copy(camera)
    lastTime=time
    camera.updateMatrixWorld()
    frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    water.visible=false
    scene.scale.y=-1
    const planes=renderer.clippingPlanes
    renderer.clippingPlanes=belowSurface
    pointScale.value=height/size.y
    for(const [level,{target,material}] of mirrors){
      if(!water.children.some(m=>m.material===material&&frustum.intersectsBox(m.geometry.boundingBox)))continue
      configureSceneTarget(target,fields.length?undefined:Math.min(4,renderer.capabilities.maxSamples))
      target.setSize(width,height)
      // Reflect y to 2h - y, keeping every point on the shore fixed.
      scene.position.y=2*level
      shipUniforms.upright.value.set(-1,2*level)
      belowSurface[0].constant=level
      if(fields.length){
        reflectedClouds??=createClouds(light)
        reflectedClouds(renderer,scene,camera,fields,time,target)
      }else{
        renderer.setRenderTarget(target)
        renderer.render(scene,camera)
      }
    }
    scene.position.y=0
    pointScale.value=1
    shipUniforms.upright.value.set(1,0)
    renderer.clippingPlanes=planes
    renderer.setRenderTarget(null)
    scene.scale.y=1
    water.visible=true
  }
  return {water,reflect,get windVersion(){return flow.version}}
}

// Keep centimetre-scale details distinct across the 49 km flight frustum,
// even with the close near plane used beside the gondola.
export function flightRenderer(canvas){
  return new T.WebGLRenderer({canvas,antialias:true,alpha:false,logarithmicDepthBuffer:true})
}

export function createWorld(canvas,{preview=false,getOverlay,placeGlasses,wallChart,flightLog,bindPicker,bindSurface,profile,onScenery,smokeWind}={}) {
  let bridge,develop
  const stepOffset=new T.Vector3()
  const renderer=flightRenderer(canvas)
  if(profile)renderer.info.autoReset=false
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(49,1,1,49000)
  scene.fog=new T.FogExp2(0xbdd9e8,0.000173)
  const sun=new T.DirectionalLight(0xffeed3,2.05)
  sun.position.set(1,1,.3)
  const ambient=new T.HemisphereLight(0xfff9f1,0xb8cad9,1.85)
  scene.add(sun,ambient)
  let altitude
  const {light,update}=lighting(scene,sun,ambient)
  const vegetation=vegetationWind(!preview)
  Object.assign(light,vegetation.uniforms,shipUniforms,cloudUniforms)
  const sky=atmosphere(scene,light)
  const smoke=createSmoke(scene,{light,budget:preview?Infinity:2,...smokeWind&&{sampleWind:smokeWind}})
  const clouds=createClouds(light,smoke.mesh),maps=weatherMaps(!preview)
  const lakeView=lake(scene,light,clouds,!preview),{water,reflect}=lakeView
  const townMaterial=settlementMaterial(light)
  const villages=addVillages(scene,water,townMaterial,smoke,light)
  const settlements=[]
  scene.updateMatrixWorld()
  scene.traverse(mesh=>{if(mesh.isMesh&&mesh.material===townMaterial)settlements.push(mesh)})
  const townShadows=createTownShadows(light,settlements)
  // The ground copies the shared uniforms, so the shadows come first.
  Object.assign(light,townShadows.uniforms)
  const terrain=hills(scene,water,light,preview)
  if(bindSurface)bindSurface(walkingSurface(terrain.landMesh,settlements))
  const captains=shoreCaptains(scene)
  // Milan is 45 km from the usual start. Load it on approach, clear of the
  // worker and every lake flight.
  let city,cityRequest
  function milanScenery(east,north){
    if(cityRequest||east<milan.west-20000||east>milan.east+20000||north<milan.south-20000||north>milan.north+20000)return
    cityRequest=import('./milan/city.js').then(({createCity})=>{
      city=createCity(scene,light,smoke,townShadows)
      previousFrame=undefined
      onScenery?.(city,smoke)
    }).catch(error=>{
      console.error('Milan scenery failed to load',error)
      cityRequest=undefined
    })
  }
  const people=addPeople(scene)
  const birds=addBirds(scene)
  const trains=addRailways(scene,smoke)
  const barges=addBarges(scene,light,preview)
  const ship=preview?new T.Group():createShip(light)
  const moor=addMooring(scene)
  scene.add(ship)
  if(!preview)clouds.amid(ship.userData.propBlur,ship.userData.propBlur.userData.amidCloud)
  const focus=new T.Vector3()
  let previousFrame,followTime,followHeading
  return (state,view,meter)=>{
    if(profile)renderer.info.reset()
    const {east,north,alt,heading,pitch,roll,time,speed}=state
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const pixelRatio=min(devicePixelRatio,1.6,Math.sqrt(2400000/(w*h)))
    const width=Math.round(w*pixelRatio), height=Math.round(h*pixelRatio)
    const captain=view.station===1&&!preview&&!view.sky
    const seat=!preview&&!view.external&&!view.sky&&(view.station===2?helm:view.station===4?engine:null)
    const port=view.station===3
    const positioning=view.station===7&&!view.glass
    const shore=view.station===onshore?view.shore:null
    const rig=(view.station===7||shore)&&view.glass?view.rig:null
    const viewerEast=shore?.east??east,viewerNorth=shore?.north??north
    const poses=Object.values(state.crew??{}).filter(p=>p.id!==state.player&&p.shore).map(p=>p.shore)
    if(!shore&&view.shore)poses.push(view.shore)
    const air=windAir(state.worldTime==null?{...state,worldTime:Date.UTC(2026,5,15,7)}:state)
    const weatherKey=JSON.stringify(state.weather)
    const latestFields=maps(state,weatherKey)
    const overlay=rig?undefined:getOverlay?.(state)
    const frame=[shore?.east,shore?.north,shore?.height,shore?.yaw,shore?.pitch,JSON.stringify(poses),positioning,view.loupe?.x,view.loupe?.y,view.exposing,(captain||positioning)&&wallChart?.key(state),view.rig&&Object.values(view.rig).join(),overlay,latestFields,weatherKey,vegetation.version,lakeView.windVersion,air.second,view.station,view.sky,captain,state.target,state.freeHelm,state.rudder,state.rudderAngle,state.elevatorAngle,state.throttle?.join(),view.bridgeX,view.bridgeZ,view.binoculars,view.lamps?.join(),view.reading,port,(port||captain)&&state.elevator,(port||captain)&&state.freePitch,(port||captain)&&state.ballast.join(),(port||captain)&&state.gas.join(),width,height,east,north,alt,heading,pitch,roll,time,speed,state.mission,state.mooring,view.external,view.yaw,view.pitch,view.zoom,view.side]
    frame.push(!!state.sway,state.flightId,!!view.silver)
    if(!preview&&!view.exposing&&previousFrame&&frame.every((v,i)=>v===previousFrame[i]))return
    meter?.begin(renderer)
    milanScenery(viewerEast,viewerNorth)
    captains(poses)
    previousFrame=frame
    if(width!==canvas.width||height!==canvas.height)renderer.setSize(width,height,false)
    camera.aspect=w/h
    camera.zoom=view.zoom||1
    ship.position.set(east,alt,-north)
    ship.rotation.set(pitch*rad,-heading*rad,-roll*rad,'YXZ')
    if(!preview)ship.userData.update(state)
    skinUniforms.silvered.value=view.silver?1:0
    moor(ship,state)
    const site=observer(air.second*1000,viewerEast,viewerNorth)
    update(air,site)
    castShip(ship,light.sunDir.value,!preview)
    light.hazeScale.value=state.weather?.haze??1
    if(!preview&&ship.userData.light(state,light,air))previousFrame=undefined
    scene.fog.density=.000173*light.hazeScale.value
    trains(time,air.darkness,state.mission)
    const yaw=(heading+(view.yaw||0))*rad,tilt=(view.pitch||0)*rad
    // From inside the control car, look out past its own shell at the hull,
    // the engines and the struts overhead.
    const {controlCar}=ship.userData,aboard=!preview&&!view.external&&!view.side&&!shore
    if(controlCar)controlCar.visible=!aboard
    camera.near=shore||view.side ? .12 : aboard ? .3 : 1
    if(!view.external||preview||port||view.side||captain||seat)followTime=undefined
    if(preview){
      camera.position.set(east,alt,-north)
      if(view.overhead!=null)camera.rotation.set(-PI/2,-view.overhead*rad,0,'YXZ')
      else camera.lookAt(...view.target)
      camera.fov=view.fov??57
    }else if(shore){
      camera.position.set(shore.east,shore.height+1.64,-shore.north)
      camera.rotation.set(shore.pitch*rad,-shore.yaw*rad,0,'YXZ')
      camera.zoom=1
      camera.fov=rig?lensFov(rig):72
    }else if(port){
      camera.position.set(-1.08,-frontGondola.down+.84,-frontGondola.forward-frontGondola.length/2+1.35+elevator.z)
        .applyQuaternion(ship.quaternion).add(ship.position)
      camera.rotation.set(-10*rad,PI/2,0,'YXZ')
      camera.quaternion.premultiply(ship.quaternion)
      camera.fov=56
      camera.zoom=1
    }else if(view.side){
      const {forward,down,length}=frontGondola
      camera.position.set(view.side*3.1,-down+.65,-forward+length/2-1.8).applyQuaternion(ship.quaternion).add(ship.position)
      camera.rotation.set(tilt,-yaw,0,"YXZ")
      camera.fov=68
    }else if(positioning){
      const {forward,down,length}=frontGondola
      const eye=tripodEye(view.rig)
      stepOffset.set(eye.x,eye.y,eye.z)
      camera.position.set(0,-down+.78,-forward-length/2+1.35).add(stepOffset)
        .applyQuaternion(ship.quaternion).add(ship.position)
      camera.rotation.set(eye.pitch,-eye.yaw,0,'YXZ')
      camera.quaternion.premultiply(ship.quaternion)
      camera.zoom=1
      camera.fov=74
    }else if(rig){
      const {forward,down,length}=frontGondola
      const lens=lensPosition(rig)
      camera.position.set(lens.x,-down+.78+lens.y,-forward-length/2+1.35+lens.z)
        .applyQuaternion(ship.quaternion).add(ship.position)
      camera.rotation.set(rig.pitch*rad,-rig.yaw*rad,0,'YXZ')
      camera.quaternion.premultiply(ship.quaternion)
      camera.fov=lensFov(rig)
      camera.zoom=1
    }else if(captain||seat){
      const {forward,down,length}=frontGondola
      if(seat===engine)stepOffset.set(engine.x-engine.distance,engine.y-.03,engine.z)
      else if(seat===helm)stepOffset.set(helm.x,0,helm.z+helmSeat.back)
      else bridgeEye(stepOffset,view,state.sway)
      camera.position.set(0,-down+.78,-forward-length/2+1.35).add(stepOffset).applyQuaternion(ship.quaternion).add(ship.position)
      camera.fov=seatFov
      if(seat){
        if(seat===engine){
          camera.rotation.set(0,-PI/2,0,'YXZ')
          camera.quaternion.premultiply(ship.quaternion)
        }else helmGaze(camera,heading)
        camera.zoom=seat===engine?min(1.25,camera.aspect*.86):min(1.48,camera.aspect*1.26)
      }else captainGaze(camera,ship,heading,view,state.sway)
      if(view.binoculars)camera.zoom*=5
    }else if(view.external){
      // Track cruise motion immediately, but let drift, heave and yaw move
      // the ship in the frame before the camera catches up. Orbit stays direct.
      const dt=time-followTime,h=heading*rad
      if(followTime===undefined||dt<0||dt>1||focus.distanceToSquared(ship.position)>100**2){
        focus.copy(ship.position)
        followHeading=h
      }else{
        focus.x+=sin(h)*speed*dt
        focus.z-=cos(h)*speed*dt
        focus.lerp(ship.position,1-Math.exp(-dt/.7))
        const turn=h-followHeading
        followHeading+=Math.atan2(sin(turn),cos(turn))*(1-Math.exp(-dt/.55))
      }
      followTime=time
      const bearing=followHeading+((view.yaw||0)+81)*rad
      const elevation=0.085-tilt
      const distance=163*max(1,1.35/camera.aspect)
      camera.position.set(-sin(bearing)*cos(elevation),sin(elevation),cos(bearing)*cos(elevation))
        .multiplyScalar(distance).add(focus)
      camera.position.y=max(terrainHeight(camera.position.x,-camera.position.z)+5,camera.position.y)
      camera.lookAt(focus.x,focus.y-18,focus.z)
      camera.fov=49
      camera.rotateY(-0.055)
    }else{
      camera.position.set(0,-13,-43).applyQuaternion(ship.quaternion).add(ship.position)
      camera.rotation.set(pitch*rad+tilt-.135,-yaw,-roll*rad,'YXZ')
      camera.fov=57
    }
    camera.updateProjectionMatrix()
    // Matched photographs were taken with a level, shifted lens.
    if(preview&&view.shift){
      camera.projectionMatrix.elements[9]+=view.shift
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    if(rig){
      camera.projectionMatrix.elements[8]+=2*rig.shift/180
      camera.projectionMatrix.elements[9]+=2*rig.rise/130
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
    }
    const detail=detailView(camera,view.binoculars)
    meter?.stage("Towns & people")
    villages(time,viewerNorth,state.mission,air,detail,weatherKey)
    const loadingPeople=people(state,air,detail,camera,height,preview?view.visit??0:undefined)
    if(loadingPeople)previousFrame=undefined
    if(barges(time,detail))previousFrame=undefined
    meter?.stage("Birds, wind & smoke")
    birds(state,air)
    vegetation.update(camera.position,state,air,weatherKey)
    if(smoke.update(time,state.mission,air,camera.position,state.worldTime,detail))previousFrame=undefined
    meter?.stage("Sky & terrain")
    sky(camera,time,site)
    const {tiles,pending}=terrain.stream(viewerEast,viewerNorth,detail,overlay)
    city?.update(camera.position,detail,overlay)
    if(pending||city?.pending)previousFrame=undefined
    meter?.stage("Town shadows",true)
    if(townShadows.update(renderer,detail,air.second,preview))previousFrame=undefined
    if(city?.shade(renderer,camera,preview))previousFrame=undefined
    const fields=maps.blend(renderer,time)
    clouds.shade(renderer,fields,camera.position,time)
    for(const t of tiles.values())for(const tree of t.trees??[])tree.visible=false
    meter?.stage("Lake reflections",true)
    // The half-resolution mirror retains the skyline and shaded canopy.
    camera.layers.disable(forestDetailLayer)
    if(controlCar)controlCar.visible=true
    reflect(renderer,camera,state,air,fields,weatherKey)
    if(controlCar)controlCar.visible=!aboard
    camera.layers.enable(forestDetailLayer)
    for(const t of tiles.values())for(const tree of t.trees??[])tree.visible=t.showTrees
    const inside=(captain||seat||positioning)&&!view.binoculars
    if(inside){
      meter?.stage("Bridge light",true)
      if(!bridge){
        bridge=createBridge(wallChart,flightLog)
        bindPicker?.(bridge.pick)
      }
      if(bridge.prepare(renderer,camera,{ship,sky:light,air,lamps:view.lamps,reading:view.reading},stepOffset,state,view.rig,positioning))previousFrame=undefined
    }
    meter?.stage("World",true)
    if(rig)develop??=plateOptics()
    clouds(renderer,scene,camera,fields,time,null,meter,rig?
      (color,depth)=>develop(renderer,camera,rig,state,!!view.exposing,color,depth,view.loupe,!!shore):null,
      inside&&!rig?target=>bridge.cover(renderer,target):null)
    if(inside){
      meter?.stage("Bridge",true)
      bridge.render(renderer,captain?placeGlasses:null)
    }
    if(port){
      meter?.stage("Altitude station",true)
      altitude??=createAltitude()
      if(altitude(renderer,state,w,h,{ship,sky:light,air,lamps:view.lamps}))previousFrame=undefined
    }
    meter?.end(renderer)
    profile?.(renderer.info,camera)
    return true
  }
}
