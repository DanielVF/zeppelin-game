import * as T from 'three'
import {Assembly} from './assembly.js'
import {finEdge,finReach,finRoot,finSweep,finTip,hullRadius,motorCars} from './cab.js'
import {addCabin,cabinSurfaces,metals} from './cabinExterior.js'
import {bladePitch,propBlur} from './propBlur.js'
import {charcoal,dopedSkin,facets,fittings,panelWidth,skinLight} from './shipSkin.js'

// The airship: a rigid hull of duralumin girders under doped cotton, after the
// Zeppelins of 1915 and 1916, but with the keel of the older ships in plain
// view under the belly. A control car and two motor cars hang below it.
// Shafts lead from the motor cars to propellers on brackets at the flanks.
// Bow towards -z, metres from the middle of the hull.
const {PI,sin,cos,sqrt,min,max,abs,hypot}=Math
const {alloy,tube,wire,sheeting,batten}=metals
const iron='#474d50',rust='#6d5548'
const walnut='#573826',ash='#9c7850',core='#23282b',dark='#2b3033',vent='#aeb3b2'
const canvas='#b3aa94',rubber='#3a3532'
// Assembly finds the polish of glass by its being a Color.
const glass=new T.Color('#2f4a58')
const surfaces=new Map([
  ...cabinSurfaces.map(([color,...surface])=>[color,surface]),
  [iron,[.5,.6]],[rust,[.75,.35]],
  [walnut,[.32,0]],[ash,[.32,0]],[core,[.6,.3]],[canvas,[.8,0]],[dark,[.75,0]],['#8f7a55',[.85,0]],['#d3d6d4',[.5,.5]],[vent,[.5,.6]],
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

// The same at a girder, where two panels meet.
const onGirder=(angle,z,off=0)=>{
  const r=hullRadius(z)*1.004+off
  return [r*cos(angle),r*sin(angle),z]
}
const still=new T.Quaternion()

// The gangway runs along the belly in a keel of its own, as on the ships built
// before the war, from behind the bow to the root of the lower fin.
const keelFront=-48,keelBack=44
// Half a section: the corner against the hull, then the one at the bottom.
export function keelSection(z){
  const r=hullRadius(z),end=min(1,max(0,min((z-keelFront)/9,(keelBack-z)/9)))
  // Both ends draw in to a point, like the stem of a boat.
  const full=end*(2-end),wide=.15+1.65*full
  return [[wide,.1+.3*full-sqrt(r*r-wide*wide)],[.04+1.01*full,.1-r-1.1*full]]
}
export function keelGeometry(){
  const cut=[]
  for(let z=keelFront;z<=keelBack;z++)cut.push(z)
  return sheet([0,1,2].map(k=>({rows:cut.length-1,columns:1,at:(i,j)=>{
    const z=cut[i],[top,low]=keelSection(z),s=[top,low,[-low[0],low[1]],[-top[0],top[1]]]
    const [a,b]=[s[k],s[k+1]],l=hypot(b[0]-a[0],b[1]-a[1])
    return {p:[...s[k+j],z],n:[(a[1]-b[1])/l,(b[0]-a[0])/l,0],skin:[z,k+j,l,2]}
  }})))
}

// Thickness of a fin: a rounded nose, fullest a third of the way back.
export const hinge=62
const forward=h=>{
  let a=finRoot,b=finRoot+finSweep
  for(let i=0;i<24;i++){const m=(a+b)/2;finEdge(m)<h?a=m:b=m}
  return h>=finReach-.01?finRoot+finSweep:(a+b)/2
}
export function finThickness(z,h){
  const front=forward(h),c=min(1,max(0,(z-front)/(finTip-front)))
  const root=.2+.5*min(1,max(0,(finReach-h)/6))
  const tip=sqrt(max(0,1-(max(0,h-finReach+.7)/.7)**2))
  return max(.02,root*tip*min(1,2.6*sqrt(c)*(1-.35*c)-.02)*(c<.33?1:1-.93*((c-.33)/.67)**1.25))
}
const finFront=finRoot+.2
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

// A closed car of sheet metal over a light frame, nine metres long, with two
// six-cylinder Maybachs inside. Each drives the propeller on its own side.
const carDown=-14.5
// Rounded at the bow and drawn out at the stern: how full the car is there.
const fullness=w=>{
  const bow=min(1,(w+4.5)/2.2),stern=min(1,(4.5-w)/3.4)
  return min(sqrt(max(0,1-(1-bow)**2)),stern*(2-stern))
}
// Half a section from the ridge of the roof, past the band of windows, down
// to the bottom: shares of the breadth, and metres at the fullest.
const section=[[0,1.1],[.55,1.03],[.93,.8],[1,.68],[1,.14],[.98,-.38],[.6,-.86],[0,-1]]
const carRing=w=>{
  const f=fullness(w)
  return section.map(([u,v])=>[u*(.14+1.01*f),.1+(.3+.7*f)*v,w])
}
const glazed=3
function motorCar(b,z){
  const at=([u,v,w],s=1)=>[s*u,carDown+v,z+w]
  const cuts=[-4.5,-4.42,-4.2,-3.85,-3.3,-2.6,-1.8,-1,-.2,.6,1.4,2.1,2.8,3.5,4.1,4.5]
  const rings=cuts.map(carRing)
  for(const s of [-1,1]){
    for(let i=1;i<rings.length;i++){
      for(let k=1;k<section.length;k++){
        // Panes from the bow back to the gearing.
        const pane=k===glazed+1&&i>2&&cuts[i]<1.5
        b.face(pane?glass:k<3?canvas:sheeting,at(rings[i-1][k-1],s),at(rings[i-1][k],s),at(rings[i][k],s),at(rings[i][k-1],s))
      }
      // Rails under the eaves, over and under the glass, and along the bilge.
      for(const [k,r] of [[2,.03],[glazed,.028],[glazed+1,.032],[6,.026]])b.rod(k===2?batten:alloy,r,at(rings[i-1][k],s),at(rings[i][k],s))
    }
    for(const ring of rings.slice(2,-1))for(let k=glazed;k<section.length;k++){
      // Posts beside the panes, and battens over the seams below them.
      b.rod(k===glazed+1?alloy:batten,k===glazed+1?.03:.018,at(ring[k-1],s),at(ring[k],s))
    }
    // A radiator stands out from the wall in the air stream.
    const side=s*1.36
    b.box(core,side,carDown+.36,z-2.35,.3,.86,.1)
    for(const v of [-.1,.82])b.box(alloy,side,carDown+v,z-2.35,.4,.1,.2)
    for(const u of [-.18,.18])b.box(alloy,side+u,carDown+.36,z-2.35,.04,.9,.18)
    for(let i=-1;i<=1;i++)b.box(iron,side+i*.08,carDown+.36,z-2.41,.014,.82,.02)
    for(const v of [-.02,.74])b.rod(alloy,.03,[side,carDown+v,z-2.3],[s*1.05,carDown+v,z-1.95])
    // The exhaust runs aft below the glass to a silencer.
    b.rod(rust,.06,[s*1.05,carDown-.2,z-.9],[s*1.24,carDown-.2,z-.7])
    b.rod(rust,.06,[s*1.24,carDown-.2,z-.7],[s*1.24,carDown-.2,z+1])
    b.rod(rust,.13,[s*1.24,carDown-.2,z+.9],[s*1.24,carDown-.2,z+2.2])
    b.rod(rust,.05,[s*1.24,carDown-.2,z+2.2],[s*1.24,carDown-.12,z+3])
    // Streamlined posts and crossed wires carry the car.
    const foot=w=>at(carRing(w)[2],s),head=(k,w)=>onGirder(-PI/2+s*(k+.5)*2*PI/facets,z+w,-.05)
    for(const w of [-2.4,2]){
      b.rod(tube,.075,foot(w),head(1,w))
      b.rod(tube,.06,foot(w),head(0,w))
      b.rod(wire,.02,foot(w),head(1,-w))
      b.rod(wire,.022,foot(w),head(2,w*2))
      b.rod(wire,.02,at(carRing(w)[2],-s),head(1,w))
    }
  }
  // An inflated bag takes the weight on landing.
  const bag=new T.CapsuleGeometry(.36,1.7,4,12).rotateX(PI/2).toNonIndexed()
  b.part(bag,rubber,[0,carDown-1.2,z-.3],[1,1,1],still)
  for(const w of [-.9,.3])b.rod(batten,.375,[0,carDown-1.2,z+w-.04],[0,carDown-1.2,z+w+.04])
  // A ladder from a hatch in the roof to one in the keel.
  const roof=carDown+1.18,belly=keelSection(z-.3)[1][1]
  for(const s of [-1,1])b.rod(alloy,.026,[s*.2,roof,z-.3],[s*.2,belly,z-.3])
  for(let y=roof+.25;y<belly-.1;y+=.3)b.rod(alloy,.018,[-.2,y,z-.3],[.2,y,z-.3])
  b.box(dark,0,roof+.02,z-.3,.8,.06,.8)
  b.box(dark,0,belly-.01,z-.3,.9,.05,.9)
}

// A shaft climbs from the car to bevel gears ahead of the propeller, held out
// from the girders on struts. They all stay ahead of the blades.
const gearAhead=1.1
function outrigger(b,x,y,z,side){
  const gear=[x,y,z-gearAhead],from=[side*1.02,carDown+.42,gear[2]]
  const along=(f,dz=0)=>from.map((v,i)=>v+(gear[i]-v)*f+(i===2?dz:0))
  b.rod(alloy,.2,along(0),along(.035))
  b.rod(tube,.075,from,gear)
  for(const f of [.33,.66])b.rod(alloy,.12,along(f-.012),along(f+.012))
  // A smooth housing around the gears, then the shaft to the propeller.
  const pod=new T.SphereGeometry(1,12,8).toNonIndexed()
  b.part(pod,sheeting,gear,[.36,.36,.8],still)
  b.rod(alloy,.2,[x,y,z-.75],[x,y,z-.3])
  b.rod(tube,.09,[x,y,z-.35],[x,y,z])
  // Girders 7.5 degrees below the middle, and 30 and 45 degrees below that.
  const girder=(k,dz)=>onGirder(side>0?-(k+.5)*2*PI/facets:PI+(k+.5)*2*PI/facets,gear[2]+dz,-.05)
  for(const k of [0,3])for(const dz of [0,-3.6])b.rod(tube,dz?.055:.07,gear,girder(k,dz))
  b.rod(tube,.05,along(.33),girder(3,0))
  b.rod(tube,.05,along(.66),girder(3,0))
  b.rod(wire,.02,along(.66),girder(3,-3.6))
  b.rod(wire,.02,gear,girder(1,-7))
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

// Girders along the bottom corners of the keel. Panes light the gangway inside.
function keelTrim(b){
  for(let z=-46;z<42;z+=2)for(const s of [-1,1]){
    const [p,q]=[z,z+2].map(w=>{const [x,y]=keelSection(w)[1];return [s*x,y,w]})
    b.rod(batten,.045,p,q)
  }
  for(let z=-43.75;z<40;z+=5)for(const s of [-1,1]){
    const at=(f,dz)=>{
      const [[x,y],[u,v]]=keelSection(z+dz),l=hypot(x-u,y-v),off=.02
      return [s*(x+(u-x)*f+off*(y-v)/l),y+(v-y)*f-off*(x-u)/l,z+dz]
    }
    const rim=[at(.3,-.45),at(.3,.45),at(.68,.45),at(.68,-.45)]
    b.face(glass,...rim)
    rim.forEach((p,k)=>b.rod(alloy,.025,p,rim[(k+1)%4]))
  }
}

// Gear under the bow, in full view from the bridge: the doors that drop the
// landing ropes, two panes for a lookout, the mooring cable, and handling
// lines looped from patch to patch.
const manila='#8f7a55',patch='#d3d6d4'
const belly=(x,z,off)=>[x,-hullRadius(z)*1.004*cos(PI/facets)-off,z]
const panel=(b,color,x,z,w,l,off)=>b.face(color,belly(x-w/2,z-l/2,off),belly(x-w/2,z+l/2,off),belly(x+w/2,z+l/2,off),belly(x+w/2,z-l/2,off))
function frame(b,x,z,w,l,r){
  const rim=[[-1,-1],[-1,1],[1,1],[1,-1]].map(([u,v])=>belly(x+u*w/2,z+v*l/2,.03))
  rim.forEach((p,i)=>b.rod(alloy,r,p,rim[(i+1)%4]))
}
function bowGear(b){
  for(const s of [-1,1]){
    panel(b,vent,s*.4,-57.7,.7,1.3,.02)
    frame(b,s*.4,-57.7,.72,1.32,.028)
    for(const dz of [-.4,.4])b.box(tube,...belly(s*.79,-57.7+dz,.04),.12,.03,.1)
    b.rod(tube,.022,belly(s*.12,-57.9,.07),belly(s*.12,-57.5,.07))
    panel(b,glass,s*.38,-61.6,.56,.7,.015)
    frame(b,s*.38,-61.6,.58,.72,.03)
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
    for(const [z,h] of [[53,10],[57,10.2],[61,10.2]])b.rod(wire,.03,place(i,z,h,0),place((i+1)%4,z,h,0))
    for(const h of [6.2,8.2,9.9])for(const s of [-1,1])b.rod(tube,.05,place(i,hinge-.6,h,s*(finThickness(hinge-.6,h)/2+.02)),place(i,hinge+.02,h,s*(finThickness(hinge,h)/2+.05)))
    return flap
  })
  addCabin(b,front)
  g.userData.controlCar=part(front)
  g.add(g.userData.controlCar)
  upperWorks(b)
  bowGear(b)
  keelTrim(b)
  for(const z of motorCars)motorCar(b,z)
  const rotors=[]
  for(const z of [-14.2,25.8])for(const side of [-1,1]){
    const x=side*13.5,y=-8.8
    outrigger(b,x,y,z,side)
    const prop=part(propeller(side))
    prop.position.set(x,y,z)
    propHub(b,x,y,z)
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
