import * as T from 'three'

// Hard shadows need a clear line to the sun. clouds.js bakes how much of the
// beam reaches the ground around the camera, so each surface can fade its
// shadows under a deck or in fog. The scattered part arrives from all over
// the sky instead. The cloud pass then darkens lit and shaded ground alike.
export const cloudSpan=24000,cloudCells=512

// A sampler needs some texture before the first bake.
const open=new T.DataTexture(new Uint8Array([255]),1,1,T.RedFormat)
open.needsUpdate=true
export const cloudUniforms={
  cloudSun:{value:open},
  // Centre in x and z, strength, and the height of the sun as a sine.
  cloudGrid:{value:new T.Vector4()}
}

export const cloudShadeGLSL=`
  uniform sampler2D cloudSun;
  uniform vec4 cloudGrid;
  // Direct sunlight that passes the clouds to the ground at p, from 0 to 1.
  float sunThrough(vec3 p){
    if(cloudGrid.z<=0.)return 1.;
    vec2 at=(p.xz-cloudGrid.xy)/${cloudSpan}.;
    float inside=1.-smoothstep(.42,.5,max(abs(at.x),abs(at.y)));
    return mix(1.,textureLod(cloudSun,at+.5,0.).r,inside*cloudGrid.z);
  }
  // Scattered light on a surface whose normal rises by up. Level ground gets
  // as much as from the beam it replaces, a wall about a third of that.
  float overcast(float up){return cloudGrid.w*max(0.,.3+.7*up);}
`
