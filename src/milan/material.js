import * as T from 'three'
import {dimSun} from '../shipShade.js'
import {atmosphere} from '../optics.js'
import {townShadeGLSL,emptySamplers} from '../townShade.js'
import {wallScale} from './mesher.js'

// wall = (bays along the frontage, metres above the pavement, eave height, style).
// Openings live in the shader. They filter to an average tone with distance,
// so a far street keeps its value without a mesh swap or shimmering windows.
export const styles={plain:0,house:1,palace:2,portico:3,works:4,shops:5,civic:6,court:7,blind:8,tracery:9,tile:20,
  street:-1,kerb:-2,gravel:-3,yard:-4,ballast:-5,lawn:-6,edge:-7,water:-8,pale:-9,square:-10,sleepers:-11,bank:-7}

const surface=`
  varying vec4 vWall;
  varying vec3 cityPoint;
  uniform float facadeLight,autumn;
  uniform vec3 seasonTint;
  float cityHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float cityNoise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
    float v=mix(mix(cityHash(i),cityHash(i+vec2(1,0)),f.x),mix(cityHash(i+vec2(0,1)),cityHash(i+1.),f.x),f.y);
    // Return to the mean before a pixel spans the pattern.
    return mix(v,.5,smoothstep(.35,1.1,max(fwidth(p.x),fwidth(p.y))));
  }
  float slab1(float x,float half_,float w){return clamp((half_-abs(x))/max(w,.001)+.5,0.,1.);}
  // Returns openings, trim and the lit part of a facade.
  vec3 facadeAt(float u,float v,float H,float style){
    float bay=style<1.5?3.3:style<2.5?4.5:style<3.5?4.8:style<4.5?3.5:style<5.5?3.6:style<6.5?4.6:3.4;
    float base=style>2.5&&style<3.5?9.:style>3.5&&style<4.5?.2:5.;
    float span=max(1.,floor((H-base-.9)/(style>1.5&&style<3.5?5.:4.1)));
    float storey=(H-base-.9)/span;
    float wu=fwidth(u)*bay,wv=fwidth(v);
    float x=(fract(u)-.5)*bay;
    float y=mod(v-base,storey);
    float up=step(base,v)*step(v,H-.9);
    float wide=style>3.5&&style<4.5?.85:style>1.5&&style<3.5?.75:.58;
    float tall=min(storey-1.5,style>1.5&&style<3.5?2.9:2.2);
    float mid=.85+tall*.5;
    float pane=slab1(x,wide,wu)*slab1(y-mid,tall*.5,wv)*up;
    float trim=(slab1(x,wide+.26,wu)*slab1(y-mid-.12,tall*.5+.34,wv)*up-pane)*(style>3.5&&style<4.5?.3:.65);
    float shutter=style<1.5||style>4.5&&style<5.5?slab1(abs(x)-wide-.36,.32,wu)*slab1(y-mid,tall*.5,wv)*up:0.;
    // Shopfronts, carriage arches and the tall porticoes.
    float shop=0.;
    if(style<7.&&(style<3.5||style>4.5)){
      float r=style>2.5&&style<3.5?1.75:style>5.5?1.55:1.05;
      float crown=base-1.5-r;
      float d=v>crown?length(vec2(x,v-crown))-r:abs(x)-r;
      shop=clamp(-d/max(max(wu,wv),.001)+.5,0.,1.)*step(v,base)*step(.02,v);
      if(style<1.5)shop*=slab1(v-1.7,1.7,wv);
    }
    float course=slab1(v-base,.16,wv)+slab1(v-H+.45,.45,wv);
    if(style>1.5&&style<3.5)course+=.6*slab1(y,.12,wv)*up;
    float far=smoothstep(.45,1.15,max(wu/bay*1.7,wv/storey*1.5));
    float cover=2.*wide*tall/(bay*storey)*up;
    float dark=max(pane,shop)+.42*shutter;
    dark=mix(dark,cover+(1.-up)*step(v,base)*(style<7.?.38:0.),far);
    float lit=step(cityHash(vec2(floor(u)+floor(H*37.),floor((v-base)/storey))),.30);
    lit=mix(pane*lit+shop*.55*step(.4,cityHash(vec2(floor(u),H))),cover*.32,far);
    return vec3(clamp(dark,0.,1.),clamp(trim+course,0.,1.)*(1.-.7*far),lit);
  }
`
// Shade from the rest of the city and from the airship.
const cityLight=`
  vec2 cityLight(vec3 normal,bool ground,float clear){
    vec3 p=vec3(cityPoint.x,cityPoint.y*upright.x+upright.y,cityPoint.z);
    vec3 n=(vec4(normal,0.)*viewMatrix).xyz*vec3(1.,upright.x,1.);
    float facing=dot(n,sunDir);
    return cityLit(p,n,ground?-1.:sqrt(max(0.,1.-facing*facing)),clear)*vec2(shipSun(p),1.);
  }
`
export function cityMaterial(light){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,fog:false})
  const overlay={atlas:{value:null},atlasRect:{value:new T.Vector4()},atlasAlpha:{value:0}}
  let current
  material.defines={}
  material.setOverlay=next=>{
    if(next===current)return
    current=next
    if(next){
      Object.assign(overlay,next)
      material.defines.SURVEY=1
    }else delete material.defines.SURVEY
    material.needsUpdate=true
  }
  material.customProgramCacheKey=()=>'milan-city'+(material.defines.SURVEY?'-survey':'')
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,emptySamplers(),light,overlay)
    shader.vertexShader='attribute vec4 wall;\nvarying vec4 vWall;\nvarying vec3 cityPoint;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vWall=wall*vec4(${wallScale.map(v=>`${(1/v).toFixed(8)}`).join()});
        cityPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      `)
    shader.fragmentShader=atmosphere+townShadeGLSL+`
      #ifdef SURVEY
        uniform sampler2D atlas;
        uniform vec4 atlasRect;
        uniform float atlasAlpha;
      #endif
    `+surface+cityLight+dimSun(shader.fragmentShader,'cityLight(normal,vWall.w<-.5,clearSun)','cityPoint').replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 lamp=vec3(0.);
      float style=floor(vWall.w+.5);
      vec2 at=cityPoint.xz;
      if(style>.5&&style<7.5){
        vec3 f=facadeAt(vWall.x,vWall.y,vWall.z,style);
        float age=cityNoise(vec2(at.x+at.y,cityPoint.y*.6)*.23);
        diffuseColor.rgb*=.91+.16*age;
        diffuseColor.rgb*=1.-.13*(1.-smoothstep(0.,2.2,vWall.y));
        diffuseColor.rgb=mix(diffuseColor.rgb,min(vec3(1.),diffuseColor.rgb*1.18+.03),f.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.055,.065,.066),f.x*.86);
        lamp=vec3(1.05,.66,.27)*f.z*facadeLight;
      }else if(style>7.5&&style<8.5){
        diffuseColor.rgb*=.80+.24*cityNoise(vec2(at.x+at.y,cityPoint.y)*.31);
      }else if(style>8.5&&style<9.5){
        // Shafts, weathered courses and soot in the recesses of the marble.
        vec3 face=normalize(cross(dFdx(cityPoint),dFdy(cityPoint)));
        if(abs(face.y)<.5){
          float u=abs(face.x)>abs(face.z)?at.y:at.x;
          float px=max(fwidth(u),.001),py=max(fwidth(cityPoint.y),.001);
          float shaft=mix(1.-slab1(abs(fract(u/1.25)-.5)*1.25,.40,px),.36,smoothstep(.3,.9,px));
          float niche=mix(slab1(abs(fract(cityPoint.y/7.)-.5)*7.,.24,py),.07,smoothstep(1.,3.,py));
          diffuseColor.rgb*=1.-.23*shaft-.13*niche;
        }
        diffuseColor.rgb*=.76+.34*cityNoise(vec2(at.x+at.y,cityPoint.y)*.35);
      }else if(style>19.5){
        diffuseColor.rgb*=.76+.30*cityNoise(at*1.3)+.18*cityNoise(at*.11);
      }else if(style<-.5){
        float fine=cityNoise(at*1.7),broad=cityNoise(at*.061),mid=cityNoise(at*.29);
        if(style<-5.5&&style>-6.5){
          // Mown grass, straw in autumn and dull green through winter.
          diffuseColor.rgb*=(.72+.30*fine+.28*broad)*seasonTint;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.20,.085)*(.7+.5*mid),.45*autumn+.55*winter);
        }else if(style<-7.5&&style>-8.5){
          vec3 eye=normalize(cityPoint-cameraPosition);
          float ripple=(cityNoise(at*.8)-.5)*.10;
          float fresnel=.05+.95*pow(1.-clamp(-eye.y+ripple,0.,1.),4.);
          diffuseColor.rgb=mix(diffuseColor.rgb*(.85+.3*broad),vec3(.42,.55,.62),fresnel);
        }else if(style<-10.5){
          float near=1.-smoothstep(.25,.8,fwidth(vWall.x));
          diffuseColor.rgb*=mix(.86,.62+.42*step(.38,fract(vWall.x)),near);
        }else{
          float grain=style>-1.5?.34:style>-2.5?.14:style<-8.5?.12:.24;
          diffuseColor.rgb*=1.-grain*.5+grain*(.42*fine+.30*mid+.55*broad-.13);
        }
      }
    `).replace('#include <opaque_fragment>',`
      outgoingLight+=lamp;
      outgoingLight=haze(outgoingLight,cityPoint,distance(cameraPosition,cityPoint));
      #ifdef SURVEY
        vec4 ink=texture2D(atlas,(vec2(cityPoint.x,-cityPoint.z)-atlasRect.xy)/atlasRect.zw);
        outgoingLight=mix(outgoingLight,ink.rgb,ink.a*atlasAlpha*.62);
      #endif
      #include <opaque_fragment>
    `)
  }
  return material
}

