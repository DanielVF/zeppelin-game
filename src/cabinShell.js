import * as T from 'three'
import {cabin} from './cabinMaterials.js'
import {builder,roundedRect,sheet,vec} from './cabinParts.js'

// The control car of about 1919–21: riveted lattice girders inside a doped
// cotton skin. Coordinates are relative to the standing eye, bow towards -Z.
export const frontPosts=[-2.26,-1.19,.86,2.26],sidePosts=[-1.55,1,2.5]
export const wallFront=-1.35,wallSide=2.26,wallAft=4.6,floorHeight=-1.66
export const sill=-.63,head=.71,ribs=[-.62,.1,.74,1.38,2.02,2.65,3.15,3.65,4.15]
const transom=.4
const midship=1.65
const {aluminium,fabric,floor,glass,nickel}=cabin
const inward=vec(0,0,1)

// Height of the skin overhead, tight at the shoulders and flat above.
export function vault(x){
 const t=Math.min(1,Math.abs(x)/wallSide)
 return .74+.3*Math.sqrt(1-t**6)
}
const across=(count,limit=wallSide)=>Array.from({length:count+1},(_,i)=>{
 // Sample more closely where the curve turns down to the windows.
 const t=2*i/count-1
 return limit*Math.sin(t*Math.PI/2)
})

// Cloth is sewn from panels that meet over the battens. Each corner knows its
// place within a panel, so the shader can lay tape along the edges.
function cloth(shape,x,y,z){
 const geometry=new T.ShapeGeometry(shape,4)
 return geometry.translate(x,y,z)
}
function panels(us,vs,at,detail=[1,1]){
 const position=[],seam=[],index=[]
 for(let i=1;i<us.length;i++)for(let j=1;j<vs.length;j++){
   const u=us[i-1],v=vs[j-1],w=us[i]-u,h=vs[j]-v,[m,n]=detail,first=position.length/3
   for(let b=0;b<=n;b++)for(let a=0;a<=m;a++){
     position.push(...at(u+w*a/m,v+h*b/n));seam.push(w*a/m,h*b/n,w,h)
     if(a<m&&b<n){
       const k=first+b*(m+1)+a
       index.push(k,k+1,k+m+2,k,k+m+2,k+m+1)
     }
   }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(position,3))
 geometry.setAttribute('seam',new T.Float32BufferAttribute(seam,4))
 geometry.setIndex(index)
 geometry.computeVertexNormals()
 return geometry
}
const oblong=(x,y,w,h)=>new T.Shape([[x,y],[x+w,y],[x+w,y+h],[x,y+h]].map(p=>new T.Vector2(...p)))

// The panes and battens between two posts. cabinExterior.js draws the outside
// of the car to the same plan.
export function bay(from,to){
 const left=from+.05,w=to-from-.1
 const columns=Math.max(1,Math.round(w/.66)),pane=(w-.044-.02*(columns-1))/columns
 return {left,w,pane,
   columns:Array.from({length:columns},(_,c)=>left+.022+c*(pane+.02)),
   outline:()=>oblong(left-.02,sill-.02,w+.04,head-sill+.05),
   opening:x=>[roundedRect(new T.Path(),x,sill+.008,pane,transom-sill-.018,.045),
     roundedRect(new T.Path(),x,transom+.01,pane,head-transom-.013,.045)]}
}
export const battenRows=[-.98,-1.32]
export function battens(from,to){
 const count=Math.max(1,Math.round((to-from)/.6))
 return Array.from({length:count},(_,k)=>from+k*(to-from)/count)
}

