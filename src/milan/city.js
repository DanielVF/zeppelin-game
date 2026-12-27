import * as T from 'three'
import source from '../../data/milan/trials.json'
import derived from '../../data/milan/trial-geometry.json'
import {streetHeight} from '../milanGrade.js'
import {Mesher} from './mesher.js'
import {cityMaterial,treeMaterial,styles} from './material.js'
import {paint,surface,building,rails,planting,placer,measure,crowns} from './fabric.js'
import {createStream,tileIndex,cellSize,loadRange} from './stream.js'
import {tileSteps} from './tile.js'
import {createCityShadows} from './shadows.js'
import {duomo,galleria,monument,lamps,giureconsulti,casello,church,stack,shed,tram} from './landmarks.js'

export const features=new Map(source.features.map(f=>[f.id,f]))
const {atan2,hypot,PI,sin,cos,round,max}=Math

// Tile files are plain assets, fetched on approach and released after use.
const files=tileIndex(import.meta.glob('../../data/milan/tiles/*_*_*.json',{eager:true,query:'?url',import:'default'}))
const districts=import.meta.glob('./districts/*.js')
async function readTile({url}){
  const response=await fetch(url)
  if(!response.ok)throw Error(`HTTP ${response.status}`)
  return response.json()
}

function buildTrial(name,material,leaves){
  const data=derived[name],list=source.features.filter(f=>f.properties.trial===name)
  const extent=list.find(f=>f.properties.kind==='extent').geometry.coordinates[0]
  const ox=round(extent.reduce((a,p)=>a+p[0],0)/extent.length),on=round(extent.reduce((a,p)=>a+p[1],0)/extent.length)
  const group=new T.Group(),near=new T.Group(),smoke=[]
  group.name='Milan '+name
  group.add(near)
  // The graded street, without the canals cut into the terrain below it.
  const y=streetHeight
  const b=new Mesher(),small=new Mesher(),ground=new Mesher()
  const local=(e,n)=>[e-ox,-(n-on)]
  const finish=(mesher,parent)=>{if(mesher.p.length)parent.add(mesher.build(material))}
  const place=placer({local,y,to:b})

  for(const s of data.surfaces)surface(s,{ground,ox,on,y})

  // Cull in 260 m cells. Every building has one owner cell.
  const cells=new Map(),shared={local,ox,on,y,smoke,ground,arcade:name==='duomo'}
  data.buildings.forEach((q,index)=>{
    const p=q.walls[0].p,key=Math.floor(p[0]/2600)+','+Math.floor(p[1]/2600)
    if(!cells.has(key))cells.set(key,new Mesher())
    building(q,index,cells.get(key),small,shared)
  })
  for(const m of cells.values())finish(m,group)
  for(const f of list)if(['track','tram'].includes(f.properties.kind))rails(f.properties.kind,f.geometry.coordinates,shared)

  const site=id=>features.get(id)
  if(name==='duomo'){
    place(-2124,-53445.5,duomo,{style:styles.tracery})
    place(-2173.5,-53376,k=>galleria(k,{north:-53376+53146,cross:-53376+53284,half:18.5,arm:51,width:13.6}))
    place(-2233.5,-53445.5,monument,{plan:.72,tall:.85})
    // Octagonal railing and the lamp standards of M01.
    place(-2233.5,-53445.5,({b,slab})=>{
      const p=Array.from({length:9},(_,i)=>[12.3*cos(PI/8+i*PI/4),12.3*sin(PI/8+i*PI/4)])
      for(let i=0;i<8;i++){
        const [x,z]=p[i],[u,v]=p[i+1],l=hypot(u-x,v-z)
        slab('#cfc3ae',(x+u)/2,0,(z+v)/2,l,.45,.5,-atan2(v-z,u-x))
        for(const h of [.95,1.6])b.rod('#2d3636',.05,[x,h,z],[u,h,v])
        for(let j=0;j<l;j+=1)b.rod('#2d3636',.03,[x+(u-x)*j/l,.4,z+(v-z)*j/l],[x+(u-x)*j/l,1.75,z+(v-z)*j/l])
      }
    },{to:small})
    const posts=[[-2256,-53404],[-2272,-53486],[-2190,-53393],[-2195,-53486],[-2272,-53445],[-2184,-53424],[-2193,-53459],[-2150,-53402],[-2150,-53489],
      [-2110,-53398],[-2070,-53390],[-2030,-53391],[-2100,-53495],[-2060,-53500],[-2010,-53500],[-2310,-53388],[-2322,-53396],[-2345,-53377],[-2236,-53394],[-2236,-53496]]
    place(ox,on,k=>lamps(k,posts.map(([e,n])=>[e-ox,0,on-n])),{to:small})
    place(ox,on,k=>{
      for(const [e,n,a,c] of [[-2205,-53390.5,0,'#a63a28'],[-2262,-53391.5,.05,'#c98a2f'],[-2100,-53497.5,0,'#c98a2f']])
        tram(k,e-ox,y(e,n)-y(ox,on)+.35,on-n,a,c)
    })
    // Flower ornament in the south-west bed, prominent in the M01 foreground.
    place(-2256,-53463,({b})=>{
      for(let i=0;i<5;i++){
        const a=-.6+i*.62,c=cos(a),s=sin(a),r=6.4
        b.face(i%2?'#8d3b2d':'#b98a3e',[0,.5,0],[c*r*.6-s*1.4,.52,s*r*.6+c*1.4],[c*r,.5,s*r],[c*r*.6+s*1.4,.52,s*r*.6-c*1.4])
      }
    },{to:small})
    const street=[[-2368.5,-53334.5],[-2303,-53371.5]].map(([e,n])=>[e+2368.5,-53334.5-n])
    place(-2368.5,-53334.5,k=>giureconsulti(k,...street))
  }
  if(name==='venezia'){
    for(const id of ['t2-casello-w','t2-casello-e']){
      const p=site(id).geometry.coordinates[0]
      const e=(p[0][0]+p[2][0])/2,n=(p[0][1]+p[2][1])/2
      place(e,n,k=>casello(k,atan2(p[1][1]-p[0][1],p[1][0]-p[0][0])))
    }
    const f=site('t2-bastione'),line=f.geometry.coordinates,w=f.properties.width/2
    const crest=f.properties.crest,wall='#a58a6d'
    let last
    line.forEach(([e,n],i)=>{
      const [a,c]=line[Math.max(0,i-1)],[u,v]=line[Math.min(line.length-1,i+1)],l=hypot(u-a,v-c)
      const nx=-(v-c)/l,nn=(u-a)/l,h=crest[Math.min(i,crest.length-1)]
      const at=(d,lift)=>{const E=e+nx*d,N=n+nn*d;return [E-ox,y(E,N)+lift,on-N]}
      const row={out:at(w,-.3),top:at(w-1,h+.02),lip:at(w-1,h+1),inner:at(w-1.6,h+1),deck:at(w-1.6,h+.06),back:at(-w+7,h+.06),foot:at(-w,.05)}
      if(last){
        // Brick face to the ring road, planted slope toward the gardens.
        b.face(wall,last.out,row.out,row.lip,last.lip)
        b.face('#cbbd9f',last.lip,row.lip,row.inner,last.inner)
        b.face(wall,last.inner,row.inner,row.deck,last.deck)
        ground.quad(paint.gravel,last.deck,row.deck,row.back,last.back,Array(4).fill([0,0,0,styles.gravel]))
        ground.quad(paint.lawn,last.back,row.back,row.foot,last.foot,Array(4).fill([0,0,0,styles.lawn]))
      }else b.face(wall,row.out,row.lip,row.back,row.foot)
      last=row
    })
    b.face(wall,last.out,last.lip,last.back,last.foot)
    // A solid wall encloses the Villa garden. The public garden has an open rail.
    const fence=(ring,close,h,t,color,to,skip=()=>false)=>{
      for(let i=1;i<ring.length;i++){
        const [a,n]=ring[i-1],[e,v]=ring[i]
        if(skip(a,n,e,v))continue
        const [x,z]=local((a+e)/2,(n+v)/2),l=hypot(e-a,v-n)
        to.box(color,x,y((a+e)/2,(n+v)/2)+h/2,z,l,h,t,atan2(v-n,e-a))
      }
    }
    fence(site('t2-villa-garden').geometry.coordinates[0],true,3,.5,'#cdb48c',b,(a,n,e,v)=>n>-52515&&v>-52515&&a>-1440&&e>-1440)
    const park=site('t2-giardini').geometry.coordinates[0]
    fence(park,true,.6,.45,'#bdb09a',b,(a,n,e,v)=>(n+v)/2>-52300&&(a+e)/2>-1420)
    fence(park,true,2,.1,'#38413d',small,(a,n,e,v)=>(n+v)/2>-52300&&(a+e)/2>-1420)
    const posts=[]
    for(let i=0;i<13;i++)posts.push([-1243+i*18+11,-52640+i*27.5-8])
    posts.push([-1050,-52300],[-1015,-52335],[-985,-52290],[-1025,-52275])
    place(ox,on,k=>lamps(k,posts.map(([e,n])=>[e-ox,0,on-n]),6),{to:small})
    const t=(e,n,c)=>k=>tram(k,e-ox,.3,on-n,.98,c)
    place(ox,on,k=>{t(-1108,-52467,'#c98a2f')(k);t(-1200,-52601,'#a63a28')(k)})
  }
  if(name==='north'){
    for(const f of list)if(f.properties.kind==='stack'){
      const [e,n]=f.geometry.coordinates,{height,radius}=f.properties
      place(e,n,k=>stack(k,height,radius))
      smoke.push({east:e,north:n,alt:y(e,n)+height+.6,kind:'works',strength:height>40?1:.72,seed:round(-e*3-n)})
    }
    smoke.push({east:-1488,north:-51270,alt:y(-1488,-51270)+42,kind:'complex',seed:5126})
    const s=site('t3-shed'),[a,n,e,v]=s.properties.axis
    place(a,n,k=>shed(k,hypot(e-a,v-n),33,s.properties.height,9),{angle:atan2(v-n,e-a)})
    const c=site('t3-gioachino').geometry.coordinates[0]
    const m=c.slice(1).reduce(([x,z],p)=>[x+p[0]/(c.length-1),z+p[1]/(c.length-1)],[0,0])
    place(...m,k=>church(k,-.42))
    // Standing goods stock beside the yard sheds and coaches by the station.
    const [p,q]=[site('t3-main-1'),site('t3-main-4')].map(f=>f.geometry.coordinates)
    const train=(line,start,count,gap,color)=>{
      let run=-start
      for(let i=1;i<line.length;i++){
        const [a,n]=line[i-1],[e,v]=line[i],l=hypot(e-a,v-n)
        for(;run<l&&count;run+=gap){
          if(run<0)continue
          const E=a+(e-a)*run/l,N=n+(v-n)*run/l,r=atan2(v-n,e-a),[x,z]=local(E,N)
          b.box('#2b2d2c',x,y(E,N)+1.3,z,gap-1.4,.5,2.4,r)
          b.box(color[count%color.length],x,y(E,N)+2.75,z,gap-1.8,2.4,2.7,r)
          b.box('#6b645b',x,y(E,N)+4.05,z,gap-1.6,.25,2.8,r)
          count--
        }
        run-=l
      }
    }
    train(p,60,14,8.6,['#6d3f30','#5b4a3c','#7a5236'])
    train(q,150,7,13,['#4c5a3a','#7d3b28'])
  }
  finish(b,group)
  finish(small,near)
  finish(ground,group)

  planting(data.trees,leaves,{local,y,group,near})
  group.position.set(ox,0,-on)
  group.updateMatrixWorld(true)
  return {name,group,near,smoke,ox,on,radius:max(...extent.map(([e,n])=>hypot(e-ox,n-on))),
    stats:{buildings:data.buildings.length,trees:data.trees.length,...measure(group)}}
}

