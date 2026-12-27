// The flight and catalogue both use Three's physical lighting. Surface
// coordinates live in the existing batch. Derive a local frame per fragment
// to avoid storing tangents on millions of vertices.
export const maxLanterns=16

const parameters=`
  varying vec4 surface;
  uniform highp sampler2DArray surfaceMap;
  #ifdef TOWN_WORLD
    uniform vec2 homeLight;
    uniform int lanternCount;
    uniform vec3 lanterns[${maxLanterns}];
    varying vec3 crownNormal;
  #endif

  mat3 townFrame(vec3 n,vec3 p,vec2 uv){
    vec3 a=cross(dFdy(p),n),b=cross(n,dFdx(p));
    vec3 u=a*dFdx(uv.x)+b*dFdy(uv.x);
    vec3 v=a*dFdx(uv.y)+b*dFdy(uv.y);
    return mat3(u*inversesqrt(max(1.e-16,dot(u,u))),v*inversesqrt(max(1.e-16,dot(v,v))),n);
  }
  // A filtered difference. Fade before the grooves become subpixel.
  vec2 reliefSlope(vec3 uv,float value,vec2 pixel){
    vec2 texel=vec2(1./128.,0.);
    vec2 rise=vec2(texture(surfaceMap,uv+texel.xyy).r,texture(surfaceMap,uv+texel.yxy).r)-value;
    return -rise*(1.-smoothstep(vec2(.009),vec2(.036),pixel));
  }
`

const finishes=`
  float layer=surface.z;
  vec2 uv=surface.xy;
  vec2 pixel=fwidth(uv);
  mat3 basis=townFrame(normal,-vViewPosition,uv);
  vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
  vec3 localEye=eye*basis;
  float detail=texture(surfaceMap,surface.xyz).r;
  float pane=0.,cavity=1.,room=0.;
  vec2 tilt=vec2(0.);
  roughnessFactor=.78;
  if(layer<.5){
    if(surface.w<0.){
      // Leaf clusters break up the hard planar normals at the treeline.
      float foliage=texture(surfaceMap,vec3(uv,1.)).r;
      float bare=clamp(-surface.w-1.,0.,1.);
      if(foliage<.39+.13*bare)discard;
      float cluster=texture(surfaceMap,vec3(uv*.25,1.)).r;
      diffuseColor.rgb*=clamp(.95+7.*(foliage-.5)+4.*(cluster-.5),.29,1.68);
      tilt=reliefSlope(vec3(uv,1.),foliage,pixel)*3.;
    }
  }else if(layer<1.5){
    float height=uv.y*14.;
    float damp=1.-smoothstep(-.3,3.,height+5.*(detail-.5));
    float soffit=1.-smoothstep(.2,2.7,surface.w);
    vec3 blocks=vec3(uv*1.75,3.);
    float ashlar=texture(surfaceMap,blocks).r;
    float footing=1.-smoothstep(.49,.58,height);
    // Limewash fades unevenly. Cool mineral staining collects at the
    // foot of a wall and under the drip line of the eaves.
    vec3 grit=vec3(uv*7.7,1.);
    float tooth=texture(surfaceMap,grit).r;
    float run=texture(surfaceMap,vec3(uv*vec2(2.7,.32),1.)).r-.5;
    vec3 lime=mix(diffuseColor.rgb,vec3(.84,.73,.57),.09+.55*max(0.,detail-.51));
    lime*=1.+1.86*(detail-.5)+.9*(tooth-.5)+run*(.55+1.8*damp);
    vec3 base=mix(vec3(.29,.255,.22),diffuseColor.rgb,.2)*ashlar*2.;
    diffuseColor.rgb=mix(lime,base,footing)*mix(vec3(1.),vec3(.69,.72,.74),damp);
    cavity=(1.-.68*soffit)*(1.-.58*exp(-max(0.,height)*1.28));
    tilt=mix(reliefSlope(grit,tooth,pixel*7.7)*.73,reliefSlope(blocks,ashlar,pixel*1.75),footing);
    roughnessFactor=.92-.2*damp;
  }else if(layer<2.5){
    // Each pan has a curved cross-section and a rounded, overlapping lip.
    // Filter the two axes independently at grazing angles.
    vec2 course=uv*16.;
    vec2 fade=1.-smoothstep(vec2(.13),vec2(.54),pixel*16.);
    tilt=vec2(.64*sin(6.2831853*course.x),-.39*exp(-14.*fract(course.y)))*fade;
    float patina=texture(surfaceMap,vec3(uv*.29,1.)).r-.5;
    vec3 clay=mix(diffuseColor.rgb,vec3(.56,.34,.21),clamp(.11+patina*1.65,0.,.38));
    diffuseColor.rgb=clay*(1.75*detail+.12);
    cavity=1.-fade.y*.34*smoothstep(.79,.99,fract(course.y));
    roughnessFactor=clamp(.78-.27*detail+patina,.46,.82);
  }else if(layer<3.5){
    tilt=reliefSlope(surface.xyz,detail,pixel)*1.12;
    float fleck=texture(surfaceMap,vec3(uv*5.3,1.)).r-.5;
    float contrast=mix(1.,.64,surface.w);
    diffuseColor.rgb*=1.+contrast*(detail-.5)*1.82+fleck*1.25;
    cavity=.64+.36*smoothstep(.14,.46,detail);
    roughnessFactor=.72+.25*(.5-detail);
  }else if(layer<6.5){
    vec3 paint=diffuseColor.rgb*detail*4.;
    vec3 stone=vec3(.97,.855,.67)*detail;
    diffuseColor.rgb=mix(paint,stone,smoothstep(.36,.79,detail));
    tilt=reliefSlope(surface.xyz,detail,pixel)*.58;
    roughnessFactor=.59;
    if(layer<4.5){
      room=surface.w/256.;
      // The sash stays on the exterior plane. Only the deep reveal,
      // back wall and linen curtains move behind it as the pilot passes.
      vec2 frame=(uv-.5)*vec2(4.91,2.42);
      float inside=1.-smoothstep(.91,1.04,max(abs(frame.x),abs(frame.y)));
      pane=inside*(1.-smoothstep(.15,.45,detail));
      vec2 shift=localEye.xy/max(.24,localEye.z);
      vec2 inner=frame-vec2(.32,.18)*shift;
      float reveal=1.-smoothstep(.8,1.,max(abs(inner.x),abs(inner.y)));
      vec2 back=inner-shift*vec2(1.15,.73);
      float folds=.75+.23*cos(28.*back.x);
      float linen=smoothstep(.38,.48,abs(back.x)+.18*back.y)*step(.48,room)*folds;
      vec3 interior=mix(vec3(.018,.015,.012),vec3(.235,.179,.106),linen);
      diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.045,.032,.024),interior,reveal),pane);
      cavity=1.-inside*(.22+.49*(1.-reveal));
      tilt*=1.-pane;
      roughnessFactor=mix(.62,.24,pane);
    }
  }else{
    // Preserve fractional coverage on the multisampled scene target.
    if(detail<.17)discard;
    #ifdef ALPHA_TO_COVERAGE
      diffuseColor.a=smoothstep(.123,.54,detail);
    #else
      if(detail<.32)discard;
    #endif
    diffuseColor.rgb*=.75+.6*detail;
    metalnessFactor=.68;
    roughnessFactor=.43;
  }
  normal=normalize(basis*vec3(tilt,1.));
  #ifdef TOWN_WORLD
    if(layer<.5&&surface.w<0.){
      vec3 radial=crownNormal*inversesqrt(max(.001,dot(crownNormal,crownNormal)));
      normal=normalize(normal+1.65*radial);
    }
  #endif
`

