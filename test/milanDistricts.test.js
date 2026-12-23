import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {inMilan} from '../src/milan.js'
import {streetHeight} from '../src/milanGrade.js'
import {terrainHeight} from '../src/terrain.js'
import {riverAt} from '../src/rivers.js'

const root=new URL('../data/milan/',import.meta.url)
const read=name=>JSON.parse(readFileSync(new URL(name,root)))
const names=['heart','castello','brera','ambrogio','senato','monforte','ospedale','magenta','genova','ticinese','romana','centrale','monumentale','pagano','lazzaretto']
const sources=Object.fromEntries([...names,'shared','limits'].map(n=>[n,read(`districts/${n}.json`).features]))
const tiles=readdirSync(new URL('tiles/',root)).map(file=>({file,name:file.split('_')[0],...read('tiles/'+file)}))
const flat=c=>typeof c[0]==='number'?[c]:c.flatMap(flat)
const rings=g=>g.type==='Polygon'?g.coordinates:g.type==='MultiPolygon'?g.coordinates.flat():[]
const limits=Object.fromEntries(sources.limits.map(f=>[f.properties.district,rings(f.geometry)]))
const trials=read('trials.json').features.filter(f=>f.properties.kind==='extent').map(f=>rings(f.geometry))
const inside=(list,x,n)=>{
  let odd=false
  for(const r of list)for(let i=1;i<r.length;i++){
    const [a,b]=r[i-1],[c,d]=r[i]
    if((b>n)!==(d>n)&&x<a+(n-b)*(c-a)/(d-b))odd=!odd
  }
  return odd
}

