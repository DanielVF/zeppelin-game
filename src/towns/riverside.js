import {riverAt} from '../rivers.js'

// Rivers keep their surveyed course. Buildings, blocks and quays make room.
const clear=6
const range=(a,b,step)=>{
  const n=Math.max(1,Math.ceil((b-a)/step))
  return Array.from({length:n+1},(_,i)=>a+(b-a)*i/n)
}

export function makeRoom(plan,worldPoint){
  const distance=(x,z)=>{
    const {east,north}=worldPoint(plan,x,z)
    return riverAt(east,north)?.distance??Infinity
  }
  const wet=(l,r,f,b,margin=clear)=>range(l,r,4).some(x=>range(f,b,4).some(z=>distance(x,z)<margin))
  // Skip the many plans with no water anywhere near them.
  const boxes=[...plan.footprint,...(plan.quays??[]).map(q=>[q.left,q.right,q.front,q.back])]
  if(!boxes.some(([l,r,f,b])=>range(l,r,30).some(x=>range(f,b,30).some(z=>distance(x,z)<36))))return plan

  // Trim a block to its largest dry rectangles, one on each side if needed.
  function trim([left,right,front,back,...rest]){
    if(!wet(left,right,front,back))return [[left,right,front,back,...rest]]
    const xs=range(left,right,6),zs=range(front,back,6),kept=[]
    const dry=xs.map(x=>zs.map(z=>distance(x,z)>=clear))
    for(let k=0;k<2;k++){
      let best,most=0
      for(let a=0;a<xs.length;a++)for(let c=zs.length-1;c>=0;c--){
        let end=zs.length
        for(let b=a;b<xs.length&&dry[b][c];b++){
          let d=c
          while(d<end&&dry[b][d])d++
          end=d
          const w=xs[b]-xs[a],h=zs[end-1]-zs[c],box=[xs[a],xs[b],zs[c],zs[end-1]]
          if(w>=12&&h>=38&&w*h>most&&!kept.some(([l,r,f,b])=>box[0]<r+9&&box[1]>l-9&&box[2]<b+9&&box[3]>f-9)){
            best=box
            most=w*h
          }
        }
      }
      if(!best)break
      kept.push([...best,...rest])
    }
    return kept
  }
  const blocks=typeof plan.blocks==='function'
    ?(random,block)=>plan.blocks(random,(...box)=>{for(const b of trim(box))block(...b)})
    :plan.blocks?.flatMap(trim)

  // Move a building the shortest way to dry ground in the town that no other
  // building uses. The order stays the same for the doors that refer to it.
  const taken=Array.isArray(blocks)?blocks.map(([l,r,f,b])=>[l-5,r+5,f-5,b+5]):[]
  const quays=plan.quays??[]
  const houseBox=({x,z,width,depth})=>[x-width/2,x+width/2,z-depth/2,z+depth/2]
  const churchBox=({x,z,width=22,length=42,tower=39,angle=0})=>{
    const w=width/2+(tower?9:0),l=length/2,r=Math.abs(Math.sin(angle))<.1?0:Math.max(w,l)
    return [x-(r||w),x+(r||w),z-(r||l),z+(r||l)]
  }
  const fixed=[...(plan.churches??[]).map(churchBox),...(plan.houses??[]).map(houseBox)].filter(b=>!wet(...b,3))
  taken.push(...fixed)
  function settle(item,box){
    const [l,r,f,b]=box(item)
    if(!wet(l,r,f,b,3))return item
    for(let d=3;d<150;d+=3)for(let k=0;k<24;k++){
      const dx=d*Math.cos(k*Math.PI/12),dz=d*Math.sin(k*Math.PI/12)
      const at=[l+dx,r+dx,f+dz,b+dz]
      if(taken.some(t=>at[0]<t[1]+1&&at[1]>t[0]-1&&at[2]<t[3]+1&&at[3]>t[2]-1))continue
      if(quays.some(q=>at[0]<q.right&&at[1]>q.left&&at[2]<q.front+12))continue
      const inside=[[at[0],at[2]],[at[1],at[2]],[at[0],at[3]],[at[1],at[3]]].every(([x,z])=>
        plan.footprint.some(([l,r,f,b])=>x>=l-20&&x<=r+20&&z>=f&&z<=b+20))
      if(!inside||wet(...at,3))continue
      taken.push(at)
      return {...item,x:item.x+dx,z:item.z+dz}
    }
    throw Error(plan.name+' has no dry ground for a building beside the river')
  }
  // Open the masonry at a river mouth. The promenade crosses on a bridge.
  function open(q){
    if(q.gap)return q
    const xs=range(q.left,q.right,2).filter(x=>range(q.front,q.back,4).some(z=>distance(x,z)<2))
    if(!xs.length||q.closed)return q
    return {...q,gap:[Math.max(q.left,xs[0]-1),Math.min(q.right,xs.at(-1)+1)]}
  }
  return {...plan,blocks,
    churches:plan.churches?.map(c=>settle(c,churchBox)),
    houses:plan.houses?.map(h=>settle(h,houseBox)),
    quays:plan.quays?.map(open),
    trees:plan.trees?.filter(([x,z])=>distance(x,z)>4)}
}
