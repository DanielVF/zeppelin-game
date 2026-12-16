import * as T from 'three'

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
const paint=`
  uniform sampler2D grain;
  float wash(vec2 p){return texture2D(grain,p/256.).r;}
  float band(float edge,float x){
    float w=.025+fwidth(x)*.55;
    return smoothstep(edge-w,edge+w,x);
  }
  vec3 haze(vec3 c,float dist){
    vec3 air=mix(vec3(.33,.46,.78),vec3(.65,.8,.91),smoothstep(1800.,8700.,dist));
    return mix(c,air,1.-exp(-dist*(.000041+dist*.000000024)));
  }
`

export function hillsideMaterial(){
  return new T.ShaderMaterial({
    uniforms:{grain:{value:grain}},side:T.DoubleSide,
    vertexShader:`
      #include <clipping_planes_pars_vertex>
      attribute float bank,street;
      attribute vec2 gradient;
      varying vec3 p,N;
      varying vec2 zone;
      void main(){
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
        float sun=dot(n,normalize(vec3(1.,.86,.3)))+.14*(grove-.5);
        float light=.58*smoothstep(-.22,.98,sun)+.24*band(.32,sun)+.18*band(.7,sun);

        // Citrus meadows, olive groves and cool cypress woods.
        vec3 grass=mix(vec3(.30,.49,.085),vec3(.82,.73,.19),band(.64,1.-field));
        vec3 woods=mix(vec3(.115,.32,.071),vec3(.012,.145,.092),band(.55,patchwork));
        vec3 c=mix(grass,woods,band(.43,patchwork+.14*(1.-n.y)));
        float high=p.y+220.*(field-.5)+100.*(grove-.5);
        float cliff=band(.36,1.-n.y+.15*(brush-.5)+.18*(grove-.5));
        vec3 stone=mix(vec3(.32,.30,.29),vec3(.74,.60,.43),band(.49,grove*.65+brush*.35));
        c=mix(c,stone,max(cliff,smoothstep(1320.,1580.,high)));
        c=mix(c,vec3(1.,.96,.81),band(1.86,high*.001+.44*(n.y-.8)));
        c=mix(c,vec3(.74,.49,.275),smoothstep(.2,.77,zone.y));
        // Measure along the slope so a steep headland gets a narrow ledge.
        float rim=zone.x/max(.22,n.y)+11.*(brush-.5)+5.*(fleck-.5);
        float ledge=wash(vec2((p.x+p.z)*.045,p.y*.19)+.42*brush);
        stone=mix(stone,vec3(.29,.24,.22),.6*band(.64,ledge));
        c=mix(stone*vec3(1.22,1.09,.91),c,smoothstep(1.,7.+17.*grove,rim));
        c*=.80+.24*brush+.16*fleck;
        vec3 shade=c*vec3(.24,.46,.62)+vec3(.013,.038,.072);
        c=mix(shade,c*vec3(1.15,1.04,.91),light);
        gl_FragColor=vec4(haze(c,dist),1.);
        #include <colorspace_fragment>
      }`
  })
}

export function lakeMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms:{...uniforms,grain:{value:grain}},
    vertexShader:`
      attribute float shore;
      varying float offshore;
      varying vec3 wp;
      uniform sampler2D breeze;
      uniform vec2 center;
      varying vec2 wind;
      void main(){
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
      uniform sampler2D reflection;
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
        float fresnel=pow(clamp(1.-eye.y,0.,1.),3.);
        c=mix(c,ref,(.16+.48*fresnel)*smoothstep(0.,28.,d));
        c+=vec3(.009,.044,.055)*(chop+.64*band(.19,chop));
        // Broken lines of reflected sunlight and little wavelets at the bank.
        float sun=pow(max(0.,dot(eye,normalize(vec3(-1.,.55,-.3)))),14.);
        float sparkle=band(.42-.21*sun,chop);
        c+=vec3(1.,.93,.67)*sparkle*(.63+sun);
        float lap=offshore+1.3*swell+.48*sin(time*1.6+p.x*.13+p.y*.17);
        float lace=1.-smoothstep(.3,1.7+fwidth(lap),abs(lap-1.25));
        lace+=.64*(1.-smoothstep(.0,1.3+fwidth(lap),abs(lap-5.)))*band(.09,chop);
        c=mix(c,vec3(.88,1.,.9),lace*(.25+.65*wash(p*.072)));
        gl_FragColor=vec4(haze(c,dist),1.);
        #include <colorspace_fragment>
      }`
  })
}
