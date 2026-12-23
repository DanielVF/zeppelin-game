// One streamed 500 m tile of district scenery. No bundler features here, so
// Node can build tiles in tests.
import * as T from 'three'
import {riverAt} from '../rivers.js'
import {streetHeight} from '../milanGrade.js'
import {Mesher} from './mesher.js'
import {styles} from './material.js'
import {paint,surface,building,rails,planting,placer,measure} from './fabric.js'
import {lamps,tram} from './landmarks.js'

const {hypot,atan2,sin,PI,min,max,abs,ceil,round}=Math
const stone='#b3a68f',coping='#cfc4ad',brick='#a08a72'
const pairs=p=>Array.from({length:p.length/2},(_,i)=>[p[2*i]/10,p[2*i+1]/10])
const plain=[[0,0,0,0],[0,0,0,0],[0,0,0,0],[0,0,0,0]]

// Canal level at each point. Corners beyond the river index take the level
// of the closest known corner, or a typical drop below the street.
export function waterLevels(points){
  const known=points.map(p=>riverAt(p.x,p.y)?.level)
  return known.map((v,i)=>{
    if(v!==undefined)return v
    let best=Infinity,level
    known.forEach((l,j)=>{
      const d=hypot(points[i].x-points[j].x,points[i].y-points[j].y)
      if(l!==undefined&&d<best){best=d;level=l}
    })
    return level??streetHeight(points[i].x,points[i].y)-4
  })
}
const levelAt=(e,n)=>waterLevels([{x:e,y:n}])[0]

// Height of a bridge deck above the street at a point, for rails and traffic.
export function deckLift(bridges,e,n){
  for(const {a,b,w,rise=.6} of bridges){
    const dx=b[0]-a[0],dn=b[1]-a[1],l2=dx*dx+dn*dn
    const t=((e-a[0])*dx+(n-a[1])*dn)/l2,o=abs((e-a[0])*dn-(n-a[1])*dx)/Math.sqrt(l2)
    if(t>0&&t<1&&o<w/2+1)return rise*4*t*(1-t)
  }
  return 0
}

function bridge({a,b,w,rise=.6,c=stone},{b:m,ground,at,y}){
  const dx=b[0]-a[0],dn=b[1]-a[1],l=hypot(dx,dn),ux=dx/l,un=dn/l
  const middle=levelAt((a[0]+b[0])/2,(a[1]+b[1])/2),ya=y(...a),yb=y(...b),n=8
  const spot=(t,o,h)=>at(a[0]+dx*t-un*o,a[1]+dn*t+ux*o,h)
  const deck=t=>ya+(yb-ya)*t+rise*4*t*(1-t)+.36
  // Springers stand just above the water. The crown keeps a thin arch ring.
  const spring=middle+.5,crown=max(spring+.4,deck(.5)-.75),inset=min(.12,1/l)
  const under=t=>{
    const s=(t-inset)/(1-2*inset)
    return s<=0||s>=1?middle-1:min(deck(t)-.45,spring+(crown-spring)*sin(PI*s)**.6)
  }
  const cuts=[0,inset,...Array.from({length:n-1},(_,i)=>inset+(1-2*inset)*(i+1)/n),1-inset,1]
  for(let i=1;i<cuts.length;i++){
    const s=cuts[i-1],t=cuts[i],pier=i===1||i===cuts.length-1
    const low=s=>pier?middle-1:under(s)
    ground.quad(paint.street,spot(s,-w/2,deck(s)),spot(t,-w/2,deck(t)),spot(t,w/2,deck(t)),spot(s,w/2,deck(s)),Array(4).fill([0,0,0,styles.street]))
    if(!pier)m.quad(c,spot(s,-w/2,low(s)),spot(t,-w/2,low(t)),spot(t,w/2,low(t)),spot(s,w/2,low(s)),plain)
    for(const o of [-1,1]){
      const out=o*w/2,inner=o*(w/2-.35),top=1
      m.quad(c,spot(s,out,low(s)),spot(t,out,low(t)),spot(t,out,deck(t)+top),spot(s,out,deck(s)+top),Array(4).fill([0,0,0,styles.blind]))
      m.quad(c,spot(s,inner,deck(s)),spot(t,inner,deck(t)),spot(t,inner,deck(t)+top),spot(s,inner,deck(s)+top),plain)
      m.quad(coping,spot(s,inner,deck(s)+top),spot(t,inner,deck(t)+top),spot(t,out,deck(t)+top),spot(s,out,deck(s)+top),plain)
    }
  }
  // Inner faces of the abutments under the arch.
  for(const t of [inset,1-inset])m.quad(c,spot(t,-w/2,middle-1),spot(t,w/2,middle-1),spot(t,w/2,spring),spot(t,-w/2,spring),plain)
}