test('district features have one owner, evidence and stay inside the city limit',()=>{
  const ids=Object.values(sources).flat().map(f=>f.id)
  assert.equal(new Set(ids).size,ids.length)
  const faults=[]
  for(const f of Object.values(sources).flat()){
    const p=f.properties
    if(p.targetYear!==1898||!p.sources.length||!p.confidence||!p.status)faults.push(f.id+' lacks its record')
    const out=flat(f.geometry.coordinates).find(([x,n])=>!inMilan(x,n))
    if(out)faults.push(`${f.id} leaves the city at ${out}`)
  }
  assert.deepEqual(faults,[])
})
const infill=new Set(Object.values(sources).flat().filter(f=>f.properties.infill).map(f=>f.id))
test('every built tile belongs to its district and nothing stands in two',()=>{
  for(const n of names)assert.ok(tiles.some(t=>t.name===n),n)
  for(const t of tiles)for(const b of t.buildings??[]){
    const p=b.walls[0].p
    let e=0,n=0
    for(let i=0;i<p.length;i+=3){e+=p[i];n+=p[i+1]}
    e/=p.length/3*10;n/=p.length/3*10
    // The average of a hollow or bent lot can fall outside it by a little.
    const near=[[0,0],[8,0],[-8,0],[0,8],[0,-8]].some(([a,c])=>inside(limits[t.name],e+a,n+c)||infill.has(b.id)&&trials.some(r=>inside(r,e+a,n+c)))
    assert.ok(near,`${t.file} ${b.id}`)
  }
})
test('paving meets across every district limit',()=>{
  // Rasterize the tiles' street and canal surfaces and walk both sides of each limit.
  const squares=new Map()
  for(const t of tiles)for(const {k,r} of t.surfaces??[])if(k==='street'||k==='water'){
    const list=r.map(q=>Array.from({length:q.length/2+1},(_,i)=>[q[i%(q.length/2)*2]/10,q[i%(q.length/2)*2+1]/10]))
    const [x,n]=list[0].reduce(([a,b],[c,d])=>[a+c/list[0].length,b+d/list[0].length],[0,0])
    const key=Math.floor(x/50)+','+Math.floor(n/50)
    if(!squares.has(key))squares.set(key,[])
    squares.get(key).push(list)
  }
  const covered=(x,n)=>trials.some(t=>inside(t,x,n))||(squares.get(Math.floor(x/50)+','+Math.floor(n/50))??[]).some(r=>inside(r,x,n))
  const owners=(x,n)=>names.filter(k=>inside(limits[k],x,n)).length+trials.filter(t=>inside(t,x,n)).length
  let shared=0,gaps=[]
  for(const list of Object.values(limits))for(const r of list)for(let i=1;i<r.length;i++){
    const [a,b]=r[i-1],[c,d]=r[i],l=Math.hypot(c-a,d-b)
    for(let s=3;s<l-2;s+=7){
      const x=a+(c-a)*s/l,n=b+(d-b)*s/l,u=-(d-b)/l*.6,v=(c-a)/l*.6
      if(owners(x+u,n+v)+owners(x-u,n-v)!==2)continue
      shared++
      for(const k of [-1,1])if(!covered(x+u*k,n+v*k))gaps.push([Math.round(x),Math.round(n)])
    }
  }
  assert.ok(shared>400,String(shared))
  assert.deepEqual(gaps,[])
})
test('canal banks stay between the water and the street',()=>{
  let points=0
  for(const t of tiles)for(const {p} of t.quays??[])for(let i=0;i<p.length;i+=2){
    const e=p[i]/10,n=p[i+1]/10,r=riverAt(e,n)
    assert.ok(r&&Math.abs(r.distance)<1.5,`${t.file} ${e} ${n} quay ${r?.distance}`)
    const drop=streetHeight(e,n)-r.level
    assert.ok(drop>.8&&drop<5.5,`${t.file} ${e} ${n} drop ${drop}`)
    points++
  }
  assert.ok(points>200)
})
test('the ground never comes through the paving or the water',()=>{
  for(const t of tiles)for(const {k,r,canal} of t.surfaces??[])if(k==='street'||canal)for(let i=0;i<r[0].length;i+=2){
    const e=r[0][i]/10,n=r[0][i+1]/10,top=canal?(riverAt(e,n)?.level??Infinity)+.12:streetHeight(e,n)+.1
    assert.ok(terrainHeight(e,n)<top+(canal?.35:0),`${t.file} ${k} ${e} ${n} ground ${terrainHeight(e,n)} over ${top}`)
  }
})
test('tram rails and bridges continue across limits',()=>{
  const ends=new Map(),key=(x,n)=>Math.round(x/2)+','+Math.round(n/2)
  const near=(x,n)=>[-1,0,1].some(a=>[-1,0,1].some(b=>(ends.get((Math.round(x/2)+a)+','+(Math.round(n/2)+b))??0)>(a||b?0:1)))
  const pieces=tiles.flatMap(t=>(t.lines??[]).filter(l=>l.k==='tram').map(l=>l.p.map(v=>v/10)))
  for(const p of pieces)for(const [x,n] of [[p[0],p[1]],p.slice(-2)])ends.set(key(x,n),(ends.get(key(x,n))??0)+1)
  const loose=pieces.flatMap(p=>[[p[0],p[1]],p.slice(-2)]).filter(([x,n])=>!near(x,n))
  // Loose ends are only the real ends of a line, a limit without a neighbour or a trial.
  const lines=Object.values(sources).flat().filter(f=>f.properties.kind==='tram').map(f=>f.geometry.coordinates)
  for(const [x,n] of loose){
    const end=lines.some(l=>[l[0],l.at(-1)].some(q=>Math.hypot(q[0]-x,q[1]-n)<3))
    const around=[[3,0],[-3,0],[0,3],[0,-3]]
    const border=around.some(([a,b])=>!names.some(k=>inside(limits[k],x+a,n+b)))
    assert.ok(end||border,`${x} ${n}`)
  }
  assert.equal(tiles.flatMap(t=>t.bridges??[]).length,Object.values(sources).flat().filter(f=>f.properties.kind==='bridge').length)
})
