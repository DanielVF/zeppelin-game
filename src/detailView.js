import * as T from 'three'

// Magnification changes the screen size used for detail selection. Depth
// testing, atmospheric extinction and the terrain horizon stay in world units.
export function detailView(camera,binoculars=false){
  camera.updateMatrixWorld()
  const frustum=new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  const sphere=new T.Sphere(),box=new T.Box3()
  const zoom=Math.max(1,camera.zoom)
  return {zoom,binoculars,position:camera.position,
    inFrame(east,north,alt,radius){
      sphere.center.set(east,alt,-north)
      sphere.radius=radius
      return frustum.intersectsSphere(sphere)
    },
    woodedTile(x,n,distance){
      if(distance<3700)return true
      if(!binoculars&&distance>=3700*zoom)return false
      box.min.set(x-1020,-200,-n-1020)
      box.max.set(x+1020,1500,-n+1020)
      return frustum.intersectsBox(box)
    }
  }
}
