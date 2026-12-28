import * as T from 'three'
import {Assembly} from './assembly.js'
import {finEdge,finTip,hullRadius} from './cab.js'
import {addCabins,cabinSurfaces} from './cabinExterior.js'
import {bladePitch,propBlur} from './propBlur.js'
import {charcoal,dopedSkin,facets,fittings,panelWidth,skinLight} from './shipSkin.js'

// The airship: a rigid hull of duralumin girders under doped cotton, two cars
// below the keel, and four open engine boats like those of the ships built
// before 1914. Bow towards -z, metres from the middle of the hull.
const {PI,sin,cos,sqrt,min,max,abs,hypot}=Math
const alloy='#b3b9ba',tube='#8f999d',wire='#6e777b',iron='#474d50',copper='#a5663f',rust='#6d5548'
const walnut='#573826',ash='#9c7850',plank='#7a5b3e',core='#23282b',leather='#4a3527',dark='#2b3033',vent='#aeb3b2'
const surfaces=new Map([
  ...cabinSurfaces.map(([color,...surface])=>[color,surface]),
  [alloy,[.38,.85]],[tube,[.42,.8]],[wire,[.5,.6]],[iron,[.5,.6]],[copper,[.35,.85]],[rust,[.75,.35]],
  [walnut,[.32,0]],[ash,[.32,0]],[plank,[.7,0]],[core,[.6,.3]],[leather,[.6,0]],[dark,[.75,0]],['#8f7a55',[.85,0]],['#d3d6d4',[.5,.5]],[vent,[.5,.6]],
  [charcoal,[.45,.06]],['other',[.6,.2]]
])