// One straight run of windows. U runs along the wall and Z into the room.
// `bars` holds everything that crosses the glass between the main posts.
export function windowWall(build,bars,edges,posts,{hole,brace}={}){
 const [start,end]=[edges[0],edges.at(-1)]
 const width=end-start
 for(const u of posts){
   build.girder(aluminium,vec(u,floorHeight,.004),vec(u,.86,.004),inward,{width:.1,depth:.086,pitch:.105,cross:true})
   // Gussets carry the shelf and the head girder across each post.
   for(const y of [sill-.1,.78]){
     build.box(aluminium,u,y,.092,.15,.11,.003)
     for(const dx of [-.06,.06])for(const dy of [-.04,0,.04])build.rivet(vec(u+dx,y+dy,.0935),inward,aluminium)
   }
 }
 for(let i=1;i<edges.length;i++){
   const {left,w,pane,columns,outline,opening:pair}=bay(edges[i-1],edges[i])
   const opening=[roundedRect(new T.Path(),left+.018,sill+.005,w-.036,head-sill-.005,.05)]
   build.add(aluminium,sheet(outline(),opening,.012).translate(0,0,-.004))
   const panes=[]
   for(const x of columns){
     panes.push(...pair(x))
     for(const y of [.05,.33,.62,.92])for(const dx of [-.01,pane+.01])
       bars.rivet(vec(x+dx,sill+y*(head-sill),.01),inward,aluminium,.0034)
     for(let k=1;k<5;k++)bars.rivet(vec(x+k*pane/5,transom,.01),inward,aluminium,.0034)
   }
   // Slightly thicker than the outer frame, so either can be shown alone.
   bars.add(aluminium,sheet(outline(),panes,.015).translate(0,0,-.005))
   bars.add(glass,new T.PlaneGeometry(w,head-sill).translate(left+w/2,(head+sill)/2,.002))
 }
 if(brace){
   // One large cross over two bays, as in the Nordstern's control car.
   const [a,b]=brace,lean={width:.105,depth:.034,pitch:.13,chord:.02,strip:.012}
   bars.girder(aluminium,vec(a+.07,floorHeight+.03,.022),vec(b-.07,.76,.022),inward,lean)
   bars.girder(aluminium,vec(b-.07,floorHeight+.03,.055),vec(a+.07,.76,.055),inward,lean)
   const centre=vec((a+b)/2,(floorHeight+.79)/2,.091)
   bars.add(aluminium,new T.CylinderGeometry(.13,.13,.003,8).rotateX(Math.PI/2).rotateZ(Math.PI/8).translate(...centre))
   for(let k=0;k<12;k++){
     const angle=k*Math.PI/6
     bars.rivet(centre.clone().add(vec(.105*Math.cos(angle),.105*Math.sin(angle),.0015)),inward,aluminium)
   }
 }
 // A narrow shelf on an open girder takes the place of a ledge.
 const plate=oblong(start,.0,width,.34)
 const slots=hole?[roundedRect(new T.Path(),hole.x-hole.w/2,hole.d-hole.h/2,hole.w,hole.h,.03)]:[]
 build.add(aluminium,sheet(plate,slots,.004).rotateX(Math.PI/2).translate(0,sill,0))
 build.rod(aluminium,vec(start,sill-.006,.34),vec(end,sill-.006,.34),.0085)
 build.bar(aluminium,vec(start,sill-.016,.337),vec(end,sill-.016,.337),.026,.0025,inward)
 // The girder opens below the lookout, leaving only its upper edges.
 const runs=hole?[[start,hole.x-hole.w/2-.03],[hole.x+hole.w/2+.03,end]]:[[start,end]]
 for(const [from,to] of runs)
   build.girder(aluminium,vec(from,sill-.012,.17),vec(to,sill-.012,.17),vec(0,-1,0),{width:.3,depth:.145,pitch:.15,tri:true,strip:.012})
 if(hole)for(const d of [.02,.32])build.bar(aluminium,vec(runs[0][1],sill-.012,d),vec(runs[1][0],sill-.012,d),.017,.012,vec(0,1,0))
 build.girder(aluminium,vec(start,.79,.03),vec(end,.79,.03),inward,{width:.075,depth:.07,pitch:.1,tri:true})
 // Fabric below the shelf, laced over light battens and braced by wires.
 const low=floorHeight,high=sill-.01
 build.bar(aluminium,vec(start,low+.02,.012),vec(end,low+.02,.012),.05,.022,inward)
 for(const y of battenRows)build.bar(aluminium,vec(start,y,.006),vec(end,y,.006),.018,.011,inward)
 const seams=[]
 for(let i=1;i<edges.length;i++){
   const starts=battens(edges[i-1],edges[i])
   for(const [k,u] of starts.entries()){
     const v=starts[k+1]??edges[i]
     seams.push(u)
     if(k)build.bar(aluminium,vec(u,low,.008),vec(u,high,.008),.02,.014,inward)
     if((k+i)%2)continue
     build.rod(cabin.steel,vec(u,low+.05,.018),vec(v,high-.03,.018),.0013)
     build.rod(cabin.steel,vec(u,high-.03,.021),vec(v,low+.05,.021),.0013)
   }
 }
 build.add(fabric,panels([...seams,end],[low,...battenRows.toReversed(),high],(u,y)=>[u,y,-.006]))
}

