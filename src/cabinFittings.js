import * as T from 'three'
import {cabin} from './cabinMaterials.js'
import {clickPad} from './cabinBatch.js'
import {builder,roundedRect,sheet,vec} from './cabinParts.js'
import {floorHeight,vault,wallAft,wallFront} from './cabinShell.js'

const {aluminium,nickel,black,brass,rubber,steel,ivory,bulb,curtain}=cabin
const turned=(points,segments=28)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),segments)

// A bell shade on a bent stem. Points run from the foot to the shade.
export function gooseneck(build,points,direction){
 const tip=points.at(-1),turn=new T.Quaternion().setFromUnitVectors(vec(0,-1,0),direction.clone().normalize())
 const at=new T.Matrix4().compose(tip,turn,vec(1,1,1))
 build.pipe(nickel,points,.0055)
 build.add(black,turned([[.012,.03],[.018,.02],[.02,-.004],[.052,-.052],[.055,-.056]]),at)
 build.add(ivory,turned([[.053,-.055],[.017,-.004],[0,-.002]]),at)
 build.add(bulb,new T.SphereGeometry(.018,16,12).translate(0,-.03,0),at)
}

function speakingTube(build){
 // Down the port window post, with a whistle in the mouthpiece.
 const x=-1.19,z=wallFront+.12
 build.pipe(aluminium,[vec(x,vault(x)-.03,z),vec(x,.4,z),vec(x,.02,z)],.012,20)
 build.pipe(brass,[vec(x,.03,z),vec(x,-.01,z),vec(x,-.05,z)],.0145,4)
 build.pipe(rubber,[vec(x,-.05,z),vec(x,-.24,z+.005),vec(x+.05,-.37,z+.045),vec(x+.115,-.28,z+.075),vec(x+.12,-.2,z+.08)],.0125,30)
 const mouth=new T.Matrix4().makeRotationX(.5).setPosition(x+.12,-.19,z+.082)
 build.add(brass,turned([[.0135,-.02],[.015,0],[.017,.02],[.029,.045],[.041,.054],[.043,.058],[.039,.058],[.026,.047],[.011,.024]]),mouth)
 build.add(cabin.wood,new T.CylinderGeometry(.013,.012,.05,16).translate(0,.045,0),mouth)
 for(const y of [.55,.15])build.box(aluminium,x,y,z-.004,.05,.022,.026)
 build.box(aluminium,x+.12,-.215,z+.05,.012,.05,.07)
}

function rising(build,at,normal){
 for(const side of [-1,1]){
   build.chain(steel,at(side,floorHeight+.04),at(side,.42),normal)
   build.rod(steel,at(side,.42),at(side,.95),.0022)
   build.rod(nickel,at(side,.45),at(side,.53),.0052)
 }
}
function rudderChains(build){
 // From the wheel stand the chain runs under a cover to the starboard post,
 // then up to wires that lead aft along the keel.
 const z=wallFront+.104
 const a=vec(.67,floorHeight+.012,-.44),b=vec(.86,floorHeight+.012,z+.03)
 build.bar(aluminium,a,b,.085,.024,vec(0,1,0))
 for(let i=1;i<9;i++)for(const side of [-.034,.034])
   build.rivet(a.clone().lerp(b,i/9).add(vec(side,.012,0)),vec(0,1,0),nickel)
 rising(build,(side,y)=>vec(.86+side*.024,y,z),vec(0,0,1))
 build.box(aluminium,.86,floorHeight+.05,z+.01,.11,.1,.055)
}
function elevatorChains(build){
 rising(build,(side,y)=>vec(-2.26+.104,y,2.65+side*.024),vec(1,0,0))
 build.box(aluminium,-2.26+.12,floorHeight+.05,2.65,.055,.1,.11)
}

function drapery(build){
 // Drawn back beside the door to close off the lit chart room at night.
 const left=-2.12,right=-1.3,top=.66,low=floorHeight+.05
 const cloth=new T.PlaneGeometry(1,1,110,10),{position}=cloth.attributes
 for(let i=0;i<position.count;i++){
   const u=position.getX(i)+.5,v=position.getY(i)+.5
   const fold=Math.sin(u*Math.PI*19+.8*Math.sin(u*13)),loose=1-.35*v
   // A strap gathers the cloth at about waist height.
   const tie=1-.38*Math.exp(-(((v-.45)/.1)**2))
   const centre=(left+right)/2+.02*(1-v)
   position.setXYZ(i,centre+(u-.5)*(right-left)*tie,low+v*(top-low),wallAft-.1+.032*fold*loose+.012*Math.sin(u*40+v*3))
 }
 cloth.computeVertexNormals()
 build.add(curtain,cloth)
 build.rod(nickel,vec(left-.06,top+.022,wallAft-.1),vec(-.72,top+.022,wallAft-.1),.008)
 for(let i=0;i<10;i++)build.add(nickel,new T.TorusGeometry(.014,.002,6,16).rotateY(Math.PI/2).translate(left+.04+i*.082,top+.014,wallAft-.1))
 for(const x of [left-.05,-.73])build.box(aluminium,x,top+.022,wallAft-.055,.014,.03,.1)
 build.pipe(brass,[vec(-1.98,-.62,wallAft-.055),vec(-1.71,-.67,wallAft-.03),vec(-1.45,-.62,wallAft-.055)],.005,14)
}

// The dome lamps stay dark in flight, for the sake of the crew's eyes.
export const domes=[[-.48,.32],[0,3.4]]
function domeLamp(build,x,z){
 const y=vault(x)-.02
 build.add(aluminium,turned([[0,0],[.06,0],[.062,-.012],[.05,-.02],[0,-.02]]).translate(x,y,z))
 build.add(cabin.dome,new T.SphereGeometry(.036,20,10,0,Math.PI*2,Math.PI/2,Math.PI/2).translate(x,y-.02,z))
 build.pipe(rubber,[vec(x,y+.002,z),vec(x-.2,vault(x-.2)-.012,z),vec(-1.5,vault(1.5)-.03,z)],.004,18)
}

// Everything here answers a click. The tube and the running gear lead to the
// station they serve, and each dome lamp has its own switch.
export function createFittings(room){
 const targets=[]
 function fitting(data,make,...at){
   const g=new T.Group(),build=builder(),{pad}=data
   if(pad)g.add(clickPad(...pad))
   delete data.pad
   make(build,...at)
   g.userData=data
   room.add(build.finish(g));targets.push(g)
 }
 fitting({station:4,hint:'Speaking tube · Engineering',pad:[.24,.5,.16,-1.13,-.16,wallFront+.16]},speakingTube)
 fitting({station:2,hint:'Rudder chains · Helm'},rudderChains)
 fitting({station:3,hint:'Elevator chains · Altitude'},elevatorChains)
 fitting({station:5,hint:'Chart room curtain · Navigation'},drapery)
 domes.forEach(([x,z],lamp)=>fitting({lamp,hint:'Dome lamp · Switch on or off',pad:[.2,.12,.2,x,vault(x)-.06,z]},domeLamp,x,z))
 return targets
}
