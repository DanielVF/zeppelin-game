import region from './region.json' with {type:'json'}
import {foliageGLSL} from './vegetation.js'
import {atmosphere} from './optics.js'
import {weatherSampling} from './weatherSampling.js'
import * as T from 'three'
import {dimSun} from './shipShade.js'
import {townShadeGLSL,emptySamplers} from './townShade.js'
import {limestoneMap} from './limestone.js'
import {skylightGLSL} from './towns/skylight.js'
import {surfaceMap} from './towns/surfaces.js'
import {applyFinishes} from './towns/material.js'
import {elevation} from './elevation.js'
import {texel,texels} from './rivers.js'
import {nextSeed,rng} from './math.js'

// Filter the small marks into a wash at long range. World coordinates
// keep the brushwork continuous over tile boundaries and in the mirror.
function pigment(){
  const data=new Uint8Array(256*256)
  let seed=381
  for(let i=0;i<data.length;i++){
    seed=nextSeed(seed)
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

// Bake a seamless stand of overlapping crowns once. Mipmaps blend the
// normals away as individual trees become smaller than a pixel.
function crownMap(){
  const size=256,data=new Uint8Array(size*size*4)
  const random=rng(7309)
  for(let i=0;i<32;i++)for(let j=0;j<32;j++){
    const x=8*(i+random()),y=8*(j+random()),radius=4+random()*3
    for(let a=Math.floor(x)-7;a<=x+7;a++)for(let b=Math.floor(y)-7;b<=y+7;b++){
      const dx=(a-x)/radius,dz=(b-y)/radius
      const h=Math.sqrt(Math.max(0,1-dx*dx-dz*dz))
      const k=4*((a&255)+size*(b&255))
      if(h*255<=data[k+2])continue
      data[k]=127+127*dx
      data[k+1]=127+127*dz
      data[k+2]=255*h
      data[k+3]=255
    }
  }
  const map=new T.DataTexture(data,size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}
// Relief samples sit on grid nodes, lamps at cell centres. Both textures
// run south to north, opposite scene Z. Keep CPU and shader origins paired.
export const mapWidth=(region.east-region.west)/100,mapHeight=(region.north-region.south)/100
export function mapUV(point,nodes=false){
  const pad=nodes?50:0
  return `((${point}-vec2(${region.west-pad}.,${region.south-pad}.))/vec2(${mapWidth*100+2*pad}.,${mapHeight*100+2*pad}.))`
}
function reliefMap(){
  const w=mapWidth+1,h=mapHeight+1,data=new Uint8Array(w*h)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const metres=elevation(i*100+region.west,j*100+region.south)
    data[j*w+i]=Math.min(255,Math.round(metres/14))
  }
  const tex=new T.DataTexture(data,w,h,T.RedFormat)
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
      vec2 uv=${mapUV('vec2(ray.x,-ray.z)',true)};
      float hill=texture2D(relief,uv).r*3570.-198.;
      float width=14.+d*.012;
      exposure=min(exposure,smoothstep(-width,width,ray.y+15.-hill));
      d=d*1.29+40.;
    }
    return exposure;
  }
`
// Match instanced geometry to the same air column as the hillside behind it.
export function instanceHaze(shader,light){
  Object.assign(shader.uniforms,light)
  shader.vertexShader='varying vec3 detailPoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    detailPoint=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
    #include <project_vertex>
  `)
  shader.fragmentShader=atmosphere+'varying vec3 detailPoint;\n'+dimSun(shader.fragmentShader,'vec2(shipSunAt(detailPoint),1.)','detailPoint').replace('#include <opaque_fragment>',`
    outgoingLight=haze(outgoingLight,detailPoint,distance(cameraPosition,detailPoint));
    #include <opaque_fragment>
  `)
}

