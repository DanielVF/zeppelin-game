import {inMilan} from './milan.js'
import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {landmarks,noise,waterLevel} from './terrain.js'
import {elevation} from './elevation.js'
import {riverAt} from './rivers.js'
import {nearbyRail} from './railways.js'
import {townAt} from './towns/plans.js'
import {foliageGLSL} from './vegetation.js'
import {atmosphere} from './optics.js'

export const forestDetailLayer=1
const {min,max,floor,abs}=Math
const ramp=(a,b,x)=>min(1,max(0,(x-a)/(b-a)))

// Heights here are metres above Lake Como (198 m ASL). The snowy season
// moves the snowline through the woods without changing their roots.
const thinning=620,openSlope=1120,treeLimit=1430
function mountainCover(e,n,h,stand){
  if(h<=thinning)return 1
  if(h>=treeLimit)return 0
  // Convex ridges lose their woods earlier than sheltered gullies. Blend
  // in the exposure gradually to avoid a contour at the start of thinning.
  const mean=(elevation(e-180,n)+elevation(e+180,n)+
    elevation(e,n-180)+elevation(e,n+180))*.25
  const ridge=max(-100,min(125,3*(h+198-mean)))
  const exposure=ridge+210*(.5-stand)
  const high=ramp(thinning,openSlope,h+exposure*ramp(thinning,850,h))
  return (.045+.955*(1-high)**2)*ramp(treeLimit,openSlope,h)
}

// Grass and gravel keep the water visible between the crowns. The margin
// wanders, so a wood reaches the bank in some places and stands back in others.
function riverside(e,n){
  const d=riverAt(e,n)?.distance??Infinity
  return d<9?0:ramp(0,14,d-9-27*noise(e/83+41,n/83))
}

function clearing(e,n,towns){
  const rail=nearbyRail(e,n,48)
  return inMilan(e,n)||(rail&&(rail.station||rail.distance<16))||townAt(e,n)||
    towns.some(t=>abs(e-t.east)<150&&abs(n-t.north)<150)
}

// The ground shader and the scatterer interpolate the same two values on
// the same triangles. Shared tile edges are sampled in world coordinates.
export function woodland(x,n){
  const towns=landmarks.filter(t=>abs(t.east-x)<1200&&abs(t.north-n)<1200)
  function cover(e,y,h,slope,bank,farm){
    if(h>=treeLimit||slope>=1.35||bank<=20||farm>=.33||clearing(e,y,towns))return [0,0]
    const stand=noise(e/204,y/183)
    const grove=noise(e/68,y/79)
    const amount=.62*stand+.38*grove+.12*ramp(.08,.45,slope)
    const density=ramp(.29,.53,amount)*ramp(1.35,.94,slope)*mountainCover(e,y,h,stand)*
      ramp(20,50,bank)*ramp(.33,.08,farm)*riverside(e,y)
    const pine=ramp(.05,.95,.92*ramp(230,1100,h)+.7*(grove-.35))
    return [density,pine]
  }

  // Rasterise the land triangles onto a jittered 12.5 m grid. Sampling
  // the height raster directly can leave trunks floating above a coarse face.
  function scatter(geometry,farms,plant,distant=false){
    const {position,wood,bank}=geometry.attributes
    const index=geometry.index.array
    const step=12.5,west=x-1000,south=n-1000
    for(let k=0;k<index.length;k+=3){
      const a=index[k],b=index[k+1],c=index[k+2]
      const da=wood.getX(a),db=wood.getX(b),dc=wood.getX(c)
      if(max(da,db,dc)<=0)continue
      const ax=position.getX(a),ay=-position.getZ(a)
      const bx=position.getX(b),by=-position.getZ(b)
      const cx=position.getX(c),cy=-position.getZ(c)
      const dx=bx-ax,dy=by-ay,ex=cx-ax,ey=cy-ay
      const det=dx*ey-dy*ex
      if(!det)continue
      const endX=(max(ax,bx,cx)-west)/step,endY=(max(ay,by,cy)-south)/step
      const startX=floor((min(ax,bx,cx)-west)/step)
      const startY=floor((min(ay,by,cy)-south)/step)
      // Hash the subset retained on distant ridges. Regularly skipping
      // rows creates conspicuous stripes when looking across a valley.
      for(let i=startX;i<endX;i++){
        for(let j=startY;j<endY;j++){
          const u=west+i*step,v=south+j*step
          let seed=Math.imul(2*u,374761393)+Math.imul(2*v,668265263)
          seed=Math.imul(seed^(seed>>>16),0x7feb352d)
          seed=Math.imul(seed^(seed>>>15),0x846ca68b)
          seed^=seed>>>16
          if(((seed&7)===0)!==distant)continue
          const e=u+step*(.07+.86*(seed&65535)/65536)
          const y=v+step*(.07+.86*(seed>>>16)/65536)
          const s=((e-ax)*ey-(y-ay)*ex)/det,t=((y-ay)*dx-(e-ax)*dy)/det
          const r=1-s-t
          if(s<0||t<0||r<0)continue
          const density=da*r+db*s+dc*t
          const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
          const h=position.getY(a)*r+position.getY(b)*s+position.getY(c)*t
          // Retain isolated trees even where cover falls below the density
          // used to define a continuous lowland forest.
          if(random()>=ramp(.12*ramp(openSlope,thinning,h),.83,density))continue
          if(h>=treeLimit||bank.getX(a)*r+bank.getX(b)*s+bank.getX(c)*t<25||
             farms.cover(e,y,h)>.33||clearing(e,y,towns)||waterLevel(e,y)!==null||riverside(e,y)<.5)continue
          const conifer=random()<.18+.82*(wood.getY(a)*r+wood.getY(b)*s+wood.getY(c)*t)
          const height=(14+random()*11+4*density)*(conifer?1.22:1)*(1-.48*ramp(thinning,treeLimit,h))
          plant(e,y,h,height,conifer)
        }
      }
    }
  }
  return {cover,scatter}
}

