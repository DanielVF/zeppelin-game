import * as T from 'three'

const mix=T.MathUtils.lerp

// Dissolve one set of weather maps into the next. Every cell follows its own
// pace, in patches drawn out along the wind. A bank grows first where cloud
// already lies upwind and thins first from its tail, so it reaches out in
// streamers. All paces start and finish together and none ever stops.
const dissolve=`
  varying vec2 coord;
  uniform sampler2D before,after;
  uniform vec3 beforeArea,afterArea;
  uniform vec2 beforeSlab,afterSlab,slab,present,flow;
  uniform float progress,seed;
  uniform bool plain;
  float hash(vec2 p){
    vec3 q=fract(vec3(p.xyx)*.1031);
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float noise(vec2 p){
    vec2 a=floor(p),f=smoothstep(0.,1.,p-a);
    a=mod(a,1024.);
    return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),
               mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
  }
  void main(){
    vec4 b=texture2D(after,coord);
    vec2 point=afterArea.xy+(coord-.5)*afterArea.z;
    vec2 uv=(point-beforeArea.xy)/beforeArea.z+.5;
    // Land just entering the grid has no past to blend with.
    bool known=all(lessThan(abs(uv-.5),vec2(.5)));
    vec4 a=known?texture2D(before,uv):b;
    if(plain){gl_FragColor=mix(a,b,progress);return;}
    float cell=afterArea.z/float(textureSize(after,0).x);
    float cellBefore=beforeArea.z/float(textureSize(before,0).x);
    vec2 slabA=known?beforeSlab:afterSlab;
    a.b*=present.x;
    b.b*=present.y;

    vec2 along=length(flow)>.1?normalize(flow):vec2(.8,.6);
    vec2 streak=vec2(dot(point,along)/max(900.,7.*cell),dot(point,vec2(-along.y,along.x))/max(210.,1.7*cell));
    float pace=.6*(2.*noise(streak+seed*vec2(17.3,5.9))-1.);
    float upwind=known?texture2D(before,uv-along*max(70.,1.5*cell)/beforeArea.z).b*present.x:a.b;
    pace+=.4*clamp(9.*(upwind-a.b)*sign(b.b-a.b),-1.,1.);
    float f=progress+pace*progress*(1.-progress);

    vec2 low=mix(vec2(slabA.x),vec2(slabA.y),a.rg);
    vec2 high=mix(vec2(afterSlab.x),vec2(afterSlab.y),b.rg);
    vec2 bounds=clamp((mix(low,high,f)-slab.x)/(slab.y-slab.x),0.,1.);
    // A ray may only jump over air that is clear in both maps.
    float gap=(1.-b.a)*255.;
    if(known){
      float ratio=cellBefore/cell;
      gap=min(gap,max(0.,(1.-a.a)*255.-(abs(ratio-1.)>.001?1.:0.))*ratio);
    }
    vec3 cloud=vec3(bounds,mix(a.b,b.b,f));
    // Most cells change by a step or two of the 8-bit map. Round each at a
    // point of its own, or they would all step together halfway.
    vec2 home=mod(floor(point/cell),1024.);
    vec3 grain=vec3(hash(home),hash(home+41.),hash(home+83.))-.5;
    cloud=mix(cloud,cloud+grain*.98/255.,step(vec3(.5/255.),cloud));
    gl_FragColor=vec4(cloud,1.-floor(gap+.01)/255.);
  }`

export const layerId=l=>l.generated?l.kind:l.seed

// Average wind over the grid, for layers that carry no drift of their own.
function meanFlow(currents){
  const {data}=currents.texture.image,sum=[0,0]
  for(let p=0;p<data.length;p+=4)for(const c of [0,1])sum[c]+=(data[p+c]/255-.5)*40
  return sum.map(v=>v/(data.length/4))
}