// Vertical face along the canal with a raised pale coping on the land side.
function quay(line,{b:m,at,y}){
  const width=.5,raise=.28
  // The land side is farther from the water, judged over the whole run.
  let side=0
  for(let i=1;i<line.length;i++){
    const [a,n]=line[i-1],[e,v]=line[i],l=hypot(e-a,v-n)
    if(l<.05)continue
    const x=(a+e)/2,k=(n+v)/2,ox=-(v-n)/l*1.5,on=(e-a)/l*1.5
    side+=l*Math.sign((riverAt(x+ox,k+on)?.distance??64)-(riverAt(x-ox,k-on)?.distance??64))
  }
  side=side<0?-1:1
  // Mitre the coping so neighbouring lengths meet at each bend.
  const normal=i=>{
    let x=0,n=0
    for(const j of [i,i+1])if(j>0&&j<line.length){
      const u=line[j][0]-line[j-1][0],v=line[j][1]-line[j-1][1],l=hypot(u,v)||1
      x-=v/l;n+=u/l
    }
    const l=hypot(x,n)||1
    return [x/l*side*width,n/l*side*width]
  }
  const rows=line.map(([e,n],i)=>{
    const h=y(e,n)+.1,[x,v]=normal(i)
    return {foot:at(e,n,levelAt(e,n)-1),top:at(e,n,h+raise),back:at(e+x,n+v,h+raise),base:at(e+x,n+v,h-.1)}
  })
  for(let i=1;i<rows.length;i++){
    const p=rows[i-1],q=rows[i]
    m.quad(stone,p.foot,q.foot,q.top,p.top,Array(4).fill([0,0,0,styles.blind]))
    m.quad(coping,p.top,q.top,q.back,p.back,plain)
    m.quad(coping,p.back,q.back,q.base,p.base,plain)
  }
}

function split(line,step){
  const out=[line[0]]
  for(let i=1;i<line.length;i++){
    const [a,n]=line[i-1],[e,v]=line[i],k=max(1,ceil(hypot(e-a,v-n)/step))
    for(let j=1;j<=k;j++)out.push([a+(e-a)*j/k,n+(v-n)*j/k])
  }
  return out
}

function fence({p,h,t=.3,c='#bdb09a',rail},{b:m,near,at,y}){
  const line=split(pairs(p),rail?2.5:20)
  for(let i=1;i<line.length;i++){
    const [a,n]=line[i-1],[e,v]=line[i],l=hypot(e-a,v-n)
    if(l<.05)continue
    const g=y(a,n),k=y(e,v)
    if(rail){
      for(const [low,high] of [[.18,.28],[h*.55,h*.55+.06],[h-.12,h-.02]])
        near.quad(c,at(a,n,g+low),at(e,v,k+low),at(e,v,k+high),at(a,n,g+high),plain)
      near.box(c,...at(a,n,g+h/2),.09,h+.2,.09,atan2(v-n,e-a))
      // Uprights between posts.
      for(let j=1;j<5;j++){
        const f=j/5,E=a+(e-a)*f,N=n+(v-n)*f,G=g+(k-g)*f,x=(e-a)/l*.03,z=(v-n)/l*.03
        near.quad(c,at(E-x,N-z,G+.18),at(E+x,N+z,G+.18),at(E+x,N+z,G+h),at(E-x,N-z,G+h),plain)
      }
      continue
    }
    const x=-(v-n)/l*t/2,z=(e-a)/l*t/2
    const p1=s=>[at(a+x*s,n+z*s,g-.6),at(e+x*s,v+z*s,k-.6),at(e+x*s,v+z*s,k+h),at(a+x*s,n+z*s,g+h)]
    const left=p1(1),right=p1(-1)
    m.quad(c,...left,plain)
    m.quad(c,...right,plain)
    m.quad(c,left[3],left[2],right[2],right[3],plain)
    m.quad(c,left[0],right[0],right[3],left[3],plain)
    m.quad(c,left[1],right[1],right[2],left[2],plain)
  }
}

