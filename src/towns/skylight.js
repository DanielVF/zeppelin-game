import * as T from 'three'

// A metre per texel. Reuse the town shadow casters, but look straight down
// to measure nearby walls even when the sun is behind the mountains.
const span=1536,ceiling=3000,depth=3400,step=192

export function townSkylight(casters,sections){
  const camera=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,0,depth)
  camera.rotation.x=-Math.PI/2
  const heights=new T.DepthTexture(span,span,T.UnsignedShortType)
  heights.compareFunction=T.LessEqualCompare
  heights.minFilter=heights.magFilter=T.LinearFilter
  const target=new T.WebGLRenderTarget(span,span,{format:T.RedFormat,depthTexture:heights})
  const centre=new T.Vector3()
  const uniforms={roofDepth:{value:heights},roofGrid:{value:centre}}
  let initialized=false
  function update(renderer,eye){
    // Shift by whole texels, leaving a guard band beyond the fade radius.
    const x=Math.round(eye.x/step)*step,z=Math.round(eye.z/step)*step
    if(initialized&&centre.x===x&&centre.y===z)return
    const nearby=sections.some(({box})=>box.min.x<x+span/2&&box.max.x>x-span/2&&
      box.min.z<z+span/2&&box.max.z>z-span/2)
    centre.set(x,z,nearby?1:0)
    if(initialized&&!nearby)return
    // Even a branch that never samples it needs a complete comparison texture.
    renderer.setRenderTarget(target)
    if(nearby){
      camera.position.set(x,ceiling,z)
      renderer.render(casters,camera)
    }
    renderer.setRenderTarget(null)
    initialized=true
  }
  return {uniforms,update}
}

// Two rings of sky directions. Project onto the surface hemisphere so
// the wall behind a window and the far slope of a roof cannot shade it.
export const skylightGLSL=`
  uniform highp sampler2DShadow roofDepth;
  uniform vec3 roofGrid;
  float openSky(vec3 p,vec3 n){
    float reach=roofGrid.z*(1.-smoothstep(430.,650.,distance(cameraPosition.xz,p.xz)));
    if(reach<=0.)return 1.;
    vec2 centre=(p.xz-roofGrid.xy)*vec2(1.,-1.)/${span}.+.5;
    float seen=0.,total=0.;
    for(int i=0;i<12;i++){
      float angle=float(i)*.52359878;
      vec2 dir=vec2(cos(angle),sin(angle));
      float range=i%2==0?2.4:9.;
      float rise=i%2==0?.83:.52;
      float weight=max(0.,dot(n.xz,dir)+n.y*rise);
      vec2 sampleAt=centre+(dir*range+n.xz*1.12)*vec2(1.,-1.)/${span}.;
      float d=(${ceiling}.-p.y-.45-rise*range)/${depth}.;
      seen+=weight*textureLod(roofDepth,vec3(sampleAt,d),0.);
      total+=weight;
    }
    return mix(1.,seen/max(total,.01),reach);
  }
`
