import * as T from 'three'
import {surfaceMap} from './surfaces.js'
import {applyFinishes} from './material.js'

// Render into one shared WebGL context, then copy each view to its card.
export function createThumbnailRenderer(){
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
  renderer.shadowMap.enabled=true
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-1,1,1,-1,.01,2000)
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true})
  const map=surfaceMap()
  material.onBeforeCompile=shader=>applyFinishes(shader,map)
  material.defaultAttributeValues={finish:[0,0,0,0]}
  const sun=new T.DirectionalLight('#fff4df',2.25)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.bias=-.0003
  const ground=new T.Mesh(new T.PlaneGeometry(1500,1500),new T.ShadowMaterial({opacity:.16,color:'#173e41'}))
  ground.rotation.x=-Math.PI/2
  ground.receiveShadow=true
  scene.add(ground,sun,new T.HemisphereLight('#fffaff','#c9bbac',1.85))

  return function render(entry,canvas,rotation=0){
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(entry.positions.slice(),3))
    geometry.setAttribute('color',new T.BufferAttribute(entry.colors,3))
    if(entry.finish)geometry.setAttribute('finish',new T.BufferAttribute(entry.finish,4))
    geometry.computeBoundingBox()
    const center=geometry.boundingBox.getCenter(new T.Vector3())
    const size=geometry.boundingBox.getSize(new T.Vector3())
    geometry.translate(-center.x,-center.y,-center.z)
    geometry.computeVertexNormals()
    const mesh=new T.Mesh(geometry,material)
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
    ground.position.y=-size.y/2-.02
    const angle=entry.angle+rotation
    const direction=a=>new T.Vector3(Math.sin(a),.48,-Math.cos(a))
    camera.position.copy(direction(angle)).multiplyScalar(500)
    camera.lookAt(0,0,0)
    camera.updateMatrixWorld()
    sun.position.copy(direction(angle+.87)).setY(1.6).multiplyScalar(200)
    const r=size.length()*.55
    Object.assign(sun.shadow.camera,{left:-r,right:r,bottom:-r,top:r,near:1,far:800})
    sun.shadow.camera.updateProjectionMatrix()

    // Frame the actual silhouette, including spires and projecting balconies.
    const bounds=new T.Box3(),point=new T.Vector3()
    const vertices=geometry.attributes.position
    for(let i=0;i<vertices.count;i++){
      bounds.expandByPoint(point.fromBufferAttribute(vertices,i).applyMatrix4(camera.matrixWorldInverse))
    }
    const {width,height}=canvas
    const extent=bounds.getSize(point)
    const halfH=Math.max(extent.y,extent.x*height/width)*.60
    const halfW=halfH*width/height
    const {x,y}=bounds.getCenter(point)
    Object.assign(camera,{left:x-halfW,right:x+halfW,bottom:y-halfH,top:y+halfH})
    camera.updateProjectionMatrix()
    if(renderer.domElement.width!==width)renderer.setSize(width,height,false)
    renderer.render(scene,camera)
    const ctx=canvas.getContext('2d')
    ctx.clearRect(0,0,width,height)
    ctx.drawImage(renderer.domElement,0,0)
    scene.remove(mesh)
    geometry.dispose()
    return size.toArray().map(Math.round).join(' × ')+' m'
  }
}