// models maps 'district/name' to an authored function. The steps let a
// flight spread one tile over several frames.
export function* tileSteps([i,j],size,data,material,leaves,models){
  const ox=round((i+.5)*size),on=round((j+.5)*size)
  const group=new T.Group(),near=new T.Group(),smoke=[]
  group.name=`Milan tile ${i} ${j}`
  group.add(near)
  const all=new Mesher(),small=new Mesher(),bridges=data.bridges??[]
  const local=(e,n)=>[e-ox,on-n],at=(e,n,h)=>[e-ox,h,on-n],y=streetHeight
  const traffic=(e,n)=>y(e,n)+deckLift(bridges,e,n)
  const shared={local,at,ox,on,y,smoke,ground:all,b:all,near:small,water:waterLevels}
  const place=placer({local,y,to:all}),deck=placer({local,y:traffic,to:all})
  let count=0
  for(const s of data.surfaces??[]){
    surface(s,shared)
    if(++count%12===0)yield
  }
  for(const [index,q] of (data.buildings??[]).entries()){
    building(q,index,all,small,shared)
    if(index%3===2)yield
  }
  for(const {p} of data.quays??[])quay(split(pairs(p),12),shared)
  for(const q of bridges)bridge(q,shared)
  for(const {p} of data.skirts??[]){
    const line=split(pairs(p),12)
    for(let k=1;k<line.length;k++){
      const [a,b]=[line[k-1],line[k]],g=y(...a)+.1,h=y(...b)+.1
      all.quad(brick,at(...a,g-6),at(...b,h-6),at(...b,h),at(...a,g),Array(4).fill([0,0,0,styles.blind]))
    }
  }
  yield
  for(const {k,p} of data.lines??[])rails(k,split(pairs(p),bridges.length?4:25),{...shared,y:traffic})
  for(const f of data.fences??[])fence(f,shared)
  for(const [e,n] of data.lamps??[])deck(e,n,k=>lamps(k,[[0,0,0]]),{to:small})
  for(const [e,n,a,c] of data.trams??[])deck(e,n,k=>tram(k,0,.2,0,a,c))
  for(const {m,e,n,a=0,...props} of data.models??[]){
    const draw=models[m]
    if(!draw){
      console.error(`Unknown Milan model ${m} at ${e}, ${n}`)
      continue
    }
    const detail=[]
    place(e,n,k=>draw(k,props,{add:f=>detail.push(f)}),{angle:a})
    for(const f of detail)place(e,n,f,{angle:a,to:small})
    yield
  }
  for(const {e,n,up=0,...source} of data.smoke??[])smoke.push({kind:'works',east:e,north:n,alt:y(e,n)+up,...source})
  yield
  if(all.p.length)group.add(all.build(material))
  yield
  if(small.p.length)near.add(small.build(material))
  if(data.trees?.length)planting(data.trees,leaves,{local,y,group,near})
  group.position.set(ox,0,-on)
  group.updateMatrixWorld(true)
  return {group,near,smoke,stats:{buildings:data.buildings?.length??0,trees:data.trees?.length??0,...measure(group)},
    dispose(){
      group.removeFromParent()
      group.traverse(o=>{
        // Crown shapes and materials belong to the city.
        if(o.isInstancedMesh)o.dispose()
        else if(o.isMesh)o.geometry.dispose()
      })
      group.clear()
    }}
}
export function buildTile(...spec){
  const steps=tileSteps(...spec)
  let step
  do step=steps.next()
  while(!step.done)
  return step.value
}
