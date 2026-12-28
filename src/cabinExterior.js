import * as T from 'three'
import {Assembly} from './assembly.js'
import {cabBottomDown,frontGondola,standingEye} from './cab.js'
import {roundedRect,sheet} from './cabinParts.js'
import {battenRows,battens,bay,floorHeight,frontPosts,hatch,head,ribs,sideEdges,sill,vault,wallFrame,wallFront,wallSide} from './cabinShell.js'

// The control car and the after car from outside: the same posts, panes and
// battens as the bridge, with silver-doped cotton drawn over the frame. Coordinates
// are relative to the standing eye, as in cabinShell.js, and in metres. The
// glass is opaque, so nothing behind it needs drawing.
export const cloth='#c2c6c5'
const tape='#d3d6d4',belly='#b4b8b7',aluminium='#a9b1b4',post='#8b9598',dark='#59636a'
const glass='#2f4a58',sky='#6f95a6',rubber='#3a3532',strap='#77706a'
const skin=.03,shoulder=.74,midship=1.65
const keel=-cabBottomDown-standingEye[1]
const plain=geometry=>geometry.index?geometry.toNonIndexed():geometry
const still=new T.Quaternion(),tone=new T.Color(),glint=new T.Color('#9dbccb')

// Build a part in a frame of its own, then add it to the ship.
function within(b,matrix,build){
 const part=new Assembly(b.surfaces),{p,c}=part,e=matrix.elements
 build(part)
 for(let i=0;i<p.length;i+=3){
   const x=p[i],y=p[i+1],z=p[i+2]
   b.p.push(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14])
   b.c.push(c[i],c[i+1],c[i+2])
 }
 for(const v of part.s??[])b.s?.push(v)
}
const shape=(b,color,geometry,x=0,y=0,z=0)=>b.part(plain(geometry),color,[x,y,z],[1,1,1],still)
// Pressed metal without its hidden back. The face looks along -Z, outdoors.
function plate(b,color,outline,holes,thickness,segments=3){
 const {position}=sheet(outline,holes,thickness,segments).attributes,kept=[]
 for(let i=0;i<position.count;i+=3){
   const flat=[0,1,2].every(k=>position.getZ(i+k)===0)
   if(!flat)for(let k=0;k<3;k++)kept.push(position.getX(i+k),position.getY(i+k),-position.getZ(i+k))
 }
 shape(b,color,new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(kept,3)),0,0,-skin)
}
// Boxes on a wall, from its skin outwards.
const strip=(b,color,x,y,w,h,thick)=>b.box(color,x,y,-skin-thick/2,w,h,thick)

function rivets(b,points,z){
 const r=.0065
 for(const [x,y] of points){
   const rim=[[x-r,y-r,z],[x+r,y-r,z],[x+r,y+r,z],[x-r,y+r,z]]
   rim.forEach((p,i)=>b.face(aluminium,p,rim[(i+1)%4],[x,y,z-r]))
 }
}

function door(b,from,to){
 // The leaf that leads aft from the bridge, hung in an outside wall.
 const x=(from+to)/2,w=to-from-.16,low=floorHeight+.02,top=.72
 strip(b,dark,x,(low+top)/2,w+.05,top-low+.05,.004)
 plate(b,aluminium,roundedRect(new T.Shape(),x-w/2,low,w,top-low,.05),[
   new T.Path().absarc(x,.17,.24,0,Math.PI*2),
   roundedRect(new T.Path(),x-w/2+.11,low+.12,w-.22,.62,.07)],.026,10)
 strip(b,cloth,x,low+.43,w-.2,.64,.009)
 shape(b,sky,new T.CircleGeometry(.25,20),x,.17,-skin-.009)
 for(const y of [low+.25,.5])strip(b,post,x-w/2+.02,y,.13,.05,.036)
 b.rod(post,.011,[x+w/2-.07,-.61,-skin-.07],[x+w/2-.19,-.615,-skin-.07])
 b.rod(post,.011,[x+w/2-.07,-.61,-skin],[x+w/2-.07,-.61,-skin-.07])
 // Grab handles on the frame, for climbing in from a mast or a pier.
 for(const side of [-1,1]){
   const u=x+side*(w/2+.075)
   b.rod(post,.013,[u,-1.1,-skin-.09],[u,-.35,-skin-.09])
   for(const y of [-1.1,-.35])b.rod(post,.011,[u,y,-skin],[u,y,-skin-.09])
 }
}

