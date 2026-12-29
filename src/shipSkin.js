import * as T from 'three'
import {atmosphere} from './optics.js'
import {hullRadius,motorCars} from './cab.js'
import {across,rows,surroundings} from './cabinOutlook.js'
import {waterLevel} from './terrain.js'

// The outside of the airship. Her cotton skin is doped clear, as in the first
// years of the war, and keeps the matte buff of unbleached cloth. The sandbox
// also offers the later dope with aluminium powder, which is half a mirror:
// bright along the back, dark along the belly, and tinted by whatever lies on
// that side. Photographs of LZ 18, LZ 126 and
// LZ 127 show flat panels between the girders, each in one even tone from
// nose to tail, with the rings and the taped seams showing through.
export const facets=24
const bay=5
export const panelWidth=z=>2*hullRadius(z)*Math.sin(Math.PI/facets)

const {PI,sin,cos,exp,max,min}=Math

// Blur the panorama of the surroundings once for tight, satin and matte
// surfaces. Working on the sphere keeps the belly even at the pole.
const wide=32,high=16
const shapes=[40,11,0]
const lobe=shapes.map(k=>{
  // Weight by row, source row and difference in bearing.
  const weights=new Float32Array(high*high*wide)
  const row=j=>((j+.5)/high-.5)*PI
  for(let j=0;j<high;j++){
    let sum=0
    for(let q=0;q<high;q++)for(let d=0;d<wide;d++){
      const facing=sin(row(j))*sin(row(q))+cos(row(j))*cos(row(q))*cos(d/wide*2*PI)
      const w=cos(row(q))*(k?exp(k*(facing-1)):max(0,facing))
      weights[(j*high+q)*wide+d]=w
      sum+=w
    }
    for(let i=j*high*wide;i<(j+1)*high*wide;i++)weights[i]/=sum
  }
  return weights
})
export function blurSurroundings(data,out,layers=[0,1,2]){
  const small=new Float32Array(wide*high*3),step=across/wide
  for(let j=0;j<rows;j++)for(let i=0;i<across;i++)for(let c=0;c<3;c++)
    small[(Math.floor(j/step)*wide+Math.floor(i/step))*3+c]+=min(4,data[(j*across+i)*3+c])/step**2
  for(const layer of layers){
    const weights=lobe[layer]
    for(let j=0;j<high;j++)for(let i=0;i<wide;i++){
      let r=0,g=0,b=0
      for(let q=0;q<high;q++)for(let d=0;d<wide;d++){
        const w=weights[(j*high+q)*wide+d]
        if(w<1e-5)continue
        const at=(q*wide+(i+d)%wide)*3
        r+=small[at]*w;g+=small[at+1]*w;b+=small[at+2]*w
      }
      const at=((layer*high+j)*wide+i)*3
      out[at]=r;out[at+1]=g;out[at+2]=b
    }
  }
  return out
}

const texels=new Uint16Array(wide*high*shapes.length*4).fill(T.DataUtils.toHalfFloat(1))
const lobes=new T.DataArrayTexture(texels,wide,high,shapes.length)
Object.assign(lobes,{format:T.RGBAFormat,type:T.HalfFloatType,wrapS:T.RepeatWrapping,minFilter:T.LinearFilter,magFilter:T.LinearFilter,needsUpdate:true})
export const skinUniforms={lobes:{value:lobes},skinSun:{value:1},markings:{value:null},glitter:{value:0},silvered:{value:0}}

// Sunlight that comes up off the water, as a share of the direct beam. Look
// where a level lake would mirror the sun to the ship.
function offTheLake({east,north,alt},{x,y,z}){
  if(y<.03)return 0
  const level=waterLevel(east,north)??0,run=min(6000,max(0,alt-level)/y)
  return waterLevel(east+x*run,north-z*run)===null?0:.025+.975*(1-min(1,y))**5
}

