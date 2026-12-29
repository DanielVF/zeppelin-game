import * as T from 'three'
import {bowFront,floorHeight,frontGLSL,frontPosts,head,sidePosts,sill,wallAft,wallSide} from './cabinShell.js'
import {hulls,near} from './cabinRadiance.js'

// One small renderer for everything in the control car. The room is a box
// with a bow window and a band of windows, so a reflection can be traced to the glass, cloth
// or floor it ends on, and sunlight only enters where that box is glazed.
const vec=v=>'vec'+v.length+'('+v.map(x=>x.toFixed(5)).join()+')'
const num=x=>x.toFixed(5)
const midship=1.65,lamps=11,lampMaps=2

function grain(){
 // Tileable smooth noise, for wear on metal, varnish and dope.
 const n=32,data=new Uint8Array(n**3)
 let seed=71
 const next=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>24
 for(let i=0;i<data.length;i++)data[i]=next()
 const map=new T.Data3DTexture(data,n,n,n)
 map.format=T.RedFormat;map.wrapS=map.wrapT=map.wrapR=T.RepeatWrapping
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
const empty=()=>{const t=new T.Data3DTexture(new Uint8Array([255]),1,1,1);t.format=T.RedFormat;t.needsUpdate=true;return t}
const blank=()=>{const t=new T.DataTexture(new Uint8Array(4),1,1);t.needsUpdate=true;return t}
const vectors=n=>({value:Array.from({length:n},()=>new T.Vector3())})

export const uniforms={
 toRoom:{value:new T.Matrix4()},toWorld:{value:new T.Matrix3()},viewer:{value:new T.Vector3()},
 outlook:{value:blank()},glow:{value:empty()},nearby:{value:empty()},grain:{value:null},
 key:{value:new T.Vector3(0,1,0)},keyColor:{value:new T.Color(0)},keyMap:{value:new T.Matrix4()},keyAxes:{value:new T.Matrix3()},
 keySpan:{value:new T.Vector3(1,1,1)},keyDepth:{value:null},keyBlock:{value:blank()},
 clothSky:vectors(5),tones:vectors(8),belly:{value:new T.Vector3()},
 lampAt:vectors(lamps),lampColor:vectors(lamps),lampAim:{value:Array.from({length:lamps},()=>new T.Vector4(0,-1,0,0))},
 lampMap:{value:Array.from({length:lampMaps},()=>new T.Matrix4())},lampDepth:{value:null},lampLevel:{value:0},domes:{value:new T.Vector2()},
 tripod:{value:new T.Vector3()},exposure:{value:1},daylight:{value:1}
}

const vertex=`
 #include <batching_pars_vertex>
 uniform mat4 toRoom;
 varying vec3 at,facing;
 #ifdef FACE
   varying vec2 coord;
 #else
   attribute vec4 tint,finish;
   flat varying vec4 paint,wear;
   varying vec3 stuff;
 #endif
 #ifdef CLOTH
   attribute vec4 seam;
   varying vec4 cell;
 #endif
 void main(){
   #include <batching_vertex>
   mat4 place=modelMatrix;
   #ifdef USE_INSTANCING
     place=modelMatrix*instanceMatrix;
   #endif
   #ifdef USE_BATCHING
     place=modelMatrix*batchingMatrix;
   #endif
   vec4 world=place*vec4(position,1.);
   at=(toRoom*world).xyz;
   mat3 turn=mat3(toRoom)*mat3(place);
   facing=turn*(normal/max(vec3(dot(turn[0],turn[0]),dot(turn[1],turn[1]),dot(turn[2],turn[2])),vec3(1e-12)));
   #ifdef FACE
     coord=uv;
   #else
     // Colours are stored as they look on screen.
     paint=vec4(pow(tint.rgb,vec3(2.2)),tint.a);wear=finish;
     // Wear and wood grain belong to the part, and travel with it.
     #ifdef USE_BATCHING
       stuff=position*vec3(length(turn[0]),length(turn[1]),length(turn[2]));
     #else
       stuff=at;
     #endif
   #endif
   #ifdef CLOTH
     cell=seam;
   #endif
   gl_Position=projectionMatrix*viewMatrix*world;
 }`

const lighting=`
 #define SIDE ${num(wallSide)}
 #define SILL ${num(sill)}
 #define HEAD ${num(head)}
 const vec3 low=${vec([-wallSide,floorHeight,bowFront])},high=${vec([wallSide,1.03,wallAft])};
 uniform vec3 viewer,key,keyColor,keySpan,belly,tripod;
 uniform mat3 toWorld,keyAxes;
 uniform mat4 keyMap,lampMap[${lampMaps}];
 uniform vec3 clothSky[5],tones[8],lampAt[${lamps}],lampColor[${lamps}];
 uniform vec4 lampAim[${lamps}];
 uniform float exposure,daylight,lampLevel;
 uniform vec2 domes;
 uniform sampler2D outlook,keyBlock;
 uniform sampler3D glow,nearby,grain;
 uniform sampler2DShadow keyDepth,lampDepth;
 varying vec3 at,facing;

 ${frontGLSL}
 float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
 float square(float x){return x*x;}

 // Stray light at a point, from a volume of averages and directions. Name the
 // map level in every lookup here, as some drivers unroll loops without it.
 vec3 indirect(vec3 p,vec3 n,float bend){
   vec3 q=clamp((p+n*.1-low)/(high-low),0.,1.);
   q.z=clamp(q.z,.5/16.,1.-.5/16.)/3.;
   vec4 r=textureLod(glow,q,0.),g=textureLod(glow,q+vec3(0.,0.,1./3.),0.),b=textureLod(glow,q+vec3(0.,0.,2./3.),0.);
   vec4 w=vec4(1.,n*bend);
   vec3 mean=vec3(r.x,g.x,b.x);
   return max(vec3(dot(r,w),dot(g,w),dot(b,w)),mean*.16);
 }
 float gap(vec3 p){return textureLod(nearby,(p-${vec(near.low)})/${vec(near.high.map((v,i)=>v-near.low[i]))},0.).r*${num(near.reach)};}
 // How open the space above a surface is, from the nearest things around it.
 float openness(vec3 p,vec3 n){
   float a=gap(p+n*.05)/.05,b=gap(p+n*.13)/.13,c=gap(p+n*.32)/.32;
   return (.45+.55*min(1.,a))*(.55+.45*min(1.,b))*(.62+.38*min(1.,c));
 }

 // Light from a direction outside the car, below the belly of the hull.
 vec3 outside(vec3 r,float blur){
   vec3 w=toWorld*r;
   vec2 uv=vec2(atan(w.x,-w.z)*.1591549+.5,asin(clamp(w.y,-1.,1.))*.3183099+.5);
   vec3 c=textureLod(outlook,uv,clamp(log2(blur*20.+.01),0.,4.)).rgb;
   float edge=.03+blur*.5,hid=0.;
   ${hulls.map(({at,axes})=>`{
     vec3 a=${vec(at.map((v,i)=>-v/axes[i]))},b=r*${vec(axes.map(v=>1/v))};
     float k=-dot(a,b)/dot(b,b);
     if(k>0.)hid=max(hid,1.-smoothstep(1.-edge,1.+edge,length(a+b*k)));
   }`).join('')}
   return mix(c,belly,hid);
 }
 float post(float u,float blur){return .05/(.05+blur)*(1.-smoothstep(.03,.07+1.5*blur,abs(u)));}
 // Trace a reflection to where it leaves the room. Rough metal sees a wide
 // cone, so window edges, posts and corners soften with distance.
 vec3 surroundings(vec3 p,vec3 r,float rough){
   r=mix(vec3(-1.),vec3(1.),step(0.,r))*max(abs(r),vec3(1e-4));
   vec3 t=max((mix(low,high,step(0.,r))-p)/r,vec3(0.)),a=abs(r);
   float ahead=toFront(p.xz,r.xz);
   bool aft=r.z>0.&&t.z<ahead;
   if(!aft)t.z=ahead;
   float wall=min(t.x,t.z),reach=min(wall,t.y),cone=1.1*rough*rough,blur=.01+reach*cone;
   vec3 h=p+r*reach;
   float side=smoothstep(-1.,1.,(t.z-t.x)*min(a.x,a.z)/(blur*1.6));
   float level=smoothstep(-1.,1.,(t.y-wall)*min(a.y,max(a.x,a.z))/(blur*1.6));
   vec3 roof=mix(tones[4],h.x>0.?tones[6]:tones[5],smoothstep(.9,2.1,abs(h.x)));
   vec3 end=r.y>0.?roof:tones[7];
   if(level<=0.)return end;
   float y=p.y+r.y*wall;
   float glass=smoothstep(SILL-blur,SILL+blur,y)-smoothstep(HEAD-blur,HEAD+blur,y);
   glass*=1.-.35*post((y-.4)*2.,blur);
   float u=p.x+r.x*t.z,v=p.z+r.z*t.x,sides=glass,bow=aft?0.:glass;
   ${sidePosts.map(z=>`sides*=1.-.85*post(v-${num(z+midship)},blur);`).join('')}
   ${frontPosts.slice(1,-1).map(x=>`bow*=1.-.85*post(u-(${num(x)}),blur);`).join('')}
   vec3 c=mix(aft?tones[3]:tones[2],r.x>0.?tones[1]:tones[0],side);
   c=mix(c,roof,smoothstep(.55,.85,y));
   glass=mix(bow,sides,side);
   if(glass>0.)c=mix(c,outside(r,cone),glass);
   return mix(end,c,level);
 }

 // Sunlight or moonlight that clears the hull above the car.
 float pastHull(vec3 p){
   float sun=1.;
   ${hulls.map(({at,axes})=>`{
     const vec3 shrink=${vec(axes.map(v=>1/v))};
     vec3 a=(p-${vec(at)})*shrink,b=key*shrink;
     float k=-dot(a,b)/dot(b,b);
     vec3 c=a+b*k;
     float d=length(c);
     if(k>0.)sun=min(sun,smoothstep(-.2,.2,(d-1.)*d/max(length(c*shrink),1e-4)));
   }`).join('')}
   return sun;
 }
 const vec2 disc[16]=vec2[](${Array.from({length:16},(_,i)=>{const r=Math.sqrt((i+.5)/16),a=i*2.39996;return vec([r*Math.cos(a),r*Math.sin(a)])}).join()});
 float unpackDepth(vec4 c){return dot(c.rgb,vec3(1.,1./255.,1./65025.));}
 // Shadows from posts, consoles and hands. A half-degree sun blurs each one
 // by its own distance, so first find how far away the shadow starts.
 float castShadow(vec3 p,vec3 n,float reach){
   vec3 q=(keyMap*vec4(p+n*.0025,1.)).xyz,l=keyAxes*n;
   vec2 slope=l.xy/max(-l.z,.12);
   slope*=min(1.,5./max(length(slope),1e-4));
   float search=.005+.0047*reach,found=0.,away=0.;
   for(int i=0;i<8;i++){
     vec2 o=disc[i*2+i/4]*search;
     float z=(q.z+(dot(slope,o)-.0025)/keySpan.z)-unpackDepth(textureLod(keyBlock,q.xy+o/keySpan.xy,0.));
     if(z>0.){found+=1.;away+=z;}
   }
   // The search can miss thin posts, but those all stand at the glass. Never
   // go narrower than a step of the map, or low sun shows a comb.
   float radius=.0044+.0047*(found>0.?away/found*keySpan.z:reach),lit=0.;
   // Turn the pattern from pixel to pixel, so fine lattice blurs to a tone.
   float a=6.2832*fract(52.98292*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
   mat2 spin=radius*mat2(cos(a),sin(a),-sin(a),cos(a));
   for(int i=0;i<16;i++){
     vec2 o=spin*disc[i];
     lit+=textureLod(keyDepth,vec3(q.xy+o/keySpan.xy,q.z+(dot(slope,o)-.0025)/keySpan.z),0.);
   }
   return lit/16.;
 }
 float keyLight(vec3 p,vec3 n){
   if(dot(n,key)<=0.||keyColor.r+keyColor.b<=0.)return 0.;
   vec2 s=mix(vec2(-1.),vec2(1.),step(0.,key.xz))*max(abs(key.xz),vec2(1e-4));
   vec2 t=(mix(low.xz,high.xz,step(0.,key.xz))-p.xz)/s;
   float ahead=toFront(p.xz,key.xz);
   if(key.z>0.&&t.y<min(t.x,ahead))return 0.;
   float reach=max(0.,min(t.x,key.z>0.?min(t.y,ahead):ahead)),y=p.y+key.y*reach,w=.004+.0047*reach;
   float sun=smoothstep(SILL-w,SILL+w,y)-smoothstep(HEAD-w,HEAD+w,y);
   if(sun<=0.)return 0.;
   sun*=pastHull(p);
   return sun<=0.?0.:sun*castShadow(p,n,reach);
 }

 float lampShadow(int i,vec3 p,vec3 n){
   if(i>=${lampMaps})return 1.;
   vec3 away=lampAt[i]-p;
   float reach=length(away);
   vec4 q=lampMap[i]*vec4(p+n*(.008+.026*reach*(1.-max(0.,dot(n,away)/reach))),1.);
   if(q.w<=.02)return 1.;
   vec3 c=q.xyz/q.w;
   vec2 rim=min(c.xy,1.-c.xy);
   float inside=smoothstep(0.,.02,min(rim.x,rim.y));
   if(inside<=0.)return 1.;
   float lit=0.;
   for(int k=0;k<8;k++){
     vec2 uv=c.xy+disc[k*2]*.0026;
     lit+=textureLod(lampDepth,vec3((clamp(uv.x,.002,.998)+float(i))*${num(1/lampMaps)},uv.y,c.z-.00012),0.);
   }
   return mix(1.,lit/8.,inside);
 }

 // Reflectance of a rough surface under even light, after Karis.
 vec2 sheen(float rough,float nv){
   vec4 r=rough*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);
   float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;
   return vec2(-1.04,1.04)*a+r.zw;
 }
 float highlight(vec3 n,vec3 v,vec3 l,float alpha){
   vec3 h=normalize(v+l);
   float a2=alpha*alpha,nh=max(dot(n,h),0.),d=nh*nh*(a2-1.)+1.;
   float nl=max(dot(n,l),1e-3),nv=max(dot(n,v),1e-3),k=alpha*.5;
   return a2/(d*d)*.25/((nl*(1.-k)+k)*(nv*(1.-k)+k));
 }
 void addLights(vec3 p,vec3 n,vec3 v,float alpha,inout vec3 matt,inout vec3 shine){
   float sun=keyLight(p,n);
   if(sun>0.){
     vec3 c=keyColor*sun*dot(n,key);
     matt+=c;shine+=c*highlight(n,v,key,max(alpha,.05));
   }
   for(int i=0;i<${lamps};i++){
     if(lampColor[i].r<=0.)continue;
     vec3 l=lampAt[i]-p;
     float d2=dot(l,l),d=sqrt(d2);
     l/=d;
     // Give each bulb some size, so nearby cloth glows without a hard edge.
     float face=(dot(n,l)+.06)/1.06,aim=dot(-l,lampAim[i].xyz);
     if(face<=0.)continue;
     float cone=smoothstep(lampAim[i].w-.22,lampAim[i].w+.22,aim);
     if(cone<=0.)continue;
     vec3 c=lampColor[i]*(face*cone/(d2+.012)*square(max(0.,1.-square(d2/64.))));
     if(luma(c)<.0008)continue;
     c*=lampShadow(i,p,n);
     matt+=c;shine+=c*highlight(n,v,l,min(1.,alpha+.02/d));
   }
 }
 // Highlights roll off softly to white, as in the film used outdoors.
 vec3 expose(vec3 c){
   c=max(c,vec3(0.))*exposure;
   float v=luma(c),f=1.-exp(-1.12*v-.25*v*v);
   vec3 rolled=1.-exp(-1.12*c-.25*c*c);
   return mix(c*(f/max(v,1e-5)),rolled,.65);
 }`

const solid=`
 ${lighting}
 flat varying vec4 paint,wear;
 varying vec3 stuff;
 void main(){
   vec3 n=normalize(facing),v=normalize(viewer-at);
   #ifdef DOUBLE_SIDED
     if(!gl_FrontFacing)n=-n;
   #endif
   float worn=texture(grain,stuff*vec3(.9,.9,.8)).r-.5,fine=texture(grain,stuff*vec3(5.1,4.3,4.7)).r-.5;
   float metal=paint.a,rough=clamp(wear.x+(worn*.8+fine*.5)*wear.y,.08,1.);
   vec3 base=paint.rgb*(1.+(worn*.4+fine*.1)*wear.y);
   if(wear.w>.1&&wear.w<.45){
     // Wood grain, along the length of each board.
     vec3 along=wear.w<.25?vec3(.9,13.,13.):vec3(13.,.9,13.);
     float line=texture(grain,stuff*along+worn).r-.5;
     base*=1.+.9*line+.25*fine;rough+=.1*line;
   }
   // Tiny curved parts turn through many normals in one pixel.
   vec3 dx=dFdx(n),dy=dFdy(n);
   float alpha=sqrt(min(1.,square(rough*rough)+min(.3,.5*(dot(dx,dx)+dot(dy,dy)))));
   rough=sqrt(alpha);
   float open=openness(at,n);
   #ifdef FLOOR
     // Feet of the tripod and the shade below the camera.
     vec2 stand=at.xz-tripod.xy;
     open*=1.-.5*tripod.z*exp(-dot(stand,stand)*2.6);
   #endif
   vec3 r=reflect(-v,n);
   float nv=max(dot(n,v),.02);
   // Eyes open up to the shaded side of things on a bright day.
   float adapted=1.+.9*daylight;
   vec3 matt=indirect(at,n,.667)*open*adapted,shine=vec3(0.);
   // Nearby parts hide the far side of the room from a reflection.
   float sight=min(1.,gap(at+n*.02+r*.17)/.13);
   float seen=sight*sqrt(open);
   vec3 mirror=surroundings(at,r,rough);
   if(seen<.97)mirror=mix(indirect(at,r,.8)*.45,mirror,seen);
   mirror*=mix(1.,adapted,.45*metal);
   vec3 lit=vec3(0.);
   addLights(at,n,v,alpha,lit,shine);
   vec3 f0=mix(vec3(.04),base,metal);
   vec2 e=sheen(rough,nv);
   vec3 c=base*(1.-metal)*(matt+lit)+(f0*e.x+e.y*(.3+.7*metal))*mirror+shine*mix(vec3(.04),base,metal);
   // Lamp glass: milky by day and a dull glow at night. The panel lamps never
   // go out, and each dome lamp has a switch.
   float on=wear.w>.5?.55-.45*lampLevel:wear.w>.46?(at.z>2.?domes.y:domes.x):.3*lampLevel;
   c+=wear.z*paint.rgb*on*2.6;
   gl_FragColor=vec4(expose(c),1.);
   #include <colorspace_fragment>
 }`

const fabric=`
 ${lighting}
 flat varying vec4 paint,wear;
 varying vec4 cell;
 void main(){
   vec3 n=normalize(facing),v=normalize(viewer-at);
   if(dot(n,v)<0.)n=-n;
   vec3 o=-n,o2=o*o;
   float cloudy=texture(grain,at*.55).r-.5,brushed=texture(grain,at*vec3(2.2,7.,2.2)).r-.5;
   float thread=1.+.16*cloudy+.12*brushed;
   // Cloth is doubled and doped again where it is laid over a batten.
   vec2 edge=min(cell.xy,cell.zw-cell.xy);
   float tape=1.-smoothstep(.016,.021,min(edge.x,edge.y));
   float dense=thread*(1.-.42*tape)*(1.-.16*exp(-min(edge.x,edge.y)*13.));
   // The bulkhead is an inside wall and only sees the chart room.
   bool aft=at.z>4.4&&o2.z>.5;
   vec3 sky=aft?clothSky[3]:o2.x*clothSky[o.x>0.?1:0]+o2.z*clothSky[2]+o2.y*clothSky[4];
   sky*=1.-.38*o2.y; // The roof is laid double.
   float sun=aft?0.:max(0.,dot(o,key));
   if(sun>0.&&keyColor.r+keyColor.b>0.){
     // Some of the beam goes nearly straight through the weave.
     float through=pow(max(0.,dot(-v,key)),24.);
     sky+=keyColor*pastHull(at)*(1.-.38*o2.y)*(sun*.62+sun*through*1.8);
   }
   vec3 passed=paint.rgb*vec3(.78,.66,.52)*dense*sky;
   vec3 lit=vec3(0.),shine=vec3(0.);
   addLights(at,n,v,.45,lit,shine);
   vec3 c=passed+paint.rgb*(.6-.1*tape)*(1.+.12*brushed)*(indirect(at,n,.667)*openness(at,n)+lit)+shine*.02;
   gl_FragColor=vec4(expose(c),1.);
   #include <colorspace_fragment>
 }`

// Printed faces keep their contrast. Room light tints them, within limits.
// At night only a trace of luminous paint is left beside the lamps.
const face=`
 ${lighting}
 varying vec2 coord;
 uniform sampler2D map;
 uniform vec4 legible;
 void main(){
   vec3 n=normalize(facing),v=normalize(viewer-at);
   if(dot(n,v)<0.)n=-n;
   vec3 lit=indirect(at,n,.667)*openness(at,n),shine=vec3(0.);
   addLights(at,n,v,.3,lit,shine);
   lit*=exposure;
   float level=max(luma(lit),1e-4);
   vec3 tone=mix(vec3(1.),lit/level,.42)*mix(legible.x*mix(1.,legible.w,lampLevel),legible.y,1.-exp(-level*1.15));
   vec3 c=texture2D(map,coord).rgb*tone;
   // A little gloss, never enough to grey the black behind the lettering.
   vec3 gloss=shine*.25+.05*exposure*surroundings(at,reflect(-v,n),.32)*pow(1.-abs(dot(n,v)),3.);
   c+=legible.z*min(gloss,vec3(.012));
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
 }`

// Glass only adds a reflection. Work out what that adds to the landscape as
// displayed, so bright scenery stays as clear as with no pane at all.
const glass=`
 ${lighting}
 flat varying vec4 paint,wear;
 void main(){
   vec3 n=normalize(facing),v=normalize(viewer-at);
   if(dot(n,v)<0.)n=-n;
   vec3 r=reflect(-v,n);
   float fresnel=wear.w+(1.-wear.w)*pow(1.-dot(n,v),5.);
   vec3 c=surroundings(at,r,.1),bulbs=vec3(0.);
   for(int i=0;i<${lampMaps};i++){
     vec3 l=lampAt[i]-at;
     float d=length(l),off=acos(clamp(dot(l/d,r),-1.,1.))*d;
     bulbs+=lampColor[i]*(9.*exp(-off*off*900.)+.5*exp(-off*off*40.));
   }
   c=expose(c)*min(fresnel,.6)*(.7-.2*daylight)+expose(bulbs*fresnel);
   vec3 behind=wear.y>.5?vec3(.012):min(outside(-v,.02),vec3(1.));
   vec3 total=behind*(1.-fresnel)+c;
   gl_FragColor=linearToOutputTexel(vec4(max(total,behind),1.));
   gl_FragColor.rgb-=linearToOutputTexel(vec4(behind,1.)).rgb;
 }`

const make=(name,fragmentShader,options={})=>Object.assign(new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,...options}),{name})
export const surfaces={
 solid:make('cabin',solid),
 floor:make('cabin floor',solid,{defines:{FLOOR:1}}),
 drape:make('cabin curtain',solid,{side:T.DoubleSide}),
 cloth:make('cabin cloth',fabric,{defines:{CLOTH:1},side:T.DoubleSide}),
 glass:make('cabin glass',glass,{side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,blending:T.CustomBlending,
   blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation})
}
// `legible` holds the dimmest and brightest a face may get, its gloss,
// and how much of the dimmest level is left at night.
export function printed(name,map,[dim,bright,gloss,night=.34]=[.6,1.02,1]){
 return make(name,face,{defines:{FACE:1},uniforms:{...uniforms,map:{value:map},legible:{value:new T.Vector4(dim,bright,gloss,night)}},side:T.DoubleSide})
}
export function startShader(){uniforms.grain.value??=grain()}

// Depth seen from a lamp or the sun. Colour repeats it, because WebGL can't
// both compare and read one depth texture.
export const caster=new T.ShaderMaterial({side:T.DoubleSide,vertexShader:`
 #include <batching_pars_vertex>
 void main(){
   #include <batching_vertex>
   vec4 p=vec4(position,1.);
   #ifdef USE_INSTANCING
     p=instanceMatrix*p;
   #endif
   #ifdef USE_BATCHING
     p=batchingMatrix*p;
   #endif
   gl_Position=projectionMatrix*modelViewMatrix*p;
 }`,fragmentShader:`
 void main(){
   vec3 c=fract(min(gl_FragCoord.z,.999999)*vec3(1.,255.,65025.));
   gl_FragColor=vec4(c-c.yzz*vec3(1./255.,1./255.,0.),1.);
 }`})
