import {paveStreet} from './street.js'
import {TownAssembly} from './surfaces.js'
import * as T from 'three'
import {terrainHeight,waterLevel} from '../terrain.js'
import {worldPoint} from './plans.js'
import {rng} from '../math.js'

const stone='#ffeac4', marble='#fff5df', slate='#48575a', shadow='#343b3c'
const clay='#b55338', copper='#52968a', iron='#314346', gold='#efbc58'
const plaster=['#ffdf9c','#e89972','#ffefce','#edc092','#f9ce88','#f5d6b1','#da8062']
const tiles=['#bb5034','#a14532','#d26b40','#c45b39','#9d4936']
const crown=new T.IcosahedronGeometry(1,0), upright=new T.Quaternion()
const {sin,cos,PI}=Math

export function buildTown(plan,details={},record,crowd=plan.crowd){
  const city=new T.Group()
  city.name=plan.name
  city.position.set(plan.east,0,-plan.north)
  city.rotation.y=plan.angle??0
  const style=plan.style??{}
  const walls=style.plaster??plaster,roofs=style.tiles??tiles
  const [low,high]=style.floors??[3,5]

  const random=rng(plan.seed??1)
  const floors=()=>low+Math.floor(random()*(high-low+1))
  const pick=a=>a[Math.floor(random()*a.length)]
  function ground(x,z){
    const {east,north}=worldPoint(plan,x,z)
    return terrainHeight(east,north)
  }
  const b=new TownAssembly()
  const smokeSources=[],outlets=[],signals=[],hoists=[]
  function hoist(x,y,z,length,kind='flag',pole=0){
    if(pole)slab(iron,x,y-pole,z,.28,pole+.22,.28)
    if(!record)hoists.push({x,y,z,length,kind})
  }
  // The catalogue reads individual spans before batching. Landmark wings
  // stay together as one entry, just as they do in the scene.
  let named=false,custom=false
  function finish(name,x=0,y=0,z=0,angle=0,{commercial=false,lightBase=y?0:null}={}){
    if(!b.p.length)return
    if(record){
      // Sloping gardens can extend below the house floor in local coordinates.
      if(named)record(b,0,'Landmark',name,custom ? details.catalogBase??0 : 0,custom)
      b.clear()
      return
    }
    for(const {x:u,y:v,z:w,kind,length} of hoists){
      const point=worldPoint(plan,x+u*cos(angle)+w*sin(angle),z+w*cos(angle)-u*sin(angle))
      signals.push({...point,alt:y+v,kind,length})
    }
    hoists.length=0
    // Most landmarks use entrance level as their local origin. Lakeside
    // estates built at absolute elevations can specify a raised entrance.
    if(named&&lightBase!==null)b.uplight(0,lightBase)
    const mesh=b.mesh()
    mesh.name=name
    mesh.position.set(x,y,z)
    mesh.rotation.y=angle
    city.add(mesh)
    for(const outlet of outlets){
      const {x:u,y:v,z:w,kind,strength}=outlet
      const point=worldPoint(plan,x+u*cos(angle)+w*sin(angle),z+w*cos(angle)-u*sin(angle))
      const seed=(Math.imul(plan.seed??1,1664525)+Math.imul(smokeSources.length,1013904223))>>>0
      smokeSources.push({...point,alt:y+v,kind,seed,strength,domestic:kind==='chimney'&&!commercial})
    }
    outlets.length=0
    b.clear()
  }
  function slab(c,x,y,z,w,h,d,masonry=false){
    if(masonry)b.wall(c,x,y+h/2,z,w,h,d)
    else b.box(c,x,y+h/2,z,w,h,d)
  }
  function panel(c,x,y,z,w,h,side=false){
    const a=side?0:w/2,d=side?w/2:0
    b.face(c,[x-a,y,z-d],[x+a,y,z+d],[x+a,y+h,z+d],[x-a,y+h,z-d])
  }
  function arch(x,y,z,w,h,side=false,c=shadow){
    const r=w/2
    panel(c,x,y,z,w,h-r,side)
    const points=[]
    for(let i=0;i<=8;i++){
      const dx=r*cos(PI*i/8)
      points.push([x+(side?0:dx),y+h-r+r*sin(PI*i/8),z+(side?dx:0)])
    }
    b.face(c,...points)
  }
  function hip(x,y,z,w,d,h,c=clay){
    const a=w/2+.6,f=d/2+.6,r=Math.min(a,f)*.72
    const p=[x-a,y,z-f],q=[x+a,y,z-f],s=[x+a,y,z+f],t=[x-a,y,z+f]
    const u=[x-a+r,y+h,z-f+r],v=[x+a-r,y+h,z+f-r]
    if(a>f)u[2]=v[2]=z
    else u[0]=v[0]=x
    const start=b.p.length
    b.face(c,p,q,...(a>f?[v,u]:[u]))
    b.face(c,q,s,...(a>f?[v]:[v,u]))
    b.face(c,s,t,...(a>f?[u,v]:[v]))
    b.face(c,t,p,...(a>f?[u]:[u,v]))
    b.roof(start)
    b.box('#884434',x,y-.25,z,2*a,.55,2*f)
  }
  function smokeOutlet(x,y,z,kind='chimney',strength=1){
    if(!record)outlets.push({x,y,z,kind,strength})
  }
  function chimney(x,y,z,h,color='#d69a71',w=1.7,d=1.9){
    slab(color,x,y,z,w,h,d)
    const top=y+h+.31
    slab('#b58b71',x,y+h,z,w+.3,.3,d+.3)
    b.face(shadow,[x-w*.32,top,z-d*.32],[x-w*.32,top,z+d*.32],
      [x+w*.32,top,z+d*.32],[x+w*.32,top,z-d*.32])
    smokeOutlet(x,top,z)
  }
  function house(x,y,z,w,d,floors,color=pick(walls),tile=pick(roofs),ornate=false,balconies=[]){
    const start=b.p.length
    const h=floors*4.6+1,top=y+h,roofHeight=Math.min(w,d)*.21
    b.wall(color,x,y+(h-9)/2,z,w,h+9,d,y)
    hip(x,top,z,w,d,roofHeight,tile)
    b.box(stone,x,top-1,z,w+.45,.7,d+.45)
    if(ornate||random()<.42)chimney(x+w*.27,top,z,Math.max(5.2,roofHeight+1.2))
    const shutters=pick(['#47594e','#526469','#614d42'])
    for(const side of [false,true]){
      const span=side?d:w,count=Math.floor(span/4.2)
      for(const sign of [-1,1]){
        if(sign===1&&!side&&!ornate)continue
        for(let i=0;i<count;i++){
          const u=span*((i+.5)/count-.5)
          const X=x+(side?sign*(w/2+.08):u),Z=z+(side?u:sign*(d/2+.08))
          for(let j=0;j<floors;j++){
            const Y=y+1+4.6*j
            const opening=b.p.length
            if(!j&&(ornate||i===Math.floor(count/2))){
              arch(X,y,Z,3,4.35,side)
              b.opening(opening,true)
            }else{
              panel(shutters,X,Y,Z,2.35,2.8,side)
              b.opening(opening)
              b.lights.push(X+(side?sign*.25:0),Y+1.4,Z+(side?0:sign*.25),0)
              if(ornate)panel(marble,X,Y-.32,Z,2.9,.34,side)
            }
          }
        }
      }
    }
    if(ornate)for(let i=1;i<floors;i++)b.box(stone,x,y+i*4.6,z,w+.6,.42,d+.6)
    for(const floor of balconies)balcony(x,y+floor*4.6,z-d/2,w*.8)
    if(named)b.uplight(start,y)
    else b.houseLights(start,x,y,z,ornate)
    if(!named)record?.(b,start,'House',null,y,custom)
  }
  function balcony(x,y,z,width){
    b.box(stone,x,y,z-1.5,width,.6,3)
    panel(iron,x,y+.3,z-3,width,.85)
  }
  function tree(x,y,z,r=5,poplar=false){
    const start=b.p.length
    slab('#71523a',x,y,z,1,7,1)
    b.part(crown,pick(['#548042','#6c9344','#477447','#7e9c48']),[x,y+(poplar?10:7),z],
      poplar?[r*.6,r*1.62,r*.6]:[r,r*.86,r],upright)
    b.treeFrom(start,x,y,z,poplar?10+1.62*r:7+.86*r,poplar?3.2:1.55)
  }
  function lamp(x,y,z){
    b.lights.push(x,y+7.6,z,1)
    slab(iron,x,y,z,.44,7,.44)
    b.box(iron,x,y+6,z,4,.32,.32)
    for(const i of [-1,0,1])b.part(crown,marble,[x+i*1.8,y+7.6-Math.abs(i),z],[.73,1,.73],upright)
  }
  // Continuous masonry embankment, with broad steps between the steamer piers.
  function quay({left,right,front,back,height:y,opening,gap,bridge=true}){
    if(gap){
      const [a,c]=gap
      if(a-left>3)quay({left,right:a,front,back,height:y,opening})
      if(right-c>3)quay({left:c,right,front,back,height:y,opening})
      if(!bridge)return
      // A shallow masonry arch carries the promenade over the river mouth.
      const middle=(a+c)/2,span=c-a+2,z=front+9
      slab('#dbc5a3',middle,y-.9,z,span,.95,18)
      const strips=Math.ceil(span/2)
      for(let i=0;i<strips;i++){
        const u=(i+.5)/strips*2-1,low=(y-1.4)*Math.sqrt(1-u*u)
        for(const s of [front+.5,front+17.5])slab('#b99a79',middle+u*span/2,low,s,span/strips+.02,y-.9-low,1)
      }
      for(const s of [front+.4,front+17.6])slab(stone,middle,y+.05,s,span,.95,.6)
      return
    }
    const x=(left+right)/2,w=right-left
    slab('#a29480',x,-6,(front+back)/2,w,y+6,back-front,true)
    slab('#dbc5a3',x,y-.55,(front+back)/2,w+.2,.6,back-front+.3)
    b.box(stone,x,y,front,w,.65,1.6)
    if(w>55&&!opening)hoist(left+12,y+13,front+2,6,'flag',13)
    for(let i=left+6;i<right;i+=12){
      b.box('#786e5d',i,y/2,front-.35,1.25,y,1)
      if(!opening||Math.abs(i-opening[0])>opening[1])tree(i,y,front+12,5,(i-left-6)%48===0)
      if((i-left-6)%36===0)lamp(i,y,front+3)
    }
  }
  function steps(x,front,width,height){
    const count=Math.ceil(height/.6)
    for(let i=0;i<count;i++){
      slab('#d7c3a0',x,-2,front+1+(i-count)*2,width,2.6+i*(height-.2)/count,2.1)
    }
  }
  function sailboats(left,front,count,spacing=18){
    for(let i=0;i<count;i++){
      const x=left+spacing*i,z=front-random()*8
      slab(i%2?iron:'#8c4531',x,.1,z,4,1.3,14)
      slab(stone,x,1.4,z,4.2,.45,14)
      const mast=13+random()*6
      slab('#875637',x,1.8,z,.32,mast,.32)
      hoist(x,1.8+mast,z,3.6,'pennant')
      b.rod(stone,.1,[x,14,z],[x,2,z-7])
      b.rod(stone,.1,[x,14,z],[x,2,z+7])
    }
  }
  function steamer(x,z){
    for(const side of [-1,1]){
      const tip=[x+side*30,2.7,z]
      b.face(iron,[x+side*22,0,z-5],[x+side*22,3,z-5],tip,[x+side*27,0,z])
      b.face(iron,[x+side*22,0,z+5],[x+side*22,3,z+5],tip,[x+side*27,0,z])
      b.face(stone,[x+side*22,3,z-5],[x+side*22,3,z+5],tip)
      slab(iron,x+side*19,3,z,.3,11,.3)
      for(let i=-8;i<=8;i++)slab(marble,x+i*2,3,z+side*4,.3,4,.35)
    }
    slab(iron,x,-1,z,44,4,10)
    slab(slate,x,3,z,33,3,8)
    slab(marble,x,6,z,38,1,10)
    slab(stone,x+9,7,z,6,3,6)
    drum(x,7,z,1.6,7,'#c34126')
    drum(x,14,z,1.7,2,iron)
    hoist(x-19,14,z,5,'pennant')
    smokeOutlet(x,16,z,'steamer',.6)
  }
  function pier(x,z){
    const start=b.p.length
    slab('#80563d',x,1,z-27,9,1.25,54)
    slab('#936447',x,1,z-53,33,1.3,9)
    for(const s of [-1,1])for(let i=0;i<5;i++){
      const X=x+4.6*s,Z=z-5-i*11
      slab('#694930',X,-2,Z,.86,6,.86)
      slab(stone,X,4,Z,.89,.8,.89)
    }
    for(const s of [-1,1])for(const u of [-12,0,12])slab(iron,x+u,2,z-53+s*3,.36,4,.36)
    hip(x,6,z-53,28,8,2,'#487868')
    hoist(x,17,z-53,6,'flag',11)
    record?.(b,start,'Pier',null,0)
  }
  // Perimeter blocks around gardens, with narrow lanes breaking up the roof lines.
  function block(left,right,front,back,minimum=-Infinity){
    const w=right-left,d=back-front,x=(left+right)/2,z=(front+back)/2
    if(w<10||d<38)throw Error(plan.name+' block needs at least 10 × 38 metres')
    const {min,max}=plot(left,right,front,back)
    const y=Math.max(ground(x,z)+1,minimum,max-6)
    const depth=Math.max(10,y-min+1)
    slab('#c6af8d',x,y-depth,z,w+8,depth,d+8,true)
    const count=Math.max(1,Math.round(w/(style.lotWidth??23)))
    for(const s of [-1,1]){
      for(let i=0;i<count;i++){
        const width=w/count,X=left+(i+.5)*width,Z=z+s*(d/2-9)
        house(X,Math.max(y,ground(X,Z)),Z,width-.45,18,floors())
      }
      if(w>=36&&d>52&&random()>1-(style.sideDensity??.82)){
        const pieces=Math.ceil((d-37)/36),depth=(d-37)/pieces
        for(let i=0;i<pieces;i++)house(x+s*(w/2-8),y,z+(i-(pieces-1)/2)*depth,16,depth-.5,low+Math.floor(random()*Math.max(1,high-low)))
      }
    }
    if(d>50)tree(x,y,z)
  }
  function drum(x,y,z,r,h,color,n=16){
    b.part(new T.CylinderGeometry(r,r,h,n).toNonIndexed(),color,[x,y+h/2,z],[1,1,1],upright)
  }
  function dome(x,y,z,r,h){
    const at=(i,j)=>{
      const a=i*PI/8,t=j*PI/12
      return [x+r*cos(a)*cos(t),y+h*sin(t),z+r*sin(a)*cos(t)]
    }
    for(let i=0;i<16;i++)for(let j=0;j<6;j++){
      b.face(i%2?copper:'#64aa99',at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1))
      if(!(i%2))b.rod('#37695f',r*.023,at(i,j),at(i,j+1))
    }
  }
  function cross(x,y,z){
    slab(gold,x,y,z,.72,6,.72)
    b.box(gold,x,y+4,z,4,.65,.65)
  }
  function pediment(y,z,w,h,x=0){
    b.face(marble,[x-w/2,y,z],[x+w/2,y,z],[x,y+h,z])
    b.face('#ceaa86',[x-w*.39,y+.7,z-.1],[x+w*.39,y+.7,z-.1],[x,y+h*.81,z-.1])
    b.box(marble,x,y,z,w+1,1,1)
  }
  function awnings(w,d,c){
    for(let i=0;i<w;i++){
      const x=i-w/2,Z=-d/2
      b.face(i%2?stone:c,[x,5,Z],[x+1,5,Z],[x+1,3.8,Z-4],[x,3.8,Z-4])
    }
  }

  // Keep the slab bottom anchored on sloping sites. Sample the whole plot
  // before accepting a block so an ungraded waterfront cannot be paved over.
  function plot(left,right,front,back,offsetX=0,offsetZ=0,angle=0){
    let min=Infinity,max=-Infinity
    const nx=Math.ceil((right-left)/12),nz=Math.ceil((back-front)/12)
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const x=left+(right-left)*i/nx,z=front+(back-front)*j/nz
      const {east,north}=worldPoint(plan,offsetX+x*cos(angle)+z*sin(angle),offsetZ+z*cos(angle)-x*sin(angle))
      if(waterLevel(east,north)!==null)throw Error(plan.name+' plot crosses water at '+east+', '+north)
      const h=terrainHeight(east,north)
      min=Math.min(min,h)
      max=Math.max(max,h)
    }
    return {min,max}
  }
  function church({name,x,z,y=ground(x,z),angle=0,width=22,length=42,height=19,
    tower=39,spire=12,cupola=0,color=stone,tile=clay}){
    const site=plot(-width/2,width/2+(tower?9:0),-length/2,length/2,x,z,angle)
    y=Math.max(y,site.max)
    const base=Math.max(8,y-site.min+1)
    b.wall(color,0,(height-base)/2,0,width,height+base,length,0)
    hip(0,height,0,width,length,6,tile)
    pediment(height,-length/2-.1,width,6)
    arch(0,0,-length/2-.1,5,9)
    for(const s of [-1,1])for(const offset of [-.32,-.1,.1,.32]){
      arch(s*(width/2+.1),height*.35,length*offset,2.8,height*.45,true)
    }
    if(cupola){
      drum(0,height,0,cupola,9,marble)
      dome(0,height+9,0,cupola,cupola)
      cross(0,height+9+cupola,0)
    }
    if(tower){
      const a=width/2+4
      b.wall(color,a,(tower-base)/2,0,9,tower+base,9,0)
      for(const dy of [-9,-1])b.box(marble,a,tower+dy,0,10,1,10)
      for(const s of [-1,1])for(const u of [-2,2]){
        arch(a+u,tower-8,s*4.6,2.5,6)
        arch(a+s*4.6,tower-8,u,2.5,6,true)
      }
      hip(a,tower,0,10,10,spire,tile)
      cross(a,tower+spire,0)
    }
    finish(name,x,y,z,angle)
  }
  const kit={b,finish,hoist,steamer,sailboats,balcony,slab,arch,hip,house,tree,lamp,drum,dome,cross,pediment,awnings,
    panel,church,chimney,smokeOutlet,ground,plot,random,pick,plaster:walls,tiles:roofs,
    stone,marble,slate,shadow,clay,copper,iron,gold}
  for(const q of plan.quays??[])quay(q)
  for(const row of plan.steps??[])steps(...row)
  for(const row of plan.piers??[])pier(...row)
  for(const row of plan.sailboats??[])sailboats(...row)
  for(const row of plan.steamers??[])steamer(...row)
  custom=true
  details.front?.(kit)
  custom=false
  finish(plan.promenade??'Waterfront')
  if(typeof plan.blocks==='function')plan.blocks(random,block)
  else for(const row of plan.blocks??[])block(...row)
  for(const {x,z,width,depth,base=ground(x,z),levels=floors(),color,tile,ornate,balconies=[]} of plan.houses??[]){
    const site=plot(x-width/2,x+width/2,z-depth/2,z+depth/2)
    const y=Math.max(base,site.max)
    if(details.terrace)details.terrace(kit,x,z,width,depth,site.min,y)
    else if(y-site.min>9)slab(stone,x,site.min-1,z,width,y-site.min,depth,true)
    house(x,y,z,width,depth,levels,color,tile,ornate,balconies)
  }
  for(const [x,z,r] of plan.trees??[])tree(x,ground(x,z),z,r)
  custom=true
  details.streets?.(kit)
  for(const route of crowd?.streets??[])if(route.sections)paveStreet(b,route)
  for(const [x,y,z] of crowd?.shelters??[]){
    slab('#ceb18a',x,y-2,z+1.6,3.6,4.85,3.2)
    hip(x,y+2.85,z+1.6,3.6,3.2,.55)
    arch(x,y,z-.06,1.85,2.45,false,'#433831')
  }
  custom=false
  finish(plan.district??'Town blocks')
  named=true
  for(const item of plan.churches??[])church(item)
  custom=true
  details.landmarks?.(kit)
  finish('Additional scenery')
  if(signals.length)city.userData.windSignals=signals
  if(smokeSources.length)city.userData.smokeSources=smokeSources
  return city
}