// Follow the surroundings, easing from one view of them to the next. Returns
// true while the light is still settling.
export function skinLight(){
  const goal=new Float32Array(wide*high*shapes.length*3),shown=new Float32Array(goal.length)
  let version,settled=true,last=0,place,todo=[]
  return (state,light,air)=>{
    surroundings.update(state,light,air)
    const now=performance.now(),dt=(now-last)/1000
    last=now
    if(version!==surroundings.version){
      version=surroundings.version
      settled=false
      todo=[0,1,2]
    }
    const lake=offTheLake(state,light.sunDir.value)*surroundings.beam
    if(Math.abs(lake-skinUniforms.glitter.value)>.002)settled=false
    if(settled)return false
    const at=[state.east,state.north,state.alt,(state.worldTime??0)/60000]
    const jump=!place||dt>1||Math.hypot(...at.map((v,i)=>v-place[i]))>400
    place=at
    // One blur per frame in flight, all of them at once after a jump.
    blurSurroundings(surroundings.data,goal,todo.splice(0,jump?3:1))
    const ease=jump?1:1-exp(-dt/.8)
    let gap=Math.abs(surroundings.beam-skinUniforms.skinSun.value)
    skinUniforms.skinSun.value+=(surroundings.beam-skinUniforms.skinSun.value)*ease
    for(let i=0,k=0;i<goal.length;i++){
      const d=goal[i]-shown[i]
      gap=max(gap,Math.abs(d))
      shown[i]+=d*ease
      texels[k++]=T.DataUtils.toHalfFloat(shown[i])
      if(i%3===2)k++
    }
    skinUniforms.glitter.value+=(lake-skinUniforms.glitter.value)*ease
    gap=max(gap,Math.abs(lake-skinUniforms.glitter.value))
    lobes.needsUpdate=true
    settled=!todo.length&&(jump||gap<.002)
    return !settled
  }
}

const hex=c=>`vec3(${new T.Color(c).toArray().map(v=>v.toFixed(4))})`
const red='#ab2c20',silver='#c9ccca'
export const linen='#c9bc9c'
export const charcoal='#2a3135'

// Lettering, drawn from strokes so that it needs no font.
function markings(){
  const canvas=document.createElement('canvas')
  canvas.width=512;canvas.height=128
  const c=canvas.getContext('2d')
  c.fillStyle='#000';c.fillRect(0,0,512,128)
  c.strokeStyle='#fff';c.lineWidth=20;c.lineJoin='miter';c.miterLimit=3
  const path=(...points)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke()}
  path([96,20],[168,20],[100,108],[174,108])
  path([200,66],[244,66])
  c.beginPath();c.roundRect(282,20,58,88,22);c.stroke()
  path([374,36],[404,16],[404,118])
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=8
  return map
}