export const wallFrame={
 front:new T.Matrix4().makeTranslation(0,0,wallFront),
 side:side=>new T.Matrix4().makeRotationY(-side*Math.PI/2).setPosition(side*wallSide,0,midship)
}
export const sideEdges=[-2.95,...sidePosts,2.95]
export function sideWall(build,bars,side){
 const edges=sideEdges.map(u=>side*u).sort((a,b)=>a-b)
 build.within(wallFrame.side(side),()=>bars.within(wallFrame.side(side),()=>
   windowWall(build,bars,edges,sidePosts.map(u=>side*u),{brace:[side*sidePosts[0],side*sidePosts[1]].sort((a,b)=>a-b)})))
}

// Glazed openings, one above the other, to read drift against the ground.
const lookout={x:.17,z:-1.18,w:.36,h:.2}
export const hatch={x:.17,z:-1.04,w:.8,h:.5}

const stringers=[-1.5,-.75,0,.75,1.5]
function overhead(build){
 const xs=across(40)
 // The cloth sags a little between the ribs.
 const edges=[wallFront,...ribs,wallAft]
 build.add(fabric,panels([-1,...stringers.map(x=>Math.asin(x/wallSide)*2/Math.PI),1],edges,(t,z)=>{
   const x=wallSide*Math.sin(t*Math.PI/2),near=Math.min(...edges.map(r=>Math.abs(z-r)))
   return [x,vault(x)-.012*Math.sin(Math.min(1,near/.3)*Math.PI/2)*(1-(x/wallSide)**8),z]
 },[7,5]))
 // Pressed frames with oval lightening holes and a flange along the edge.
 const limit=2.2,deep=.074
 const curve=xs.map(x=>x*limit/wallSide)
 const rib=new T.Shape([...curve.map(x=>new T.Vector2(x,vault(x)-.004)),...curve.toReversed().map(x=>new T.Vector2(x,vault(x)-deep))])
 const holes=[]
 for(let k=-13;k<=13;k++){
   const x=k*.147
   if(Math.abs(x)>1.95)continue
   const slope=Math.atan2(vault(x+.02)-vault(x-.02),.04)
   holes.push(new T.Path().absellipse(x,vault(x)-deep/2,.049,.019,0,Math.PI*2,false,slope))
 }
 const frame=sheet(rib,holes,.0025,10)
 for(const z of ribs){
   build.add(aluminium,frame.clone().translate(0,0,z))
   for(let i=1;i<curve.length;i++){
     const [a,b]=[curve[i-1],curve[i]]
     build.bar(aluminium,vec(a,vault(a)-deep,z+.009),vec(b,vault(b)-deep,z+.009),.02,.002,vec(0,-1,0))
   }
 }
 for(const x of stringers)build.bar(aluminium,vec(x,vault(x)-.014,wallFront),vec(x,vault(x)-.014,wallAft),.018,.018,vec(0,1,0))
 for(const z of [wallFront-.006,wallAft]){
   const end=new T.Shape([...xs.map(x=>new T.Vector2(x,vault(x))),new T.Vector2(wallSide,.7),new T.Vector2(-wallSide,.7)])
   build.add(fabric,cloth(end,0,0,z))
 }
}

