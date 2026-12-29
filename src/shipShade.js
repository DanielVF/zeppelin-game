import * as T from 'three'
import {cloudUniforms,cloudShadeGLSL} from './cloudShade.js'
import {finReach,finRise,finRoot,finSweep,finTip,hullShades} from './cab.js'

// The airship's shadow on everything below it. Its hull is close to a pair of
// ellipsoids and its fins are flat, so each surface can test its own line to
// the sun. That needs no shadow map and stays sharp at any distance.
const radius=11,float=v=>v.toFixed(6)
export const shipUniforms={
  // World to ship coordinates: bow towards -z, up towards +y.
  shipFrame:{value:new T.Matrix4()},
  // Direction to the sun in the ship's frame, and the strength of the shadow.
  shipSunward:{value:new T.Vector4(0,1,0,0)},
  // The lake pass draws the scene upside down. The real height is x * y + y.
  upright:{value:new T.Vector2(1,0)}
}

export const shipShadeGLSL=`
  uniform mat4 shipFrame;
  uniform vec4 shipSunward;
  uniform vec2 upright;
  float finEdge(float along,float out_){
    // The outline of finEdge in cab.js.
    float reach=${float(finReach)}-${float(finRise)}*pow(1.-clamp((along-${float(finRoot)})/${float(finSweep)},0.,1.),1.7);
    return max(max(${float(finRoot)}-along,along-${float(finTip)}),abs(out_)-reach);
  }
  // Sunlight past an ellipsoid with its middle at z, half as long as given.
  float hullSun(vec3 o,vec3 s,float w,float z,float along){
    vec3 shrink=vec3(${float(1/radius)},${float(1/radius)},1./along);
    vec3 a=(o-vec3(0.,0.,z))*shrink,b=s*shrink;
    float k=-dot(a,b)/dot(b,b);
    if(k<=0.)return 1.;
    vec3 c=a+b*k;
    float d=max(length(c),.001);
    return smoothstep(-w,w,(d-1.)*d/max(length(c*shrink),.0001));
  }
  // Sunlight that passes the airship on its way to p, from 0 to 1.
  float shipSun(vec3 p){
    if(shipSunward.w<=0.)return 1.;
    vec3 o=(shipFrame*vec4(p,1.)).xyz,s=shipSunward.xyz;
    float t=-dot(o,s);
    vec3 q=o+s*t;
    if(t<=0.||dot(q,q)>7000.)return 1.;
    // The sun is half a degree wide, so the edge blurs with altitude.
    float w=.15+.0047*t+.0008*distance(p,cameraPosition);
    float sun=min(${hullShades.map(([z,along])=>`hullSun(o,s,w,${float(z)},${float(along)})`).join(',')});
    // Where the line crosses the planes of the upright and level fins.
    vec2 cross_=-o.xy/mix(vec2(-1.),vec2(1.),step(vec2(0.),s.xy))/max(abs(s.xy),vec2(.0001));
    if(cross_.x>3.)sun=min(sun,smoothstep(-w,w,finEdge(o.z+s.z*cross_.x,o.y+s.y*cross_.x)));
    if(cross_.y>3.)sun=min(sun,smoothstep(-w,w,finEdge(o.z+s.z*cross_.y,o.x+s.x*cross_.y)));
    return mix(1.,sun,shipSunward.w);
  }
  // For points taken from modelMatrix, which the lake pass turns over.
  float shipSunAt(vec3 p){return shipSun(vec3(p.x,p.y*upright.x+upright.y,p.z));}
`

export function castShip(ship,sun,visible=true){
  ship.updateMatrixWorld()
  shipUniforms.shipFrame.value.copy(ship.matrixWorld).invert()
  const {value}=shipUniforms.shipSunward
  const {x,y,z}=sun.clone().transformDirection(shipUniforms.shipFrame.value)
  value.set(x,y,z,visible?T.MathUtils.smoothstep(sun.y,.01,.05):0)
}

// Dim only the sun in a Lambert material. It is the first directional light
// in the scene, ahead of the moon. Under cloud, trade it for light from the
// whole sky. The factor is a vec2 for the beam and for that skylight.
const lights=T.ShaderChunk.lights_fragment_begin
const lamp='getDirectionalLightInfo( directionalLight, directLight );'
const fill='vec3 irradiance = getAmbientLightIrradiance( ambientLightColor );'
if(!lights.includes(lamp)||!lights.includes(fill))throw Error('Three.js changed its light chunk')
export const dimSun=(fragment,factor,point)=>fragment.replace('#include <lights_fragment_begin>',
  `float clearSun=sunThrough(${point});
  vec2 sunLit=${factor};\n`+lights.replace(lamp,`$&
    #if UNROLLED_LOOP_INDEX == 0
      directLight.color*=sunLit.x*clearSun;
    #endif`).replace(fill,`$&
    #if NUM_DIR_LIGHTS > 0
      irradiance+=(1.-clearSun)*sunLit.y*overcast(dot(geometryNormal,viewMatrix[1].xyz)*upright.x)*directionalLights[0].color;
    #endif`))

// For plain Lambert materials without the shared atmosphere.
export function shipShaded(material){
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,shipUniforms,cloudUniforms)
    shader.vertexShader='varying vec3 shipPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      #ifdef USE_INSTANCING
        shipPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
      #else
        shipPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      #endif
    `)
    shader.fragmentShader='varying vec3 shipPoint;\n'+shipShadeGLSL+cloudShadeGLSL+dimSun(shader.fragmentShader,'vec2(shipSunAt(shipPoint),1.)','shipPoint')
  }
  return material
}
