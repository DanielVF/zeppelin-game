import * as T from 'three'
import {Assembly} from './assembly.js'
import {drawBarge,beam,loads} from './bargeModel.js'
import {instanceHaze} from './landscape.js'
import {lines,riverAt} from './rivers.js'
import {waterLevel} from './terrain.js'
import {inMilan} from './milan.js'

// Waterways that carried goods, each from one point on its course to another.
// Irrigation canals such as the Muzza and the Vacchelli, and the rapids of the
// Adda at Paderno, stay empty. Barges inside Milan are placed with its districts.
// every is the distance between passing barges in metres, 1000 if left out.
export const waterways=[
  {name:'Naviglio Grande, upper reach',from:[-40000,-37537],to:[-30401,-52746]},
  {name:'Naviglio Grande, Magenta',from:[-30482,-52533],to:[-21839,-60568]},
  {name:'Naviglio Grande, Gaggiano',from:[-21820,-60576],to:[-4902,-55292]},
  {name:'Naviglio Pavese',from:[-3281,-55915],to:[-6781,-65100]},
  {name:'Naviglio di Bereguardo',from:[-21820,-60576],to:[-19792,-65100]},
  {name:'Naviglio Martesana, Trezzo',from:[24074,-37842],to:[17888,-44542]},
  {name:'Naviglio Martesana, Gorgonzola',from:[17979,-44537],to:[3166,-47365]},
  {name:'Naviglio Martesana, Milan',from:[2307,-48384],to:[-1281,-50584]},
  {name:'Canale Villoresi, west',from:[-40000,-36911],to:[-16762,-42579],every:4000},
  {name:'Canale Villoresi, east',from:[-7916,-40399],to:[12522,-43139],every:4000},
  {name:'Adda, Olginate',from:[16823,-18839],to:[17721,-24283]},
  {name:'Adda, Brivio',from:[17936,-24591],to:[18134,-28411]},
  {name:'Adda, Cassano',from:[23853,-43038],to:[24014,-44814]},
  {name:'Adda, Rivolta',from:[24082,-46596],to:[19947,-65100]},
  {name:'Adda, Colico',from:[22192,22484],to:[12170,22961]},
  {name:'Mera, Novate',from:[15405,31905],to:[17451,29625]},
  {name:'Mera, Sorico',from:[15174,25908],to:[13066,24972]},
  {name:'Ticino, Cuggiono',from:[-38145,-49029],to:[-34569,-50045]},
  {name:'Ticino, Magenta',from:[-33608,-50763],to:[-33060,-53284]},
  {name:'Ticino, Abbiategrasso',from:[-31327,-57697],to:[-27835,-65100]}
]
const {hypot,atan2,sin,cos,min,max,floor,ceil,abs}=Math
// Water kept clear beside a passing hull, and beside a moored one. The drawn
// bank begins to rise a little before the mapped edge.
const step=10,margin=.6,fender=2
const clamp=(v,a,b)=>max(a,min(b,v))

function closest(points,[x,n]){
  let best={d:Infinity,i:0,t:0}
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],dx=b.x-a.x,dn=b.n-a.n
    const t=clamp(((x-a.x)*dx+(n-a.n)*dn)/(dx*dx+dn*dn||1),0,1)
    const d=hypot(x-a.x-dx*t,n-a.n-dn*t)
    if(d<best.d)best={d,i,t}
  }
  return best
}

export function course({name,from,to,every=1000}){
  let found={d:Infinity}
  for(const {canal,points} of lines){
    const a=closest(points,from)
    if(a.d>=found.d)continue
    const b=closest(points,to),d=max(a.d,b.d)
    if(d<found.d)found={d,a,b,points,canal}
  }
  if(!(found.d<60))throw Error('No waterway found for '+name)
  const {points,canal}=found
  let length=0
  const path=points.map((p,i)=>{
    if(i)length+=hypot(p.x-points[i-1].x,p.n-points[i-1].n)
    return {x:p.x,n:p.n,s:length}
  })
  const along=({i,t})=>path[i-1].s+(path[i].s-path[i-1].s)*t
  return {name,canal,every,path,length,start:along(found.a),end:along(found.b)}
}

function locate({path,length},s){
  s=clamp(s,0,length)
  let l=0,r=path.length-1
  while(r-l>1){
    const m=(l+r)>>1
    if(path[m].s<s)l=m
    else r=m
  }
  const a=path[l],b=path[r],t=(s-a.s)/(b.s-a.s||1)
  return [a.x+(b.x-a.x)*t,a.n+(b.n-a.n)*t]
}
// The hull lies along the chord between its shoulders, off metres left of the course.
export function berth(way,s,off=0){
  const [a,b]=locate(way,s-11),[c,d]=locate(way,s+11),l=hypot(c-a,d-b)||1
  const ux=(c-a)/l,un=(d-b)/l
  return {x:(a+c)/2-un*off,n:(b+d)/2+ux*off,ux,un,angle:atan2(un,ux)}
}
// Water left between the hull and the nearest bank, the level it floats at and
// the fall of the water along it. Undefined on a lake.
export function afloat({x,n,ux,un}){
  let room=Infinity,high=-Infinity,low=Infinity
  for(const [f,o] of [[14.5,.6],[14.5,-.6],[8.5,beam/2],[8.5,-beam/2],[0,beam/2],[0,-beam/2],[-8.5,beam/2],[-8.5,-beam/2],[-18,.7],[-18,-.7]]){
    const x1=x+ux*f-un*o,n1=n+un*f+ux*o,r=riverAt(x1,n1)
    if(!r||waterLevel(x1,n1)!==null)return
    room=min(room,-r.distance)
    high=max(high,r.level)
    low=min(low,r.level)
  }
  return {room,level:high,fall:high-low}
}
const chance=(a,b)=>{
  const h=sin(a*12.9898+b*78.233)*43758.5453
  return h-floor(h)
}