// Both representations use the same root, dimensions, tint, gust and
// per-tree handoff distance. The signed fourth component encodes species.
const nearEnd=530,farEnd=4100,groupSize=128
function forestMaterial(light,grain,mode){
  return new T.ShaderMaterial({
    uniforms:{...light,grain:{value:grain},roots:{value:null}},
    defines:{[mode]:1},
    side:T.DoubleSide,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      ${foliageGLSL}
      #include <clipping_planes_pars_vertex>
      uniform float forestZoom,winter;
      uniform sampler2D grain;
      varying float tone;
      #ifdef SOLID
        attribute vec4 tree;
      #else
        uniform highp sampler2D roots;
      #endif
      varying vec3 p,local;
      varying vec4 traits;
      varying vec3 right,eye;
      #ifdef SOLID
        attribute float branch;
        attribute vec3 spray;
        varying vec3 tip;
      #endif
      void main(){
        #ifndef SOLID
          vec4 tree=texelFetch(roots,ivec2(gl_VertexID/4,gl_InstanceID),0);
          if(tree.w==0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        #endif
        vec3 root=tree.xyz;
        float size=abs(tree.w);
        float pine=step(0.,tree.w);
        float seed=fract(size*17.13);
        float d=distance(root,cameraPosition);
        float swapAt=(410.+${nearEnd-410}.*seed)*min(forestZoom,1.6);
        bool closeUp=d<swapAt&&modelMatrix[1].y>0.;
        float fade=1.;
        #ifdef SOLID
          if(!closeUp){gl_Position=vec4(2.,2.,2.,1.);return;}
        #else
          if(closeUp){gl_Position=vec4(2.,2.,2.,1.);return;}
          #ifdef SKYLINE
            fade=1.-smoothstep(9400.,11800.,d);
          #else
            fade=1.-smoothstep(2150.+seed*950.,${farEnd}.,d/forestZoom);
          #endif
          if(fade<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        #endif
        float shed=(1.-pine)*smoothstep(.22,.93,winter);
        vec3 flow=foliageFlow(root.xz);
        // Sample irregular groves at the root so the tint stays fixed
        // through wind, camera rotation and the model/billboard handoff.
        vec2 groveUV=root.xz/256.;
        float stand=textureLod(grain,groveUV*.015,0.).r;
        float grove=textureLod(grain,mat2(.032,.024,-.024,.032)*groveUV,0.).r;
        tone=clamp(.5+1.45*(.33*stand+.22*grove+.45*seed-.5),0.,1.);
        float spread=.93+.32*fract(seed*7.31);
        float radius=size*mix(.385*spread,.192,pine);
        float bark=0.;
        #ifdef SOLID
          bark=branch;
          vec3 shape=position;
          if(branch<.5){
            float lobe=sin(dot(shape,vec3(7.5,12.,3.8))+seed*19.);
            shape.xz*=1.+.13*lobe;
            // Stagger the tips around each tier while keeping the apex fixed.
            shape.y+=.039*lobe*mix(1.,length(shape.xz),pine);
            shape=mix(shape,vec3(0.,.61,0.),shed);
          }
          float angle=seed*6.283;
          mat2 rotation=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
          shape.xz=rotation*shape.xz;
          tip=spray;
          tip.xz=rotation*tip.xz;
          local=shape;
          p=root+shape*vec3(radius,size,radius);
        #else
          // Tilt the crown towards the eye for overhead passes. Reflect the
          // eye first so an inverted hillside has the same upright trees.
          vec3 viewer=cameraPosition;
          if(modelMatrix[1].y<0.)viewer.y=modelMatrix[3].y-viewer.y;
          vec3 centre=root+vec3(0.,size*.49,0.);
          eye=normalize(viewer-centre);
          right=normalize(vec3(eye.z,0.,-eye.x)+vec3(.00001,0.,0.));
          vec3 up=cross(eye,right);
          float top=eye.y*eye.y;
          float extent=mix(size*.53,radius,top);
          float width=radius*(1.+.14*smoothstep(900.,3200.,d/forestZoom));
          float scale=fade;
          width*=1.-.36*shed;
          local=vec3(position.xy,top);
          p=centre+(right*position.x*width+up*position.y*extent)*scale;
          p.y-=size*.48*(1.-fade);
        #endif
        float height=clamp((p.y-root.y)/size,0.,1.);
        p.xz+=bendAt(root.xz,flow,2.1+seed)*mix(.094,.066,pine)*size*height*height;
        traits=vec4(pine,seed,flow.z,bark);
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <logdepthbuf_vertex>
        #include <clipping_planes_vertex>
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      ${atmosphere}
      #include <clipping_planes_pars_fragment>
      varying vec3 p,local,right,eye;
      varying float tone;
      #ifdef SOLID
        varying vec3 tip;
      #endif
      varying vec4 traits;
      uniform sampler2D grain;
      uniform vec3 seasonTint,tint,moonDir;
      uniform float autumn,snowline;
      void main(){
        #include <logdepthbuf_fragment>
        #include <clipping_planes_fragment>
        float pine=traits.x,seed=traits.y;
        vec3 normal;
        float crown;
        float bark=traits.w;
        // Measure the footprint before cutting out the billboard silhouette.
        float pixelHeight=fwidth(local.y);
        float reach,upward;
        vec2 bough;
        #ifdef SOLID
          crown=local.y;
          vec3 facet=normalize(cross(dFdx(p),dFdy(p)));
          // Project onto the dominant plane of each face to avoid
          // stretching the grain into lines on steep sides of a crown.
          vec3 axis=abs(facet);
          vec2 q=axis.y>max(axis.x,axis.z)?p.xz:(axis.x>axis.z?p.zy:p.xy);
        #else
          // Keep the grain in the plane of the card even when viewed edge-on
          // to one of the world axes. Offset each tree independently.
          vec2 q=local.xy*vec2(10.,13.)+seed*411.;
        #endif
        float tuft=texture2D(grain,q*.0021).r;
        float leaf=texture2D(grain,q*.0083).r;
        #ifdef SOLID
          normal=normalize(mix(facet,vec3(local.x,(local.y-.54)*2.,local.z),.48));
          if(pine<.5&&bark<.5){
            // Light each branch separately and break up its outer fringe.
            float leaves=texture2D(grain,q*.028).r;
            normal=normalize(tip+.18*normal+vec3(0.,.54*(leaf-.5)+.34*(leaves-.5),0.));
            float rim=abs(dot(normal,normalize(cameraPosition-p)));
            if(rim+.38*tuft+.45*leaf+.62*leaves<.84)discard;
            leaf+=.85*(leaves-.5);
          }
          reach=length(local.xz);
          bough=local.xz+vec2(.7,1.3)*crown;
          upward=smoothstep(-.25,.26,facet.y);
        #else
          float top=local.z;
          float y=mix((local.y-.19)*1.23,local.y,top);
          bool trunk=y<-.72&&abs(local.x)<.059;
          if(y< -1.&&!trunk)discard;
          float roundWidth=sqrt(max(0.,1.-y*y));
          float fir=(1.-y)*(.47+.075*sin(17.*y+seed));
          float w=mix(roundWidth,fir,pine*(1.-top));
          if(pine<.5){
            float edge=.37*(tuft-.5)+.24*(leaf-.5);
            float offset=.09*sin(8.*y+seed*41.)+.06*sin(15.*y+seed*23.);
            w=sqrt(max(0.,.98-y*y+edge))*(1.+sign(local.x)*offset);
          }else w+=.19*(tuft-.5)+.12*(leaf-.5);
          if(!trunk&&abs(local.x)>w)discard;
          float x=local.x/max(.01,w);
          float ny=mix(y,.28,pine*(1.-top));
          normal=normalize(right*x+cross(eye,right)*ny+eye*sqrt(max(.01,1.-x*x-ny*ny)));
          crown=.57+.43*y;
          pixelHeight*=.43;
          reach=mix(abs(local.x),length(local.xy),top);
          bough=local.xy;
          upward=1.;
          // Bare boughs fan out above a continuous trunk in winter.
          if(pine<.5&&winter>.22){
            float shed=smoothstep(.22,.93,winter);
            float twig=abs(fract(3.*(y-abs(local.x)*.79)+seed)-.5);
            bool wood=(abs(local.x)<.045&&y<.65)||(twig<.065&&y>-.78);
            if(!wood&&leaf+.42*(tuft-.5)<shed*.83)discard;
            if(wood)bark=shed;
          }
          if(trunk){crown=.04;bark=1.;}
        #endif
        vec3 oak=mix(vec3(.012,.062,.034),vec3(.176,.309,.063),tone);
        vec3 fall=mix(vec3(.11,.16,.033),vec3(.59,.263,.03),smoothstep(.24,.56,tone));
        oak=mix(oak,mix(fall,vec3(.39,.068,.019),smoothstep(.55,.79,tone)),autumn);
        oak=mix(oak,vec3(.14,.094,.068),winter);
        vec3 firColor=mix(vec3(.012,.06,.046),vec3(.073,.173,.074),tone);
        vec3 c=mix(oak,firColor*(1.-.38*winter),pine)*seasonTint;
        c=mix(c,vec3(.102,.062,.034),bark);
        float snow=smoothstep(snowline-110.,snowline+110.,p.y);
        vec2 footprint=fwidth(bough);
        if(pine>.5&&snow>0.){
          // Snow rests on successive boughs, with dark recesses below
          // each lip. Heavier deposits join up and cover more needles.
          float depth=smoothstep(snowline-60.,snowline+280.,p.y+55.*(seed-.5));
          // Sample in tree coordinates so clumps move with the branches.
          float lod=max(0.,log2(max(.01,9.*max(footprint.x,footprint.y))));
          float clump=textureLod(grain,(bough*9.+seed*217.)/256.,lod).r-.5;
          float tiers=7.+2.*seed;
          float phase=crown*tiers+.83*reach+.93*clump+.42*(tuft-.5)+seed;
          float ledge=.5+.27*sin(6.283*phase)+.78*clump+.52*(leaf-.5)+.32*(tuft-.5);
          float gap=mix(.55,.16,depth);
          float dust=smoothstep(gap-.17,gap+.17,ledge);
          // Blend unresolved tiers into their average instead of aliasing
          // as the tree shrinks to a few pixels on a distant ridge.
          float coarse=smoothstep(.19,.58,pixelHeight*tiers);
          dust=mix(dust,mix(.45,.88,depth),coarse);
          snow*=upward*(1.-bark)*mix(dust,1.,smoothstep(.89,.99,crown));
          normal=normalize(normal+vec3(0.,(.38+.56*clump)*snow,0.));
        }else{
          snow*=smoothstep(.28,.98,crown+.29*(tuft-.5));
        }
        c=mix(c,vec3(.68,.78,.86),snow);
        c*= (.52+.64*tuft+.32*leaf)*(1.+traits.z*.36*(1.-.77*winter));
        if(pine<.5&&bark<.5)c*=.93+.82*(tuft-.5)+.48*(leaf-.5);
        float ao=mix(smoothstep(.08,.96,crown),.92,snow*pine*.82);
        float sun=max(0.,dot(normal,sunDir));
        float light=mix(.11+1.13*overcast(normal.y),(.11+1.13*sun)*shipSun(p),sunThrough(p));
        vec3 lit=c*(vec3(.17,.26,.36)+directColor()*light*smoothstep(-.04,.12,sunDir.y));
        vec3 night=c*(tint+moonlight*vec3(.16,.22,.38)*max(0.,dot(normal,moonDir)));
        vec3 color=mix(night,lit,daylight)*(.38+.75*ao);
        gl_FragColor=vec4(haze(color,p,distance(cameraPosition,p)),1.);
        #include <colorspace_fragment>
      }`
  })
}

// The detailed models only exist within a few hundred metres. Use a
// tapered trunk and overlapping whorls so a fir has a broken outline.
function specimen(pine){
  const vertices=[],branches=[],tips=[]
  function part(g,bark=0,offsets=null){
    const a=(g.index?g.toNonIndexed():g).attributes.position
    vertices.push(...a.array)
    if(offsets)tips.push(...offsets)
    else for(let i=0;i<a.count;i++)tips.push(0,0,0)
    for(let i=0;i<a.count;i++)branches.push(bark)
  }
  part(new T.CylinderGeometry(.022,.08,.94,5,1,true).translate(0,.39,0),1)
  if(pine){
    for(let i=0;i<3;i++)part(new T.ConeGeometry(1-i*.21,.5-i*.04,7)
      .rotateY(.6*i).translate(0,.43+i*.18,0))
  }else{
    // Carry the direction from each cluster centre through vertex welding.
    // Stagger the lower sprays along the same spiral as the bare limbs.
    for(let i=0;i<7;i++){
      const a=i*2.4,r=i===6?.1:.59-.042*i
      const cluster=new T.IcosahedronGeometry(1,0).rotateY(a)
      const offsets=cluster.attributes.position.array.slice()
      const width=.57+.055*Math.sin(i*4)
      part(cluster.scale(width,.22,width).translate(
        -r*Math.cos(a),.465+.054*i,r*Math.sin(a)),0,offsets)
    }
    for(let i=0;i<7;i++){
      const a=i*2.4
      part(new T.ConeGeometry(.049,.84-i*.046,4,1,true).translate(0,.42-i*.023,0)
        .rotateZ(.99).rotateY(a).translate(0,.28+i*.053,0),1)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  g.setAttribute('spray',new T.Float32BufferAttribute(tips,3))
  g.setAttribute('branch',new T.Float32BufferAttribute(branches,1))
  return mergeVertices(g)
}

export function forestRenderer(scene,light,grain){
  const models=[specimen(false),specimen(true)]
  // Draw a row of the root texture per instance. Tiny two-triangle
  // instances waste vertex lanes on GPUs and on software WebGL.
  const card=new T.BufferGeometry(),vertices=[],indices=[]
  for(let i=0;i<groupSize;i++){
    vertices.push(-1,-1,0,1,-1,0,1,1,0,-1,1,0)
    const k=4*i
    indices.push(k,k+1,k+2,k,k+2,k+3)
  }
  card.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  card.setIndex(indices)
  const skyline=forestMaterial(light,grain,'SKYLINE')
  const middle=forestMaterial(light,grain,'MIDDLE')
  const solid=forestMaterial(light,grain,'SOLID')
  function batch(template,material,data){
    const geometry=new T.InstancedBufferGeometry().copy(template)
    const mesh=new T.Mesh(geometry,material)
    if(material!==skyline)mesh.layers.set(forestDetailLayer)
    geometry.instanceCount=data.length/4
    if(template===card){
      const rows=Math.ceil(geometry.instanceCount/groupSize)
      const padded=new Float32Array(rows*groupSize*4)
      padded.set(data)
      const roots=new T.DataTexture(padded,groupSize,rows,T.RGBAFormat,T.FloatType)
      roots.needsUpdate=true
      mesh.onBeforeRender=()=>{
        material.uniforms.roots.value=roots
        material.uniformsNeedUpdate=true
      }
      geometry.instanceCount=rows
      geometry.addEventListener('dispose',()=>roots.dispose())
      mesh.userData.trees=padded.subarray(0,data.length)
    }else geometry.setAttribute('tree',new T.InstancedBufferAttribute(data,4))
    const box=new T.Box3(),point=new T.Vector3()
    for(let i=0;i<data.length;i+=4)box.expandByPoint(point.fromArray(data,i))
    geometry.boundingSphere=box.expandByScalar(40).getBoundingSphere(new T.Sphere())
    scene.add(mesh)
    return mesh
  }
  function remove(mesh){
    mesh.removeFromParent()
    mesh.geometry.dispose()
  }
  return tile=>{
    const batches=[],patches=new Map()
    function add(distant){
      const data=[]
      tile.woods.scatter(tile.mesh.geometry,tile.farms,(e,n,h,size,pine)=>{
        data.push(e,h,-n,pine?size:-size)
      },distant)
      if(!data.length)return
      const mesh=batch(card,distant?skyline:middle,data)
      batches.push(mesh)
      return mesh
    }
    add(true)
    let loaded=false,mid
    function subdivide(){
      for(const mesh of batches){
        const data=mesh.userData.trees
        for(let i=0;i<data.length;i+=4){
          const x=floor(data[i]/250)*250+125,z=floor(data[i+2]/250)*250+125
          const key=x*100000+z
          if(!patches.has(key))patches.set(key,{x,z,trees:[[],[]],meshes:[]})
          const size=data[i+3]
          patches.get(key).trees[Number(size>0)].push(data[i],data[i+1],data[i+2],size)
        }
      }
    }
    return {
      update(detail){
        const eye=detail.position
        const dx=max(0,abs(eye.x-tile.x)-1000),dz=max(0,abs(eye.z+tile.n)-1000)
        const distance=Math.hypot(dx,dz)
        const range=nearEnd*min(detail.zoom,1.6)
        const visible=distance<farEnd||detail.inFrame(tile.x,tile.n,650,1680)
        const active=visible&&distance<farEnd*light.forestZoom.value
        if(active&&!loaded){
          mid=add(false)
          loaded=true
        }
        if(mid)mid.visible=active
        if(!active||distance>range){
          for(const patch of patches.values())patch.meshes.forEach(remove)
          patches.clear()
          return
        }
        if(!patches.size)subdivide()
        for(const patch of patches.values()){
          const d=Math.hypot(eye.x-patch.x,eye.z-patch.z)
          if(d>range+250){
            patch.meshes.forEach(remove)
            patch.meshes.length=0
          }else if(d<range+178&&!patch.meshes.length){
            patch.trees.forEach((list,i)=>{
              if(list.length)patch.meshes.push(batch(models[i],solid,new Float32Array(list)))
            })
          }
        }
      },
      shadows(stamp){
        for(const mesh of batches){
          const data=mesh.userData.trees
          for(let i=0;i<data.length;i+=4)stamp(data[i],-data[i+2],abs(data[i+3]))
        }
      },
      dispose(){
        batches.forEach(remove)
        for(const patch of patches.values())patch.meshes.forEach(remove)
      }
    }
  }
}
