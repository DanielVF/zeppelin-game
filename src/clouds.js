import {smokeMaterial} from './smoke.js'
import {createFilm,scattering} from './optics.js'
import {relief,mapWidth,mapHeight,mapUV} from './landscape.js'
import {weatherSampling} from './weatherSampling.js'
import {cloudUniforms,cloudSpan,cloudCells} from './cloudShade.js'
import * as T from 'three'
import {landmarks,terrainHeight,region} from './terrain.js'
import {nextSeed} from './math.js'

// Lamp glow is strongest above the settlement, falling off with distance
// from its ground elevation. Store irradiance and local height at 100 m.
function lampMap(){
  const data=new Uint8Array(mapWidth*mapHeight*2)
  for(const {east,north,population} of landmarks){
    const x=(east-region.west)/100-.5,y=(north-region.south)/100-.5
    const h=Math.max(0,terrainHeight(east,north))
    const width=2+Math.sqrt(population)*.05
    const radius=Math.ceil(width*3)
    for(let j=Math.max(0,Math.floor(y)-radius);j<=Math.min(mapHeight-1,y+radius);j++){
      for(let i=Math.max(0,Math.floor(x)-radius);i<=Math.min(mapWidth-1,x+radius);i++){
        const at=(j*mapWidth+i)*2
        const d2=(i-x)**2+(j-y)**2
        const glow=Math.min(255,85+15*width)*Math.exp(-d2/(2*width**2))
        if(glow>data[at]){
          data[at]=Math.round(glow)
          data[at+1]=Math.min(255,Math.round(h/8))
        }
      }
    }
  }
  const tex=new T.DataTexture(data,mapWidth,mapHeight,T.RGFormat)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

// A repeatable 3-D grain. Sampling in metres keeps the same moving detail
// across windows, cameras and the upper and lower faces of a bank.
function cloudNoise(){
  const data=new Uint8Array(64**3)
  let seed=345
  for(let i=0;i<data.length;i++){
    seed=nextSeed(seed)
    data[i]=seed>>>24
  }
  const tex=new T.Data3DTexture(data,64,64,64)
  tex.format=T.RedFormat
  tex.wrapS=tex.wrapT=tex.wrapR=T.RepeatWrapping
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}

const quad=`
  varying vec2 coord;
  void main(){
    coord=uv;
    gl_Position=vec4(position.xy,0.,1.);
  }`
const depth=`
  uniform sampler2D sceneDepth;
  uniform vec2 planes;
  float eyeDepth(vec2 uv){
    float d=texture2D(sceneDepth,uv).r;
    #ifdef USE_LOGARITHMIC_DEPTH_BUFFER
      // Invert Three.js logdepthbuf_fragment before tracing in metres.
      return exp2(d*log2(1.+planes.y))-1.;
    #else
      return planes.x/(1.-d*(1.-planes.x/planes.y));
    #endif
  }`
// Pass concrete samplers to the loops so the shader compiler can remove
// unrelated map reads and shading paths from each iteration. Only authored
// layers have a wide map. Generated layers use their local sampler alone.
function dispatchLayer(call){
  return `
    float type=region[i].w;
    if(type== -1.)${call('i,veilMap,veilMap,true,false')}
    else if(type== -2.)${call('i,scudMap,scudMap,false,true')}
    else if(type== -3.)${call('i,capMap,capMap,false,true')}
    else if(i==0)${call('0,bank0,far0,false,false')}
    else if(i==1)${call('1,bank1,far1,false,false')}
    else ${call('2,bank2,far2,false,false')}`
}
const fieldUniforms=`
  ${weatherSampling}
  uniform sampler2D bank0,bank1,bank2,far0,far1,far2;
  uniform sampler2D veilMap,scudMap,capMap;
  uniform vec3 farRegion[6];
  uniform vec4 region[6],slab[6];
  uniform int order[6];
  uniform int count;
  uniform float elapsed;
  uniform vec3 moonDir,tint,origin;
  uniform mat4 unproject;
  // Negative region codes are the three diagnostic maps. Authored layers
  // retain both their fine and wide grids, including all three editor slots.
  vec3 sampleProfile(int i,vec2 point,sampler2D localMap,sampler2D wideMap,bool generated){
    vec3 area=region[i].xyz;
    if(generated){
      vec2 offset=(point-area.xy)/area.z;
      float r=max(abs(offset.x),abs(offset.y));
      if(r>=.49)return vec3(0.);
      vec2 uv=offset+.5;
      vec3 c=texture2D(localMap,uv).rgb;
      c.b*=1.-smoothstep(.39,.49,r);
      return c;
    }
    return weatherColumn(localMap,wideMap,area,farRegion[i],point);
  }
`
// Height of the shadow cast by the surrounding skyline. Cache it in
// world coordinates so every sample along a ray can test the same ridges.
const skyline=`
 varying vec2 coord;
 uniform vec3 sunDir;
 uniform sampler2D relief;
 uniform vec2 centre;
 void main(){
   vec2 p=centre+(coord-.5)*24000.;
   float shade=-300.;
   float d=60.;
   for(int i=0;i<30;i++){
     vec2 q=p+sunDir.xz*d;
     float hill=texture2D(relief,${mapUV('vec2(q.x,-q.y)',true)}).r*3570.-198.;
     shade=max(shade,hill-d*sunDir.y);
     d=d*1.135+50.;
   }
   gl_FragColor=vec4((shade+300.)/3800.,0.,0.,1.);
 }`
const lighting=`
  uniform float daylight,twilight,moonlight,winter;
  uniform vec3 sunDir,hazeColor;
`
const trace=`
  ${depth}
  ${fieldUniforms}
  uniform sampler2D ridge;
  uniform vec2 centre;
  float mountainSun(vec3 p){
    vec2 offset=(p.xz-centre)/24000.;
    float shadow=texture2D(ridge,offset+.5).r*3800.-300.;
    float inside=1.-smoothstep(.42,.5,max(abs(offset.x),abs(offset.y)));
    return mix(1.,smoothstep(-38.,54.,p.y-shadow),inside);
  }
  uniform highp sampler3D grain3;
  uniform vec2 drift[6],wind[6];
  uniform sampler2D currents;
  uniform vec3 windRegion;
  uniform sampler2D lamps;
  uniform float occupancy;

  float grain(vec3 p){return textureLod(grain3,p/64.,0.).r-.5;}

  // The vertical shear below leaves q.xz constant along the trajectory of
  // a drop falling at 7 m/s. Two nearby shells resolve individual streaks
  // without forcing the whole ray march to take centimetre steps.
  float drops(int i,vec3 ray,float distanceM){
    vec3 q=origin+ray*distanceM;
    q.xz+=wind[i]*(q.y/7.);
    q.y+=7.*elapsed;
    vec3 cell=q*vec3(35.,2.3,35.);
    float line=texture(grain3,cell/64.).r;
    return smoothstep(.79,.96,line);
  }

  // Integrate the segment between the camera and the first opaque surface.
  // RGB is premultiplied in-scattering. Alpha carries remaining transmission.
  void layer(int i,sampler2D localMap,sampler2D wideMap,bool veil,bool fragment,vec3 ray,float limit,float jitter,inout vec4 result){
    float slope=abs(ray.y)<.00001?.00001:ray.y;
    vec2 hit=(slab[i].xy-origin.y)/slope;
    float start=max(0.,min(hit.x,hit.y));
    float end=min(limit,max(hit.x,hit.y));
    if(end<=start||result.a<.008)return;
    vec2 source=region[i].xy;
    float span=region[i].z;
    float thickness=slab[i].y-slab[i].x;
    float detail=slab[i].w;
    float scale=clamp(thickness*.38,14.,170.);
    if(veil||fragment)end=min(end,12500.);
    if(end<=start)return;
    if(fragment)scale=region[i].w== -2.?55.:108.;
    float steps=clamp(ceil((end-start)/max(5.,scale*.22)),10.,48.);
    if(veil)steps=clamp(ceil((end-start)/220.),8.,48.);
    float ds=(end-start)/steps;
    vec3 lamp=mix(moonDir,sunDir,smoothstep(.02,.35,daylight));
    float mu=max(0.,dot(ray,lamp));
    float glow=.055/(1.065-mu)+.006/(1.006-mu);
    vec3 beam=mix(vec3(.09,.14,.24)*moonlight,directColor(),daylight);
    vec3 ambient=mix(vec3(.001,.002,.005)+vec3(.014,.023,.043)*moonlight,
                     mix(vec3(.235,.32,.47),vec3(.067,.126,.263),twilight),daylight);
    vec3 distant=horizonColor(ray);
    vec3 sky=skyRadiance(ray);
    bool raining=!veil&&!fragment&&region[i].w>0.;
    if(raining&&start<14.){
      vec2 local=(origin.xz*vec2(1.,-1.)-source)/span+.5;
      vec3 profile=sampleProfile(i,origin.xz*vec2(1.,-1.),localMap,wideMap,veil||fragment);
      vec2 bounds=mix(vec2(slab[i].x),vec2(slab[i].y),profile.rg);
      float wet=profile.b*smoothstep(0.,3.,min(origin.y-bounds.x,bounds.y-origin.y));
      if(wet>0.&&all(lessThan(abs(local-.5),vec2(.5)))){
        float nearRain=drops(i,ray,5.)*smoothstep(5.,6.,end);
        float farRain=drops(i,ray,13.)*smoothstep(13.,14.,end);
        vec3 glint=ambient+.7*beam+vec3(.026,.012,.004)*occupancy;
        result.rgb+=result.a*wet*glint*(.26*nearRain+.14*farRain);
      }
    }
    float curve=veil?0.:1.-smoothstep(0.,450.,start);
    vec2 along=lamp.xz*vec2(1.,-1.);
    float lowMist=1.-smoothstep(170.,700.,slab[i].y);
    float sunWeight=smoothstep(0.,.06,sunDir.y);
    for(int k=0;k<48;k++){
      if(float(k)>=steps||result.a<.008)break;
      // Quadratic spacing near the eye resolves ropes inside a deep bank.
      float fraction=(float(k)+jitter)/steps;
      float dist=start+(end-start)*mix(fraction,fraction*fraction,curve);
      float segment=ds*mix(1.,(2.*float(k)+1.)/steps,curve);
      vec3 p=origin+ray*dist;
      vec2 point=p.xz*vec2(1.,-1.);
      vec3 profile=sampleProfile(i,point,localMap,wideMap,veil||fragment);
      float height=(profile.g-profile.r)*thickness;
      if(profile.b<.001||height<=0.)continue;
      float h=(p.y-slab[i].x-profile.r*thickness)/height;
      if(h<-.13||h>1.13)continue;

      if(veil){
        // Keep the body translucent with a rolling, feathered upper edge.
        // The branch map carries the front, grain breaks up its silhouette.
        vec3 cell=p/vec3(175.,64.,175.);
        float curl=grain(cell+vec3(0.,-.024*elapsed,.013*elapsed));
        float edge=1.-smoothstep(.56,1.06,h+curl*.24);
        float depth=profile.b*slab[i].z*segment*edge*(1.+curl*.36)*smoothstep(-.1,.06,h);
        float scatter=1.-exp(-depth);
        result.rgb+=result.a*scatter*(ambient*.73+distant*.48+beam*.13*glow);
        result.a*=1.-scatter;
        continue;
      }
      vec3 q=(p-vec3(drift[i].x,0.,-drift[i].y))/scale;
      if(fragment){
        vec4 localFlow=(texture2D(currents,(point-windRegion.xy)/windRegion.z+.5)-.5)*40.;
        float shear=smoothstep(180.,1300.,p.y);
        vec2 velocity=mix(localFlow.xy,localFlow.zw,shear);
        // Small billows follow the local current; the condensation envelope
        // stays attached to terrain. Two trajectories meet without a jump.
        float cycle=fract(elapsed/52.);
        vec2 shift=velocity*vec2(1.,-1.)*52./scale;
        q.xz-=shift*(cycle-.5);
        vec3 other=q;
        other.xz+=shift*(cycle<.5?-.5:.5);
        float blend=smoothstep(0.,1.,abs(cycle*2.-1.));
        float curl=mix(grain(q),grain(other),blend);
        float fine=mix(grain(q*2.7),grain(other*2.7),blend);
        float shape=smoothstep(.0,.24,min(h,1.-h)+curl*.27);
        float density=profile.b*shape*clamp(.76+1.75*curl+.85*fine,0.,1.4);
        float absorbed=1.-exp(-density*slab[i].z*segment);
        vec3 lit=ambient*(.64+.46*h)+beam*mountainSun(p)*(.22+.32*h+.16*curl+.45*glow);
        lit=mix(lit,distant,.76*smoothstep(2400.,11500.,dist));
        result.rgb+=result.a*absorbed*lit;
        result.a*=1.-absorbed;
        continue;
      }
      q.y*=1.6;
      float turbulence,edge;
      if(raining){
        // Long wind-slanted bands under the ceiling. The shared field
        // already contains the authored precipitation strength.
        vec2 slant=p.xz+wind[i]*(p.y/7.)-drift[i]*vec2(1.,-1.);
        vec3 shaft=vec3(slant/(scale*.38),(p.y+7.*elapsed)/420.);
        turbulence=detail*(1.25*grain(shaft)+.62*grain(shaft*vec3(4.,4.,1.))
                      +.65*grain(shaft*vec3(.26,.26,.15)));
        edge=smoothstep(0.,.10,min(h,1.-h));
      }else{
        float billow=grain(q);
        float curl=grain(q.zxy*2.8+vec3(.008,-.013,.021)*elapsed);
        float wisp=grain(q.yzx*8.3+vec3(-.016,.042,-.026)*elapsed);
        turbulence=detail*(billow+.53*curl+.29*wisp);
        float ridges=grain(q*1.68+vec3(curl,billow,wisp)*.85);
        turbulence+=detail*(.52*ridges+.22*grain(q*4.6+ridges));
        edge=smoothstep(0.,.10,min(h,1.-h)+turbulence*.21);
      }
      float density=clamp(profile.b*(1.+turbulence),0.,1.)*edge;
      float optical=density*slab[i].z*segment;
      if(optical<.0001)continue;

      // Two probes along the light path. The first resolves the side
      // of a billow, the second looks for larger banks blocking the sun.
      float reach=min(height*.34,scale*.74);
      vec3 neighbour=sampleProfile(i,point+along*reach,localMap,wideMap,veil||fragment);
      vec3 bank=sampleProfile(i,point+along*reach*3.8,localMap,wideMap,veil||fragment);
      vec3 delta=lamp*vec3(1.,1.6,1.)*(reach/scale);
      float next=grain(q+delta)+.44*grain((q+delta).zxy*2.8+vec3(.008,-.013,.021)*elapsed);
      float overhead=slab[i].x+neighbour.g*thickness-p.y-lamp.y*reach;
      float nearDepth=max(0.,overhead+height*.18*next*detail)*neighbour.b;
      float farDepth=max(0.,slab[i].x+bank.g*thickness-p.y-lamp.y*reach*3.8)*bank.b;
      float opticalSun=(nearDepth*.78+farDepth*.34)*slab[i].z;
      float slopeLight=clamp(.58+detail*(turbulence-next)*.83,.08,1.);
      float direct=exp(-opticalSun*1.18)*(.15+1.06*slopeLight);
      float bounce=.105*exp(-opticalSun*.25);
      float sunlit=mix(1.,mountainSun(p),sunWeight);
      float rim=pow(1.-density,2.)*glow;
      vec3 light=ambient*(.34+.68*h+.27*turbulence);
      light+=beam*sunlit*(bounce+direct*(.49+glow*.58)+rim*.57);
      // Sky bounce in sheltered low fog is strongest on the upper
      // surface facing the bright edge of the sky.
      light+=lowMist*twilight*daylight*(.42+.58*h)*
        (vec3(.084,.072,.052)+vec3(.62,.32,.105)*glow*(.36+.64*slopeLight));
      if(raining){
        float curtains=grain(vec3((p.xz+wind[i]*p.y/7.)/225.,elapsed*.005))+.5;
        float shaft=grain(vec3((p.xz+wind[i]*p.y/7.)/85.,elapsed*.009));
        light=ambient*vec3(.48,.60,.74)*max(.08,.38-.19*h+turbulence*.48+.81*curtains+.43*shaft)
             +beam*(.012+.06*glow+.16*direct)*sunlit;
      }
      if(occupancy>0.){
        vec2 city=texture2D(lamps,${mapUV('vec2(p.x,-p.z)')}).rg;
        float rise=abs(p.y-city.g*2040.);
        light+=vec3(.052,.022,.007)*city.r*occupancy*exp(-rise/180.);
      }
      light=mix(light,distant,.64*smoothstep(2400.,14700.,dist));
      light=mix(light,sky,smoothstep(14000.,24700.,dist));
      float absorbed=1.-exp(-optical);
      result.rgb+=result.a*absorbed*light;
      result.a*=1.-absorbed;
    }
  }
  vec4 traceClouds(vec3 v,float z){
    vec3 ray=normalize(v);
    float limit=min(26000.,z*length(v));
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec4 c=vec4(0.,0.,0.,1.);
    for(int k=0;k<6;k++){
      if(k>=count||c.a<.008)break;
      int i=order[ray.y>=0.?k:count-1-k];
      ${dispatchLayer(args=>`layer(${args},ray,limit,jitter,c);`)}
    }
    // Shafts of sunlight in the intervening aerosol layer. Estimate the
    // lit fraction along the view ray, terminating at the actual surface.
    float alignment=max(dot(sunDir,ray),0.);
    // Fade to zero before skipping the shaft samples. A hard angular
    // cutoff draws a seam across both the sky and distant terrain.
    float shafts=smoothstep(0.,.5,alignment)*smoothstep(0.,.035,sunDir.y)
                 *smoothstep(0.,2.,origin.y)*smoothstep(0.,160.,limit);
    if(shafts>0.){
      float path=min(limit,7800.);
      float scatter=0.;
      for(int j=0;j<8;j++){
        vec3 x=origin+ray*(path*(float(j)+jitter)/8.);
        scatter+=mountainSun(x)*exp(-max(x.y,0.)*.00079);
      }
      float phase=.019/(1.066-alignment);
      c.rgb+=directColor()*phase*scatter*(path/30000.)*daylight*c.a*shafts;
    }
    return c;
  }`

const march=`
  varying vec2 coord;
  ${lighting}
  ${scattering}
  ${trace}
  void main(){
    vec3 v=(unproject*vec4(coord*2.-1.,1.,1.)).xyz;
    vec4 c=traceClouds(v,eyeDepth(coord));
    // Preserve dark moonlit gradients in an 8-bit target.
    gl_FragColor=vec4(sqrt(max(c.rgb,vec3(0.))*.25),c.a);
  }`

const extinction=`
  // Approximate sunlight extinction at three points across the slab.
  // Clip to the local cloud column so peaks and ships above it stay lit.
  float shade(int i,sampler2D localMap,sampler2D wideMap,bool veil,bool fragment,vec3 p,vec3 lamp){
    if(veil)return 0.;
    if(p.y>=slab[i].y)return 0.;
    float bottom=max(p.y,slab[i].x);
    float dz=(slab[i].y-bottom)/3.;
    float column=0.;
    for(int j=0;j<3;j++){
      float y=bottom+float(j)*dz;
      vec2 q=p.xz+lamp.xz*((y+.5*dz-p.y)/lamp.y);
      vec3 profile=sampleProfile(i,q*vec2(1.,-1.),localMap,wideMap,fragment);
      vec2 bounds=mix(vec2(slab[i].x),vec2(slab[i].y),profile.rg);
      column+=profile.b*max(0.,min(bounds.y,y+dz)-max(bounds.x,y));
    }
    return .9*column*slab[i].z/lamp.y;
  }
  float cloudDepth(vec3 point,vec3 lamp){
    float tau=0.;
    for(int i=0;i<6;i++){
      if(i>=count)break;
      ${dispatchLayer(args=>`tau+=shade(${args},point,lamp);`)}
    }
    return tau;
  }`

// Sunlight left at ground level, for the materials in cloudShade.js.
const groundSun=`
  varying vec2 coord;
  uniform vec3 sunDir;
  uniform vec4 cloudGrid;
  uniform sampler2D relief;
  ${fieldUniforms}
  ${extinction}
  void main(){
    vec2 p=cloudGrid.xy+(coord-.5)*${cloudSpan}.;
    float ground=texture2D(relief,${mapUV('vec2(p.x,-p.y)',true)}).r*3570.-198.;
    gl_FragColor=vec4(exp(-cloudDepth(vec3(p.x,max(ground,0.),p.y),sunDir)),0.,0.,1.);
  }`

const composite=`
  varying vec2 coord;
  ${lighting}
  ${depth}
  ${fieldUniforms}
  uniform sampler2D sceneColor,volume;
  uniform vec2 grid;
  ${extinction}
  vec3 shadow(vec3 color,float z){
    if(z>=15000.)return color;
    bool daytime=sunDir.y>0.;
    vec3 lamp=daytime?sunDir:moonDir;
    float strength=(daytime?daylight:moonlight*.46)*smoothstep(.01,.16,lamp.y);
    if(strength<=0.)return color;
    vec3 offset=(unproject*vec4(coord*2.-1.,1.,1.)).xyz*z;
    vec3 point=origin+offset;
    float tau=cloudDepth(point,lamp);
    float diffuse=1.-smoothstep(1800.,11000.,length(offset));
    float dim=strength*diffuse*(1.-exp(-tau));
    return color*mix(vec3(1.),vec3(.265,.37,.52),dim);
  }
  void main(){
    vec2 cell=coord*grid-.5;
    float z=eyeDepth(coord);
    vec4 sum=vec4(0.);
    float total=0.;
    // Thin ridge condensations can occupy only one ray step. Filter the
    // jitter over neighbouring rays while retaining hard terrain silhouettes.
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec2 sampleCell=floor(cell+.5)+vec2(float(i),float(j));
      vec2 uv=(sampleCell+.5)/grid;
      vec2 f=1.-smoothstep(vec2(0.),vec2(1.5),abs(cell-sampleCell));
      float dz=abs(eyeDepth(uv)-z)/max(2.,z*.08);
      float weight=f.x*f.y/(1.+dz*dz);
      vec4 sampleCloud=texture2D(volume,uv);
      sampleCloud.rgb*=4.*sampleCloud.rgb;
      sum+=weight*sampleCloud;
      total+=weight;
    }
    // Thin nearby rigging may miss every reduced-resolution depth sample.
    vec4 cloud=total<.003?vec4(0.,0.,0.,1.):sum/total;
    gl_FragColor=vec4(shadow(texture2D(sceneColor,coord).rgb,z)*cloud.a+cloud.rgb,1.);
    #include <colorspace_fragment>
  }`

// The clouds and the towns below them read the same kind of map.
export function skylineMap({sunDir}){
  const target=new T.WebGLRenderTarget(320,320,{format:T.RedFormat,depthBuffer:false})
  const centre=new T.Vector2(),flat=new T.OrthographicCamera()
  const bake=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{sunDir,relief:{value:relief},centre:{value:centre}},
    vertexShader:quad,fragmentShader:skyline,depthTest:false,depthWrite:false
  }))
  bake.frustumCulled=false
  let last
  function update(renderer,position,second){
    const x=Math.round(position.x/375)*375,z=Math.round(position.z/375)*375
    const stamp=[x,z,Math.floor(second/10)].join()
    if(stamp===last)return
    centre.set(x,z)
    renderer.setRenderTarget(target)
    renderer.render(bake,flat)
    last=stamp
  }
  return {texture:target.texture,centre,update}
}