// Steeper water than this over the length of a hull is a lock, a weir or rapids.
const steep=.16

// Reaches a barge can float along without meeting a lock, a weir or a shoal.
export function reaches(way){
  const list=[]
  let run
  const close=()=>{
    if(run&&run.levels.length>30)list.push(run)
    run=undefined
  }
  const from=max(20,way.start),to=min(way.length-20,way.end)
  for(let s=ceil(from/step)*step;s<=to;s+=step){
    const p=berth(way,s),a=inMilan(p.x,p.n)?undefined:afloat(p)
    if(!a||a.room<margin||a.fall>steep||run&&abs(a.level-run.levels.at(-1))>.12){close();continue}
    run??={way,from:s,levels:[]}
    run.levels.push(a.level)
  }
  close()
  for(const r of list)r.length=(r.levels.length-1)*step
  return list
}

// Long reaches carry barges down with the stream, evenly spaced so that none
// meet. Others lie against a bank, clear of that traffic.
export function fleet(w){
  const barges=[],way=course(waterways[w])
  for(const run of reaches(way)){
    const traffic=run.length>=1500
    if(traffic){
      const count=max(1,Math.round(run.length/way.every))
      for(let i=0;i<count;i++)barges.push({run,speed:way.canal?.9:1.3,
        s:run.length*(i+chance(w,run.from))/count,load:loads[floor(chance(run.from+i*7,w+3)*3)]})
    }
    for(let s=100+300*chance(run.from,w+1);s<run.length-60;s+=650+500*chance(s,w+2)){
      const side=chance(s,w+4)<.5?-1:1
      let best
      for(let off=0;off<300;off+=.5){
        const p=berth(way,run.from+s,side*off),a=afloat(p)
        if(!a||a.room<fender||a.fall>steep)break
        best={...p,level:a.level,off}
      }
      if(!best||best.off<(traffic?beam+1:0))continue
      barges.push({...best,moored:true,run,load:loads[floor(chance(s,w+5)*4)]})
    }
  }
  return barges
}

// Where a barge is at a flight time. A run takes about an hour or more, and the
// barge then starts again from its head.
export function bargeAt(barge,time){
  if(barge.moored)return barge
  const {run,speed}=barge,s=((barge.s+speed*time)%run.length+run.length)%run.length
  const p=berth(run.way,run.from+s),k=min(run.levels.length-2,floor(s/step)),t=s/step-k
  p.level=run.levels[k]+(run.levels[k+1]-run.levels[k])*t
  return p
}

export function bargeGeometry(load){
  const b=new Assembly()
  drawBarge(b,load)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(b.c,3))
  g.computeVertexNormals()
  return g
}

// Reading the banks takes some 40 ms a waterway, so each fleet waits until the
// viewer comes near. It depends on the map alone and is the same for the whole crew.
// A flight reads one a frame. A preview may draw only once and reads them together.
export function addBarges(scene,light,preview=false){
  const capacity=96,barges=[]
  const waiting=waterways.map(({from,to},w)=>({w,x:(from[0]+to[0])/2,n:(from[1]+to[1])/2,
    reach:hypot(from[0]-to[0],from[1]-to[1])/2+16000}))
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,flatShading:true,fog:false})
  material.onBeforeCompile=shader=>instanceHaze(shader,light)
  const meshes=new Map(loads.map(load=>{
    const mesh=new T.InstancedMesh(bargeGeometry(load),material,capacity)
    mesh.name='Canal barges · '+load
    mesh.count=0
    // Barges are chosen one by one below.
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(mesh)
    return [load,mesh]
  }))
  const matrix=new T.Matrix4(),turn=new T.Euler(0,0,0,'YXZ')
  // True while another waterway in range has yet to be read.
  return (time,detail)=>{
    const {x,z}=detail.position,range=min(12000,6000*detail.zoom)
    const near=q=>hypot(q.x-x,q.n+z)<q.reach
    for(let next;(next=waiting.findIndex(near))>=0;){
      barges.push(...fleet(waiting.splice(next,1)[0].w))
      if(!preview)break
    }
    for(const mesh of meshes.values())mesh.count=0
    barges.forEach((barge,i)=>{
      const p=bargeAt(barge,time),mesh=meshes.get(barge.load)
      if(mesh.count===capacity||hypot(p.x-x,p.n+z)>range||!detail.inFrame(p.x,p.n,p.level,20))return
      turn.set(.006*sin(time*.9+i),p.angle,.002*sin(time*.6+i*2))
      matrix.makeRotationFromEuler(turn).setPosition(p.x,p.level+.02*sin(time*.8+i),-p.n)
      mesh.setMatrixAt(mesh.count++,matrix)
    })
    for(const mesh of meshes.values()){
      mesh.visible=mesh.count>0
      mesh.instanceMatrix.needsUpdate=mesh.visible
    }
    return waiting.some(near)
  }
}