// Period park crowns as three instanced lobes and a trunk. Leaves thin out
// in winter by stable discard, leaving no rebuilt geometry or popping.
export function treeMaterial(light){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,fog:false})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,emptySamplers(),light)
    shader.vertexShader='attribute float leaf;\nvarying float vLeaf;\nvarying vec3 cityPoint,crownPoint;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vLeaf=leaf;
        crownPoint=position;
        cityPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      `)
    shader.fragmentShader=atmosphere+townShadeGLSL+`
      varying float vLeaf;
      varying vec3 cityPoint,crownPoint;
      uniform float autumn;
      uniform vec3 seasonTint;
    `+cityLight+dimSun(shader.fragmentShader,'cityLight(normal,false,clearSun)','cityPoint').replace('#include <color_fragment>',`
      #include <color_fragment>
      if(vLeaf>.5){
        vec3 q=floor(crownPoint*9.);
        float h=fract(sin(dot(q,vec3(12.99,78.23,37.72)))*43758.55);
        if(h<winter*.72)discard;
        diffuseColor.rgb*=(.80+.36*h)*seasonTint*(.66+.42*clamp(crownPoint.y,0.,1.));
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.25,.045),vec3(.30,.105,.026),h),autumn*.85);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.078,.055),winter);
      }
    `).replace('#include <opaque_fragment>',`
      outgoingLight=haze(outgoingLight,cityPoint,distance(cameraPosition,cityPoint));
      #include <opaque_fragment>
    `)
  }
  return material
}
