// Shader side of the town shadows. townShadows.js draws the atlas. Kept
// apart from it so landscape.js has no import cycle through the clouds.
//
// Each section of buildings has its own depth map from the sun, packed into
// one atlas. The square grid around the camera names up to two sections that
// can shade each cell, so a fragment never searches the whole list.
export const atlasSize=4096
export const cellSize=64,cells=256
// One large map for the streets underfoot, then smaller ones with distance.
export const tiers=[
  {size:2048,count:1,within:350},
  {size:1024,count:8,within:1800},
  {size:512,count:16,within:Infinity}
]
export const slotCount=tiers.reduce((sum,t)=>sum+t.count,0)
// Milan adds its own maps after those, from finest to coarsest, in a second
// square below the first. See milan/shadows.js.
export const citySlots=4
const allSlots=slotCount+citySlots

export const townShadeGLSL=`
  uniform highp sampler2DShadow townDepth;
  uniform sampler2D townCells;
  // Grid centre in x and z, the range of the shadows and their strength.
  uniform vec4 townGrid;
  // World to atlas coordinates and depth. The last row holds metres per texel.
  uniform mat4 townSlots[${allSlots}];
  uniform vec4 townRects[${allSlots}];
  uniform float cityShade;
  // Start some texels off the surface to stop it from shading itself.
  float slotSun(int i,vec3 p,vec3 n,float texels){
    vec4 q=townSlots[i]*vec4(p,1.);
    q.xyz+=mat3(townSlots[i])*n*q.w*texels;
    vec4 r=townRects[i];
    if(any(lessThan(q.xy,r.xy))||any(greaterThan(q.xy,r.zw)))return 1.;
    float z=clamp(q.z,0.,1.);
    // Each lookup compares and blends four texels in hardware.
    vec2 t=1./vec2(textureSize(townDepth,0));
    const float a=.35,b=.95;
    return .25*(textureLod(townDepth,vec3(q.xy+vec2(a,b)*t,z),0.)+textureLod(townDepth,vec3(q.xy+vec2(-b,a)*t,z),0.)+
      textureLod(townDepth,vec3(q.xy+vec2(-a,-b)*t,z),0.)+textureLod(townDepth,vec3(q.xy+vec2(b,-a)*t,z),0.));
  }
  // Share of the sky left open around p, for the soft shade under cloud. Try
  // points in the air above the surface. One inside a building or a crown is
  // behind the depth map, but in front of it when moved a little sunwards.
  float slotSky(int i,vec3 p,vec3 n){
    mat3 turn=mat3(townSlots[i]);
    vec3 base=(townSlots[i]*vec4(p,1.)).xyz;
    // Depth falls towards the sun, along the last row of the turn.
    float back=-20.*length(vec3(turn[0].z,turn[1].z,turn[2].z)),blocked=0.;
    vec4 r=townRects[i];
    for(int k=0;k<8;k++){
      float y=(float(k)-3.5)/4.,a=2.4*float(k),flat_=sqrt(1.-y*y);
      float reach=mix(1.2,5.5,fract(.618*float(k)+.3));
      vec3 q=base+turn*(reach*(n+.95*vec3(flat_*cos(a),y,flat_*sin(a))));
      if(any(lessThan(q.xy,r.xy))||any(greaterThan(q.xy,r.zw)))continue;
      vec2 z=clamp(vec2(q.z,q.z+back),0.,1.);
      blocked+=textureLod(townDepth,vec3(q.xy,z.y),0.)-textureLod(townDepth,vec3(q.xy,z.x),0.);
    }
    return 1.-blocked/8.;
  }
  // The two sections that can shade p, counted from 1, and the strength.
  vec3 townCell(vec3 p){
    if(townGrid.w<=0.)return vec3(0.);
    float d=distance(p.xz,cameraPosition.xz);
    vec2 uv=(p.xz-townGrid.xy)/${cellSize*cells}.+.5;
    if(d>=townGrid.z||any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec3(0.);
    return vec3(textureLod(townCells,uv,0.).rg*255.+.5,townGrid.w*(1.-smoothstep(.75*townGrid.z,townGrid.z,d)));
  }
  // Light that passes the buildings, from 0 to 1: the beam in x, the light of
  // an overcast sky in y. n is the world normal and clear the share of the beam
  // that the clouds let through. Skip whichever light is missing.
  vec2 townLit(vec3 p,vec3 n,float clear){
    vec3 cell=townCell(p);
    int first=int(cell.x),second=int(cell.y);
    vec2 lit=vec2(1.);
    if(first==0)return lit;
    if(clear>.01){
      lit.x=slotSun(first-1,p,n,2.);
      if(second>0&&lit.x>0.)lit.x=min(lit.x,slotSun(second-1,p,n,2.));
    }
    if(clear<.99){
      lit.y=slotSky(first-1,p,n);
      if(second>0)lit.y=min(lit.y,slotSky(second-1,p,n));
    }
    return mix(vec2(1.),lit,cell.z);
  }
  // The same for Milan. slope is the sine of the angle between n and the beam,
  // or -1 for the ground, which is not in the maps and needs no offset. Use the
  // finest map around p and blend into the next one towards its edge.
  vec2 cityLit(vec3 p,vec3 n,float slope,float clear){
    if(cityShade<=0.)return vec2(1.);
    vec2 lit=vec2(0.);
    float left=1.,texels=slope<0.?0.:.5+1.5*slope;
    for(int i=${slotCount};i<${allSlots}&&left>.004;i++){
      vec4 r=townRects[i];
      if(r.z<=r.x)continue;
      vec4 q=townSlots[i]*vec4(p,1.);
      vec2 rim=min(q.xy-r.xy,r.zw-q.xy)/(r.zw-r.xy);
      float w=left*smoothstep(0.,.08,min(rim.x,rim.y));
      if(w<=0.)continue;
      left-=w;
      lit.x+=w*(clear>.01?slotSun(i,p,n,texels):1.);
      // The coarse maps cannot tell a street from the houses beside it.
      float fine=1.-smoothstep(.6,1.6,q.w);
      lit.y+=w*(clear<.99&&fine>0.?mix(1.,slotSky(i,p,n),fine):1.);
    }
    return mix(vec2(1.),lit+left,cityShade);
  }
`

// A sampler without a value reads texture unit 0. If the depth map is there,
// WebGL refuses to draw, so also give the wind maps a value for scenes
// without towns, clouds or wind.
export const emptySamplers=()=>({roofDepth:{value:null},townDepth:{value:null},townCells:{value:null},cloudSun:{value:null},
  leafWind:{value:null},farLeafWind:{value:null}})