export function createClouds(light,smoke){
  const horizon=skylineMap(light)
  // Both views share the world-space skyline, lamp map and noise. Keep
  // separate framebuffers so alternating sizes never reallocates them.
  const targets=()=>({
    opaque:new T.WebGLRenderTarget(1,1,{
      colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)
    }),
    volume:new T.WebGLRenderTarget(1,1,{
      depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
    })
  })
  const main=targets()
  let reflection
  const vectors=Type=>({value:Array.from({length:6},()=>new Type())})
  const u={
    centre:{value:horizon.centre},relief:{value:relief},ridge:{value:horizon.texture},
    ...light,...cloudUniforms,sceneDepth:{value:null},planes:{value:new T.Vector2()},
    sceneColor:{value:null},volume:{value:null},grid:{value:new T.Vector2()},
    origin:{value:new T.Vector3()},unproject:{value:new T.Matrix4()},grain3:{value:cloudNoise()},
    order:{value:new Int32Array(6)},currents:{value:null},windRegion:{value:new T.Vector3()},
    veilMap:{value:null},scudMap:{value:null},capMap:{value:null},
    bank0:{value:null},bank1:{value:null},bank2:{value:null},
    far0:{value:null},far1:{value:null},far2:{value:null},farRegion:vectors(T.Vector3),
    region:vectors(T.Vector4),slab:vectors(T.Vector4),drift:vectors(T.Vector2),wind:vectors(T.Vector2),
    lamps:{value:lampMap()},occupancy:{value:0},
    elapsed:{value:0},count:{value:0}
  }
  const pass=fragmentShader=>{
    const material=new T.ShaderMaterial({
      uniforms:u,vertexShader:quad,fragmentShader,depthTest:false,depthWrite:false
    })
    const mesh=new T.Mesh(new T.PlaneGeometry(2,2),material)
    mesh.frustumCulled=false
    return mesh
  }
  const clouds=pass(march),resolve=pass(composite)
  let film
  const flat=new T.OrthographicCamera()
  const size=new T.Vector2()
  const plume=smoke&&smokeMaterial({...u,viewSize:{value:size}},`
    ${trace}
    uniform vec2 viewSize;
    vec3 cloudedSmoke(vec3 color){
      vec2 uv=gl_FragCoord.xy/viewSize;
      // Reciprocal clip W gives eye depth even with logarithmic depth writes.
      float z=1./gl_FragCoord.w;
      if(z>eyeDepth(uv))discard;
      vec3 v=(unproject*vec4(uv*2.-1.,1.,1.)).xyz;
      vec4 cloud=traceClouds(v,z);
      return color*cloud.a+cloud.rgb;
    }`)
  function load(fields,time){
    u.elapsed.value=time
    u.count.value=fields.length
    for(const name of ['bank0','bank1','bank2','far0','far1','far2','veilMap','scudMap','capMap','currents'])u[name].value=null
    fields.forEach((f,i)=>{
      let code=f.kind==='rain'?f.rain:0
      if(f.generated){
        const slot={breva:1,tivano:1,scud:2,orographic:3}[f.kind]
        code=-slot
        u[['','veilMap','scudMap','capMap'][slot]].value=f.texture
        if(f.currents){
          u.currents.value=f.currents.texture
          u.windRegion.value.set(f.currents.east,f.currents.north,f.currents.span)
        }
      }else{
        u['bank'+i].value=f.texture
        u['far'+i].value=f.far.texture
        u.farRegion.value[i].set(f.far.east,f.far.north,f.far.span)
      }
      u.region.value[i].set(f.east,f.north,f.span,code)
      u.wind.value[i].set(f.windEast,-f.windNorth)
      u.slab.value[i].set(f.low,f.high,3/f.visibility,f.detail)
      u.drift.value[i].set(f.windEast*time,f.windNorth*time)
    })
  }
  // Bake the sunlight below the clouds before any scene pass reads it.
  let ground,baked
  function shade(renderer,fields,position,time){
    const {cloudSun,cloudGrid}=cloudUniforms,sun=light.sunDir.value
    const strength=fields.length?T.MathUtils.smoothstep(sun.y,.01,.05):0
    // Move by whole cells so a still cloud keeps its samples.
    const cell=8*cloudSpan/cloudCells
    const x=Math.round(position.x/cell)*cell,z=Math.round(position.z/cell)*cell
    cloudGrid.value.set(x,z,strength,Math.max(0,sun.y))
    if(!strength)return
    const stamp=[x,z,...sun.toArray().map(v=>v.toFixed(3))].join()
    if(baked?.fields===fields&&baked.stamp===stamp)return
    baked={fields,stamp}
    ground??={pass:pass(groundSun),target:new T.WebGLRenderTarget(cloudCells,cloudCells,{format:T.RedFormat,depthBuffer:false})}
    load(fields,time)
    cloudSun.value=ground.target.texture
    renderer.setRenderTarget(ground.target)
    renderer.render(ground.pass,flat)
    renderer.setRenderTarget(null)
  }
  function render(renderer,scene,camera,fields,time,mirror=null,meter,photo){
    if(mirror)size.set(mirror.width,mirror.height)
    else renderer.getDrawingBufferSize(size)
    const {opaque,volume}=mirror?(reflection??=targets()):main
    u.sceneDepth.value=opaque.depthTexture
    u.sceneColor.value=opaque.texture
    u.volume.value=volume.texture
    const budget=420000*Math.min(1,3/Math.max(1,fields.length))
    const scale=mirror?.5:Math.min(1,Math.sqrt(budget/(size.x*size.y)))
    const hdr=renderer.extensions.has('EXT_color_buffer_float')
    if(hdr){
      opaque.texture.type=T.HalfFloatType
      opaque.texture.colorSpace=T.LinearSRGBColorSpace
    }
    // Canvas antialiasing only sees the final fullscreen quad. Multisample
    // the pass that draws geometry, including the reflected shoreline.
    const samples=Math.min(4,renderer.capabilities.maxSamples)
    opaque.samples=samples
    if(!mirror)film??=createFilm(light,quad)
    if(!fields.length){
      if(photo){
        opaque.setSize(size.x,size.y)
        renderer.setRenderTarget(opaque)
        renderer.render(scene,camera)
        photo(opaque.texture,opaque.depthTexture)
        return
      }
      film.begin(renderer,size.x,size.y,opaque.texture.type,samples)
      renderer.render(scene,camera)
      meter?.stage("Film",true)
      film.finish(renderer)
      return
    }
    horizon.update(renderer,camera.position,fields[0].air.second)
    opaque.setSize(size.x,size.y)
    volume.setSize(Math.max(1,Math.floor(size.x*scale)),Math.max(1,Math.floor(size.y*scale)))
    u.grid.value.set(volume.width,volume.height)
    u.planes.value.set(camera.near,camera.far)
    const air=fields[0]?.air
    u.occupancy.value=air?air.occupancy*air.darkness:0
    load(fields,time)
    const indices=fields.map((_,i)=>i).sort((a,b)=>fields[a].low-fields[b].low)
    u.order.value.set(indices)
    renderer.setRenderTarget(opaque)
    // Transparent puffs leave the depth of the scenery behind them intact.
    // Keep them out of the background so we can trace to each puff instead.
    const drawSmoke=smoke?.visible
    if(drawSmoke)smoke.visible=false
    try{renderer.render(scene,camera)}
    finally{if(drawSmoke)smoke.visible=true}
    meter?.stage("Clouds",true)
    u.origin.value.setFromMatrixPosition(camera.matrixWorld)
    u.unproject.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    // The lake pass translates the inverted scene by twice the lake
    // elevation. Trace the corresponding rays from a virtual eye beneath the surface.
    if(mirror){
      u.origin.value.y=scene.position.y-u.origin.value.y
      for(const j of [1,5,9,13])u.unproject.value.elements[j]*=-1
    }
    renderer.setRenderTarget(volume)
    renderer.render(clouds,flat)
    meter?.stage("Composite & film",true)
    if(mirror)renderer.setRenderTarget(mirror)
    else film.begin(renderer,size.x,size.y,opaque.texture.type)
    renderer.render(resolve,flat)
    if(drawSmoke){
      const {autoClear}=renderer,{material}=smoke
      renderer.autoClear=false
      smoke.material=plume
      try{renderer.render(smoke,camera)}
      finally{
        smoke.material=material
        renderer.autoClear=autoClear
      }
    }
    if(photo)photo(renderer.getRenderTarget().texture,opaque.depthTexture)
    else if(!mirror)film.finish(renderer)
  }
  return Object.assign(render,{shade})
}
