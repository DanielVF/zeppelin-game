import * as T from 'three'
import {terrainHeight} from './terrain.js'
import {windGrid,asyncWindGrid,span} from './windGrid.js'
import {windAir} from './weather.js'

// Sample the actual terrain-following wind at crown height. Keep land and
// water samples separate so a hillside can move above a sheltered bay.
export function vegetationWind(background=false){
  const crown=(e,n)=>{
    const ground=terrainHeight(e,n)
    return ground>1650?NaN:ground+14
  }
  const field=background?asyncWindGrid('vegNear',32,1,crown):windGrid(32,1,crown)
  const distant=background?asyncWindGrid('vegFar',24,3,crown,span*3):windGrid(24,3,crown,span*3)
  const clock={value:0}
  let previous
  return {
    uniforms:{leafWind:{value:field.texture},leafCenter:{value:field.center},leafMix:field.mix,leafTime:clock,
      farLeafWind:{value:distant.texture},farLeafCenter:{value:distant.center},farLeafMix:distant.mix},
    get version(){return field.version+distant.version},
    update(camera,state,air,weatherKey){
      const {time,mission}=state
      const origin=state.worldStart??(state.worldTime??air.second*1000)-time*1000
      const reset=!previous||previous.mission!==mission||weatherKey!==previous.weatherKey||
        Math.abs(origin-previous.origin)>1500
      clock.value=time
      const history=t=>[{
        t,weight:1,air:time===t?air:windAir({...state,time:t,worldTime:origin+t*1000,worldStart:origin})
      }]
      field.update(camera,time,reset,history,mission,state,origin)
      distant.update(camera,time,reset,history,mission,state,origin)
      previous={mission,origin,weatherKey}
    }
  }
}

// Two travelling scales of leaf movement. Crossfade short periods of
// downwind travel to avoid a phase jump as the local breeze turns.
export const foliageGLSL=`
  uniform sampler2D leafWind,farLeafWind;
  uniform vec2 farLeafCenter;
  uniform float farLeafMix;
  uniform vec2 leafCenter;
  uniform float leafMix,leafTime;
  float leafBand(vec2 p){
    return sin(.067*p.x+.031*p.y+1.4*sin(.022*p.y))*.6+
           sin(.11*p.y-.052*p.x+.9*sin(.047*p.x))*.4;
  }
  vec3 foliageFlow(vec2 p){
    vec2 uv=(p-leafCenter)/${span}.;
    float fade=1.-smoothstep(.39,.50,max(abs(uv.x),abs(uv.y)));
    vec4 samples=(texture2D(leafWind,uv+.5)*255.-128.)/7.;
    vec2 air=mix(samples.zw,samples.xy,smoothstep(0.,1.,leafMix));
    if(fade<1.){
      vec4 distant=(texture2D(farLeafWind,(p-farLeafCenter)/${span*3}.+.5)*255.-128.)/7.;
      air=mix(mix(distant.zw,distant.xy,smoothstep(0.,1.,farLeafMix)),air,fade);
    }
    float phase=fract(leafTime/24.);
    float band=mix(leafBand(p-air*(phase-.5)*24.),
                   leafBand(p-air*(fract(phase+.5)-.5)*24.),
                   smoothstep(0.,1.,abs(2.*phase-1.)));
    float speed=length(air);
    float load=speed/(speed+3.);
    return vec3(air/(speed+3.)*(1.+.56*band),band*load);
  }
  vec2 bendAt(vec2 p,vec3 flow,float rate){
    float phase=dot(p,vec2(.73,.39));
    float t=rate*leafTime;
    // Neighbouring crowns take the same gust but spring back independently.
    float sway=sin(t+phase)+.36*sin(1.7*t+phase*.31);
    float flutter=sin(3.7*t+phase*.93)*length(flow.xy);
    return flow.xy*(.76+.46*sway)+vec2(-flow.y,flow.x)*(.24*sin(1.32*t+phase)+.06*flutter);
  }
`

// A shared fan of tapered leaves. The root is below water and the tips
// have different heights so a patch has an irregular skyline.
export function reedGeometry(){
  const points=[]
  for(let i=0;i<13;i++){
    const angle=i*2.4,x=Math.cos(angle),z=Math.sin(angle)
    const radius=.08+.19*(i%4),h=.62+.35*Math.cos(i*4.7)
    points.push(x*radius-z*.055,0,z*radius+x*.055,
                x*radius+z*.055,0,z*radius-x*.055,
                x*(radius+.28),h,z*(radius+.28))
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.computeVertexNormals()
  return g
}