export const around=`
  uniform highp sampler2DArray lobes;
  uniform float skinSun,glitter;
  // The surroundings seen along d, from a tight highlight to the whole sky.
  vec3 around(vec3 d,float layer){
    vec2 at=vec2(atan(d.x,-d.z)/6.2831853+.5,asin(clamp(d.y,-1.,1.))/3.1415927+.5);
    vec3 c=texture(lobes,vec3(at,layer)).rgb;
    // The zenith here is a deeper blue than a real one, and no brighter than
    // sunlit woods, where daylight makes it about twice as bright. Go no
    // further than that. Period plates saw blue and hardly any red, so they
    // show the sky and the back of a ship too light, and woods and belly too
    // dark. In colour the belly keeps the green and blue of what lies below.
    float up=smoothstep(-.45,.6,d.y),grey=dot(c,vec3(.2126,.7152,.0722));
    // Whiten the light on paint a little more, or red turns brown over water.
    return mix(c,vec3(grey),mix(layer>1.5?.42:.06,.34,up))*mix(.92,1.12,up)+vec3(.056,.060,.066)*daylight*mix(.3,1.,up);
  }
`
const common=around+`
  varying vec3 shipPoint;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float mottle(vec2 p){
    vec2 i=floor(p),f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y)-.5;
  }
  // How far the hull fills the view along d from o, both in ship coordinates.
  float underHull(vec3 o,vec3 d,float soft){
    const vec3 shrink=vec3(1./11.,1./11.,1./77.);
    vec3 a=o*shrink,b=d*shrink;
    float k=-dot(a,b)/dot(b,b);
    return k<=0.?0.:1.-smoothstep(1.-soft,1.+soft,length(a+b*k));
  }
`
// Light a standard material by the surroundings instead of the lamps' even sky.
const lights=T.ShaderChunk.lights_fragment_begin
const lamp='getDirectionalLightInfo( directionalLight, directLight );'
if(!lights.includes(lamp))throw Error('Three.js changed its light chunk')
const lit=lights.replace(lamp,`$&
    #if UNROLLED_LOOP_INDEX == 0
      directLight.color*=skinSun*shipSunAt(shipPoint);
    #endif`)+`
  // The lake pass draws the ship upside down.
  vec3 flip=vec3(1.,upright.x,1.);
  vec3 wn=inverseTransformDirection(geometryNormal,viewMatrix)*flip;
  vec3 wr=inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix)*flip;
  vec3 inShip=(shipFrame*vec4(shipPoint.x,shipPoint.y*upright.x+upright.y,shipPoint.z,1.)).xyz;
  vec3 skyward=around(wn,2.);
  float tight=clamp((material.roughness-.2)/.3,0.,1.);
  vec3 seen=mix(around(wr,0.),around(wr,1.),tight);
  float open=1.;
  #ifdef FITTINGS
    // Cars and struts hang below the hull, which hides much of the sky and
    // reflects the ground back at them.
    vec3 belly=around(vec3(0.,-1.,0.),2.)*.42;
    mat3 turn=mat3(shipFrame);
    seen=mix(seen,belly,underHull(inShip,turn*wr,.2));
    skyward=mix(skyward,belly,.72*underHull(inShip,turn*normalize(wn+vec3(0.,.5,0.)),.7));
  #else
    open=shelter(inShip);
  #endif
  // The sun glances off the lake and warms one side of the belly.
  #if NUM_DIR_LIGHTS > 0
    vec3 mirrored=vec3(sunDir.x,-sunDir.y,sunDir.z);
    vec3 warm=directionalLights[0].color*glitter*.3183;
    skyward+=warm*max(0.,dot(wn,mirrored));
    seen+=warm*3.6*exp(9.*(dot(wr,mirrored)-1.));
  #endif
  irradiance=vec3(0.);
  iblIrradiance=skyward*(3.1415927*1.30*open);
  radiance+=seen*(1.18*open);
`
function weathered(material,{vertexHead='',vertexNormal='',head='',surface='',relief=''}){
  return shader=>{
    Object.assign(shader.uniforms,material.userData.light,skinUniforms)
    shader.vertexShader='varying vec3 shipPoint;\n'+vertexHead+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      shipPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      ${vertexNormal}
    `)
    shader.fragmentShader=atmosphere+common+head+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\n'+surface)
      .replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        roughnessFactor=finish.x;
        metalnessFactor=finish.y;`)
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+relief)
      .replace('#include <lights_fragment_begin>',lit)
      .replace('#include <opaque_fragment>',`
        outgoingLight=haze(outgoingLight,shipPoint,distance(cameraPosition,shipPoint));
        #include <opaque_fragment>`)
  }
}

