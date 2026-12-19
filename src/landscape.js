import {scattering} from './optics.js'
import {weatherSampling} from './weatherSampling.js'
import * as T from 'three'
import {elevation} from './elevation.js'

// Filter the small marks into a wash at long range. World coordinates
// keep the brushwork continuous over tile boundaries and in the mirror.
function pigment(){
  const data=new Uint8Array(256*256)
  let seed=381
  for(let i=0;i<data.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    data[i]=seed>>>24
  }
  const tex=new T.DataTexture(data,256,256,T.RedFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=T.LinearFilter
  tex.minFilter=T.LinearMipMapLinearFilter
  tex.generateMipmaps=tex.needsUpdate=true
  return tex
}
const grain=pigment()
// The 80 km elevation map runs south to north, opposite the scene z axis.
// One byte per 100 m cell keeps the sun visibility lookup under 650 kB.
function reliefMap(){
  const data=new Uint8Array(801*801)
  for(let j=0;j<=800;j++)for(let i=0;i<=800;i++){
    const metres=elevation(i*100-40000,j*100-45100)
    data[j*801+i]=Math.min(255,Math.round(metres/14))
  }
  const tex=new T.DataTexture(data,801,801,T.RedFormat)
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
export const relief=reliefMap()
const terrainLight=`
  uniform sampler2D relief;
  uniform vec3 sunDir;
  varying float sunlight;
  // March towards the sun at each mesh vertex. Widen the penumbra at
  // distant ridges where the ray skips over smaller terrain features.
  float directSun(vec3 point){
    float exposure=smoothstep(-.025,.025,sunDir.y);
    float d=140.;
    for(int i=0;i<16;i++){
      vec3 ray=point+sunDir*d;
      if(exposure<=0. || ray.y>3400.)break;
      vec2 uv=(vec2(ray.x,-ray.z)+vec2(40050.,45150.))/80100.;
      float hill=texture2D(relief,uv).r*3570.-198.;
      float width=14.+d*.012;
      exposure=min(exposure,smoothstep(-width,width,ray.y+15.-hill));
      d=d*1.29+40.;
    }
    return exposure;
  }
`
const atmosphere=`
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

// Apply the same atmospheric path as the hillside, before output encoding.
export function settlementMaterial(light){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,fog:false})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,light)
    shader.vertexShader='varying vec3 townPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      townPoint=(modelMatrix*vec4(transformed,1.)).xyz;
    `)
    shader.fragmentShader=atmosphere+'varying vec3 townPoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight=haze(outgoingLight,townPoint,distance(cameraPosition,townPoint));
      #include <opaque_fragment>
    `)
  }
  return material
}

const paint=`
  ${atmosphere}
  varying float sunlight;
  uniform sampler2D grain;
  uniform vec3 tint,seasonTint,moonDir;
  uniform float snowline;
  float wash(vec2 p){return texture2D(grain,p/256.).r;}
  float band(float edge,float x){
    float w=.025+fwidth(x)*.55;
    return smoothstep(edge-w,edge+w,x);
  }
`

export function hillsideMaterial(light){
  return new T.ShaderMaterial({
    uniforms:{canopy:{value:null},tileCentre:{value:new T.Vector2()},hazeScale:{value:1},...light,grain:{value:grain},relief:{value:relief}},side:T.DoubleSide,
    vertexShader:`
      ${terrainLight}
      #include <clipping_planes_pars_vertex>
      attribute float bank,street;
      attribute vec2 gradient;
      varying vec3 p,N;
      varying vec2 zone;
      void main(){
        sunlight=directSun(position);
        p=position;
        N=normalize(vec3(-gradient.x,1.,-gradient.y));
        zone=vec2(bank,street);
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader:`
      #include <clipping_planes_pars_fragment>
      varying vec3 p,N;
      varying vec2 zone;
      uniform float autumn;
      uniform sampler2D canopy;
      uniform vec2 tileCentre;
      float treesAt(vec2 at){
        if(max(abs(at.x),abs(at.y))>996.)return 0.;
        return texture2D(canopy,at/2000.+.5).r*36.43;
      }
      ${paint}
      void main(){
        #include <clipping_planes_fragment>
        float dist=distance(cameraPosition,p);
        vec3 face=normalize(cross(dFdx(p),dFdy(p)));
        if(face.y<0.)face=-face;
        vec3 n=normalize(mix(N,face,.10+.23*smoothstep(4.,42.,zone.x)));
        vec2 q=p.xz+vec2(.25,.53)*p.y;
        float brush=wash(q*vec2(.057,.13));
        float fleck=wash(q*vec2(.22,.49));
        float grove=wash(q*.014+brush*.43);
        float field=wash(q*.0046+grove*.32);
        float patchwork=.52*field+.31*grove+.12*brush+.05*fleck;
        float sun=dot(n,mix(moonDir,sunDir,smoothstep(.0,.35,daylight)))+.14*(grove-.5);
        float light=pow(max(0.,sun),.82);
        float fold=wash(q*vec2(.009,.018)+grove*.24)-.5;
        light*=.94+.29*fold+.18*(brush-.5);

        // Citrus meadows, olive groves and cool cypress woods.
        vec3 grass=mix(vec3(.22,.36,.067),vec3(.65,.60,.165),band(.64,1.-field));
        vec3 woods=mix(vec3(.095,.246,.058),vec3(.008,.089,.055),band(.55,patchwork));
        vec3 c=mix(grass,woods,band(.43,patchwork+.14*(1.-n.y)));
        c*=seasonTint;
        // Project across the contours to avoid streaks on steep slopes.
        float seasonal=max(autumn,winter);
        if(seasonal>0.){
          vec3 axis=n*n;
          float tuft=dot(axis,vec3(wash(p.zy*.145),wash(p.xz*.145),wash(p.xy*.145)));
          float stand=dot(axis,vec3(wash(p.zy*.042),wash(p.xz*.042),wash(p.xy*.042)));
          float crown=.32*stand+.58*tuft+.10*fleck;
          float mixed=.25*patchwork+.2*wash(p.xz*.014)+.34*stand+.21*tuft;
          float conifer=smoothstep(.5,.67,mixed+.075*smoothstep(650.,1350.,p.y));
          float forest=smoothstep(.36,.45,mixed+.12*(1.-n.y));
          if(autumn>0.){
            float turn=.46*wash(p.xz*.01)+.32*stand+.22*tuft;
            vec3 meadow=mix(vec3(.09,.16,.034),vec3(.35,.30,.087),smoothstep(.24,.69,field+.22*(grove-.5)));
            vec3 leaves=mix(vec3(.062,.106,.024),vec3(.43,.205,.024),smoothstep(.34,.54,turn));
            leaves=mix(leaves,vec3(.236,.054,.014),smoothstep(.53,.70,turn));
            vec3 fall=mix(meadow,mix(leaves,vec3(.021,.078,.049),conifer),forest);
            c=mix(c,fall*(.23+1.48*crown),autumn);
          }
          // Brown deciduous woodland, straw meadows and sheltered green gardens.
          vec3 dry=mix(vec3(.126,.164,.049),vec3(.36,.27,.156),smoothstep(75.,420.,p.y));
          vec3 bare=mix(vec3(.059,.041,.035),vec3(.26,.176,.121),smoothstep(.23,.76,stand));
          float garden=(1.-smoothstep(50.,300.,p.y))*smoothstep(.39,.61,.55*field+.45*stand);
          vec3 pine=vec3(.022,.062,.034);
          vec3 cold=mix(dry,mix(bare,pine,conifer),forest);
          cold=mix(cold,mix(pine,dry,stand),garden*.78);
          c=mix(c,cold*(.24+1.47*crown),winter);
          brush=mix(brush,tuft,seasonal);
          grove=mix(grove,stand,seasonal);
        }
        float high=p.y+220.*(field-.5)+100.*(grove-.5);
        float slope=1.-mix(n.y,normalize(N).y,.8*seasonal);
        float cliff=band(.36+.037*seasonal,slope+.15*(brush-.5)+.18*(grove-.5));
        vec3 stone=mix(vec3(.32,.30,.29),vec3(.74,.60,.43),band(.49,grove*.65+brush*.35));
        stone=mix(stone,vec3(.24,.222,.21)*(.6+.8*grove),winter);
        c=mix(c,stone,max(cliff,smoothstep(1320.,1580.,high)));
        // Snow lingers on north faces and shelves. Break up the lower edge
        // with exposed ridges and smaller patches between the trees.
        float height=high+440.*(n.y-.8)-snowline;
        float drift=height+38.-155.*n.z+320.*(grove-.5)+265.*(brush-.5);
        float cover=smoothstep(-145.,145.,drift)*(1.-smoothstep(.31,.61,slope+.13*(grove-.5)));
        float snow=mix(band(0.,height*.001),cover,winter);
        // Tilt fractured strata along the cliff. Snow catches on ledges
        // and breaks away on exposed steeper faces.
        float seam=wash(vec2(q.x*.018,p.y*.042+q.x*.011+q.y*.017)+grove*.63+field*1.27);
        float fracture=smoothstep(.11,.38,slope+.19*fold+.12*(seam-.5));
        snow*=1.-fracture*smoothstep(.29,.75,seam);
        c*=1.-fracture*(.64-.41*brush);
        c=mix(c,vec3(.93,.975,1.)*(.87+.21*grove),snow);
        c=mix(c,vec3(.74,.49,.275),smoothstep(.2,.77,zone.y));
        // Measure along the slope so a steep headland gets a narrow ledge.
        float rim=zone.x/max(.22,n.y)+11.*(brush-.5)+5.*(fleck-.5);
        float ledge=wash(vec2((p.x+p.z)*.045,p.y*.19)+.42*brush);
        stone=mix(stone,vec3(.29,.24,.22),.6*band(.64,ledge));
        c=mix(stone*vec3(1.22,1.09,.91),c,smoothstep(1.,7.+17.*grove,rim));
        c*=.80+.24*brush+.16*fleck;
        vec3 skyFill=mix(vec3(.19,.28,.42),vec3(.05,.10,.23),twilight);
        float exposure=.52+.48*max(n.y,0.);
        vec3 shade=c*skyFill*exposure+vec3(.003,.007,.015)*n.y;
        vec3 beam=directColor()*light*sunlight;
        // Grazing alpine light warms exposed snow much more than the
        // diffuse sky warming the lee side of the same mountain.
        // Low grazing light exposes furrows across broad slopes.
        beam*=mix(1.,clamp(.48+1.32*sun+fold*.53,0.,1.25),twilight);
        if(dist<3700.){
          vec2 at=vec2(p.x,-p.z)-tileCentre;
          float crown=treesAt(at);
          float local=smoothstep(0.,12.,crown);
          float block=local;
          // Sample along the tangent plane of the lit slope.
          float rise=clamp(dot(n,sunDir)/max(.24,n.y),.17,1.4);
          for(int k=1;k<=6;k++){
            float d=float(k)*5.;
            float foliage=treesAt(at+sunDir.xz*vec2(1.,-1.)*d);
            block=max(block,smoothstep(0.,8.,foliage-d*rise));
          }
          float fade=1.-smoothstep(2350.,3700.,dist);
          beam*=1.-.81*block*fade;
          shade*=1.-.52*local*fade;
        }
        vec3 alpine=c*beam*(1.31+.57*twilight);
        vec3 night=c*tint*(.25+.7*light);
        c=mix(night,shade+alpine,daylight);
        gl_FragColor=vec4(haze(c,p,dist),1.);
        #include <colorspace_fragment>
      }`
  })
}