// Shape the hemisphere fill separately from the sun. Warm pavement light
// reaches down-facing surfaces, open sky lights the upward ones. Use the
// geometric normal for depth lookups so tile relief cannot cause acne.
const lighting=`
  vec3 axis=(vec4(nonPerturbedNormal,0.)*viewMatrix).xyz;
  vec3 reflected=(vec4(reflect(-eye,normal),0.)*viewMatrix).xyz;
  #ifdef TOWN_WORLD
    axis.y*=upright.x;
    reflected.y*=upright.x;
    float sky=openSky(sunPoint,axis);
    float clear=clearSun*daylight;
    vec3 tintSun=mix(vec3(1.),vec3(1.78,1.67,1.54),daylight);
    vec3 shade=mix(vec3(.46,.35,.24),vec3(.29,.48,.76),smoothstep(-.8,.8,axis.y));
    vec3 fill=mix(vec3(1.),shade,clear);
    fill*=mix(.28,1.,sky);
    if(layer<.5&&surface.w>1.5){
      totalEmissiveRadiance+=vec3(2.32,1.43,.59)*facadeLight;
    }
    if(lanternCount>0){
      float pool=0.;
      for(int i=0;i<lanternCount;i++){
        vec3 delta=lanterns[i]-sunPoint;
        float r2=dot(delta,delta);
        float falloff=max(0.,1.-r2/676.);
        pool+=max(0.,dot(axis,delta))*falloff*falloff/(16.+r2);
      }
      reflectedLight.directDiffuse+=facadeLight*pool*diffuseColor.rgb*vec3(3.5,1.87,.82);
    }
    if(layer>6.5)reflectedLight.indirectSpecular+=vec3(.024,.031,.037)*sky*daylight;
    // A little scattered light reaches the underside of each crown.
    if(surface.w<0.&&layer<.5){
      fill+=vec3(.18,.215,.106)*clear;
      tintSun*=.8;
    }
  #else
    vec3 tintSun=vec3(1.35,1.29,1.22);
    vec3 fill=vec3(.45,.54,.65);
    float sky=1.;
  #endif
  reflectedLight.directDiffuse*=tintSun*mix(.56,1.,cavity);
  reflectedLight.directSpecular*=tintSun*cavity;
  reflectedLight.indirectDiffuse*=fill*cavity;
  if(pane>0.){
    float fresnel=.115+.66*pow(1.-clamp(localEye.z,0.,1.),5.);
    float horizon=smoothstep(.035,.27,reflected.y+.04*(room-.5));
    #ifdef TOWN_WORLD
      vec3 skyLight=min(skyRadiance(reflected),vec3(1.6));
      vec3 landscape=vec3(.115,.192,.223)*daylight*(.81+.38*room);
      vec3 environment=mix(landscape,skyLight,horizon);
      float lit=homeLight.x*smoothstep(room,room+.07,homeLight.y);
      totalEmissiveRadiance+=pane*lit*mix(vec3(.79,.29,.093),vec3(1.36,.85,.41),room)*(.44+.56*cavity);
    #else
      vec3 environment=mix(vec3(.09,.13,.16),vec3(.58,.73,.84),horizon);
    #endif
    reflectedLight.indirectSpecular+=pane*fresnel*environment*(.25+.75*sky);
  }
`

export function applyFinishes(shader,map,world=false){
  shader.uniforms.surfaceMap={value:map}
  shader.vertexShader='attribute vec4 finish; varying vec4 surface;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    surface=finish*vec4(1./256.,1./256.,1.,1./16.);
  `)
  shader.fragmentShader=(world?'#define TOWN_WORLD\n':'')+parameters+shader.fragmentShader
    .replace('#include <normal_fragment_maps>',finishes)
    .replace('#include <aomap_fragment>',lighting)
}
