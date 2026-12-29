import * as T from 'three'
import {atmosphere} from './optics.js'
import {around,skinUniforms} from './shipSkin.js'

// Past a certain speed the eye loses the blades and sees a ring. Smear each
// blade along its path, a little at first and then all the way round. That
// also hides the jumps a fast blade makes from one frame to the next.
const {PI,sin,cos,atan,max,min}=Math
const start=.3,full=.5,least=.05
// Half the angle each blade is smeared over, from a shaft speed as a fraction
// of rated RPM. Zero means solid blades. Two of them close the ring at PI/2.
export function blurArc(speed){
  const f=(Math.abs(speed)-start)/(full-start)
  return f<0?0:least+(PI/2-least)*min(1,f)**2*(3-2*min(1,f))
}

// Steeper towards the hub, for the same advance on every turn.
export const bladePitch=r=>min(1.1,atan(3.3/(2*PI*max(.35,r))))

// The space the blades sweep: a thin lens around each hub, front and back.
// `blade` lists radius, chord, thickness and colour from root to tip.
export function sweptGeometry(blade,hubs){
  const position=[],rim=[],paint=[],index=[],segments=64
  const radii=blade.slice(1).flatMap((b,i)=>[0,1/3,2/3].map(f=>blade[i].map((v,k)=>k<3?v+(b[k]-v)*f:v)))
  radii.push(blade.at(-1))
  hubs.forEach(([x,y,z],engine)=>{
    for(const side of [-1,1])for(const [i,[r,chord,thick,color]] of radii.entries()){
      const pitch=bladePitch(r),deep=.5*(chord*sin(pitch)+thick*cos(pitch))
      const tint=new T.Color(color)
      for(let j=0;j<=segments;j++){
        const a=j/segments*2*PI,at=position.length/3
        position.push(x+r*sin(a),y+r*cos(a),z+side*deep)
        // Place on the disc, half the width of a blade there, and the engine.
        rim.push(r*sin(a),r*cos(a),.5*chord*cos(pitch),engine)
        paint.push(tint.r,tint.g,tint.b,pitch)
        if(i&&j)index.push(at-1,at,at-segments-1,at-1,at-segments-1,at-segments-2)
      }
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('rim',new T.Float32BufferAttribute(rim,4))
  geometry.setAttribute('paint',new T.Float32BufferAttribute(paint,4))
  geometry.setIndex(index)
  return geometry
}

// Drawn with the scene, or after the clouds with their `cloudShader`.
function blurMaterial(uniforms,cloudShader='',motion){
  return new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,depthTest:!cloudShader,
    uniforms:{...uniforms,...skinUniforms,...motion},
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      ${atmosphere}
      ${around}
      uniform vec4 turn,arc;
      attribute vec4 rim,paint;
      varying vec3 tone;
      varying vec4 blade;
      varying vec2 smear;
      void main(){
        int engine=int(rim.w+.5);
        blade=vec4(rim.xyz,0.);
        smear=vec2(turn[engine],arc[engine]);
        vec3 p=(modelMatrix*vec4(position,1.)).xyz;
        vec3 view=cameraPosition-p;
        float dist=length(view);
        view/=dist;
        // A blade passes on average as a disc that faces the viewer, tilted
        // a little to every side by its pitch.
        vec3 axis=normalize(mat3(modelMatrix)*vec3(0.,0.,1.));
        float facing=dot(axis,view);
        axis*=facing<0.?-1.:1.;
        // More of the blades lie along a line of sight close to the disc.
        blade.w=.5/max(.35,abs(facing));
        vec3 flip=vec3(1.,upright.x,1.),n=axis*flip,sun=sunDir*flip;
        float along=dot(axis,sun);
        float lit=max(0.,along)*cos(paint.w)+.32*sin(paint.w)*sqrt(max(0.,1.-along*along));
        float metal=smoothstep(.35,.45,paint.b);
        vec3 light=around(n,2.)*1.3+directColor()*(.62*daylight*skinSun*lit*shipSunAt(p)*sunThrough(p));
        vec3 shine=around(reflect(-view,axis)*flip,1.);
        tone=haze(paint.rgb*mix(light,shine*1.2,.7*metal)+.05*shine*(1.-metal),p,dist);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        if(smear.y<=0.)gl_Position=vec4(2.,2.,2.,1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader:`
      #include <common>
      #include <logdepthbuf_pars_fragment>
      ${cloudShader?atmosphere:''}
      ${cloudShader}
      varying vec3 tone;
      varying vec4 blade;
      varying vec2 smear;
      void main(){
        #include <logdepthbuf_fragment>
        float r=length(blade.xy);
        // The angle from the nearer blade, and how far it reaches both ways.
        float off=atan(blade.x,blade.y)+smear.x;
        off-=PI*floor(off/PI+.5);
        float wide=blade.z/max(r,.01),h=smear.y,share=0.;
        for(int k=-1;k<=1;k++){
          float a=off+PI*float(k);
          share+=max(0.,min(a+h,wide)-max(a-h,-wide));
        }
        share=min(.99,share/(2.*h));
        // A true exposure leaves almost nothing of thin blades. The eye holds
        // on to them for longer, and most of all to the bright sheathed tips.
        float grown=smoothstep(${least},${(PI/2).toFixed(5)},h);
        float depth=-log(1.-share)*mix(1.,mix(3.2,14.,smoothstep(2.7,3.7,r)),grown);
        float opacity=1.-exp(-depth*blade.w);
        if(opacity<.002)discard;
        vec3 color=tone;
        ${cloudShader?'color=throughCloud(color);':''}
        gl_FragColor=vec4(color,opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

// One mesh blurs every propeller. Returns it with a function that takes the
// angle and speed of each and tells which of them still show solid blades.
export function propBlur(blade,hubs,light){
  const motion={turn:{value:new T.Vector4()},arc:{value:new T.Vector4()}}
  const mesh=new T.Mesh(sweptGeometry(blade,hubs),blurMaterial(light,'',motion))
  mesh.name='Propeller blur'
  mesh.userData.hubs=hubs
  mesh.visible=false
  // See clouds.js. Clouds behind the ship would otherwise cover the rings.
  mesh.userData.amidCloud=(uniforms,cloudShader)=>blurMaterial(uniforms,cloudShader,motion)
  function follow(angles,speeds){
    const arcs=speeds.map(blurArc)
    motion.turn.value.fromArray(angles)
    motion.arc.value.fromArray(arcs)
    mesh.visible=arcs.some(a=>a>0)
    return arcs.map(a=>a===0)
  }
  return {mesh,follow}
}
