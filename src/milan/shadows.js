import * as T from 'three'
import {atlasSize,slotCount,citySlots} from '../townShade.js'

// Sun maps for the city. Its streets run on for five kilometres, too many
// blocks to give each one a map like the towns. Three square maps follow the
// viewer instead, each wider and coarser than the last, and a fourth covers
// every tile. Each is kept until the viewer, the sun or the tiles move on.
const {min,max,abs,hypot,round,log2}=Math
const mapSize=2048
// Metres of clearance for roofs at the rim, and the tallest spire.
const roofs=30,tallest=130
const nearest=120

// Reach of the three maps that follow the viewer. The finest has no use for
// texels much smaller than a pixel, so it widens with the distance to the
// ground. Steps of two keep a climb from drawing it again all the time.
export function reaches(distance,last){
  const step=log2(max(1,distance/110))
  const kept=last&&log2(last/nearest)
  const k=min(3,kept!==undefined&&abs(step-kept)<.7?kept:round(step))
  const first=nearest*2**k,third=max(1500,first*3.4)
  return [first,Math.sqrt(first*third),third]
}

// Where to centre those maps: below the viewer, or at the subject of a long
// lens. The distance is the one at which an ordinary lens would show as much.
export function shadowFocus(camera,ground){
  const eye=camera.position,power=max(.1,camera.projectionMatrix.elements[5]/2.2)
  const height=max(2,eye.y-ground)
  if(power>1.8){
    const ahead=camera.getWorldDirection(new T.Vector3())
    const far=ahead.y<-.001?min(6000,height/-ahead.y):6000
    return {x:eye.x+ahead.x*far,z:eye.z+ahead.z*far,distance:far/power}
  }
  return {x:eye.x,z:eye.z,distance:height/power}
}

// Turn a map towards the sun around a point on the ground. The centre moves in
// whole texels, so the edges of the shadows stand still while it follows.
export function aimMap(camera,sun,x,y,z,reach){
  const across=new T.Vector3(sun.z,0,-sun.x)
  if(across.lengthSq()<1e-8)across.set(1,0,0)
  across.normalize()
  const up=new T.Vector3().crossVectors(sun,across)
  const w=reach,h=reach*sun.y+roofs,centre=new T.Vector3(x,y,z)
  const snap=(v,half)=>round(v/(2*half/mapSize))*2*half/mapSize
  const flat=hypot(sun.x,sun.z),slant=max(.02,sun.y)
  // The tallest caster stands far up a low beam.
  const sunward=reach*flat+(tallest+roofs)/slant,behind=reach*flat+2*roofs/slant
  camera.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(across,up,sun))
  camera.position.set(0,0,0).addScaledVector(across,snap(centre.dot(across),w))
    .addScaledVector(up,snap(centre.dot(up),h)).addScaledVector(sun,centre.dot(sun)+sunward)
  camera.updateMatrixWorld()
  Object.assign(camera,{left:-w,right:w,top:h,bottom:-h,near:0,far:sunward+behind})
  camera.updateProjectionMatrix()
  return 2*w/mapSize
}

