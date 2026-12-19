import * as T from 'three'

// Shared by sky, rock, water and droplets. Light grazing the atmosphere
// loses blue before green. Ambient light comes from the rest of the sky.
export const scattering=`
 vec3 directColor(){
   float low=1.-smoothstep(.025,.44,sunDir.y);
   return mix(vec3(1.06,1.,.90),vec3(1.75,.75,.19),low*low);
 }
 vec3 horizonColor(vec3 ray){
   float mu=max(0.,dot(ray,sunDir));
   vec3 day=mix(vec3(.39,.60,.86),vec3(.67,.77,.86),winter*.56);
   vec3 air=mix(hazeColor,day,daylight);
   air=mix(air,vec3(.105,.18,.30),twilight*.73);
   air+=vec3(.86,.37,.065)*twilight*pow(mu,6.);
   return air+daylight*vec3(.32,.25,.16)*pow(mu,10.);
 }
 vec3 skyRadiance(vec3 ray){
   float y=max(0.,ray.y);
   float mu=max(0.,dot(ray,sunDir));
   float air=exp(-y*7.3);
   vec3 zenith=mix(vec3(.009,.112,.335),vec3(.027,.097,.223),winter);
   zenith=mix(zenith,vec3(.009,.032,.118),twilight);
   vec3 night=vec3(.0009,.0016,.0048)+moonlight*vec3(.005,.011,.031);
   vec3 sky=mix(mix(night,zenith,daylight),horizonColor(ray),air);
   // A thin amber layer over the horizon and a violet anti-solar band.
   float belt=exp(-abs(y-.065)*17.)*twilight;
   sky+=belt*mix(vec3(.14,.051,.067),vec3(.71,.29,.035),mu*mu);
   float aureole=.023/(1.016-mu)+.003/(1.0006-mu);
   float disc=smoothstep(.999958,.999993,mu);
   sky+=directColor()*(aureole*.43+disc*36.)*smoothstep(-.045,.035,sunDir.y);
   return sky;
 }`

// Finish in linear light, once per camera. Mip levels represent progressively
// wider patches of the film plane. Keep glow out of mirrors and instruments.
const film=`
 varying vec2 coord;
 uniform sampler2D plate;
 uniform float daylight;
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 vec3 glare(vec3 c){
   return c*smoothstep(.52,1.62,luma(c));
 }
 void main(){
   vec3 c=textureLod(plate,coord,0.).rgb;
   vec3 neighbourhood=textureLod(plate,coord,2.).rgb;
   vec3 halo=textureLod(plate,coord,4.).rgb;
   vec3 wide=textureLod(plate,coord,6.).rgb;
   float y=luma(c);
   // Local contrast is bounded to avoid bright outlines around silhouettes.
   c*=1.+.19*daylight*clamp((y-luma(halo))/(.13+y),-.65,.65);
   c+=.052*glare(neighbourhood)+.073*glare(halo)+.062*glare(wide);
   // A luminance shoulder preserves colour ratios until the highlights
   // approach paper white. Retain dark adaptation on moonless nights.
   c=max(c,vec3(0.));
   float v=luma(c);
   float value=v*(1.4*v+.067)/(1.35*v*v+.42*v+.155);
   vec3 exposed=c*(value/max(v,.00001));
   float peak=max(exposed.r,max(exposed.g,exposed.b));
   exposed=mix(exposed,vec3(value),smoothstep(1.02,1.75,peak)*.68);
   c=mix(c,exposed,smoothstep(0.,.44,daylight));
   vec2 edge=coord*2.-1.;
   c*=1.-.095*dot(edge,edge);
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`

// A clear sky draws geometry straight into the film or lake target.
// With clouds, only the earlier scene pass needs depth and edge coverage.
export function configureSceneTarget(target,samples){
 const depthBuffer=samples!==undefined
 samples??=0
 if(target.samples===samples && target.depthBuffer===depthBuffer)return
 target.dispose()
 target.samples=samples
 target.depthBuffer=depthBuffer
}

export function createFilm(light,vertexShader){
 const screen=new T.OrthographicCamera()
 const target=new T.WebGLRenderTarget(1,1,{
  depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter
 })
 const material=new T.ShaderMaterial({
  uniforms:{daylight:light.daylight,plate:{value:target.texture}},
  depthTest:false,depthWrite:false,vertexShader,fragmentShader:film
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
 mesh.frustumCulled=false
 return {
  begin(renderer,width,height,type,samples){
   configureSceneTarget(target,samples)
   target.texture.type=type
   target.setSize(width,height)
   renderer.setRenderTarget(target)
  },
  finish(renderer){
   renderer.setRenderTarget(null)
   renderer.render(mesh,screen)
  }
 }
}

export const atmosphere=`
  uniform float hazeScale,daylight,twilight,moonlight,winter;
  uniform vec3 sunDir,hazeColor;
  ${scattering}
  vec3 haze(vec3 c,vec3 point,float dist){
    vec3 ray=(point-cameraPosition)/max(dist,.01);
    // Integrate an exponential lake aerosol layer between both heights.
    vec2 h=max(vec2(cameraPosition.y,point.y),vec2(0.))/810.;
    vec2 rho=exp(-h);
    float column=abs(h.x-h.y)<.01?rho.x:(rho.x-rho.y)/(h.y-h.x);
    vec3 extinction=vec3(.038,.059,.089)+column*vec3(.078,.084,.091);
    vec3 trans=exp(-extinction*dist*.001*hazeScale*(1.-.22*winter));
    float horizon=smoothstep(8000.,11800.,dist);
    vec3 air=horizonColor(ray);
    float glare=pow(max(0.,dot(ray,sunDir)),5.);
    vec3 cool=mix(vec3(.12,.22,.39),vec3(.038,.073,.128),twilight);
    vec3 nearAir=mix(hazeColor,cool,daylight);
    nearAir+=directColor()*glare*(.095+.21*twilight)*daylight;
    vec3 veil=mix(nearAir,air,smoothstep(2100.,12200.,dist));
    return mix(mix(veil,c,trans),skyRadiance(ray),horizon);
  }
`