// A grid of points with normals and skin coordinates, as triangles.
function sheet(grids){
  const position=[],normal=[],skin=[],index=[]
  for(const {rows,columns,at,flip} of grids){
    const base=position.length/3
    for(let i=0;i<=rows;i++)for(let j=0;j<=columns;j++){
      const v=at(i,j)
      position.push(...v.p);normal.push(...v.n);skin.push(...v.skin)
      if(!i||!j)continue
      const d=base+i*(columns+1)+j,c=d-1,b=d-columns-1,a=b-1
      index.push(...flip?[a,b,d,a,d,c]:[a,d,b,a,c,d])
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
  geometry.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
  geometry.setAttribute('skin',new T.Float32BufferAttribute(skin,4))
  geometry.setIndex(index)
  return geometry
}

// Stations along the hull, closer together where it curves most.
const stations=[-75,-74.92,-74.8,-74.6,-74.3,-73.9,-73.4,-72.7,-71.8,-70.6,-69,-67]
for(let z=-65;z<=66;z+=2.5)stations.push(z)
stations.push(68,70,71.5,73,74,75)
const slope=z=>(hullRadius(z+.05)-hullRadius(z-.05))/(z>-74.95&&z<74.95 ? .1 : .05)
const middle=i=>(i-facets/4)*2*PI/facets

// Flat panels between the girders. Each has corners of its own, so the light
// changes in one clean step from panel to panel.
export function hullGeometry(){
  const half=PI/facets
  return sheet(Array.from({length:facets},(_,f)=>({rows:stations.length-1,columns:1,flip:true,at:(i,j)=>{
    const z=stations[i],r=hullRadius(z)*1.004,a=middle(f)+(j?half:-half),s=slope(z)*cos(half)
    const l=hypot(1,s),m=middle(f)
    return {p:[r*cos(a),r*sin(a),z],n:[cos(m)/l,sin(m)/l,-s/l],skin:[z,f+j,panelWidth(z),0]}
  }})))
}
// Lift a point off the hull at this angle from the horizontal.
const onHull=(angle,z,off=0)=>{
  const r=hullRadius(z)*1.004*cos(PI/facets)+off
  return [r*cos(angle),r*sin(angle),z]
}

// Thickness of a fin: a rounded nose, fullest a third of the way back.
const hinge=63
const forward=h=>{
  let a=36,b=60
  for(let i=0;i<24;i++){const m=(a+b)/2;finEdge(m)<h?a=m:b=m}
  return h>=17.59?60:(a+b)/2
}
export function finThickness(z,h){
  const front=forward(h),c=min(1,max(0,(z-front)/(finTip-front)))
  const root=.26+.72*min(1,max(0,(17.6-h)/12))
  const tip=sqrt(max(0,1-(max(0,h-16.9)/.7)**2))
  return max(.02,root*tip*min(1,2.6*sqrt(c)*(1-.35*c)-.02)*(c<.33?1:1-.93*((c-.33)/.67)**1.25))
}
const finFront=37.2
// Fin 0 stands up, 1 points to starboard, 2 down and 3 to port.
const place=(i,z,h,w)=>[[w,h,z],[h,-w,z],[-w,-h,z],[-h,w,z]][i]
export function finGeometry(i,moving){
  const columns=moving?8:20,rows=18,from=moving?hinge+.12:finFront,to=moving?finTip:hinge
  return sheet([1,-1].map(side=>({rows:columns,columns:rows,flip:side>0,at:(a,b)=>{
    const z=from+(to-from)*a/columns,low=moving?hullRadius(z)+.12:hullRadius(z)-.5
    // Crowd the rows towards the leading edge and the tip.
    const v=1-(1-b/rows)**2,h=low+(finEdge(z)-.004-low)*v,e=.04
    const w=finThickness(z,h)
    const dz=(finThickness(z+e,h)-finThickness(z-e,h))/(2*e),dh=(finThickness(z,h+e)-finThickness(z,h-e))/(2*e)
    const l=hypot(1,min(4,abs(dz)),min(4,abs(dh)))
    const n=[side/l,-min(4,max(-4,dh))/l,-min(4,max(-4,dz))/l]
    return {p:place(i,z-(moving?hinge:0),h,side*w/2),n:place(i,n[2],n[1],n[0]),skin:[z,h,1,1]}
  }})))
}

// A gangway runs along the belly between the cars, in a keel of its own.
const keelFront=-48,keelBack=36
export function keelGeometry(){
  const cut=[]
  for(let z=keelFront;z<keelBack;z+=1)cut.push(z)
  cut.push(keelBack)
  const section=z=>{
    const r=hullRadius(z),end=min(1,max(0,min((z-keelFront)/9,(keelBack-z)/9)))
    // Both ends draw in to a point, like the stem of a boat.
    const full=end*(2-end),wide=.15+2.25*full,deep=T.MathUtils.lerp(-r+.03,-11.68,full)
    return [[wide,-sqrt(r*r-wide*wide)+.35*full+.03],[.04+.46*full,deep],[-.04-.46*full,deep],[-wide,-sqrt(r*r-wide*wide)+.35*full+.03]]
  }
  return sheet([0,1,2].map(k=>({rows:cut.length-1,columns:1,at:(i,j)=>{
    const z=cut[i],s=section(z),a=s[k],b=s[k+1],l=hypot(b[0]-a[0],b[1]-a[1])
    const n=[(b[1]-a[1])/l,-(b[0]-a[0])/l]
    return {p:[...s[k+j],z],n:n[1]>0?[-n[0],-n[1],0]:[...n,0],skin:[z,k+j,l,2]}
  }})))
}

// An open boat of sheet aluminium, about six metres long, with a six-cylinder
// Maybach standing in it. The crew climbed down a ladder from the hull.
const boat=[[-3.5,.1,.05,-.42,.3],[-3.1,.44,.24,-.74,.23],[-2.4,.76,.5,-.98,.17],[-1.2,.88,.62,-1.08,.13],
  [1.4,.88,.62,-1.08,.13],[2.4,.76,.52,-.97,.16],[3.1,.52,.34,-.74,.21],[3.5,.34,.22,-.54,.25]]
const breadth=(t,k)=>{
  const i=max(1,boat.findIndex(s=>s[0]>=t)),a=boat[i-1],b=boat[i]
  return a[k]+(b[k]-a[k])*(t-a[0])/(b[0]-a[0])
}
function engineBoat(b,x,y,z,side){
  const at=(u,v,w)=>[x+u,y+v,z+w]
  // Bare sheets: the sheer strake, the side, then the turn of the bilge.
  const ring=([w,top,bottom,deep,rim])=>[[top,rim],[top*.985,rim-.26],[top*.94,deep*.55],[bottom,deep],[0,deep-.05]].map(([u,v])=>[u,v,w])
  const rings=boat.map(ring)
  for(let i=1;i<rings.length;i++)for(let k=1;k<5;k++)for(const s of [-1,1]){
    const [p,q,r,t]=[rings[i-1][k-1],rings[i-1][k],rings[i][k],rings[i][k-1]].map(([u,v,w])=>at(s*u,v,w))
    b.face(alloy,p,q,r,t)
  }
  // Transom, floor and the inside of the shell in shadow.
  const last=rings.at(-1)
  b.face(alloy,...last.map(([u,v,w])=>at(u,v,w)),...last.slice(0,-1).toReversed().map(([u,v,w])=>at(-u,v,w)))
  for(let i=2;i<boat.length-1;i++){
    const [a,c]=[boat[i-1],boat[i]].map(s=>[s[1]*.9,-.8,s[0]])
    b.face(plank,at(-a[0],a[1],a[2]),at(a[0],a[1],a[2]),at(c[0],c[1],c[2]),at(-c[0],c[1],c[2]))
  }
  for(const s of [-1,1]){
    for(let i=1;i<rings.length;i++){
      b.rod(tube,.045,at(s*rings[i-1][0][0],rings[i-1][0][1],rings[i-1][0][2]),at(s*rings[i][0][0],rings[i][0][1],rings[i][0][2]))
      b.rod(alloy,.022,at(s*rings[i-1][1][0]*1.01,rings[i-1][1][1],rings[i-1][1][2]),at(s*rings[i][1][0]*1.01,rings[i][1][1],rings[i][1][2]))
    }
    // Pressed ribs up the sides.
    for(let w=-2.7;w<3;w+=.6){
      const top=breadth(w,1),bottom=breadth(w,2),deep=breadth(w,3),rim=breadth(w,4)
      b.rod(alloy,.024,at(s*top*.99,rim-.26,w),at(s*top*.95,deep*.55,w))
      b.rod(alloy,.024,at(s*top*.95,deep*.55,w),at(s*(bottom+.01),deep-.005,w))
    }
    // Ash skids for landing on a meadow or on the lake.
    b.rod(charcoal,.05,at(s*.36,-1.24,-2.3),at(s*.36,-1.24,2.2))
    b.rod(charcoal,.05,at(s*.36,-1.24,-2.3),at(s*.2,-.9,-3))
    for(const w of [-2,-.7,.7,1.9])b.rod(tube,.03,at(s*.36,-1.24,w),at(s*.42,-1,w))
  }
  // Crankcase, cylinders with their water jackets, valve gear and pipes.
  b.rod(alloy,.27,at(0,-.42,-1.45),at(0,-.42,1.15))
  b.box(alloy,...at(0,-.22,-.15),.5,.2,2.5)
  for(const w of [-1,.95])b.box(iron,...at(0,-.58,w),1.3,.1,.16)
  for(let i=0;i<6;i++){
    const w=-1.2+i*.42
    b.rod(iron,.155,at(0,-.14,w),at(0,.36,w))
    b.rod(copper,.168,at(0,.02,w),at(0,.27,w))
    b.rod(iron,.09,at(0,.36,w),at(0,.44,w))
    b.rod(tube,.016,at(-side*.13,-.1,w+.09),at(-side*.13,.47,w+.09))
    b.rod(rust,.05,at(side*.1,.3,w),at(side*.36,.3,w))
  }
  b.rod(tube,.03,at(0,.5,-1.35),at(0,.5,1.05))
  b.rod(alloy,.06,at(-side*.27,.2,-1.3),at(-side*.27,.2,1))
  b.rod(rust,.085,at(side*.38,.3,-1.3),at(side*.38,.3,1.35))
  b.rod(rust,.085,at(side*.38,.3,1.35),at(side*1.05,.5,1.75))
  b.rod(rust,.1,at(side*1.05,.5,1.75),at(side*1.12,.56,2.75))
  // Flywheel, gear case, and the shaft over the stern on a pair of legs.
  b.rod(iron,.4,at(0,-.36,1.22),at(0,-.36,1.33))
  b.box(alloy,...at(0,-.18,1.62),.36,.72,.36)
  b.rod(tube,.06,at(0,0,1.6),at(0,0,4.75))
  b.rod(alloy,.14,at(0,0,3.35),at(0,0,3.75))
  for(const s of [-1,1]){
    b.rod(tube,.04,at(s*.36,.2,3.3),at(0,0,3.6))
    b.rod(tube,.035,at(s*.3,-.5,3.4),at(0,0,3.6))
  }
  // The radiator stands across the bow, with the tanks behind it.
  b.box(core,...at(0,.36,-2.3),1.02,.86,.1)
  for(const [u,v,w,h] of [[0,.82,1.14,.12],[0,-.1,1.14,.1],[-.54,.36,.07,.9],[.54,.36,.07,.9]])b.box(alloy,...at(u,v,-2.3),w,h,.16)
  for(let i=-3;i<=3;i++)b.box(iron,...at(i*.14,.36,-2.355),.018,.8,.02)
  b.rod(copper,.035,at(.3,.84,-2.24),at(.2,.5,-1.3))
  b.rod(alloy,.2,at(-.52,-.42,-1.95),at(.52,-.42,-1.95))
  b.rod(copper,.13,at(-side*.5,-.3,1.3),at(-side*.5,-.3,1.95))
  b.box(leather,...at(-side*.45,-.42,.4),.36,.1,.4)

  // Streamlined struts and crossed wires carry the car.
  const outer=[side*9.75-x,-4.1-y],inner=[side*5.3-x,-8.7-y]
  for(const w of [-2.3,2.3]){
    const u=breadth(w,1),rim=breadth(w,4)
    b.rod(tube,.075,at(side*u,rim,w),at(...outer,w*1.15))
    b.rod(tube,.075,at(-side*u,rim,w),at(...inner,w*1.15))
    b.rod(tube,.05,at(-side*u,rim,w),at(...outer,w*1.15))
    b.rod(wire,.022,at(side*u,rim,w),at(...outer,-w*1.15))
    b.rod(wire,.022,at(-side*u,rim,w),at(...inner,-w*1.15))
    b.rod(wire,.026,at(side*u,rim,w),at(side*9.9-x,-3-y,w*3.6))
  }
  // A ladder up to a hatch in the middle of a panel.
  const angle=side>0?-PI/6:PI*7/6,foot=at(-side*.8,.12,.1),head=onHull(angle,z+.1,-.05)
  for(const w of [-.2,.2])b.rod(alloy,.026,[foot[0],foot[1],foot[2]+w],[head[0],head[1],head[2]+w])
  const rungs=9
  for(let i=1;i<rungs;i++){
    const p=foot.map((v,k)=>v+(head[k]-v)*i/rungs)
    b.rod(alloy,.018,[p[0],p[1],p[2]-.2],[p[0],p[1],p[2]+.2])
  }
  const corner=(up,dz,off)=>{
    const [u,v]=onHull(angle,z+.1+dz,off)
    return [u-sin(angle)*up,v+cos(angle)*up,z+.1+dz]
  }
  const frame=[[-.6,-.5],[-.6,.5],[.6,.5],[.6,-.5]]
  b.face(dark,...frame.map(([a,w])=>corner(a,w,.03)))
  frame.forEach(([a,w],i)=>b.rod(alloy,.045,corner(a,w,.04),corner(...frame[(i+1)%4],.04)))
}

// Two blades of laminated walnut and ash, twisted along their length.
const blade=[[.12,.2,.2],[.5,.3,.17],[1.1,.44,.13],[1.8,.53,.095],[2.5,.51,.07],[3.1,.42,.05],[3.55,.3,.036],[3.82,.17,.025],[3.93,.04,.015]]
function propeller(turn){
  const b=new Assembly(surfaces),strips=6
  const point=([r,chord,thick],s,j,face)=>{
    const c=j/strips-.5,pitch=bladePitch(r)
    const u=c*chord,w=face*thick*(.5-2*c*c)
    // The leading edge goes first, and forward.
    const [p,q]=[u*cos(pitch)+w*sin(pitch),u*sin(pitch)-w*cos(pitch)]
    return [s*turn*p,s*r,q]
  }
  for(const s of [-1,1])for(let i=1;i<blade.length;i++)for(let j=1;j<=strips;j++)for(const face of [-1,1]){
    const [a,c]=[blade[i-1],blade[i]],metal=i>=blade.length-2
    b.face(metal?alloy:j%2?walnut:ash,point(a,s,j-1,face),point(a,s,j,face),point(c,s,j,face),point(c,s,j-1,face))
  }
  return b
}
// The hub looks the same at any speed, so it stays with the ship.
function propHub(b,x,y,z){
  b.rod(ash,.21,[x,y,z-.13],[x,y,z+.13])
  b.rod(alloy,.17,[x,y,z-.18],[x,y,z+.18])
  b.rod(alloy,.07,[x,y,z+.18],[x,y,z+.34])
}
// The laminations run together as the blades spin. The tips are sheathed.
const spun=new T.Color(walnut).lerp(new T.Color(ash),.5)
export const sweptBlade=blade.map((b,i)=>[...b,i>=blade.length-3?alloy:spun])

// Gear under the bow, in full view from the bridge: the doors that drop the
// landing ropes, two panes for a lookout, the mooring cable, and handling
// lines looped from patch to patch.
const manila='#8f7a55',patch='#d3d6d4'
function bowGear(b){
  const belly=(x,z,off)=>[x,-hullRadius(z)*1.004*cos(PI/facets)-off,z]
  const panel=(color,x,z,w,l,off)=>b.face(color,belly(x-w/2,z-l/2,off),belly(x-w/2,z+l/2,off),belly(x+w/2,z+l/2,off),belly(x+w/2,z-l/2,off))
  const frame=(x,z,w,l,r)=>{
    const rim=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>belly(x+u*w/2,z+v*l/2,.03))
    rim.forEach((p,i)=>b.rod(alloy,r,p,rim[(i+1)%4]))
  }
  for(const s of [-1,1]){
    panel(vent,s*.4,-57.7,.7,1.3,.02)
    frame(s*.4,-57.7,.72,1.32,.028)
    for(const dz of [-.4,.4])b.box(tube,...belly(s*.79,-57.7+dz,.04),.12,.03,.1)
    b.rod(tube,.022,belly(s*.12,-57.9,.07),belly(s*.12,-57.5,.07))
    panel('glass',s*.38,-61.6,.56,.7,.015)
    frame(s*.38,-61.6,.58,.72,.03)
  }
  // The cable runs from the spindle to a bollard between the doors.
  const run=[-75,-74.3,-73,-71,-68.5,-66,-64,-62,-60,-58.6]
  for(let i=1;i<run.length;i++)b.rod(wire,.02,belly(0,run[i-1],.06),belly(0,run[i],.06))
  b.rod(tube,.07,belly(0,-58.6,0),belly(0,-58.6,.16))
  for(const z of [-70,-65,-60])b.rod(alloy,.035,belly(-.09,z,.05),belly(.09,z,.05))
  // Lines hang along the second girder on each side, within reach of a crew.
  for(const s of [-1,1]){
    const angle=-PI/2+s*1.5*2*PI/facets,out=[cos(angle),sin(angle)]
    const at=(z,off)=>{const r=hullRadius(z)*1.004+off;return [r*out[0],r*out[1],z]}
    for(let z=-67.5;z<=-47.5;z+=5){
      b.rod(patch,.13,at(z,-.05),at(z,.025))
      b.rod(alloy,.035,at(z-.05,.05),at(z+.05,.05))
      if(z>-48)continue
      for(let i=0;i<8;i++){
        const [p,q]=[i,i+1].map(k=>{const f=k/8,[x,y,w]=at(z+5*f,.05);return [x,y-.42*4*f*(1-f),w]})
        b.rod(manila,.019,p,q)
      }
    }
  }
}

function upperWorks(b){
  // Hoods over the gas shafts, and the mooring spindle on the nose.
  const top=z=>onHull(PI/2,z)[1]
  for(let z=-45;z<=30;z+=15){
    b.box(vent,0,top(z+4)+.22,z+4,.8,.56,1.5)
    b.box(dark,0,top(z+4)+.2,z+4.77,.6,.38,.05)
  }
  b.rod(alloy,.36,[0,0,-75.5],[0,0,-74.8])
  b.rod(tube,.2,[0,0,-76.3],[0,0,-75.4])
  b.rod(alloy,.3,[0,0,-76.45],[0,0,-76.2])
  b.rod(alloy,.5,[0,0,74.5],[0,0,75.15])
  b.rod(tube,.16,[0,0,75.1],[0,0,75.7])
}

export function createShip(light){
  const g=new T.Group(),b=new Assembly(surfaces),front=new Assembly(surfaces)
  const skin=dopedSkin(light),metal=fittings(light)
  const part=assembly=>{
    const mesh=assembly.mesh()
    mesh.material=metal
    return mesh
  }
  g.add(new T.Mesh(hullGeometry(),skin),new T.Mesh(keelGeometry(),skin))
  const flaps=[0,1,2,3].map(i=>{
    g.add(new T.Mesh(finGeometry(i,false),skin))
    const flap=new T.Mesh(finGeometry(i,true),skin)
    flap.position.z=hinge
    flap.name=i%2?'Elevator':'Rudder'
    g.add(flap)
    // Bracing wires to the next fin, a hinge line and the control horns.
    for(const z of [48,56,61.5])b.rod(wire,.045,place(i,z,z<50?11.5:15,0),place((i+1)%4,z,z<50?11.5:15,0))
    for(const h of [7,11.5,16])for(const s of [-1,1])b.rod(tube,.05,place(i,hinge-.6,h,s*(finThickness(hinge-.6,h)/2+.02)),place(i,hinge+.02,h,s*(finThickness(hinge,h)/2+.05)))
    return flap
  })
  // Portholes light the gangway.
  for(let z=-35;z<28;z+=5)for(const s of [-1,1]){
    const p=[1.2,-11.2],q=[1.62,-10.83]
    b.face('glass',[s*(p[0]+.16),p[1]+.06,z-.4],[s*(p[0]+.16),p[1]+.06,z+.4],[s*(q[0]+.16),q[1]+.06,z+.4],[s*(q[0]+.16),q[1]+.06,z-.4])
  }
  addCabins(b,front)
  g.userData.controlCar=part(front)
  g.add(g.userData.controlCar)
  upperWorks(b)
  bowGear(b)
  const rotors=[]
  for(const z of [-19,21])for(const side of [-1,1]){
    const x=side*13.5,y=-8.8
    engineBoat(b,x,y,z,side)
    const prop=part(propeller(side))
    prop.position.set(x,y,z+4.8)
    propHub(b,x,y,z+4.8)
    g.add(prop)
    rotors.push(prop)
  }
  g.add(part(b))
  const blur=propBlur(sweptBlade,rotors.map(p=>p.position.toArray()),light)
  g.add(g.userData.propBlur=blur.mesh)
  let lastTime
  g.userData.update=({time,mooring,propSpeed,rudderAngle=0,elevatorAngle=0})=>{
    for(const [i,flap] of flaps.entries()){
      if(i%2)flap.rotation.x=-elevatorAngle*PI/180
      else flap.rotation.y=rudderAngle*PI/180
    }
    // Flight time freezes when the ropes catch, but the props coast on.
    time+=3*(mooring??0)
    const dt=max(0,time-(lastTime??time))
    lastTime=time
    const speeds=rotors.map((_,i)=>propSpeed[[0,2,1,3][i]])
    rotors.forEach((p,i)=>{p.rotation.z=(p.rotation.z+dt*24*speeds[i]*(i%2?1:-1))%(2*PI)})
    const solid=blur.follow(rotors.map(p=>p.rotation.z),speeds)
    rotors.forEach((p,i)=>{p.visible=solid[i]})
  }
  g.userData.light=skinLight()
  return g
}