// U runs along the wall and Z into the car, as for the walls inside.
function wall(b,edges,doors=[]){
 const start=edges[0],end=edges.at(-1),middle=(start+end)/2,width=end-start
 const quad=(color,x,y,w,h,z)=>b.face(color,[x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z])
 quad(cloth,start,floorHeight,width,shoulder-floorHeight,-skin)
 for(let i=1;i<edges.length;i++){
   const from=edges[i-1],to=edges[i]
   if(doors.includes(i-1)){door(b,from,to);continue}
   const {left,w,pane,columns,outline,opening}=bay(from,to)
   plate(b,aluminium,outline(),columns.flatMap(opening),.02)
   for(const x of columns){
     // No two panes hang quite true, and the top lights catch more sky.
     const tilt=Math.sin(x*37.7+edges[0]*5.1)*.5+.5
     quad(tone.set(glass).lerp(glint,tilt*.09),x-.01,sill,pane+.02,.4-sill,-skin-.004)
     quad(tone.set(sky).lerp(glint,tilt*.25),x-.01,.4,pane+.02,head-.4,-skin-.004)
   }
   rivets(b,[...columns,columns.at(-1)+pane+.02].flatMap(x=>[.05,.33,.62,.92].map(y=>[x-.01,sill+y*(head-sill)])),-skin-.02)
   for(const x of battens(from,to).slice(1))strip(b,tape,x,(floorHeight+sill)/2,.042,sill-floorHeight,.004)
   for(const y of battenRows)strip(b,tape,(from+to)/2,y,to-from,.042,.005)
   strip(b,aluminium,(from+to)/2,sill-.05,to-from,.06,.022)
 }
 for(const u of edges.slice(1,-1)){
   strip(b,post,u,(floorHeight+shoulder)/2,.09,shoulder-floorHeight,.028)
   for(const y of [sill-.1,.7]){
     strip(b,aluminium,u,y,.17,.12,.032)
     rivets(b,[-.065,.065].flatMap(x=>[-.04,.04].map(v=>[u+x,y+v])),-skin-.032)
   }
   rivets(b,[-1.5,-1.15,-.9,-.35,-.05,.25].map(y=>[u,y]),-skin-.028)
 }
 strip(b,aluminium,middle,floorHeight+.02,width+.06,.08,.034)
 strip(b,aluminium,middle,shoulder+.02,width+.1,.07,.05)
}

// Cloth stretched between matching rows of points.
function stretch(b,color,sections){
 for(let i=1;i<sections.length;i++)for(let j=1;j<sections[i].length;j++)
   b.face(color,sections[i-1][j-1],sections[i-1][j],sections[i][j],sections[i][j-1])
}

function roof(b,aft,frames){
 const side=wallSide+skin+.02,count=14
 const line=(z,up=0)=>Array.from({length:count+1},(_,i)=>{
   const x=wallSide*Math.sin((i/count-.5)*Math.PI)
   return [x*side/wallSide,vault(x)+.05+up,z]
 })
 stretch(b,cloth,[line(wallFront-skin),line(aft+skin)])
 for(const z of frames)stretch(b,tape,[line(z-.03,.008),line(z+.03,.008)])
 for(const z of [wallFront-skin,aft+skin]){
   b.face(cloth,[0,shoulder,z],...line(z))
   stretch(b,aluminium,[line(z-.02,.012),line(z+.02,.012)])
 }
}

// The floor is flat over the glazed hatch in the bow, then the bottom drops
// to a shallow keel with room for ballast and bilges.
const half=[[1,0],[.965,-.26],[.79,-.52],[.45,-.66],[0,-.69]]
function bottom(b,aft){
 const side=wallSide+skin
 const row=(z,depth,out=0)=>[...half,...half.slice(0,-1).toReversed().map(([x,y])=>[-x,y])]
   .map(([x,y])=>[x*(side+out),floorHeight+y*depth-out,z])
 const stations=[[wallFront-skin,.06],[-.7,.06],[-.25,.4],[.35,.75],[1.1,.94],[2.1,1],[aft-2.4,1],[aft-1.2,.88],[aft-.4,.62],[aft+skin,.42]]
 const depth=z=>{
   const i=stations.findIndex(s=>s[0]>=z),[a,p]=stations[i-1],[c,q]=stations[i]
   return p+(q-p)*(z-a)/(c-a)
 }
 stretch(b,belly,stations.map(s=>row(...s)))
 for(let z=1.1;z<aft-.3;z+=1.2)stretch(b,tape,[row(z-.025,depth(z-.025),.005),row(z+.025,depth(z+.025),.005)])
 for(const [z,d] of [stations[0],stations.at(-1)])b.face(belly,...row(z,d))
 for(const x of [-1,1])for(let i=1;i<stations.length;i++){
   const [a,c]=[stations[i-1],stations[i]].map(([z,d])=>[x*half[2][0]*side,floorHeight+half[2][1]*d-.004,z])
   b.rod(aluminium,.018,a,c)
 }
 // Two inflated bags take the weight when the car touches down.
 const r=.46
 for(const z of [1.5,aft-2.5]){
   const bag=new T.CapsuleGeometry(r,1.7,4,12).rotateX(Math.PI/2)
   shape(b,rubber,bag,0,keel+r,z)
   for(const dz of [-.6,0,.6])shape(b,strap,new T.CylinderGeometry(r+.01,r+.01,.07,12,1,true).rotateX(Math.PI/2),0,keel+r+.01,z+dz)
 }
 // A rail along each side for the ground crew.
 for(const x of [-1,1]){
   const u=x*(side+.12),y=floorHeight-.12
   b.rod(aluminium,.022,[u,y,.7],[u,y,aft-.7])
   for(let z=.9;z<aft-.7;z+=1.6)b.rod(aluminium,.016,[u,y,z],[x*(side-.03),floorHeight+.01,z])
 }
}