// Doped fabric. The skin attribute holds the station along the ship in
// metres, the place across the panels, their width, and the kind of surface:
// 0 for the hull, 1 for the fins and 2 for the keel.
export function dopedSkin(light){
  skinUniforms.markings.value??=markings()
  const material=new T.MeshStandardMaterial({fog:false})
  material.userData.light=light
  material.onBeforeCompile=weathered(material,{
    vertexHead:`
      attribute vec4 skin;
      varying vec4 station;
      varying vec3 fore,girth;
    `,
    vertexNormal:`
      station=skin;
      fore=normalMatrix*vec3(0.,0.,1.);
      girth=normalMatrix*cross(vec3(0.,0.,1.),normal);
    `,
    head:`
      uniform sampler2D markings;
      uniform float silvered;
      varying vec4 station;
      varying vec3 fore,girth;
      vec2 finish,tilt;
      // Coverage of a painted band or a seam, however small it is on screen.
      float stripe(float x,float from,float to,float px){
        return clamp((min(x+.5*px,to)-max(x-.5*px,from))/px,0.,1.);
      }
      float seam(float d,float width,float px){return stripe(d,-.5*width,.5*width,px);}
      // Stitches of thread along a seam, seen from a few metres.
      float stitches(float d,float along,float px){
        float fine=1.-smoothstep(.012,.032,px);
        return fine<=0.?0.:fine*seam(abs(d)-.048,.012,px)*smoothstep(.15,.3,abs(fract(along*11.)-.5));
      }
      float cycle(float x,float period){return x-period*floor(x/period+.5);}
      // The cars and the roots of the fins keep daylight off the skin nearby.
      float shelter(vec3 o){
        float r=length(o.xy);
        float car=max(smoothstep(12.5,8.,abs(o.z+34.)),max(${motorCars.map(z=>`smoothstep(7.,3.,abs(o.z-(${z.toFixed(2)})))`).join(',')}));
        float under=smoothstep(5.2,1.5,abs(o.x))*smoothstep(-6.,-10.5,o.y);
        float fin=smoothstep(41.,47.,o.z)*smoothstep(3.,0.,min(abs(o.x),abs(o.y)));
        return 1.-.30*car*under-.30*fin;
      }
    `,
    surface:`
      float z=station.x,across=station.y,kind=station.w;
      float pz=max(fwidth(z),.0005),pg=max(fwidth(across*station.z),.0005);
      float aftBand=stripe(z,33.7,34.1,pz)+stripe(z,34.8,38.4,pz)+stripe(z,39.1,39.5,pz);
      float tone=1.,scarlet=0.,ink=0.,tape=0.,dirt=0.;
      tilt=vec2(0.);
      // Fine relief fades before it is too small to draw.
      float close=1.-smoothstep(.12,.5,max(pz,pg));
      if(kind<.5){
        float panel=floor(across),c=(fract(across)-.5)*station.z;
        float ring=cycle(z,${bay}.),frame=cycle(z-7.5,15.);
        float cell=floor(z/${bay}.),batch=floor((z-7.5)/15.);
        // Batches of dope never matched, and patched panels stand out.
        tone+=.06*(hash(vec2(batch,3.))-.5)+.022*(hash(vec2(cell,panel))-.5);
        tone-=.07*step(.975,hash(vec2(cell+31.,panel*1.7)));
        // Panels from the belly, 0, to the back, 12, on either side.
        float from=across<12.5?abs(across-.5):24.5-across;
        // The cotton sags a little between rings and girders.
        float slack=.8+.4*hash(vec2(batch,panel+40.));
        tilt=vec2(-ring*.0042,-c*.036)*slack;
        // Tape over the rings, the girders and the lighter stringer between.
        float girder=(.5-abs(fract(across)-.5))*station.z;
        tape=max(seam(ring,.11,pz),.85*seam(frame,.24,pz));
        tape=max(tape,.75*seam(girder,.12,pg));
        tape=max(tape,.35*seam(c,.07,pg));
        // From the cars the cloth shows its making: laced and stitched seams,
        // breadths of cotton, and the two booms of each main ring behind it.
        float near=1.-smoothstep(.035,.16,max(pz,pg));
        if(near>0.){
          float sewn=max(stitches(ring,across*station.z,pz),max(stitches(girder,z,pg),.8*stitches(c,z,pg)));
          float edge=max(seam(abs(ring)-.062,.014,pz),seam(girder-.066,.014,pg));
          edge=max(edge,.55*seam(cycle(z-.6,1.25),.014,pz));
          tone+=near*.07*tape-.36*sewn-near*.26*edge;
          float boom=max(seam(abs(frame)-.34,.10,pz),.7*seam(abs(ring)-.21,.07,pz));
          tone+=near*.085*boom;
          // Folds run out from the corners, where the cotton is pulled tight.
          vec2 corner=vec2(abs(ring),girder);
          float pull=exp(-dot(corner,corner)*1.1);
          float fold=sin(atan(corner.y,corner.x+.02)*17.+hash(vec2(cell,panel))*6.);
          tilt+=near*pull*.034*fold*normalize(vec2(-sign(ring)*corner.y,sign(c)*corner.x)+.001);
          tilt+=near*.022*vec2(mottle(vec2(z*2.1,across*6.+z*.3)),mottle(vec2(z*.8-across*2.,across*9.)));
        }
        // Brushed dope, rain streaks from the back and soot behind the motor cars.
        tone+=.035*close*mottle(vec2(z*.7,across*5.))+.03*mottle(vec2(z*.23,across*1.3));
        dirt+=.09*smoothstep(3.,8.,from)*smoothstep(12.,7.,from)*max(0.,mottle(vec2(z*2.3,across*.31))+.12);
        for(int i=0;i<2;i++){
          float aft=z-(i==0?-15.:25.);
          float spread=1.+max(0.,aft)*.035;
          dirt+=.20*smoothstep(-1.,5.,aft)*exp(-max(0.,aft)/19.)*exp(-pow((from-1.6)/spread,2.))
            *(.75+.9*mottle(vec2(z*.33,across*2.1)));
        }
        dirt+=.05*smoothstep(3.5,0.,from);
        // Red bands, charcoal ends and the belt along the widest girder.
        scarlet=stripe(z,-56.3,-55.9,pz)+stripe(z,-55.2,-52.7,pz)+stripe(z,-52.,-51.6,pz)+aftBand;
        ink=stripe(z,-76.,-71.,pz)+stripe(z,70.6,76.,pz);
        ink=max(ink,stripe((from-6.)*station.z,-.42*station.z,-.15*station.z,pg));
        // Lettering on the panel below the belt, forward on both sides.
        vec2 at=vec2(across>12.5?z+33.:-z-33.,across>12.5?-c:c)/vec2(9.6,2.4)+.5;
        vec2 dx=dFdx(at),dy=dFdy(at);
        if(abs(from-5.)<.5&&all(lessThan(abs(at-.5),vec2(.5))))ink=max(ink,textureGrad(markings,at,dx,dy).r);
      }else if(kind<1.5){
        // Fins: ribs from front to back over three spars, and a hinge.
        float rib=cycle(across,1.6),spar=cycle(z-45.5,5.5),cell=floor(across/1.6+.5);
        float held=smoothstep(62.,61.,z);
        tone+=.05*(hash(vec2(cell,floor((z-45.5)/5.5+.5)))-.5)+.03*mottle(vec2(z*.4,across*.6));
        tilt=vec2(0.,-rib*.045*(.6+.8*hash(vec2(cell,5.))));
        tape=max(.9*seam(rib,.10,pg),held*.7*seam(spar,.14,pz));
        scarlet=stripe(z,59.8,61.2,pz)+stripe(z,62.,65.,pz);
        ink=stripe(z,65.7,68.,pz);
        dirt=.05*smoothstep(7.,4.,across);
      }else{
        // The keel: frames under every ring, one between, and the aft band.
        float ring=cycle(z,${bay}.);
        tone+=.05*(hash(vec2(floor(z/${bay}.),floor(across)+9.))-.5)+.05*mottle(vec2(z*.6,across*3.));
        tilt=vec2(-ring*.014,0.);
        tape=max(seam(ring,.11,pz),.6*seam(cycle(z,2.5),.06,pz));
        dirt=.07;
        scarlet=aftBand;
      }
      scarlet=clamp(scarlet,0.,1.)*(1.-ink);
      tone+=.10*tape;
      float paint=max(scarlet,ink);
      vec3 dope=mix(${hex(linen)},${hex(silver)},silvered)*tone;
      dope=mix(dope,${hex('#5b554c')},clamp(dirt,0.,.5));
      dope=mix(dope,${hex(red)}*(.9+.35*tape+.4*(tone-1.)),scarlet);
      dope=mix(dope,${hex(charcoal)}*(1.+.5*tape),ink);
      diffuseColor.rgb=dope;
      // Only the silver dope has much metal in it, and a gloss.
      finish=mix(vec2(mix(.80,.66,paint)+.3*dirt,0.),
        vec2(mix(.46,.42,paint)+.5*dirt,mix(.74,.06,paint)*(1.-dirt)),silvered);
      // Raised tape and creases.
      tilt+=close*.05*vec2(mottle(vec2(z*1.7+across*3.,across*7.)),mottle(vec2(z*1.1+9.,across*9.-z*.4)));
    `,
    relief:`normal=normalize(normal+normalize(fore)*tilt.x+normalize(girth)*tilt.y);`
  })
  return material
}

