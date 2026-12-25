import test from 'node:test'
import assert from 'node:assert/strict'
import {lines,riverAt,riverGround,riverRaster,texel,texels} from '../src/rivers.js'
import {terrainHeight,waterLevel,home} from '../src/terrain.js'
import {landscapeTile} from '../src/shore.js'
import lakes from '../src/lakes.js'
import region from '../src/region.json' with {type:'json'}
import {bounds} from '../src/milan.js'
import {railways} from '../src/railways.js'
import {plans,worldPoint,townAt} from '../src/towns/plans.js'

const wet=(x,n)=>(riverAt(x,n)?.distance??Infinity)<0

test('the principal rivers and the canals around the Duomo are in place',()=>{
  // A point near each course and how far to look for its water.
  for(const [name,x,n] of [['Adda at Paderno',18600,-29500],['Adda below Trezzo',24100,-43500],
    ['Ticino',-36300,-50000],['Adda above Colico',19000,22300],['Darsena',-3250,-54690],
    ['Cerchia east of the Duomo',-1430,-53400],['Naviglio Grande',-4040,-55040],['Naviglio Pavese',-3240,-55400]]){
    let found=false
    for(let i=-400;i<=400&&!found;i+=8)for(let j=-400;j<=400&&!found;j+=8)found=wet(x+i,n+j)
    assert.ok(found,name)
  }
  assert.ok(!wet(...home))
})

test('no river runs uphill',()=>{
  let length=0
  for(const {points} of lines)for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i]
    length+=Math.hypot(b.x-a.x,b.n-a.n)
    assert.ok(b.level-a.level<=.101,`${a.x}, ${a.n}: ${a.level} to ${b.level}`)
  }
  assert.ok(length>3e6)
})

test('banks rise from the water without a wall or a gap',()=>{
  for(const [x,n] of [[24100,-43500],[-3250,-54690]])for(let i=-150;i<=150;i+=3){
    const r=riverAt(x+i,n)
    if(!r)continue
    const {distance,level}=r,h=riverGround(x+i,n,level+20)
    if(distance<=0)assert.equal(h,level)
    else assert.ok(h>=level&&h<=level+20)
    if(distance>0&&distance<2)assert.ok(h<level+2)
  }
})

test('neighbouring tiles share the same banks',()=>{
  const a=riverRaster(23000,-43000),b=riverRaster(25000,-43000),shift=2000/texel
  assert.ok(a.some((v,i)=>i%4===3&&v===255))
  for(let row=0;row<texels;row++)for(let col=0;col<texels-shift;col++)for(let k=0;k<4;k++)
    assert.equal(a[4*(row*texels+col+shift)+k],b[4*(row*texels+col)+k])
  const edge=(x,z)=>{
    const {land}=landscapeTile(x,-44000),out=new Set()
    for(let i=0;i<land.length;i+=3)if(land[i]===z)out.add(land[i+1]+','+land[i+2])
    return [...out].sort()
  }
  assert.deepEqual(edge(22000,24000),edge(24000,24000))
})

test('buildings give way to rivers, and mouths stay open through the quays',()=>{
  let mouths=0
  for(const plan of plans.values()){
    const dry=(x,z)=>{
      const p=worldPoint(plan,x,z)
      assert.ok(!wet(p.east,p.north),plan.name+' at '+x+', '+z)
    }
    const check=(l,r,f,b)=>{for(let i=0;i<=8;i++)for(let j=0;j<=8;j++)dry(l+(r-l)*i/8,f+(b-f)*j/8)}
    for(const {x,z,width:w,depth:d} of plan.houses??[])check(x-w/2,x+w/2,z-d/2,z+d/2)
    if(typeof plan.blocks==='function')plan.blocks(()=>.5,check)
    else for(const [l,r,f,b] of plan.blocks??[])check(l,r,f,b)
    for(const {x,z,width:w=22,length:l=42,angle=0} of plan.churches??[])if(!angle)check(x-w/2,x+w/2,z-l/2,z+l/2)
    for(const q of plan.quays??[])if(q.gap){
      mouths++
      const p=worldPoint(plan,(q.gap[0]+q.gap[1])/2,q.front-1)
      assert.equal(waterLevel(p.east,p.north),0,plan.name)
    }
  }
  assert.ok(mouths>=5)
})

test('railways cross rivers above the water',()=>{
  let bridges=0
  for(const {points} of railways)for(const p of points){
    if(p.tunnel||!wet(p.x,p.n))continue
    bridges++
    assert.ok(p.bridge&&riverAt(p.x,p.n).level<p.h-1)
    assert.ok(terrainHeight(p.x,p.n)<p.h)
  }
  assert.ok(bridges>5)
})

// Towns keep the reaches they were built around, so these two look only at the
// country between them.
const inTown=(x,n)=>x>bounds.west-300&&x<bounds.east+300&&n>bounds.south-300&&n<bounds.north+300
  ||[-120,0,120].some(i=>[-120,0,120].some(j=>townAt(x+i,n+j)))
const toLine=(x,n,a,b)=>{
  const dx=b.x-a.x,dn=b.n-a.n,t=Math.min(1,Math.max(0,((x-a.x)*dx+(n-a.n)*dn)/(dx*dx+dn*dn||1)))
  return Math.hypot(x-a.x-dx*t,n-a.n-dn*t)
}

test('rivers run on to a lake, another water or the edge of the map',()=>{
  const shore=lakes.flat().flatMap(ring=>ring.slice(1).map(([x,n],i)=>[{x:ring[i][0],n:ring[i][1]},{x,n}]))
  const stops=[]
  for(const line of lines){
    if(line.canal)continue
    const {x,n}=line.points.at(-1)
    if(x<region.west+60||x>region.east-60||n<region.south+60||n>region.north-60||inTown(x,n))continue
    if(waterLevel(x,n)!==null||shore.some(([a,b])=>toLine(x,n,a,b)<60))continue
    if(lines.some(other=>other!==line&&other.points.some((b,i)=>i&&toLine(x,n,other.points[i-1],b)<4)))continue
    stops.push(Math.round(x)+', '+Math.round(n))
  }
  // One brook leaves the survey in Ticino. The gorge at Nesso is modelled by src/nesso.js.
  assert.ok(stops.length<=2,stops.join(' | '))
})

test('rivers have no hairpins or ruled lengths and are not broken into scraps',()=>{
  const sharp=[]
  let natural=0,longest=0
  for(const {canal,points} of lines){
    if(canal)continue
    natural++
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],c=points[i+1]
      if(inTown(b.x,b.n))continue
      const u=Math.hypot(b.x-a.x,b.n-a.n)
      longest=Math.max(longest,u)
      if(!c)continue
      const v=Math.hypot(c.x-b.x,c.n-b.n)
      const cos=((b.x-a.x)*(c.x-b.x)+(b.n-a.n)*(c.n-b.n))/(u*v)
      if(Math.min(u,v)>25&&cos<Math.cos(Math.PI/2))sharp.push(b.x+', '+b.n)
    }
  }
  assert.deepEqual(sharp,[])
  assert.ok(longest<600,String(longest))
  assert.ok(natural<700,String(natural))
})
