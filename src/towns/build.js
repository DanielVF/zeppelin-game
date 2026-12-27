import {paveStreet} from './street.js'
import {tileRoof} from './roofs.js'
import {TownAssembly} from './surfaces.js'
import * as T from 'three'
import {terrainHeight,waterLevel} from '../terrain.js'
import {worldPoint} from './plans.js'
import {rng} from '../math.js'

const stone='#ffeac4', marble='#fff5df', slate='#48575a', shadow='#343b3c'
const clay='#b55338', copper='#52968a', iron='#314346', gold='#efbc58'
const plaster=['#ffdf9c','#e89972','#ffefce','#edc092','#f9ce88','#f5d6b1','#da8062']
const tiles=['#bb5034','#a14532','#d26b40','#c45b39','#9d4936']
const globe=new T.IcosahedronGeometry(1,1)
const blossom=new T.OctahedronGeometry(1)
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
    else if(named&&w>=5&&d>=5&&h>=6)b.wall(c,x,y+h/2,z,w,h,d,Math.max(y,0))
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
    tileRoof(b,x,y,z,w,d,h,c)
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
    // The detailing stream must never move the next plot, crowd or pier.
    const detail=rng(Math.floor(x*3117+z*7919+y*71)+(plan.seed??1))
    const h=floors*4.6+.65+detail()*.75,top=y+h,roofHeight=Math.min(w,d)*(.16+detail()*.105)
    const gable=!ornate&&detail()<.42
    b.wall(color,x,y+(h-9)/2,z,w,h+9,d,y)
    tileRoof(b,x,top,z,w,d,roofHeight,tile,gable?color:null)
    if(ornate)b.box(stone,x,top-.69,z,w+.47,.46,d+.47)
    if(ornate||random()<.42)chimney(x+w*.27,top,z,Math.max(4.3,roofHeight+1.2),detail()<.5?'#bf8563':'#e6c39c',1.35,1.46)
    const shutters=pick(['#285244','#40625b','#60483e','#304946','#495b68'])
    const entrance=detail()<.5?'#704030':'#374a41'
    const bays=Math.max(1,Math.floor(w/4.2))
    const row=ornate&&detail()<.43
    const front=z-d/2
    const galleries=new Map(balconies.map(floor=>{
      const width=(bays>3&&detail()<.6?bays-2:bays)*w/bays
      return [floor,Math.min(w-1,width-.6)]
    }))
    for(const side of [false,true]){
      const span=side?d:w,count=Math.max(1,Math.floor(span/4.2))
      for(const sign of [-1,1]){
        const street=!side&&sign<0
        for(let i=0;i<count;i++){
          const u=span*((i+.5)/count-.5)
          const X=x+(side?sign*(w/2+.08):u),Z=z+(side?u:sign*(d/2+.08))
          const doorway=street&&(row||i===Math.floor(count/2)||
            crowd?.paths.some(path=>path.doors.some(([s,z])=>Math.abs(z-Z)<.25&&Math.abs(path.point(s,1).x-X)<1.7)))
          for(let j=0;j<floors;j++){
            const Y=y+1+4.6*j
            const opening=b.p.length
            if(!j&&doorway){
              arch(X,y,Z,3.35,4.28,false,entrance)
              b.opening(opening,true)
            }else{
              const shut=detail()<(street?.14:.31)
              const french=street&&Math.abs(u)<(galleries.get(j)??0)/2
              panel(shutters,X,Y-(french?.7:0),Z,shut?1.98:3.18,french?3.5:2.83,side)
              const room=b.opening(opening,false,shut)
              if(street&&!french){
                // A projecting limestone sill catches the sky over a dark drip edge.
                const a=shut?1.13:1.26
                b.face(stone,[X-a,Y,Z],[X+a,Y,Z],[X+a,Y,Z-.43],[X-a,Y,Z-.43])
                panel('#c5ad92',X,Y-.16,Z-.43,2*a,.16)
              }
              if(room)b.lights.push(X+(side?sign*.25:0),Y+1.4,Z+(side?0:sign*.25),-room)
            }
          }
        }
      }
    }
    if(ornate){
      for(const s of [-1,1])panel(stone,x+s*(w/2-.38),y,front-.06,.7,h-.65)
      for(let j=1;j<floors;j++)b.box(stone,x,y+j*4.6,front,w+.24,.23,.57)
    }
    for(const [floor,span] of galleries){
      balcony(x,y+floor*4.6,front,span)
      if(ornate&&detail()<.68){
        const boxes=Math.min(3,Math.floor(span/4))
        for(let i=0;i<boxes;i++){
          const X=x+span*((i+.5)/boxes-.5),Y=y+floor*4.6+1.08
          b.box('#ac5338',X,Y,front-2,2.8,.52,.48)
          const flowers=detail()<.7?'#e13c37':'#fff2c7'
          const foliage=b.p.length
          for(let k=-1;k<=1;k++){
            const u=X+k*.84,v=Y+.4+.16*detail()
            b.part(blossom,'#426534',[u,v,front-2.1],[.81,.48,.52],upright)
            b.part(blossom,flowers,[u,v+.23,front-2.37],[.47,.31,.32],upright)
          }
          b.flowers(foliage)
        }
      }
    }
    if(ornate&&detail()<.44){
      // Sloping canvas awning with a folded valance over a shop entrance.
      const cloth=detail()<.5?'#336e60':'#a04937',n=9
      const width=Math.min(10,w*.77),centre=x+(bays%2?0:w/bays*.5)
      for(let i=0;i<n;i++){
        const left=centre+width*(i/n-.5),right=left+width/n,c=i%2?marble:cloth
        b.face(c,[left,y+4.52,front],[right,y+4.52,front],[right,y+3.46,front-3.5],[left,y+3.46,front-3.5])
        panel(c,(left+right)/2,y+3.06,front-3.5,width/n,.4)
      }
    }
    if(named)b.uplight(start,y)
    else b.houseLights(start,x,y,z,ornate)
    if(!named)record?.(b,start,'House',null,y,custom)
  }
  function balcony(x,y,z,width){
    const depth=1.85
    b.box(stone,x,y,z-depth/2,width,.35,depth)
    function rail(X,Z,w,side){
      const start=b.p.length
      panel(iron,X,y+.17,Z,w,1.23,side)
      b.railing(start)
    }
    rail(x,z-depth,width,false)
    for(const s of [-1,1])rail(x+s*width/2,z-depth/2,depth,true)
  }
  function tree(x,y,z,r=5,poplar=false){
    const start=b.p.length
    const leaf=pick(['#567e45','#688543','#507043','#779340'])
    const detail=rng(Math.floor(x*731+z*441+y*31))
    slab('#694d36',x,y,z,.63,7,.63)
    if(poplar){
      for(let i=0;i<3;i++)b.part(crown,'#2f553c',[x,y+6+i*r*.93,z],
        [r*(.54-.1*i),r*1.03,r*(.54-.1*i)],upright)
    }else{
      // Offset overlapping crowns so a row does not read as identical balls.
      const angle=detail()*2*PI
      for(let i=0;i<4;i++){
        const a=angle+i*2*PI/3,R=r*(.66+.17*detail()),spread=i===3?0:r*.47
        const tip=[x+cos(a)*spread,y+6+r*.34,z+sin(a)*spread]
        b.face('#5e4d37',[x-.28,y+3,z],[x+.28,y+3,z],tip)
        b.face('#5e4d37',[x,y+3,z-.28],[x,y+3,z+.28],tip)
        b.part(crown,leaf,[x+cos(a)*spread,y+6+r*(i===3?.57:detail()*.28),z+sin(a)*spread],
          [R,R*.93,R],upright)
      }
    }
    b.treeFrom(start,x,y,z,poplar?6+r*2.9:6+r*1.4,poplar?2.2:1.35)
  }
  function lamp(x,y,z){
    b.lights.push(x,y+7.6,z,1)
    b.rod(iron,.19,[x,y,z],[x,y+7.1,z])
    b.rod(iron,.33,[x,y,z],[x,y+1.45,z])
    b.rod(iron,.12,[x-1.8,y+6,z],[x+1.8,y+6,z])
    for(const side of [-1,1])b.rod(iron,.075,[x,y+4.9,z],[x+side*1.68,y+6,z])
    for(const i of [-1,0,1]){
      const X=x+i*1.8,Y=y+7.6-Math.abs(i)
      b.rod(iron,.32,[X,Y-.67,z],[X,Y-.43,z])
      b.rod(iron,.28,[X,Y+.47,z],[X,Y+.56,z])
    }
    const bulbs=b.p.length
    for(const i of [-1,0,1])b.part(globe,marble,[x+i*1.8,y+7.6-Math.abs(i),z],[.46,.59,.46],upright)
    b.globes(bulbs)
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
    slab('#d6c5ac',x,y-.55,(front+back)/2,w+.2,.6,back-front+.3,true)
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
      slab('#d7c3a0',x,-2,front+1+(i-count)*2,width,2.6+i*(height-.2)/count,2.1,true)
    }
  }
  function sailboats(left,front,count,spacing=18){
    for(let i=0;i<count;i++){
      const x=left+spacing*i,z=front-random()*8
      // Fine bow, flared gunwales and a recessed well between the thwarts.
      const hull=i%2?iron:'#903f30'
      const stations=[[-7,.03,2.12],[-4,1.58,1.7],[0,2.1,1.58],[4.7,1.84,1.61],[7,1.2,1.8]]
      for(const sign of [-1,1]){
        const edge=([u,w,y],scale,drop)=>[x+sign*w*scale,y-drop,z+u]
        for(let j=1;j<stations.length;j++){
          const a=stations[j-1],c=stations[j]
          for(const [color,left,top,right,bottom] of [[hull,.65,2.4,1,.24],[stone,1,.24,1,0],['#ad7548',1,0,.75,.1],[iron,.75,.1,0,.54]]){
            b.face(color,edge(a,left,top),edge(c,left,top),edge(c,right,bottom),edge(a,right,bottom))
          }
        }
      }
      b.face(hull,[x-1.2,1.8,z+7],[x+1.2,1.8,z+7],[x+.78,-.6,z+7],[x-.78,-.6,z+7])
      for(const u of [-3,0,3])slab('#c7915c',x,1.38,z+u,3,.15,.74)
      const mast=13+random()*6
      slab('#875637',x,1.4,z,.24,mast+.4,.24)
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
  // Cascades of ivy on the high edges of terraced plots. No new trunks
  // on the pavement or random draws from the town layout.
  function ivy(left,right,y,z){
    const detail=rng(Math.floor(left*421+z*131))
    for(let x=left+2;x<right-1;x+=4+detail()*7){
      const start=b.p.length,h=1.8+detail()*4.5
      for(let i=0;i<5;i++){
        const t=i/5
        b.part(crown,'#3f6037',[x+detail()-.5,y-.5-h*t,z-.28],[2.8-2*t,1.2,.75],upright)
      }
      b.treeFrom(start,x,y-h-2,z,h+3,.16)
    }
  }
  // Perimeter blocks around gardens, with narrow lanes breaking up the roof lines.
  function block(left,right,front,back,minimum=-Infinity){
    const w=right-left,d=back-front,x=(left+right)/2,z=(front+back)/2
    if(w<10||d<38)throw Error(plan.name+' block needs at least 10 × 38 metres')
    const {min,max}=plot(left,right,front,back)
    const y=Math.max(ground(x,z)+1,minimum,max-6)
    const depth=Math.max(10,y-min+1)
    slab('#c6af8d',x,y-depth,z,w+8,depth,d+8,true)
    if(y-ground(x,front)>5)ivy(left,right,y,front-4)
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
    else if(y-site.min>9){
      slab('#aa9983',x,site.min-2,z,width+.32,y-site.min+2,depth+.32,true)
      if(y-ground(x,z-depth/2)>5)ivy(x-width/2,x+width/2,y,z-depth/2-.16)
    }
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