function depthMaterials(light){
  const shared={side:T.DoubleSide,colorWrite:false}
  return {
    // Pavements, lawns and water lie flat and shade nothing. Left out of the
    // maps, they need no margin against shading themselves either, so the
    // shadows meet the walls even in the coarse map.
    walls:new T.ShaderMaterial({...shared,
      vertexShader:`attribute vec4 wall;
        void main(){gl_Position=wall.w<-.5?vec4(0.,0.,-2.,1.):projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:'void main(){}'
    }),
    // Thin the crowns in winter by the same pattern as the drawn leaves.
    crowns:new T.ShaderMaterial({...shared,uniforms:{winter:light.winter??{value:0}},
      vertexShader:`attribute float leaf;
        varying float vLeaf;
        varying vec3 crownPoint;
        void main(){
          vLeaf=leaf;
          crownPoint=position;
          gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
        }`,
      fragmentShader:`uniform float winter;
        varying float vLeaf;
        varying vec3 crownPoint;
        void main(){
          vec3 q=floor(crownPoint*9.);
          if(vLeaf>.5&&fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.55)<winter*.72)discard;
        }`
    })
  }
}

// area is the box {west,east,south,north} around every tile, ground its height.
export function createCityShadows(light,towns,area,ground){
  const {uniforms,atlas}=towns
  const scene=new T.Scene(),materials=depthMaterials(light),camera=new T.OrthographicCamera()
  scene.matrixWorldAutoUpdate=false
  const middle={x:(area.west+area.east)/2,z:-(area.south+area.north)/2}
  const whole=hypot(area.east-area.west,area.north-area.south)/2*1.12+50
  const maps=Array.from({length:citySlots},(_,i)=>({
    index:slotCount+i,level:i,x:i%2*mapSize,y:atlasSize+(i>>1)*mapSize,
    centre:{x:0,z:0},reach:0,texel:0,sun:new T.Vector3(),drawn:false,changed:false,age:0
  }))
  const groups=new Map(),sphere=new T.Sphere()
  // Only the maps around a tile need it. Allow for the shadows it throws.
  function touch({position,radius}){
    for(const map of maps){
      const d=hypot(position.x-map.centre.x,position.z-map.centre.z)
      if(d<map.reach*1.5+radius+300)map.changed=true
    }
  }
  function add(group,near){
    const casters=new T.Group(),position=group.position.clone()
    let radius=0
    casters.matrixAutoUpdate=false
    group.updateMatrixWorld(true)
    group.traverse(o=>{
      if(!o.isMesh)return
      const fine=o.parent===near
      // The far copy of a stand shares its instances and lists every shape.
      if(o.isInstancedMesh&&!fine&&!o.userData.far)return
      let caster
      if(o.isInstancedMesh){
        caster=new T.InstancedMesh(o.geometry,materials.crowns,0)
        caster.count=o.count
        caster.instanceMatrix=o.instanceMatrix
        caster.boundingSphere=o.boundingSphere
        caster.userData.shapes=o.userData.shapes
      }else caster=new T.Mesh(o.geometry,materials.walls)
      caster.userData.fine=fine
      caster.matrixAutoUpdate=false
      caster.matrixWorld.copy(o.matrixWorld)
      casters.add(caster)
      sphere.copy(o.boundingSphere??o.geometry.boundingSphere).applyMatrix4(o.matrixWorld)
      radius=max(radius,sphere.center.distanceTo(position)+sphere.radius)
    })
    scene.add(casters)
    const entry={casters,position,radius}
    groups.set(group,entry)
    touch(entry)
  }
  function remove(group){
    const entry=groups.get(group)
    if(!entry)return
    entry.casters.removeFromParent()
    groups.delete(group)
    touch(entry)
  }

  function draw(renderer,map,x,z,reach){
    const sun=map.sun.copy(light.sunDir.value)
    map.texel=aimMap(camera,sun,x,ground,z,reach)
    Object.assign(map.centre,{x,z})
    Object.assign(map,{reach,drawn:true,changed:false,age:0})
    for(const {casters} of groups.values())for(const caster of casters.children){
      const {fine,shapes}=caster.userData
      // Railings and lamps are thinner than a texel in all but the first map.
      caster.visible=!fine||!map.level
      if(shapes)caster.geometry=shapes[map.texel<.15?0:map.texel<.3?1:map.texel<1.2?2:3]
    }
    atlas.viewport.set(map.x,map.y,mapSize,mapSize)
    atlas.scissor.copy(atlas.viewport)
    renderer.setRenderTarget(atlas)
    renderer.render(scene,camera)
    renderer.setRenderTarget(null)
    towns.place(map.index,camera,map.x,map.y,mapSize,map.texel)
  }

  // Returns true while a map is still waiting to be drawn.
  function update(renderer,view,all,shown=true){
    const sun=light.sunDir.value
    const strength=shown?T.MathUtils.smoothstep(sun.y,.01,.05):0
    uniforms.cityShade.value=strength
    if(!strength)return false
    const focus=shadowFocus(view,ground),near=reaches(focus.distance,maps[0].reach)
    const queue=[]
    for(const map of maps){
      const last=map.level===citySlots-1
      const reach=last?whole:near[map.level],{x,z}=last?middle:focus
      map.age++
      const away=hypot(max(area.west-x,0,x-area.east),max(-area.north-z,0,z+area.south))
      if(!last&&away>reach*1.5){
        map.drawn=false
        towns.clear(map.index)
        continue
      }
      // Let the edge of a roof's shadow move by a third of a texel at most.
      const step=max(.0008,.3*map.texel*sun.y/25)
      const turned=map.sun.distanceTo(sun)/step
      const moved=hypot(x-map.centre.x,z-map.centre.z)/(.12*map.reach)
      const urgent=!map.drawn||map.reach!==reach||moved>1||map.sun.distanceTo(sun)>.02
      // Tiles arrive one after another. Gather more of them for the wider maps.
      const gathered=map.changed&&(all||map.age>=20*2**map.level)
      if(!urgent&&!gathered&&turned<=1)continue
      queue.push({map,x,z,reach,need:map.drawn?(urgent?1e3:0)+max(turned,moved):1e9-map.level})
    }
    queue.sort((a,b)=>b.need-a.need)
    const batch=all?queue:queue.slice(0,1)
    for(const {map,x,z,reach} of batch)draw(renderer,map,x,z,reach)
    return queue.length>batch.length||maps.some(m=>m.drawn&&m.changed)
  }
  return {add,remove,update,maps,scene}
}