// Everything below the hull: sheet metal, tube, timber, glass and the cloth
// of the cars, from an Assembly that was given surfaces. Cloth marked with a
// negative metalness is doped like the hull, and changes along with it.
export function fittings(light){
  const material=new T.MeshStandardMaterial({fog:false,vertexColors:true,side:T.DoubleSide,flatShading:true})
  material.defines={...material.defines,FITTINGS:1}
  material.userData.light=light
  material.onBeforeCompile=weathered(material,{
    vertexHead:'attribute vec2 surface;\nvarying vec2 polish;\nvarying vec3 grainAt;\n',
    vertexNormal:'polish=surface;grainAt=position;',
    head:'uniform float silvered;\nvarying vec2 polish;\nvarying vec3 grainAt;\nvec2 finish;\n',
    surface:`
      finish=polish;
      if(polish.y<0.){
        diffuseColor.rgb*=mix(vec3(1.),${hex(silver)}/${hex(linen)},silvered);
        finish=mix(vec2(.80,0.),vec2(.46,.74),silvered);
      }
      float wear=mottle(grainAt.zy*1.7+grainAt.x)+.6*mottle(grainAt.zy*5.3+grainAt.x*3.1);
      if(polish.x>.2){
        diffuseColor.rgb*=1.+.09*wear;
        finish.x+=.12*wear;
      }
    `
  })
  return material
}
