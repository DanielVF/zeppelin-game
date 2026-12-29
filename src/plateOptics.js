import * as T from 'three'
import chart from '../docs/camera/air-service.csv?raw'
import {frontGLSL,frontPlan,sidePosts} from './cabinPlan.js'
import {lensPosition,exposure,focusDistance,blurScale,tiltSlope,orthoWeights,stops,times} from './plate.js'

const fragmentShader=`
varying vec2 coord;
uniform sampler2D sceneColor,sceneDepth;
uniform mat3 orientation;
uniform vec2 loupe;
uniform mat4 unproject;
uniform vec3 origin,response,velocity;
uniform vec3 side;
uniform float farPlane,aperture,blur,plane,slope,light,seed;
uniform bool printing,outdoors;

float grain(vec2 p){
 vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 v+=dot(v,v.yzx+33.33);
 return fract((v.x+v.y)*v.z)-.5;
}
const vec2 front[4]=vec2[](${frontPlan.map(p=>`vec2(${p.map(v=>v.toFixed(3)).join()})`).join()});
${frontGLSL}
// Intersect each lens ray with the first wall in cabin space. A ray through
// the shelf, an upright or the aft bulkhead reaches neither glass nor plate.
bool blocked(vec3 d){
 vec2 t=(mix(vec2(-2.26,-9.),vec2(2.26,4.65),step(vec2(0.),d.xz))-origin.xz)
   /max(abs(d.xz),vec2(.000001))*mix(vec2(-1.),vec2(1.),step(vec2(0.),d.xz));
 float ahead=toFront(origin.xz,d.xz);
 vec3 hit=origin+d*min(min(t.x,t.y),ahead);
 if(hit.y>.707||hit.y<-.625)return true;
 if(t.x<min(t.y,ahead))return any(lessThan(abs(side-(hit.z-1.65)),vec3(.034)));
 if(t.y<ahead)return true;
 for(int i=0;i<4;i++)if(distance(hit.xz,front[i])<.036)return true;
 return false;
}
// Gold-toned printing-out paper. Red falls away slowest as silver builds up,
// giving brown midtones. The purple shows only in the deepest shadows.
vec3 paperTone(float value){
 return vec3(.014,.0048,.0064)+vec3(.92,.86,.70)*pow(vec3(clamp(value,0.,1.)),vec3(.92,1.23,1.22));
}
float eyeDepth(vec2 uv){
 return max(.12,exp2(texture2D(sceneDepth,uv).r*log2(farPlane+1.))-1.);
}
// Blur disc radius as a fraction of the plate height.
float discRadius(float z,float y){
 return min(.16,abs(1./z-plane+slope*y)*blur);
}
void main(){
 vec2 glass=coord;
 vec2 size=vec2(textureSize(sceneColor,0));
 vec2 delta=coord-loupe;
 float distanceToLens=length(delta*size)/size.y;
 if(!printing && distanceToLens<.18)glass=loupe+delta*(.28+.07*pow(distanceToLens/.18,4.));
 vec2 uv=printing?coord:1.-glass;
 vec3 ray=(unproject*vec4(uv*2.-1.,1.,1.)).xyz;
 if(!outdoors&&blocked(orientation*ray)){
   gl_FragColor=vec4(printing?paperTone(0.):vec3(0.),1.);
   #include <colorspace_fragment>
   return;
 }
 float z=eyeDepth(uv);
 float radius=discRadius(z,ray.y);
 vec2 stretch=vec2(size.y/size.x,1.);
 vec2 motion=printing?(velocity.xy+ray.xy*velocity.z)/z:vec2(0.);
 float noise=grain(gl_FragCoord.xy+seed);
 vec3 c=texture2D(sceneColor,uv).rgb;
 if(radius*size.y>.4||length(motion)*size.y>.5){
   float angle=grain(floor(uv*size))*6.283;
   float total=1.;
   for(int i=0;i<40;i++){
     angle+=2.39996;
     float f=(float(i)+.5)/40.;
     vec2 drift=motion*(fract(f*7.)-.5);
     float reach=radius*sqrt(f);
     vec2 disc=reach*vec2(cos(angle),sin(angle));
     vec2 at=uv+stretch*(disc+drift);
     // Something sharp in front must not smear into the blur behind it.
     // Its light reaches this point only if its own disc is large enough.
     float near=eyeDepth(at);
     float weight=near<z?clamp((discRadius(near,ray.y)-reach)*size.y+1.,0.,1.):1.;
     c+=weight*texture2D(sceneColor,at).rgb;
     total+=weight;
   }
   c/=total;
 }
 float edge=dot(ray.xy,ray.xy);
 float falloff=1./pow(1.+edge,2.);
 if(printing){
   float e=max(.00001,dot(c,response)*light*falloff);
   // A fixed print exposure with a soft toe and shoulder. No auto levelling.
   float density=pow(e*2.55,1.65);
   float value=density/(1.+density);
   value+=noise*(.018+.055*value*(1.-value));
   c=paperTone(value);
 }else{
   // The emery texture belongs to the screen. Keep it stationary while
   // panning, including the slight local scattering of the projected image.
   vec2 p=floor(glass*size)+.5;
   float frost=grain(p)+.48*grain(floor(p*.58))+.19*grain(floor(p*.26));
   vec2 offset=vec2(grain(p),grain(p.yx+41.))*(1.3+edge*4.)/size;
   vec3 scatter=texture2D(sceneColor,uv+offset).rgb;
   scatter+=texture2D(sceneColor,uv-offset).rgb;
   c=mix(c,.5*scatter,.18/(1.+radius*size.y));
   c=max(c,vec3(0.));
   // Very oblique light misses the eye under the cloth. The small veil
   // of scattered light remains visible even where the scene is dark.
   float transmission=exp(-2.15*edge)*pow(6.8/aperture,1.12);
   c=(c/(.58+c))*transmission*(1.+.24*frost);
   c+=vec3(.94,.99,1.)*(.012+.012*frost)*(.45+.55*falloff);
 }
 gl_FragColor=vec4(max(c,vec3(0.)),1.);
 #include <colorspace_fragment>
}`