// Apply the same atmospheric path as the hillside, before output encoding.
export function settlementMaterial(light){
  const material=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,fog:false,alphaToCoverage:true})
  material.defaultAttributeValues={finish:[0,0,0,0],treeSway:[0,0,0],uplight:[0,0]}
  const finishes=surfaceMap()
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,light)
    shader.vertexShader=`
      ${foliageGLSL}
      varying vec3 townPoint;
      varying vec3 crownNormal;
      attribute vec3 treeSway;
      attribute vec2 uplight;
      uniform float autumn,winter;
      uniform vec3 seasonTint;
      varying vec3 facade;
      uniform sampler2D skyline;
      uniform vec2 skylineCentre,upright;
      varying vec3 sunPoint;
      varying float hillSun;
    `+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      // In winter leave just the terracotta window boxes.
      if(finish.z==0.&&finish.w==16.){
        vColor.rgb=mix(vColor.rgb,vec3(.21,.098,.028),autumn*.67);
        if(winter>.45)transformed=vec3(0.);
      }
      crownNormal=vec3(0.);
      if(treeSway.z>0.){
        vec2 root=(modelMatrix*vec4(treeSway.x,0.,treeSway.y,1.)).xz;
        vec3 flow=foliageFlow(root);
        vec2 sway=bendAt(root,flow,2.3)*treeSway.z;
        transformed.xz+=vec2(dot(modelMatrix[0].xz,sway),dot(modelMatrix[2].xz,sway));
        if(vColor.g>vColor.r){
          // Deciduous crowns follow the surrounding woodland. The darker
          // slender evergreens keep their colour through the winter.
          float leaf=fract(dot(root,vec2(.071,.117)));
          float deciduous=step(.13,vColor.g);
          vec3 oak=mix(vec3(.3,.066,.013),vec3(.62,.315,.04),leaf);
          vec3 foliage=mix(vColor.rgb*seasonTint,oak,autumn*deciduous);
          vec3 dormant=mix(vColor.rgb*.62,vec3(.13,.091,.059),deciduous);
          vColor.rgb=mix(foliage,dormant,winter);
          vec2 limb=position.xz-treeSway.xy;
          crownNormal=normalMatrix*vec3(limb.x,5.*(sqrt(treeSway.z)-.53),limb.y);
          surface=vec4((limb+position.y*vec2(.47,.83))*.42,0.,-1.-winter*deciduous);
        }
        vColor.rgb*=1.+.38*flow.z;
      }
      facade=vec3(position.x+position.z,uplight*vec2(.1,.01));
      townPoint=(modelMatrix*vec4(transformed,1.)).xyz;
      // Look up shade at the real building, not its image in the lake.
      sunPoint=vec3(townPoint.x,townPoint.y*upright.x+upright.y,townPoint.z);
      vec2 ridgeOffset=(sunPoint.xz-skylineCentre)/24000.;
      float ridgeShade=textureLod(skyline,ridgeOffset+.5,0.).r*3800.-300.;
      hillSun=mix(1.,smoothstep(-20.,12.,sunPoint.y+15.-ridgeShade),
        1.-smoothstep(.42,.5,max(abs(ridgeOffset.x),abs(ridgeOffset.y))));
    `)
    shader.fragmentShader=atmosphere+townShadeGLSL+skylightGLSL+`
      varying vec3 townPoint,facade,sunPoint;
      varying float hillSun;
      uniform float facadeLight;
      vec2 townLight(vec3 normal,float clear){
        vec3 n=(vec4(normal,0.)*viewMatrix).xyz*vec3(1.,upright.x,1.);
        return townGrid.w>0.?townLit(sunPoint,n,clear)*vec2(hillSun*shipSun(sunPoint),1.):vec2(1.);
      }
    `+dimSun(shader.fragmentShader,'townLight(nonPerturbedNormal,clearSun)','sunPoint').replace('#include <opaque_fragment>',`
      // Low fixtures cast widening pools up the plaster. Keep the original
      // albedo so shutters, arches and stone trim remain distinct.
      if(facade.z*facadeLight>0.){
        float h=facade.y-1.;
        float offset=mod(facade.x+6.,12.)-6.;
        float radius=2.3+.32*max(h,0.);
        float pool=exp(-offset*offset/(radius*radius));
        float falloff=exp(-abs(h)*mix(.26,.125,facade.z))*smoothstep(-.2,.55,facade.y);
        outgoingLight+=diffuseColor.rgb*vec3(.68,.48,.30)*facadeLight*facade.z*falloff*(.14+.86*pool);
      }
      outgoingLight=haze(outgoingLight,townPoint,distance(cameraPosition,townPoint));
      #include <opaque_fragment>
    `)
    applyFinishes(shader,finishes,true)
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
    uniforms:{limestone:{value:limestoneMap()},crowns:{value:crownMap()},parcels:{value:null},sown:{value:null},balks:{value:null},canopy:{value:null},rivers:{value:null},tileCentre:{value:new T.Vector2()},hazeScale:{value:1},...emptySamplers(),...light,grain:{value:grain},relief:{value:relief}},side:T.DoubleSide,
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      ${terrainLight}
      #include <clipping_planes_pars_vertex>
      attribute float bank,street,cultivation;
      attribute vec2 gradient,wood;
      varying vec2 woodland;
      uniform float forestZoom,winter;
      varying vec3 eyeOffset,N;
      varying vec3 zone;
      void main(){
        sunlight=directSun(position);
        vec3 p=position;
        woodland=wood;
        float distant=smoothstep(1500.,3850.,distance(cameraPosition,p)/forestZoom);
        p.y+=distant*wood.x*(11.+4.*wood.y)*(1.-.65*winter*(1.-wood.y));
        eyeOffset=p-cameraPosition;
        N=normalize(vec3(-gradient.x,1.,-gradient.y));
        zone=vec3(bank,street,cultivation);
        vec4 mvPosition=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <logdepthbuf_vertex>
        #include <clipping_planes_vertex>
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      #include <clipping_planes_pars_fragment>
      varying vec3 eyeOffset,N;
      varying vec3 zone;
      varying vec2 woodland;
      uniform float forestZoom,autumn;
      ${foliageGLSL}
      ${townShadeGLSL}
      ${skylightGLSL}
      uniform sampler2D canopy,crowns,limestone;
      // Project onto both vertical planes. The beds dip along the lake
      // regardless of which side of the headland faces the viewer.
      vec4 strata(vec2 uv,vec2 dx,vec2 dy){
        vec4 broad=textureGrad(limestone,uv,dx,dy);
        vec4 fine=textureGrad(limestone,uv*4.37+vec2(.18,.32),dx*4.37,dy*4.37);
        return mix(broad,fine,.46);
      }
      uniform vec2 tileCentre;
      float treesAt(vec2 at){
        if(max(abs(at.x),abs(at.y))>996.)return 0.;
        return texture2D(canopy,at/2000.+.5).r*36.43;
      }
      ${paint}
      uniform sampler2D parcels,rivers,sown,balks;
      // A furrow or drill line, faded out before it is too fine to draw.
      float drill(float u,float period,float pixel){
        return cos(6.2832*u/period)*(1.-smoothstep(.22,.55,pixel/period));
      }
      // Rows, swaths and furrows, as a factor on the colour of the plot.
      vec3 tilth(vec3 plot,vec2 at,vec2 uv,vec2 dx,vec2 dy,float near,float clear,out float streak){
        vec2 code=texture2D(sown,uv).rg*255.;
        float margin=texture2D(balks,uv).r*8.;
        float kind=floor(code.g/20.+.5),a=code.r*3.14159265/255.;
        vec2 along=vec2(cos(a),sin(a)),across=vec2(-along.y,along.x);
        float u=dot(at,across),v=dot(at,along);
        float du=length(vec2(dot(dx,across),dot(dy,across))),dv=length(vec2(dot(dx,along),dot(dy,along)));
        // Long thin strokes along the rows. The bearing jumps between plots,
        // so take the texture gradients from the ground instead.
        vec2 scale=vec2(.42,.022)/256.;
        vec2 gx=vec2(dot(dx,across),dot(dx,along))*scale,gy=vec2(dot(dy,across),dot(dy,along))*scale;
        streak=textureGrad(grain,vec2(u,v)*scale,gx,gy).r-.5;
        float broad=textureGrad(grain,vec2(u,v)*scale*.31+.37,gx*.31,gy*.31).r-.5;
        float growth=wash(at*.031+.2)-.5;
        // Low sun across the rows deepens them.
        float relief=.65+.6*abs(dot(sunDir.xz*vec2(1.,-1.),across));
        float summer=1.-max(autumn,winter);
        float tone=.24*streak+.20*broad+.22*growth+.20*(wash(at*1.9)-.5);
        vec3 c=plot;
        if(kind<.5)tone+=.12*growth-.10*streak;
        else if(kind<1.5){
          // Standing wheat, with greener hollows.
          tone+=.05*drill(u,3.2,du);
          c=mix(c,c*vec3(.80,.94,.72),summer*smoothstep(.02,.3,growth+.5*broad));
        }else if(kind<2.5){
          // Stubble in reaped passes, with sheaves stooked in lines.
          tone+=.09*drill(u,9.,du);
          vec2 cell=vec2(u/9.,v/7.5+.5*floor(u/9.));
          vec2 stook=(fract(cell)-.5)*vec2(9.,7.5);
          float soft=max(max(du,dv),.12);
          float fine=summer*(1.-smoothstep(1.4,3.2,max(du,dv)));
          vec2 shadow=stook+normalize(vec2(dot(sunDir.xz*vec2(1.,-1.),across),dot(sunDir.xz*vec2(1.,-1.),along))+.001)*1.1;
          c*=1.-.5*fine*clear*(1.-smoothstep(.9-soft,.9+soft,length(shadow)));
          c=mix(c,vec3(.60,.42,.15),fine*(1.-smoothstep(.95-soft,.95+soft,length(stook))));
        }else if(kind<3.5){
          float rows=drill(u,3.,du)*relief;
          tone+=.30*rows;
          c=mix(c,vec3(.17,.12,.062),clamp(.16-.26*rows+.30*growth,0.,.5)*summer);
        }else if(kind<4.5){
          // Mown swaths lie alternately with and against the light.
          tone+=summer*(.17*drill(u,8.,du)+.06*drill(u,4.,du));
        }else if(kind<5.5){
          tone+=(.22*drill(u,1.8,du)+.12*drill(u,12.,du))*relief+.14*streak;
        }else if(kind<6.5){
          // Vines trained along wires, over grass and bare earth.
          float rows=drill(u,5.,du),leaf=smoothstep(-.1,.75,rows+.9*(wash(at*.43)-.5));
          float fine=1.-smoothstep(1.1,2.75,du);
          c=mix(c,mix(vec3(.30,.235,.115),vec3(.058,.115,.022),leaf),.85*fine*summer);
          tone*=.6;
        }else if(kind<7.5){
          // Low banks hold the water in level basins.
          vec2 basin=abs(fract(vec2(u/38.,v/64.))-.5)*vec2(38.,64.);
          float soft=max(max(du,dv),.3);
          float bund=1.-smoothstep(.8-min(soft,.7),.8+soft,min(19.-basin.x,32.-basin.y));
          tone+=.07*drill(u,2.2,du);
          c=mix(c,vec3(.10,.19,.045),bund*.8*min(1.,1.6/soft)*summer);
        }else{
          // Water meadows slope from a feeder to a drain on each side.
          tone+=.15*drill(u,11.,du);
          float ditch=abs(fract(u/11.)-.5)*11.,soft=max(du,.25);
          c=mix(c,vec3(.05,.105,.06),.55*min(1.,.8/soft)*(1.-smoothstep(0.,.55+soft,ditch)));
        }
        // Rows stop short of the balk, where the plough turned. The crop
        // stands thinner there and grass creeps in from the edge.
        float weeds=wash(at*.55)-.5;
        float field=smoothstep(.9,4.4,margin+2.2*weeds);
        c=mix(plot*(1.+.5*weeds+.2*growth),c*(1.+tone),field);
        c*=1.-.07*(1.-abs(2.*field-1.));
        streak*=field;
        return mix(plot,c,near);
      }
      // Capillary texture drifts with the current in two staggered phases.
      float current(vec2 q,vec2 v,float scale,float period){
        float phase=fract(leafTime/period);
        float a=wash((q-v*(phase-.5)*period)*scale);
        float b=wash((q-v*(fract(phase+.5)-.5)*period)*scale+.37);
        return mix(a,b,smoothstep(0.,1.,abs(phase*2.-1.)))-.5;
      }
      #ifdef SURVEY
        uniform sampler2D atlas;
        uniform vec4 atlasRect;
        uniform float atlasAlpha;
      #endif
      void main(){
        #include <logdepthbuf_fragment>
        #include <clipping_planes_fragment>
        // At walking height neighbouring pixels can round to the same map
        // coordinate. Differentiate before adding the camera position back.
        vec3 surfaceDx=dFdx(eyeOffset),surfaceDy=dFdy(eyeOffset);
        vec3 face=normalize(cross(surfaceDx,surfaceDy));
        vec3 p=cameraPosition+eyeOffset;
        float ship=1.-.81*(1.-shipSun(p));
        float clear=sunThrough(p);
        float dist=length(eyeOffset);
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
        vec3 grass=mix(vec3(.139,.208,.056),vec3(.43,.368,.124),band(.64,1.-field));
        grass*=.65+.42*brush+.28*grove;
        float forest=smoothstep(.16,.79,woodland.x+.34*(brush-.5)+.24*(grove-.5));
        float conifer=woodland.y;
        vec3 woods=mix(vec3(.105,.208,.042),vec3(.014,.083,.049),.7*conifer+.3*patchwork);
        vec3 c=mix(grass,woods,forest);
        c*=seasonTint;
        // Distant crowns blend into the terrain. Modulate the same wooded
        // patches before applying cliff, snow, road and shoreline colours.
        float shimmer=0.;
        if(dist<11800. && p.y<1580.){
          float leaves=forest;
          vec3 flow=foliageFlow(p.xz);
          // Grass tips bend in smaller patches within the passing gust.
          // Move only the fine grass texture, leaving the ground in place.
          float meadow=(1.-leaves)*(1.-smoothstep(650.,2350.,dist));
          float ripple=0.;
          if(meadow>.01){
            vec2 tip=bendAt(p.xz*.36,flow,3.6);
            vec2 blade=q*vec2(.56,1.16);
            ripple=wash(blade-tip*1.25)-wash(blade);
          }
          shimmer=(flow.z*(.92+.36*leaves)+1.45*ripple*meadow)*(1.-.8*winter);
        }
        // Project across the contours to avoid streaks on steep slopes.
        float seasonal=max(autumn,winter);
        if(seasonal>0.){
          vec3 axis=n*n;
          float tuft=dot(axis,vec3(wash(p.zy*.145),wash(p.xz*.145),wash(p.xy*.145)));
          float stand=dot(axis,vec3(wash(p.zy*.042),wash(p.xz*.042),wash(p.xy*.042)));
          float crown=.32*stand+.58*tuft+.10*fleck;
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

        // Filter crown-scale relief into the distant hillside as individual
        // silhouettes thin out. Light comes from the same sun as the trees.
        float standIn=smoothstep(1550.,3600.,dist/forestZoom)*forest;
        vec4 tuft=texture2D(crowns,p.xz/415.);
        float rimLight=dot(tuft.xy*2.-tuft.aa,sunDir.xz);
        c*=1.+standIn*(.88*(tuft.z-.69)+.46*rimLight*clear+.47*(brush-.5));
        if(zone.z>0.){
          // The last furrow follows an uneven line beside meadow and woods.
          // Take the slope from the smooth normal, since the mesh has facets.
          float ragged=.34*(wash(p.xz*.021)-.5)+.24*(wash(p.xz*.06)-.5)+.12*(wash(p.xz*.31)-.5);
          float limit=zone.z*smoothstep(.935,.992,normalize(N).y)*smoothstep(8.,70.,zone.x);
          limit+=ragged*(1.-smoothstep(.7,.95,limit));
          float farm=smoothstep(.27,.46,limit);
          vec2 at=vec2(p.x,-p.z);
          vec2 stray=1.5*(vec2(wash(p.xz*.23),wash(p.zx*.23+.4))-.5);
          vec2 uv=(at+stray-tileCentre)/2000.+.5;
          vec3 plot=texture2D(parcels,uv).rgb;
          plot=mix(plot,vec3(.34,.226,.10),autumn*.52);
          plot=mix(plot,vec3(.18,.13,.082),winter*.78);
          // Replace the brushwork of open country, which ignores the plots.
          float near=1.-smoothstep(1650.,2250.,dist/forestZoom),streak=0.;
          if(near>0.)plot=tilth(plot,at+.12*stray,uv,surfaceDx.xz*vec2(1.,-1.),surfaceDy.xz*vec2(1.,-1.),near,clear,streak);
          brush=mix(brush,.5+.25*streak,farm*.85);
          c=mix(c,plot*(.90+.16*grove+.04*fleck),farm);
        }
        c*=1.+shimmer*(.22+.34*fleck);
        float high=p.y+220.*(field-.5)+100.*(grove-.5);
        float slope=1.-mix(n.y,normalize(N).y,.8*seasonal);
        // At the lake the elevation grid smooths the foot of a bluff
        // into the water. Use the actual bank faces to recover its pitch.
        float coast=1.-smoothstep(12.,100.,zone.x);
        float pitch=max(1.-normalize(N).y,slope*.86);
        // Let a continuous outcrop cross triangle boundaries. The sediment
        // band at the waterline should follow the bluff above it.
        float grade=p.y/max(.1,zone.x);
        float bluff=smoothstep(.42,1.02,grade)*smoothstep(.015,.125,pitch);
        bluff=max(bluff,(1.-smoothstep(1.,7.,zone.x))*smoothstep(.18,.54,1.-face.y));
        pitch=max(pitch,coast*(.06+.34*bluff));
        float crag=wash(vec2((p.x+p.z)*.028,p.y*.06)+grove*.43);
        float bare=pitch+.17*(crag-.5)+.11*(grove-.5)+.065*(brush-.5)-.095*forest;
        float cliff=smoothstep(.23-.11*coast,.37-.09*coast,bare);
        float rock=max(cliff,smoothstep(1320.,1580.,high));
        vec3 stone=mix(vec3(.31,.28,.24),vec3(.61,.52,.40),grove);
        // A town footprint can extend past the last terrace onto a bluff.
        float street=zone.y*(1.-smoothstep(.13,.31,pitch));
        float outcrop=rock*(1.-smoothstep(.1,.65,street));
        // Compute derivatives before branching so mip levels remain stable
        // even along narrow seams of rock between grass and gravel.
        float bed=p.y+.18*p.x-.13*p.z+16.*field+3.*grove+.46*brush;
        vec3 uvw=vec3((p.x+.19*p.y)/223.,bed/127.,(p.z-.23*p.y)/223.);
        vec3 dx=dFdx(uvw),dy=dFdy(uvw);
        if(outcrop>.001){
          vec3 wall=normalize(mix(n,face,.22+.37*coast));
          float weight=smoothstep(.18,.82,abs(wall.x)-abs(wall.z)+.5);
          vec4 east=strata(uvw.zy,dx.zy,dy.zy);
          vec4 north=strata(uvw.xy,dx.xy,dy.xy);
          vec4 layer=mix(north,east,weight);
          vec3 tilt=vec3((north.x-.5)*(1.-weight),layer.y-.5,(east.x-.5)*weight);
          vec3 broken=normalize(wall+2.1*(tilt-wall*dot(wall,tilt)));
          float mineral=smoothstep(.23,.74,layer.a+.36*(field-.5));
          vec3 lime=mix(vec3(.135,.151,.163),vec3(.54,.47,.39),mineral);
          lime*=clamp(2.18*layer.b-.63,.22,1.23)*(.69+.53*crag)*(.78+.44*fleck);
          float moss=smoothstep(.54,.84,crag+.25*(brush-.5)+.19*(broken.y-.5));
          lime=mix(lime,vec3(.09,.13,.038)*seasonTint,moss*.8);
          // Dark damp rock below the splash line, pale exposed ledges above.
          lime*=mix(vec3(.30,.39,.41),vec3(1.),smoothstep(.25,4.,min(zone.x*2.,p.y)+1.8*(layer.b-.7)));
          stone=mix(stone,lime,outcrop);
          n=normalize(mix(n,broken,outcrop));
          sun=dot(n,mix(moonDir,sunDir,smoothstep(0.,.35,daylight)));
          light=mix(light,pow(max(0.,sun),.82),outcrop);
        }
        c=mix(c,stone,rock);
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
        c*=1.-fracture*(.64-.41*brush)*(1.-outcrop);
        c=mix(c,vec3(.93,.975,1.)*(.87+.21*grove),snow);
        c=mix(c,vec3(.74,.49,.275),smoothstep(.2,.77,street));
        // Measure along the slope so a steep headland gets a narrow ledge.
        float rim=zone.x/max(.22,n.y)+11.*(brush-.5)+5.*(fleck-.5);
        float ledge=wash(vec2((p.x+p.z)*.045,p.y*.19)+.42*brush);
        stone=mix(stone,vec3(.29,.24,.22),.6*band(.64,ledge));
        c=mix(stone*vec3(1.22,1.09,.91),c,max(outcrop,smoothstep(1.,7.+17.*grove,rim)));
        c*=.80+.24*brush+.16*fleck;
        // Rivers lie on the ground mesh. Their banks come from a signed
        // distance map, so the shoreline stays smooth between vertices. Past
        // a few metres per pixel, switch to filtered coverage.
        vec4 channel=texture2D(rivers,(vec2(p.x,-p.z)-tileCentre)/${texel*texels}.+.5);
        float offshore=32.-channel.r*63.75;
        float pixel=max(length(surfaceDx.xz),length(surfaceDy.xz));
        float wet=mix(smoothstep(-.5,.5,offshore/max(pixel,.35)),channel.a,smoothstep(2.,6.,pixel));
        vec2 stream=(channel.gb*255.-128.)/127.*vec2(1.,-1.);
        float swift=length(stream);
        float still=1.-smoothstep(.17,.28,swift);
        if(offshore>-30.){
          float damp=smoothstep(-24.,-2.,offshore)*(1.-snow);
          // Gravel on the fast rivers, silt and lush grass on the plain and
          // a pale stone coping along the canals.
          float ragged=offshore+7.*(grove-.5)+3.*(brush-.5);
          vec3 gravel=mix(vec3(.20,.185,.155),vec3(.47,.44,.38),fleck*.6+brush*.4);
          float bar=smoothstep(-7.-9.*swift,-1.,ragged)*smoothstep(.34,.62,swift);
          c=mix(c,c*vec3(.62,.80,.58),damp*(1.-street)*.62);
          c=mix(c,gravel,bar*.88*(1.-snow));
          c=mix(c,vec3(.19,.155,.085),smoothstep(-2.2,-.2,offshore)*(1.-still)*(1.-bar)*.6);
          c=mix(c,vec3(.43,.385,.31)*(.8+.4*fleck),smoothstep(-3.2,-2.4,offshore)*still);
        }
        vec3 skyFill=mix(vec3(.19,.28,.42),vec3(.05,.10,.23),twilight);
        float exposure=.52+.48*max(n.y,0.);
        vec3 shade=c*skyFill*exposure+vec3(.003,.007,.015)*n.y;
        // Under cloud the light comes from all over the sky, past the ridges.
        float dome=pow(overcast(n.y),.82)*(.94+.29*fold+.18*(brush-.5));
        vec3 beam=directColor()*mix(dome,light*sunlight*ship,clear);
        // Grazing alpine light warms exposed snow much more than the
        // diffuse sky warming the lee side of the same mountain.
        // Low grazing light exposes furrows across broad slopes.
        beam*=mix(1.,clamp(.48+1.32*sun+fold*.53,0.,1.25),twilight*clear);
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
          beam*=1.-.81*mix(local,block,clear)*fade;
          shade*=1.-.52*local*fade;
        }
        vec2 town=min(townLit(p,normalize(N),clear),cityLit(p,normalize(N),-1.,clear));
        beam*=1.-.81*(1.-mix(town.y,town.x,clear));
        shade*=1.-.6*(1.-clear)*(1.-town.y);
        if(street>.01){
          float sky=openSky(p,normalize(N));
          shade*=1.-.74*street*(1.-sky);
          beam*=1.-.36*street*(1.-sky)*(1.-clear);
        }
        float lit=mix(1.,sunlight*ship,clear);
        vec3 alpine=c*beam*(1.31+.57*twilight);
        vec3 night=c*tint*(.25+.7*light);
        c=mix(night,shade+alpine,daylight);
        if(wet>.002){
          float fine=1.-smoothstep(.5,3.,pixel);
          float broad=1.-smoothstep(4.,22.,pixel);
          vec2 v=stream*mix(1.4,4.2,swift);
          float ripple=current(p.xz,v,.41,7.)*fine;
          float eddy=current(p.xz+17.,v*.8,.085,15.)*broad;
          vec2 tilt=normalize(stream+vec2(.0001))*(.20*ripple+.10*eddy)*(.35+swift);
          vec3 up=normalize(vec3(tilt.x,1.,tilt.y));
          vec3 eye=normalize(-eyeOffset);
          float fresnel=.03+.82*pow(1.-clamp(dot(eye,up),0.,1.),4.);
          vec3 mirror=reflect(-eye,up);
          mirror.y=abs(mirror.y);
          // Olive and still on the plain, turquoise over pale mountain gravel.
          // Full colour within a few metres, so a 6 m stream still reads as water.
          float depth=smoothstep(-.5,5.,offshore+1.2*eddy)*(.72+.28*smoothstep(4.,28.,offshore));
          vec3 lowland=mix(vec3(.15,.25,.15),vec3(.020,.150,.165),depth);
          vec3 alpine=mix(vec3(.24,.41,.34),vec3(.014,.185,.235),depth);
          vec3 body=mix(lowland,alpine,smoothstep(.36,.62,swift));
          body*=1.+.26*eddy+.45*ripple;
          vec3 water=body*mix(tint*.42,vec3(.34,.42,.52)+.78*lit,daylight);
          vec3 above=skyRadiance(normalize(mirror+vec3(0.,.06,0.)));
          // Banks and trees stand in the reflection beside a narrow channel.
          float open=smoothstep(-1.,7.,offshore);
          above=mix(vec3(.030,.052,.026)*(.35+.65*daylight),min(above,vec3(1.6)),.62+.38*open);
          water=mix(water,above,(.20+.78*fresnel)*mix(.72,1.,depth));
          // Broken water where the bed is steep.
          float rapid=smoothstep(.60,.98,swift);
          float foam=smoothstep(.56-.30*rapid,.80-.25*rapid,.5+1.25*ripple+.75*eddy)*rapid;
          foam=mix(rapid*.20,foam,fine);
          water=mix(water,vec3(.74,.82,.83)*(.12*tint+.88*daylight*(.45+.55*lit)),foam*.72);
          c=mix(c,water,wet);
        }
        gl_FragColor=vec4(haze(c,p,dist),1.);
        #ifdef SURVEY
          // The atlas is a survey annotation on the actual terrain fragments.
          vec2 uv=(vec2(p.x,-p.z)-atlasRect.xy)/atlasRect.zw;
          vec4 ink=texture2D(atlas,uv);
          gl_FragColor.rgb=mix(gl_FragColor.rgb,ink.rgb,ink.a*atlasAlpha);
        #endif
        #include <colorspace_fragment>
      }`
  })
}