export function lakeMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms:{hazeScale:{value:1},...uniforms,grain:{value:grain},relief:{value:relief}},
    vertexShader:`
      ${terrainLight}
      attribute float shore;
      varying float offshore;
      varying vec3 wp;
      uniform sampler2D breeze;
      uniform vec2 center;
      varying vec2 wind;
      uniform float breezeMix;
      void main(){
        sunlight=directSun(position);
        offshore=shore;
        vec4 flow=texture2D(breeze,(position.xz-center)/12800.+.5);
        wind=(mix(flow.ba,flow.rg,breezeMix)*255.-128.)/7.;
        wp=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
      }`,
    fragmentShader:`
      varying float offshore;
      varying vec3 wp;
      varying vec2 wind;
      uniform vec2 size;
      uniform float time;
      ${weatherSampling}
      uniform sampler2D reflection,shower,farShower;
      uniform vec3 rainArea,farRainArea;
      ${paint}
      // Average along the crest, perpendicular to the local flow. Keeping
      // the noise in world space avoids seams where the wind turns.
      float crest(vec2 p,vec2 across){
        return (wash(p)+wash(p+across)+wash(p-across)
          +wash(p+2.*across)+wash(p-2.*across))*.2-.5;
      }
      vec3 waves(vec2 p,vec2 across){
        return vec3(crest(p*.66,across),crest(p*.122,across*.84),
          wash(p*.036)-.5);
      }
      void main(){
        vec3 eye=normalize(cameraPosition-wp);
        float dist=distance(cameraPosition,wp);
        vec2 p=wp.xz;
        float speed=length(wind);
        vec2 along=wind/max(.05,speed);
        vec2 across=vec2(-along.y,along.x);
        // Crossfade two short drifts so velocity gradients never stretch
        // the waves indefinitely. Each drift resets at zero weight.
        float phase=fract(time/8.);
        vec3 a=waves(p-wind*(phase-.5)*6.,across);
        vec3 b=waves(p-wind*(fract(phase+.5)-.5)*6.,across);
        vec3 wave=mix(a,b,smoothstep(0.,1.,abs(phase*2.-1.)));
        float strength=speed/(speed+1.35);
        float rip=wave.x;
        float swell=wave.y;
        float crossChop=wave.z;
        float chop=(1.65*rip+1.24*swell+.45*crossChop)*strength;
        vec2 slope=along*chop*.34+across*(swell-.65*rip)*strength*.18;
        vec2 uv=gl_FragCoord.xy/size+slope*vec2(.115,.49);
        vec3 ref=texture2D(reflection,uv).rgb;
        float bloom=wash(p*.0027+swell*.16);
        vec3 c=mix(vec3(.004,.039,.105),vec3(.005,.205,.216),bloom);
        float shoal=wash(p*.017);
        float d=offshore*(.72+.56*shoal)+3.*chop;
        c=mix(vec3(.014,.30+.08*shoal,.32),c,smoothstep(9.,122.,d));
        c=mix(vec3(.08+.06*shoal,.29,.245),c,smoothstep(0.,30.,d));
        vec3 deep=mix(vec3(.009,.033,.094),vec3(.035,.116,.217),bloom);
        c=mix(c,mix(vec3(.083,.185,.202),deep,smoothstep(0.,92.,d)),winter);
        vec3 normal=normalize(vec3(slope.x,1.,slope.y));
        float fresnel=.045+.88*pow(1.-clamp(dot(eye,normal),0.,1.),4.);
        c*=mix(tint,vec3(.25,.35,.46)+.65*sunlight,daylight);
        ref*=mix(vec3(.68,.79,.93),vec3(1.),sunlight);
        c=mix(c,ref,(.22+.76*fresnel)*smoothstep(0.,26.,d));
        // Wind-roughened patches remain visible beyond the ripple detail.
        c*=1.+strength*(.24*crossChop+.32*swell+.42*rip-.13);
        // A long glancing path breaks into individual facets in the wind.
        vec3 halfway=normalize(eye+sunDir);
        float rough=.026+.045*strength+.045*smoothstep(500.,4000.,dist);
        float variance=rough*rough;
        float nh=clamp(dot(normal,halfway),0.,1.);
        float slopeError=(1.-nh*nh)/variance;
        float glitter=1./((1.+slopeError)*(1.+slopeError));
        float streak=pow(max(0.,dot(normalize(eye.xz),-normalize(sunDir.xz))),60.);
        glitter+=streak*twilight*(.022+.34*band(.16,chop+.36*strength*crossChop));
        float trail=pow(max(0.,dot(eye,sunDir*vec3(-1.,1.,-1.))),42.);
        c+=directColor()*sunlight*daylight*(glitter*(2.3+7.*fresnel)+trail*(.12+.92*band(.17,chop)));
        float path=pow(max(0.,dot(eye,moonDir*vec3(-1.,1.,-1.))),90.);
        c+=vec3(.52,.69,1.)*moonlight*path*(.05+.9*band(.17,chop));
        if(rainArea.z>0.){
          float rain=weatherColumn(shower,farShower,rainArea,farRainArea,vec2(p.x,-p.y)).b;
          float speck=wash(p*1.3+time*vec2(6.,4.));
          c=mix(c,c*.52+tint*(vec3(.035,.062,.086)+.28*band(.73,speck)),rain);
        }
        float lap=offshore+strength*(3.2*swell+1.5*rip);
        float lace=1.-smoothstep(.3,1.7+fwidth(lap),abs(lap-1.25));
        lace+=.64*(1.-smoothstep(.0,1.3+fwidth(lap),abs(lap-5.)))*band(.09,chop);
        c=mix(c,tint*vec3(.88,1.,.9),lace*(.25+.65*wash(p*.072)));
        gl_FragColor=vec4(haze(c,wp,dist),1.);
        #include <colorspace_fragment>
      }`
  })
}