export function plateOptics(){
 const values={
   side:new T.Vector3(...sidePosts),
   response:new T.Vector3(...orthoWeights(chart)),orientation:new T.Matrix3(),
   loupe:new T.Vector2(),origin:new T.Vector3(),velocity:new T.Vector3(),unproject:null,sceneColor:null,
   sceneDepth:null,farPlane:0,aperture:0,blur:0,plane:0,slope:0,outdoors:false,printing:false,light:0,seed:0
 }
 const uniforms=Object.fromEntries(Object.entries(values).map(([k,value])=>[k,{value}]))
 const pass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms,fragmentShader,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}'
 }))
 pass.frustumCulled=false
 const flat=new T.OrthographicCamera()
 const rotation=new T.Matrix4()
 return (renderer,camera,rig,state,printing,color,depth,loupe,outdoors=false)=>{
   const {yaw,pitch}=rig
   rotation.makeRotationFromEuler(new T.Euler(pitch*Math.PI/180,-yaw*Math.PI/180,0,'YXZ'))
   values.orientation.setFromMatrix4(rotation)
   values.loupe.set(loupe?.x??-1,loupe?.y??-1)
   values.origin.copy(lensPosition(rig))
   values.velocity.set(0,-(state.vz||0),state.speed).applyMatrix4(rotation.invert())
     .multiplyScalar(1/(2*Math.tan(camera.fov*Math.PI/360)*times[rig.shutter]))
   if(outdoors)values.velocity.set(0,0,0)
   Object.assign(values,{outdoors,printing,sceneColor:color,sceneDepth:depth,farPlane:camera.far,
     unproject:camera.projectionMatrixInverse,aperture:stops[rig.iris],blur:blurScale(rig),plane:1/focusDistance(rig),
     slope:tiltSlope(rig),light:exposure(rig),seed:printing?state.time:0})
   for(const k in values)uniforms[k].value=values[k]
   renderer.setRenderTarget(null)
   renderer.render(pass,flat)
 }
}