export function lakeMaterial(uniforms){
  return new T.ShaderMaterial({
    uniforms:{hazeScale:{value:1},...uniforms,grain:{value:grain},relief:{value:relief}},
    vertexShader:`
      #include <common>
      #include <logdepthbuf_pars_vertex>
      ${terrainLight}
      attribute float shore;
      varying float offshore;
      varying vec3 wp;
      void main(){
        sunlight=directSun(position);
        offshore=shore;
        wp=position;
        gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
        #include <logdepthbuf_vertex>
      }`,
    fragmentShader:`
      #include <logdepthbuf_pars_fragment>
      varying float offshore;
      varying vec3 wp;
      uniform sampler2D breeze,swellWind;
      uniform vec2 center,swellCenter;
      uniform float breezeMix,swellMix,breezeSpan;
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
      // Two staggered drifts carry the crests downwind without letting
      // turning flow stretch the surface texture indefinitely.
      float waves(vec2 p,vec2 wind,float scale,float period){
        vec2 across=vec2(-wind.y,wind.x)/max(.05,length(wind));
        float phase=fract(time/period);
        float a=crest((p-wind*(phase-.5)*period*.75)*scale,across);
        float b=crest((p-wind*(fract(phase+.5)-.5)*period*.75)*scale,across);
        return mix(a,b,smoothstep(0.,1.,abs(phase*2.-1.)));
      }
      float driftingPatch(vec2 p,vec2 wind,float scale,float period){
        float phase=fract(time/period);
        vec2 drift=wind*period*.72;
        float a=wash((p-drift*(phase-.5))*scale);
        float b=wash((p-drift*(fract(phase+.5)-.5))*scale);
        return mix(a,b,smoothstep(0.,1.,abs(phase*2.-1.)));
      }
      void main(){
        #include <logdepthbuf_fragment>
        vec3 eye=normalize(cameraPosition-wp);
        float dist=distance(cameraPosition,wp);
        vec2 p=wp.xz;
        float clear=sunThrough(wp),direct=sunlight*shipSun(wp);
        float beam=mix(1.,direct,clear);
        // Glitter needs the disc of the sun itself.
        direct*=clear;
        vec2 fieldUV=(p-center)/breezeSpan+.5;
        vec4 shortWind=texture2D(breeze,fieldUV);
        vec4 longWind=texture2D(swellWind,(p-swellCenter)/breezeSpan+.5);
        vec4 flow=vec4(mix(shortWind.ba,shortWind.rg,breezeMix),
          mix(longWind.ba,longWind.rg,swellMix));
        flow=(flow*255.-128.)/7.;
        float speed=length(flow.xy),oldSpeed=length(flow.zw);
        vec2 along=flow.xy/max(.05,speed),waveDir=flow.zw/max(.05,oldSpeed);
        vec2 across=vec2(-along.y,along.x);
        // Capillary ripples appear in a light breeze, well before the
        // longer waves build. Leave glassy water below the wind grid's
        // first speed increment (1/7 m/s).
        float fineStrength=smoothstep(.15,.45,speed)*min(1.,1.22*speed/(speed+.76));
        float swellStrength=smoothstep(.3,1.6,oldSpeed)*oldSpeed/(oldSpeed+1.65);
        float fine=waves(p,flow.xy,.66,8.);
        float swell=waves(p,flow.zw,.125,18.);
        float rip=fine*fineStrength;
        // Keep shorter, wind-driven chop visible when the fine ripples
        // fall below pixel size at a shallow viewing angle.
        float facets=(driftingPatch(p,flow.xy,.17,12.)-.5)*fineStrength;
        float longWave=swell*swellStrength;
        float chop=1.56*rip+1.28*longWave;
        vec2 slope=along*.61*rip+waveDir*.57*longWave+across*(.15*facets-.17*rip);
        vec3 tilt=mat3(viewMatrix)*vec3(slope.x,0.,slope.y);
        vec2 uv=gl_FragCoord.xy/size+vec2(.15*tilt.x,.53*tilt.z-.18*tilt.y);
        // Filter across the patch of shoreline covered by a rippled pixel.
        // Limit the blur so steep wave edges don't pull in the whole sky.
        vec2 footprint=fwidth(uv)*vec2(textureSize(reflection,0));
        float lod=clamp(log2(max(1.,max(footprint.x,footprint.y))),0.,2.5);
        vec3 ref=textureLod(reflection,uv,lod).rgb;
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
        c*=mix(tint,vec3(.25,.35,.46)+.65*beam,daylight);
        ref*=mix(vec3(.68,.79,.93),vec3(1.),beam);
        float roughness=max(fineStrength,.65*swellStrength);
        c=mix(c,ref,(.22+.76*fresnel)*(1.-.37*roughness)*smoothstep(0.,26.,d));
        // Keep the surface wind legible when the individual crests no
        // longer resolve. The lagging waves provide a weaker background.
        float edge=max(abs(fieldUV.x-.5),abs(fieldUV.y-.5));
        float local=1.-smoothstep(.43,.50,edge);
        float face=dot(eye,vec3(-sunDir.x,sunDir.y,-sunDir.z));
        float glare=smoothstep(.94,.999,face)*direct*daylight;
        float pulse=smoothstep(.12,1.1,speed-oldSpeed);
        float mottling=driftingPatch(p,flow.xy,.007,86.);
        float catspaw=smoothstep(.32,.69,mottling+.12*pulse);
        float patches=fineStrength*(.57+.43*catspaw);
        c*=1.+local*(.82*rip+.68*longWave+.34*facets-patches*(.24+.16*pulse)*(1.-1.75*glare));
        c+=local*patches*glare*vec3(.043,.052,.053);

        // A convergence line collects short, broken facets. Recover the
        // horizontal gradient from screen derivatives to keep the cue in
        // world space when the camera is tilted.
        vec2 px=dFdx(p),py=dFdy(p),wx=dFdx(flow.xy),wy=dFdy(flow.xy);
        float area=px.x*py.y-px.y*py.x;
        float convergence=-(wx.x*py.y-wy.x*px.y+px.x*wy.y-py.x*wx.y)*sign(area)/max(abs(area),.001);
        float seam=local*smoothstep(.005,.024,convergence)*fineStrength*smoothstep(65.,130.,offshore);
        c=mix(c,c*.77+tint*.045*band(.48,wash(p*.061)),seam);
        // A long glancing path breaks into individual facets in the wind.
        vec3 halfway=normalize(eye+sunDir);
        float rough=.026+.063*fineStrength+.023*swellStrength+.045*smoothstep(500.,4000.,dist);
        float variance=rough*rough;
        float nh=clamp(dot(normal,halfway),0.,1.);
        float slopeError=(1.-nh*nh)/variance;
        float glitter=1./((1.+slopeError)*(1.+slopeError));
        float streak=pow(max(0.,dot(normalize(eye.xz),-normalize(sunDir.xz))),60.);
        glitter+=streak*twilight*(.022+.34*band(.16,chop));
        float trail=pow(max(0.,dot(eye,sunDir*vec3(-1.,1.,-1.))),42.);
        c+=directColor()*direct*daylight*(glitter*(2.3+7.*fresnel)+trail*(.12+.92*band(.17,chop)));
        float path=pow(max(0.,dot(eye,moonDir*vec3(-1.,1.,-1.))),90.);
        c+=vec3(.52,.69,1.)*moonlight*path*(.05+.9*band(.17,chop));
        if(rainArea.z>0.){
          float rain=weatherColumn(shower,farShower,rainArea,farRainArea,vec2(p.x,-p.y)).b;
          float speck=wash(p*1.3+time*vec2(6.,4.));
          c=mix(c,c*.52+tint*(vec3(.035,.062,.086)+.28*band(.73,speck)),rain);
        }
        // Crests break only in strong winds, then leave scattered foam on
        // the slower wave field. Use derivatives to soften distant streaks.
        float broken=driftingPatch(p,flow.zw,.077,18.);
        float foam=local*smoothstep(6.4,10.,max(speed,oldSpeed*.87))
          *smoothstep(25.,85.,offshore)*band(.22,chop+.11*longWave)
          *band(.59,broken);
        c=mix(c,tint*vec3(.72,.82,.86),foam*.72);

        float lap=offshore+3.2*longWave+1.5*rip;
        float lace=1.-smoothstep(.3,1.7+fwidth(lap),abs(lap-1.25));
        lace+=.64*(1.-smoothstep(.0,1.3+fwidth(lap),abs(lap-5.)))*band(.09,chop);
        c=mix(c,tint*vec3(.88,1.,.9),lace*(.25+.65*wash(p*.072)));
        gl_FragColor=vec4(haze(c,wp,dist),1.);
        #include <colorspace_fragment>
      }`
  })
}