function driftWindow(b){
 const y=floorHeight-.055,{x,z,w,h}=hatch
 b.box(aluminium,x,y,z,w+.1,.03,h+.1)
 b.box(glass,x,y-.004,z,w,.032,h)
}

// `edges` places the posts along the sides, from the middle of the bridge.
function car(b,{length,front,edges,doors}){
 const aft=wallFront+length
 for(const side of [-1,1])within(b,wallFrame.side(side),part=>{
   const along=edges.map(u=>side*u).sort((a,b)=>a-b)
   wall(part,along,doors.map(i=>side>0?i:edges.length-2-i))
 })
 within(b,wallFrame.front,part=>wall(part,front))
 within(b,new T.Matrix4().makeRotationY(Math.PI).setPosition(0,0,aft),part=>wall(part,[-wallSide,-.8,.8,wallSide]))
 for(const x of [-1,1])for(const z of [wallFront,aft])
   b.box(post,x*(wallSide+.01),(floorHeight+shoulder)/2,z,.11,shoulder-floorHeight,.11)
 roof(b,aft,[...ribs,...Array.from({length:Math.floor((aft-ribs.at(-1)-.3)/.64)},(_,i)=>ribs.at(-1)+(i+1)*.64)])
 bottom(b,aft)
}

// The posts and stays that hang a car from the hull.
function rigging(b,struts){
 for(const side of [-1,1]){
   for(const u of struts)for(const reach of [4,7])
     b.rod(post,.085,[side*(wallSide-.16),shoulder+.1,u+midship],[side*reach,7.3,u+midship])
   // A forward stay of steel cable, with a turnbuckle within reach.
   const foot=[side*(wallSide-.1),shoulder,wallFront+.1],top=[side*4,6.2,wallFront-10]
   const along=f=>foot.map((v,i)=>v+(top[i]-v)*f)
   b.rod(dark,.011,foot,top)
   b.rod(aluminium,.018,along(.075),along(.105))
   for(const f of [.072,.105])b.rod(dark,.014,along(f),along(f+.004))
 }
}

// Roughness and metalness for each of these colours.
export const cabinSurfaces=[[cloth,.52,.5],[tape,.5,.5],[belly,.55,.45],[aluminium,.36,.85],[post,.4,.8],[dark,.5,.6],['glass',.1,0],[glass,.1,0],[sky,.1,0],[rubber,.8,0],[strap,.8,0]]

// The shell of the control car can go in a part of its own, `front`, to hide
// it from someone standing inside. Its rigging stays with the ship.
export function addCabins(b,front=b){
 const bridge=new T.Matrix4().setPosition(...standingEye),after=new T.Matrix4().setPosition(0,.4+standingEye[1],20.35)
 // The bridge, the chart room, a door and the saloon.
 within(front,bridge,part=>{
   car(part,{length:frontGondola.length,front:frontPosts,edges:[...sideEdges,5.35,6.4,8.11,9.82,11.53,13.24,14.95],doors:[5]})
   driftWindow(part)
 })
 within(b,bridge,part=>rigging(part,[1,6.4,13.24]))
 within(b,after,part=>{
   car(part,{length:12,front:[-wallSide,-.8,.8,wallSide],edges:[-2.95,-1.2,.55,2.3,3.35,5.2,7.05,8.95],doors:[3]})
   rigging(part,[-1.2,3.35,7.05])
 })
}