function deck(build){
 const plan=oblong(-wallSide,-wallAft-.05,2*wallSide,wallAft+.05-wallFront)
 const cut=roundedRect(new T.Path(),hatch.x-hatch.w/2,-hatch.z-hatch.h/2,hatch.w,hatch.h,.06)
 plan.holes.push(cut)
 build.add(floor,cloth(plan,0,0,0).rotateX(-Math.PI/2).translate(0,floorHeight,0))
 // Seams in the floor cloth.
 for(const x of [-1.36,-.46,1.36])build.box(cabin.rubber,x,floorHeight+.0008,1.65,.012,.0016,5.96)
 const lip=(o,edge)=>{
   const outer=roundedRect(new T.Shape(),o.x-o.w/2-edge,-o.z-o.h/2-edge,o.w+2*edge,o.h+2*edge,.06)
   return sheet(outer,[roundedRect(new T.Path(),o.x-o.w/2,-o.z-o.h/2,o.w,o.h,.045)],.004).rotateX(-Math.PI/2)
 }
 build.add(aluminium,lip(hatch,.035).translate(0,floorHeight,0))
 build.add(aluminium,lip(lookout,.022).translate(0,sill,0))
 for(const [o,y] of [[hatch,floorHeight+.001],[lookout,sill+.001]])
   build.add(glass,new T.PlaneGeometry(o.w,o.h).rotateX(-Math.PI/2).translate(o.x,y,o.z))
 for(const side of [-1,1])for(let k=0;k<6;k++){
   build.rivet(vec(hatch.x+side*(hatch.w/2+.018),floorHeight+.004,hatch.z+(k-2.5)*.09),vec(0,1,0),nickel)
   build.rivet(vec(hatch.x+(k-2.5)*.15,floorHeight+.004,hatch.z+side*(hatch.h/2+.018)),vec(0,1,0),nickel)
 }
}

function bulkhead(build){
 const z=wallAft-.012,n=vec(0,0,-1),jamb=.6
 const upright=[1.15,1.7,2.23],row=[floorHeight,-1.2,sill,.79]
 for(const side of [-1,1])build.add(fabric,panels([jamb,...upright,wallSide].map(x=>side*x).sort((a,b)=>a-b),row,(x,y)=>[x,y,wallAft-.004]))
 build.add(fabric,cloth(oblong(-jamb,floorHeight,2*jamb,2.45),0,0,wallAft-.004))
 const batten=(a,b,w=.022)=>build.bar(aluminium,a,b,w,.016,n)
 for(const side of [-1,1]){
   for(const x of upright)batten(vec(side*x,floorHeight,z),vec(side*x,.78,z))
   for(const y of [floorHeight+.02,-1.2,sill])batten(vec(side*jamb,y,z-.003),vec(side*wallSide,y,z-.003))
   build.girder(aluminium,vec(side*jamb,floorHeight,z),vec(side*jamb,.8,z),n,{width:.07,depth:.06,pitch:.09,cross:true})
 }
 batten(vec(-wallSide,.755,z-.003),vec(wallSide,.755,z-.003),.05)
}

export function createShell(room){
 const build=builder(),bars=builder()
 const wall=wallFrame.front
 build.within(wall,()=>bars.within(wall,()=>
   windowWall(build,bars,frontPosts,frontPosts,{hole:{x:lookout.x,d:lookout.z-wallFront,w:lookout.w,h:lookout.h}})))
 for(const side of [-1,1])sideWall(build,bars,side)
 overhead(build);deck(build);bulkhead(build)
 build.finish(room)
 const crossing=bars.finish(new T.Group())
 room.add(crossing)
 return {crossing}
}
