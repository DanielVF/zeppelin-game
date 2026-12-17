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
const relief=reliefMap()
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
const paint=`
  varying float sunlight;
  uniform float hazeScale;
  uniform sampler2D grain;
  uniform vec3 sunDir,hazeColor,tint,seasonTint;
  uniform float snowline,daylight,twilight,moonlight,winter;
  uniform vec3 moonDir;
  float wash(vec2 p){return texture2D(grain,p/256.).r;}
  float band(float edge,float x){
    float w=.025+fwidth(x)*.55;
    return smoothstep(edge-w,edge+w,x);
  }
  vec3 haze(vec3 c,vec3 point,float dist){
    // Sample the denser air near the water at both ends of the sight line.
    vec2 density=exp(-max(vec2(cameraPosition.y,point.y),vec2(0.))/940.);
    float column=.5*(density.x+density.y);
    float optical=dist*(.000037+.000073*column+dist*.000000009)*hazeScale;
    // Keep the outer edge of the streamed terrain hidden even on clear days.
    float veil=1.-exp(-optical*(1.-winter*.28));
    float horizon=smoothstep(6800.,11700.,dist);
    vec3 air=hazeColor*mix(vec3(.48,.63,.94),vec3(1.),smoothstep(900.,9000.,dist));
    float forwardGlow=pow(max(0.,dot((point-cameraPosition)/max(dist,.01),sunDir)),6.);
    air+=tint*vec3(.26,.19,.09)*forwardGlow*daylight*(1.-horizon);
    return mix(c,air,mix(veil,1.,horizon));
  }
`

export function hillsideMaterial(light){
  return new T.ShaderMaterial({
    uniforms:{hazeScale:{value:1},...light,grain:{value:grain},relief:{value:relief}},side:T.DoubleSide,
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
        float light=.58*smoothstep(-.22,.98,sun)+.24*band(.32,sun)+.18*band(.7,sun);

        // Citrus meadows, olive groves and cool cypress woods.
        vec3 grass=mix(vec3(.30,.49,.085),vec3(.82,.73,.19),band(.64,1.-field));
        vec3 woods=mix(vec3(.115,.32,.071),vec3(.012,.145,.092),band(.55,patchwork));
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
        c=mix(c,vec3(.94,.97,1.),snow);
        c=mix(c,vec3(.74,.49,.275),smoothstep(.2,.77,zone.y));
        // Measure along the slope so a steep headland gets a narrow ledge.
        float rim=zone.x/max(.22,n.y)+11.*(brush-.5)+5.*(fleck-.5);
        float ledge=wash(vec2((p.x+p.z)*.045,p.y*.19)+.42*brush);
        stone=mix(stone,vec3(.29,.24,.22),.6*band(.64,ledge));
        c=mix(stone*vec3(1.22,1.09,.91),c,smoothstep(1.,7.+17.*grove,rim));
        c*=.80+.24*brush+.16*fleck;
        vec3 shade=c*vec3(.24,.46,.62)+vec3(.013,.038,.072);
        shade=mix(shade,c*vec3(.38,.44,.53)+vec3(.009,.019,.031),autumn);
        vec3 shadow=mix(c*vec3(.34,.405,.49)+vec3(.009,.016,.029),vec3(.41,.535,.73)*(.91+.18*brush),snow);
        shade=mix(shade,shadow,winter);
        float beam=mix(1.,sunlight,smoothstep(.0,.35,daylight));
        vec3 warm=vec3(1.15,1.04,.91)+twilight*vec3(.41,.13,.01);
        c=mix(shade,c*warm,light*beam);
        gl_FragColor=vec4(haze(c*tint,p,dist),1.);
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
      void main(){
        sunlight=directSun(position);
        offshore=shore;
        wind=(texture2D(breeze,(position.xz-center)/12800.+.5).rg*255.-128.)/16.;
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
      float wave(vec2 p){
        return mix(wash(p*vec2(.11,.62)),wash(p*vec2(.58,.13)),
          abs(wind.x)/max(.01,abs(wind.x)+abs(wind.y)));
      }
      void main(){
        vec3 eye=normalize(cameraPosition-wp);
        float dist=distance(cameraPosition,wp);
        vec2 p=wp.xz;
        float strength=smoothstep(.12,2.4,length(wind));
        float phase=fract(time*.16);
        float a=wave(p-wind*(phase-.5)*4.);
        float b=wave(p-wind*(fract(phase+.5)-.5)*4.);
        float rip=mix(a,b,abs(phase*2.-1.))-.5;
        vec2 r=mat2(.86,.51,-.51,.86)*p;
        float swell=wash(r*vec2(.031,.123)-time*.104)-.5;
        float chop=(.47+.65*strength)*rip+.55*swell;
        vec2 uv=gl_FragCoord.xy/size+vec2(.016,.083)*chop;
        vec3 ref=texture2D(reflection,uv).rgb;
        float bloom=wash(p*.0027+swell*.16);
        vec3 c=mix(vec3(.004,.084,.26),vec3(.002,.395,.46),bloom);
        float shoal=wash(p*.017);
        float d=offshore*(.72+.56*shoal)+3.*chop;
        c=mix(vec3(.013,.55+.13*shoal,.51),c,smoothstep(9.,122.,d));
        c=mix(vec3(.17+.18*shoal,.79,.61),c,smoothstep(0.,30.,d));
        vec3 deep=mix(vec3(.009,.033,.094),vec3(.035,.116,.217),bloom);
        c=mix(c,mix(vec3(.083,.185,.202),deep,smoothstep(0.,92.,d)),winter);
        float fresnel=pow(clamp(1.-eye.y,0.,1.),3.);
        c*=tint*mix(vec3(1.),vec3(.46,.62,.79),daylight*(1.-sunlight));
        c=mix(c,ref,(.16+.48*fresnel+.09*winter)*smoothstep(0.,28.,d));
        c+=tint*vec3(.009,.044,.055)*(chop+.64*band(.19,chop));
        // Broken lines of reflected sunlight and little wavelets at the bank.
        float sun=pow(max(0.,dot(eye,sunDir*vec3(-1.,1.,-1.))),14.);
        float sparkle=band(.42-.21*sun,chop);
        c+=tint*sunlight*(daylight+twilight)*vec3(1.,.93,.67)*sparkle*(.63+sun)*(1.-.4*winter);
        float path=pow(max(0.,dot(eye,moonDir*vec3(-1.,1.,-1.))),90.);
        c+=vec3(.52,.69,1.)*moonlight*path*(.05+.9*band(.17,chop));
        if(rainArea.z>0.){
          float rain=weatherColumn(shower,farShower,rainArea,farRainArea,vec2(p.x,-p.y)).b;
          float speck=wash(p*1.3+time*vec2(6.,4.));
          c=mix(c,c*.52+tint*(vec3(.035,.062,.086)+.28*band(.73,speck)),rain);
        }
        float lap=offshore+1.3*swell+.48*sin(time*1.6+p.x*.13+p.y*.17);
        float lace=1.-smoothstep(.3,1.7+fwidth(lap),abs(lap-1.25));
        lace+=.64*(1.-smoothstep(.0,1.3+fwidth(lap),abs(lap-5.)))*band(.09,chop);
        c=mix(c,tint*vec3(.88,1.,.9),lace*(.25+.65*wash(p*.072)));
        gl_FragColor=vec4(haze(c,wp,dist),1.);
        #include <colorspace_fragment>
      }`
  })
}
