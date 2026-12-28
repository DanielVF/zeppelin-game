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
// The cabin hides much of the view from the bridge. Find out where, well clear
// of every edge, by asking that all cells within eight of a 4x4 block are
// hidden. The filters and the history of a visible pixel never reach that far.
const cover=`
  uniform sampler2D cabin;
  void main(){
    vec2 size=vec2(textureSize(cabin,0)),corner=4.*floor(gl_FragCoord.xy)-8.;
    float least=1.;
    for(int j=0;j<10;j++)for(int i=0;i<10;i++)
      least=min(least,texture2D(cabin,(corner+2.*vec2(float(i),float(j))+1.)/size).r);
    gl_FragColor=vec4(step(.99,least));
  }`
const covered=`
  uniform sampler2D hidden;
  bool covered(ivec2 cell){return texelFetch(hidden,min(cell/4,textureSize(hidden,0)-1),0).r>.5;}`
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
  // Where the outer fade of a generated layer is centred.
  uniform vec2 focus[6];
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
      // The grid moves in steps of a twentieth of its span. Fade out early
      // enough that its border stays hidden while the focus catches up.
      vec2 away=abs(point-focus[i])/area.z;
      c.b*=1.-smoothstep(.35,.44,max(away.x,away.y));
      return c;
    }
    return weatherColumn(localMap,wideMap,area,farRegion[i],point);
  }
  float clearance(int i,vec2 point,sampler2D localMap,sampler2D wideMap,bool generated){
    vec3 area=region[i].xyz;
    if(!generated)return weatherClearance(localMap,wideMap,area,farRegion[i],point);
    vec2 offset=abs(point-area.xy)/area.z;
    // The eye is near the middle of the grid, so a ray never comes back.
    return max(offset.x,offset.y)>=.49?100000.:mapClearance(localMap,area,point);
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
// Light reaching a droplet, shared by the banks and the rain near the eye.
const cloudLight=`
  uniform float occupancy;
  vec3 cloudBeam(){return mix(vec3(.09,.14,.24)*moonlight,directColor(),daylight);}
  vec3 cloudAmbient(){
    return mix(vec3(.001,.002,.005)+vec3(.014,.023,.043)*moonlight,
               mix(vec3(.235,.32,.47),vec3(.067,.126,.263),twilight),daylight);
  }
  vec3 rainGlint(){return cloudAmbient()+.7*cloudBeam()+vec3(.026,.012,.004)*occupancy;}
`
const marchSteps=48,sliceCount=20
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
  ${cloudLight}
  // Falling drops, kept apart from the filtered volume, and the distance to
  // the visible cloud weighted by its opacity.
  float streaks=0.,cloudReach=0.,cloudWeight=0.;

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

  // Fog, scud and the wind veil fill the same air, so drawing one whole layer
  // over another shows the far one through the near one. Sort their samples
  // into shared slices of the ray, each 1.4 times as far away as the last.
  // RGB is premultiplied in-scattering. Alpha carries remaining transmission.
  vec4 slices[${sliceCount}];
  // The current layer's share of its current slice, and the light that gets
  // there past this layer and those already marched.
  int slice=0;
  vec4 share=vec4(0.,0.,0.,1.);
  float remaining=1.;
  // What every layer needs to know about the light along this ray.
  vec3 lamp,beam,ambient,distant,sky;
  float glow;

  void mergeSlice(){
    // Average the two orders. Layers mixed within a slice have no front.
    vec4 other=slices[slice];
    slices[slice]=vec4(.5*(other.rgb*(1.+share.a)+share.rgb*(1.+other.a)),other.a*share.a);
    share=vec4(0.,0.,0.,1.);
  }
  int sliceAt(float dist){return clamp(int(2.*log2(max(dist,1.)/25.)),0,${sliceCount-1});}
  void absorb(float dist,float absorbed,vec3 light){
    int next=sliceAt(dist);
    if(next>slice){
      float passed=slices[slice].a;
      mergeSlice();
      for(int k=slice+1;k<next;k++)passed*=slices[k].a;
      remaining*=passed;
      slice=next;
    }
    share.rgb+=share.a*absorbed*light;
    share.a*=1.-absorbed;
    cloudReach+=remaining*absorbed*dist;
    cloudWeight+=remaining*absorbed;
    remaining*=1.-absorbed;
  }

  // Integrate the segment between the camera and the first opaque surface.
  void layer(int i,sampler2D localMap,sampler2D wideMap,bool veil,bool fragment,vec3 ray,float limit,float jitter){
    float slope=abs(ray.y)<.00001?.00001:ray.y;
    vec2 hit=(slab[i].xy-origin.y)/slope;
    float start=max(0.,min(hit.x,hit.y));
    float end=min(limit,max(hit.x,hit.y));
    if(end<=start)return;
    vec2 source=region[i].xy;
    float span=region[i].z;
    float thickness=slab[i].y-slab[i].x;
    float detail=slab[i].w;
    float scale=clamp(thickness*.38,14.,170.);
    if(veil||fragment)end=min(end,12500.);
    if(end<=start)return;
    if(fragment)scale=region[i].w== -2.?55.:108.;
    float stride=veil?90.:max(7.,scale*.3);
    float across=max(.001,length(ray.xz));
    bool raining=!veil&&!fragment&&region[i].w>0.;
    if(raining&&start<14.){
      vec2 local=(origin.xz*vec2(1.,-1.)-source)/span+.5;
      vec3 profile=sampleProfile(i,origin.xz*vec2(1.,-1.),localMap,wideMap,veil||fragment);
      vec2 bounds=mix(vec2(slab[i].x),vec2(slab[i].y),profile.rg);
      float wet=profile.b*smoothstep(0.,3.,min(origin.y-bounds.x,bounds.y-origin.y));
      if(wet>0.&&all(lessThan(abs(local-.5),vec2(.5)))){
        float nearRain=drops(i,ray,5.)*smoothstep(5.,6.,end);
        float farRain=drops(i,ray,13.)*smoothstep(13.,14.,end);
        streaks+=wet*(.26*nearRain+.14*farRain);
      }
    }
    vec2 along=lamp.xz*vec2(1.,-1.);
    float lowMist=1.-smoothstep(170.,700.,slab[i].y);
    float sunWeight=smoothstep(0.,.06,sunDir.y);
    float cursor=start;
    // Take up the light where the ray enters. Nearer cloud may hide it all.
    slice=sliceAt(start);
    remaining=1.;
    for(int k=0;k<slice;k++)remaining*=slices[k].a;
    if(remaining<.008)return;
    for(int k=0;k<${marchSteps};k++){
      if(cursor>=end||remaining<.008)break;
      // Short steps near the eye resolve ropes inside a deep bank. Lengthen
      // them with distance, and as the samples run out, to reach the end.
      float progress=float(k)/${marchSteps}.;
      float hurry=(.3+progress)*(end-cursor)/float(${marchSteps}-k);
      float pace=min(stride+.006*cursor,3.+.16*cursor);
      float segment=min(end-cursor,max(pace,hurry*mix(smoothstep(0.,450.,cursor),1.,progress*progress)));
      float dist=cursor+segment*jitter;
      cursor+=segment;
      vec3 p=origin+ray*dist;
      vec2 point=p.xz*vec2(1.,-1.);
      vec3 profile=sampleProfile(i,point,localMap,wideMap,veil||fragment);
      float height=(profile.g-profile.r)*thickness;
      if(profile.b<.001||height<=0.){
        // Spend the samples where the cloud is.
        cursor=max(cursor,dist+clearance(i,point,localMap,wideMap,veil||fragment)/across);
        continue;
      }
      float h=(p.y-slab[i].x-profile.r*thickness)/height;
      if(h<-.13||h>1.13){
        // Banks follow the ground. Allow for slopes of up to 45 degrees.
        float gap=(max(-h,h-1.)-.13)*height;
        cursor=max(cursor,dist+gap/(across+abs(ray.y)));
        continue;
      }

      if(veil){
        // Keep the body translucent with a rolling, feathered upper edge.
        // The branch map carries the front, grain breaks up its silhouette.
        vec3 cell=p/vec3(175.,64.,175.);
        float curl=grain(cell+vec3(0.,-.024*elapsed,.013*elapsed));
        float edge=1.-smoothstep(.56,1.06,h+curl*.24);
        float depth=profile.b*slab[i].z*segment*edge*(1.+curl*.36)*smoothstep(-.1,.06,h);
        float scatter=1.-exp(-depth);
        absorb(dist,scatter,ambient*.73+distant*.48+beam*.13*glow);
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
        absorb(dist,absorbed,lit);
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
      absorb(dist,absorbed,light);
    }
    mergeSlice();
  }
  vec4 traceClouds(vec3 v,float z,float jitter){
    vec3 ray=normalize(v);
    float limit=min(26000.,z*length(v));
    for(int k=0;k<${sliceCount};k++)slices[k]=vec4(0.,0.,0.,1.);
    lamp=mix(moonDir,sunDir,smoothstep(.02,.35,daylight));
    float mu=max(0.,dot(ray,lamp));
    glow=.055/(1.065-mu)+.006/(1.006-mu);
    beam=cloudBeam();
    ambient=cloudAmbient();
    distant=horizonColor(ray);
    sky=skyRadiance(ray);
    // Start with the layer the ray is likely to meet first. The rest can stop
    // early once it hides them.
    for(int k=0;k<6;k++){
      if(k>=count)break;
      int i=order[ray.y>=0.?k:count-1-k];
      ${dispatchLayer(args=>`layer(${args},ray,limit,jitter);`)}
    }
    vec4 c=vec4(0.,0.,0.,1.);
    for(int k=0;k<${sliceCount};k++){
      c.rgb+=c.a*slices[k].rgb;
      c.a*=slices[k].a;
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
  ${covered}
  uniform float phase;
  layout(location=1) out highp vec4 trail;
  // Any 4x4 block holds sixteen evenly spaced offsets. The composite covers
  // exactly one block, so the pattern cancels. The phase moves every frame.
  float tile(ivec2 p){
    ivec2 a=p&1,b=(p>>1)&1;
    int order=4*((a.x^a.y)*2+a.y)+(b.x^b.y)*2+b.y;
    return (float(order)+.5)/16.;
  }
  void main(){
    vec3 v=(unproject*vec4(coord*2.-1.,1.,1.)).xyz;
    float z=eyeDepth(coord);
    // Bright cloud behind a post still glows into the window beside it. One
    // ray in sixteen is plenty for that.
    ivec2 cell=ivec2(gl_FragCoord.xy);
    if((cell&3)!=ivec2(1)&&covered(cell)){
      trail=vec4(0.,1.,z,0.);
      gl_FragColor=vec4(0.,0.,0.,1.);
      return;
    }
    vec4 c=traceClouds(v,z,fract(tile(ivec2(gl_FragCoord.xy))+phase));
    float reach=cloudWeight>.001?cloudReach/cloudWeight:min(26000.,z*length(v));
    trail=vec4(min(1.,streaks),reach,z,1.);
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

// Blend each frame with the last one, followed back to where the cloud was
// on screen. A cloud's own drift between frames is far below one cell.
const accumulate=`
  varying vec2 coord;
  uniform sampler2D volume,trail,pastVolume,pastTrail;
  uniform mat4 unproject,pastView;
  uniform vec3 origin;
  uniform float fresh;
  ${covered}
  vec4 decode(vec4 c){return vec4(4.*c.rgb*c.rgb,c.a);}
  void main(){
    ivec2 cell=ivec2(gl_FragCoord.xy),edge=textureSize(volume,0)-1;
    vec4 now=texelFetch(volume,cell,0);
    if(covered(cell)){gl_FragColor=now;return;}
    vec4 here=texelFetch(trail,cell,0);
    vec4 low=now,high=now;
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      vec4 near=texelFetch(volume,clamp(cell+ivec2(i,j),ivec2(0),edge),0);
      low=min(low,near);
      high=max(high,near);
    }
    vec3 ray=normalize((unproject*vec4(coord*2.-1.,1.,1.)).xyz);
    vec4 clip=pastView*vec4(origin+ray*here.g,1.);
    vec2 uv=clip.xy/clip.w*.5+.5;
    float keep=1.-fresh;
    if(clip.w<=0.||any(greaterThan(abs(uv-.5),vec2(.5))))keep=0.;
    if(keep>0.){
      // Rays that stopped at a different surface saw a different cloud.
      // A skipped cell has nothing to pass on.
      vec4 there=texture2D(pastTrail,uv);
      float z=there.b;
      float change=abs(z-here.b)/max(2.,.1*min(z,here.b));
      keep*=there.a*(1.-smoothstep(.5,1.5,change));
      vec4 past=clamp(texture2D(pastVolume,uv),low,high);
      now=mix(decode(now),decode(past),keep);
      now.rgb=sqrt(now.rgb*.25);
    }
    gl_FragColor=now;
  }`

const composite=`
  varying vec2 coord;
  ${lighting}
  ${scattering}
  ${cloudLight}
  ${depth}
  ${fieldUniforms}
  uniform sampler2D sceneColor,volume,trail;
  uniform vec2 grid;
  uniform bool rayDepth;
  ${covered}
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
    ivec2 home=ivec2(coord*grid);
    if(covered(home)){
      vec4 cloud=texelFetch(volume,home/4*4+1,0);
      gl_FragColor=vec4(texture2D(sceneColor,coord).rgb*cloud.a+4.*cloud.rgb*cloud.rgb,1.);
      #include <colorspace_fragment>
      return;
    }
    vec2 cell=coord*grid-.5;
    vec2 base=floor(cell+.5),part=cell+.5-base;
    float z=eyeDepth(coord);
    vec4 sum=vec4(0.);
    float total=0.,rain=0.,rainTotal=0.;
    // Slide a 4x4 box over the cells. The outer columns share one weight, so
    // each of the sixteen ray offsets counts equally wherever the pixel lies.
    // Retain hard terrain silhouettes.
    for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){
      vec2 at=vec2(float(i),float(j));
      vec2 uv=(base+at+.5)/grid;
      vec2 f=mix(vec2(1.),1.-part,equal(at,vec2(-2.)))*mix(vec2(1.),part,equal(at,vec2(2.)));
      vec4 ray=texture2D(trail,uv);
      // An 8-bit target cannot hold the depth each ray was traced to.
      float dz=abs((rayDepth?ray.b:eyeDepth(uv))-z)/max(2.,z*.08);
      float solid=1./(1.+dz*dz);
      float weight=f.x*f.y*solid;
      vec4 sampleCloud=texture2D(volume,uv);
      sampleCloud.rgb*=4.*sampleCloud.rgb;
      sum+=weight*sampleCloud;
      total+=weight;
      // Raindrops are sharp and carry no jitter. Keep their filter tight.
      vec2 tight=1.-smoothstep(vec2(0.),vec2(1.5),abs(part-.5-at));
      rain+=tight.x*tight.y*solid*ray.r;
      rainTotal+=tight.x*tight.y*solid;
    }
    // Thin nearby rigging may miss every reduced-resolution depth sample.
    vec4 cloud=total<.003?vec4(0.,0.,0.,1.):sum/total;
    if(rainTotal>.003)cloud.rgb+=rainGlint()*rain/rainTotal;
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
      count:2,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter
    })
  })
  const main=targets()
  let reflection
  // Only the main view accumulates. Each lake level shares one reflection
  // buffer, so its last frame may show different water.
  const history={frame:0,view:new T.Matrix4(),eye:new T.Vector3(),
    spare:targets().volume,
    blends:[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false}))}
  const vectors=Type=>({value:Array.from({length:6},()=>new Type())})
  const u={
    centre:{value:horizon.centre},relief:{value:relief},ridge:{value:horizon.texture},
    ...light,...cloudUniforms,sceneDepth:{value:null},planes:{value:new T.Vector2()},
    sceneColor:{value:null},volume:{value:null},trail:{value:null},phase:{value:0},rayDepth:{value:false},hidden:{value:null},cabin:{value:null},
    grid:{value:new T.Vector2()},
    origin:{value:new T.Vector3()},unproject:{value:new T.Matrix4()},grain3:{value:cloudNoise()},
    order:{value:new Int32Array(6)},currents:{value:null},windRegion:{value:new T.Vector3()},
    veilMap:{value:null},scudMap:{value:null},capMap:{value:null},
    bank0:{value:null},bank1:{value:null},bank2:{value:null},
    far0:{value:null},far1:{value:null},far2:{value:null},farRegion:vectors(T.Vector3),
    focus:vectors(T.Vector2),region:vectors(T.Vector4),slab:vectors(T.Vector4),drift:vectors(T.Vector2),wind:vectors(T.Vector2),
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
  const open=new T.DataTexture(new Uint8Array(4),1,1)
  open.needsUpdate=true
  u.hidden.value=open
  let screen
  const past={
    volume:{value:null},trail:{value:null},pastVolume:{value:null},pastTrail:{value:null},
    unproject:u.unproject,origin:u.origin,hidden:u.hidden,pastView:{value:history.view},fresh:{value:1}
  }
  const blend=new T.Mesh(clouds.geometry,new T.ShaderMaterial({
    uniforms:past,vertexShader:quad,fragmentShader:accumulate,depthTest:false,depthWrite:false
  }))
  blend.frustumCulled=false
  let film
  const flat=new T.OrthographicCamera()
  const size=new T.Vector2()
  // Things that are partly transparent, with a material for each that knows
  // about the clouds before and behind it.
  const veils=[]
  const amid=(mesh,dress)=>veils.push({mesh,material:dress({...u,viewSize:{value:size}},`
    ${trace}
    ${covered}
    uniform vec2 viewSize,grid;
    vec3 throughCloud(vec3 color){
      vec2 uv=gl_FragCoord.xy/viewSize;
      if(covered(ivec2(uv*grid)))discard;
      // Reciprocal clip W gives eye depth even with logarithmic depth writes.
      float z=1./gl_FragCoord.w;
      if(z>eyeDepth(uv))discard;
      vec3 v=(unproject*vec4(uv*2.-1.,1.,1.)).xyz;
      // Puffs are drawn at full size without a filter. Use a finer, fixed dither.
      float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
      vec4 cloud=traceClouds(v,z,jitter);
      return color*cloud.a+cloud.rgb+rainGlint()*streaks;
    }`)})
  if(smoke)amid(smoke,smokeMaterial)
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
      u.focus.value[i].set(...f.focus??[f.east,f.north])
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
    const stamp=[x,z,fields.stage,...sun.toArray().map(v=>v.toFixed(3))].join()
    if(baked?.fields===fields&&baked.stamp===stamp)return
    baked={fields,stamp}
    ground??={pass:pass(groundSun),target:new T.WebGLRenderTarget(cloudCells,cloudCells,{format:T.RedFormat,depthBuffer:false})}
    load(fields,time)
    cloudSun.value=ground.target.texture
    renderer.setRenderTarget(ground.target)
    renderer.render(ground.pass,flat)
    renderer.setRenderTarget(null)
  }
  // Average the moving dither over about ten frames. Start again after a cut,
  // a seek or a change of weather.
  function settle(renderer,camera,volume,layers,time){
    const {spare,blends,eye,view}=history,{width,height}=volume
    const cut=spare.width!==width||spare.height!==height||layers!==history.layers||
      !(Math.abs(time-history.time)<1)||eye.distanceToSquared(u.origin.value)>30**2
    history.run=cut?0:history.run+1
    past.fresh.value=Math.max(.1,1/(history.run+1))
    past.volume.value=volume.textures[0]
    past.trail.value=volume.textures[1]
    past.pastVolume.value=blends[0].texture
    past.pastTrail.value=spare.textures[1]
    blends[1].setSize(width,height)
    renderer.setRenderTarget(blends[1])
    renderer.render(blend,flat)
    u.volume.value=blends[1].texture
    blends.reverse()
    history.spare=volume
    main.volume=spare
    spare.setSize(width,height)
    view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    eye.copy(u.origin.value)
    Object.assign(history,{layers,time,frame:history.frame+1})
  }
  // `hide` draws whatever will cover the picture, in white on black.
  function mask(renderer,hide,width,height){
    if(!hide){
      u.hidden.value=open
      return
    }
    screen??={pass:pass(cover),cabin:new T.WebGLRenderTarget(1,1,{format:T.RedFormat}),
      hidden:new T.WebGLRenderTarget(1,1,{format:T.RedFormat,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter})}
    screen.cabin.setSize(width,height)
    screen.hidden.setSize(Math.ceil(width/4),Math.ceil(height/4))
    hide(screen.cabin)
    u.cabin.value=screen.cabin.texture
    renderer.setRenderTarget(screen.hidden)
    renderer.render(screen.pass,flat)
    u.hidden.value=screen.hidden.texture
  }
  function render(renderer,scene,camera,fields,time,mirror=null,meter,photo,hide){
    if(mirror)size.set(mirror.width,mirror.height)
    else renderer.getDrawingBufferSize(size)
    const {opaque,volume}=mirror?(reflection??=targets()):main
    u.sceneDepth.value=opaque.depthTexture
    u.sceneColor.value=opaque.texture
    u.volume.value=volume.textures[0]
    u.trail.value=volume.textures[1]
    const budget=420000*Math.min(1,3/Math.max(1,fields.length))
    const scale=mirror?.5:Math.min(1,Math.sqrt(budget/(size.x*size.y)))
    const hdr=renderer.extensions.has('EXT_color_buffer_float')
    u.rayDepth.value=hdr
    if(hdr){
      opaque.texture.type=T.HalfFloatType
      opaque.texture.colorSpace=T.LinearSRGBColorSpace
      for(const target of [volume,history.spare])for(const texture of target.textures)texture.type=T.HalfFloatType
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
    // Puffs and spinning blades leave the depth of the scenery behind them
    // intact. Keep them out of the background so we can trace to each instead.
    const shown=veils.filter(v=>v.mesh.visible)
    for(const {mesh} of shown)mesh.visible=false
    try{renderer.render(scene,camera)}
    finally{for(const {mesh} of shown)mesh.visible=true}
    meter?.stage("Clouds",true)
    u.origin.value.setFromMatrixPosition(camera.matrixWorld)
    u.unproject.value.extractRotation(camera.matrixWorld).multiply(camera.projectionMatrixInverse)
    // The lake pass translates the inverted scene by twice the lake
    // elevation. Trace the corresponding rays from a virtual eye beneath the surface.
    if(mirror){
      u.origin.value.y=scene.position.y-u.origin.value.y
      for(const j of [1,5,9,13])u.unproject.value.elements[j]*=-1
    }
    const steady=hdr&&!mirror
    u.phase.value=steady?history.frame*.618034%1:0
    mask(renderer,hide,volume.width,volume.height)
    renderer.setRenderTarget(volume)
    renderer.render(clouds,flat)
    if(steady)settle(renderer,camera,volume,fields.length,time)
    meter?.stage("Composite & film",true)
    if(mirror)renderer.setRenderTarget(mirror)
    else film.begin(renderer,size.x,size.y,opaque.texture.type)
    renderer.render(resolve,flat)
    for(const {mesh,material:clouded} of shown){
      const {autoClear}=renderer,{material}=mesh
      renderer.autoClear=false
      mesh.material=clouded
      try{renderer.render(mesh,camera)}
      finally{
        mesh.material=material
        renderer.autoClear=autoClear
      }
    }
    if(photo)photo(renderer.getRenderTarget().texture,opaque.depthTexture)
    else if(!mirror)film.finish(renderer)
  }
  return Object.assign(render,{shade,amid})
}