export function createWeatherBlend(){
  const u={
    before:{value:null},after:{value:null},
    beforeArea:{value:new T.Vector3()},afterArea:{value:new T.Vector3()},
    beforeSlab:{value:new T.Vector2()},afterSlab:{value:new T.Vector2()},slab:{value:new T.Vector2()},
    present:{value:new T.Vector2()},flow:{value:new T.Vector2()},
    progress:{value:0},seed:{value:0},plain:{value:false}
  }
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,fragmentShader:dissolve,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}`
  }))
  quad.frustumCulled=false
  const flat=new T.OrthographicCamera(),targets=new Map()
  function draw(renderer,name,from,to){
    const size=to.texture.image.width
    let target=targets.get(name)
    if(!target){
      // The clouds read their maps dozens of times per ray, so keep those
      // small. Rounding is spread out above. Wind
      // shifts the grain by many cells and is read once, so it stays smooth.
      const fine=u.plain.value&&renderer.extensions.has('EXT_color_buffer_float')
      const type=fine?T.HalfFloatType:T.UnsignedByteType
      targets.set(name,target=new T.WebGLRenderTarget(size,size,{type,depthBuffer:false}))
    }
    target.setSize(size,size)
    u.before.value=from.texture
    u.after.value=to.texture
    u.beforeArea.value.set(from.east,from.north,from.span)
    u.afterArea.value.set(to.east,to.north,to.span)
    renderer.setRenderTarget(target)
    renderer.render(quad,flat)
    return {east:to.east,north:to.north,span:to.span,texture:target.texture}
  }
  // Pair up the layers. One that appears or clears away keeps its shape and
  // fades, so both sets may hold layers the other lacks.
  function pair(from,to){
    const old=new Map(from.map(l=>[layerId(l),l])),ids=new Set(to.map(layerId))
    const gone=from.filter(l=>!ids.has(layerId(l)))
    const pairs=[...to.map(b=>({a:old.get(layerId(b))??b,b,present:[+old.has(layerId(b)),1]})),
      ...gone.map(a=>({a,b:a,present:[1,0]}))]
    // Authored layers use the first three map slots.
    return pairs.sort((p,q)=>!!p.b.generated-!!q.b.generated)
  }
  let pairs,live,source,drawn
  return (renderer,from,to,progress,seed)=>{
    if(source?.from!==from||source.to!==to){
      source={from,to}
      pairs=pair(from,to)
      live=pairs.map(({b})=>({...b,currents:undefined}))
      drawn=undefined
    }
    if(drawn===progress)return live
    drawn=progress
    const target=renderer.getRenderTarget()
    const winds=[from,to].map(set=>set.find(l=>l.currents)?.currents)
    const currents=winds[1]??winds[0]
    source.flow??=currents?meanFlow(currents):[0,0]
    u.progress.value=progress
    u.seed.value=seed%64
    pairs.forEach(({a,b,present},i)=>{
      const l=live[i],id=layerId(b)
      for(const k of ['low','high','visibility','detail','windEast','windNorth'])l[k]=mix(a[k],b[k],progress)
      // The outer fade of a generated layer glides instead of following the
      // grid in jumps of over a kilometre.
      l.focus=[mix(a.east,b.east,progress),mix(a.north,b.north,progress)]
      u.plain.value=false
      u.present.value.set(...present)
      u.beforeSlab.value.set(a.low,a.high)
      u.afterSlab.value.set(b.low,b.high)
      u.slab.value.set(l.low,l.high)
      if(b.generated)u.flow.value.set(...source.flow)
      else u.flow.value.set(b.windEast,b.windNorth)
      Object.assign(l,draw(renderer,id,a,b))
      if(b.far)l.far=draw(renderer,id+'/far',a.far,b.far)
    })
    if(currents){
      u.plain.value=true
      live.find(l=>l.generated).currents=draw(renderer,'currents',winds[0]??currents,currents)
    }
    renderer.setRenderTarget(target)
    // Slower consumers, such as the shadows on the ground, follow in stages.
    live.stage=Math.round(progress*3)
    return live
  }
}