export function createCity(scene,light,smoke,townShadows){
  const material=cityMaterial(light),leaves={material:treeMaterial(light),shapes:crowns()}
  const trials=Object.keys(derived).map(name=>buildTrial(name,material,leaves))
  // One box around all the tiles, which cover the trial areas too.
  const [i,j]=[0,1].map(k=>files.map(f=>f.at[k]))
  const area={west:Math.min(...i)*cellSize,east:(max(...i)+1)*cellSize,south:Math.min(...j)*cellSize,north:(max(...j)+1)*cellSize}
  const ground=streetHeight((area.west+area.east)/2,(area.south+area.north)/2)
  const shadows=townShadows&&createCityShadows(light,townShadows,area,ground)
  townShadows?.grow()
  for(const t of trials){
    scene.add(t.group)
    shadows?.add(t.group,t.near)
    for(const s of t.smoke)smoke?.addSource(s)
  }
  const models={}
  let ready,shown=true
  const loadModels=()=>ready??=Promise.all(Object.entries(districts).map(async([path,load])=>{
    const name=path.match(/([^/]+)\.js$/)[1]
    for(const [key,draw] of Object.entries((await load()).models))models[name+'/'+key]=draw
  }))
  // Sources stay registered after a tile unloads. They are few, and works
  // smoke should remain in sight beyond the range of the buildings.
  const smoking=new Set()
  const city={
    trials,
    // Tiles finished and milliseconds spent per update. The survey lifts these limits.
    perFrame:1,budget:5,parallel:6,
    // Close captures shorten this. Tiles beyond it are neither loaded nor drawn.
    range:loadRange,
    onChange:()=>{},
    get pending(){return shown?stream.pending:0},
    get loading(){return stream.loading},
    get waiting(){return shown?stream.waiting:0},
    get tiles(){
      const sum={tiles:0,buildings:0,trees:0,triangles:0,bytes:0}
      for(const {tile} of stream.slots)if(tile){
        sum.tiles++
        for(const [k,v] of Object.entries(tile.stats))sum[k]+=v
      }
      return sum
    },
    setVisible(on){shown=on},
    // Returns true while some of the shadows are out of date.
    shade(renderer,camera,all){return shadows?.update(renderer,camera,all,shown)??false},
    update(viewer,detail,overlay){
      material.setOverlay(overlay)
      const show=(t,distance)=>{
        t.group.visible=shown&&distance<15000*detail.zoom
        // A tile directly below a high flight can be kilometres from the eye.
        const d=hypot(distance,viewer.y-ground)/detail.zoom
        t.near.visible=d<1100
        for(const o of t.group.children)if(o.isInstancedMesh){
          o.visible=o.userData.far===(d>350)
          if(o.userData.far)o.geometry=o.userData.shapes[d>2300?3:d>900?2:1]
        }
      }
      for(const t of trials)show(t,max(0,hypot(viewer.x-t.ox,viewer.z+t.on)-t.radius*.55))
      if(shown)stream.update(viewer.x,-viewer.z,city.perFrame,city.budget)
      for(const {tile,distance} of stream.slots)if(tile){
        show(tile,distance)
        if(distance>=city.range)tile.group.visible=false
      }
    }
  }
  const stream=createStream({tiles:files,
    fetch:async tile=>(await Promise.all([readTile(tile),loadModels()]))[0],
    build:(at,data)=>tileSteps(at,cellSize,data,material,leaves,models),
    ready({key,tile}){
      scene.add(tile.group)
      if(shadows){
        const {dispose}=tile
        shadows.add(tile.group,tile.near)
        tile.dispose=()=>{shadows.remove(tile.group);dispose()}
      }
      if(!smoking.has(key))for(const s of tile.smoke)smoke?.addSource(s)
      smoking.add(key)
    },
    parallel:()=>city.parallel,
    range:()=>city.range,
    changed:()=>city.onChange()})
  return city
}
