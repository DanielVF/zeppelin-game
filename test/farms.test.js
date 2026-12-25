import test from 'node:test'
import assert from 'node:assert/strict'
import {farmTile,cascina,fieldAngle,kinds} from '../src/farms.js'
import {terrainHeight,waterLevel,landmarks} from '../src/terrain.js'
import {townAt} from '../src/towns/plans.js'
import {nearbyRail} from '../src/railways.js'
import {inMilan} from '../src/milan.js'
import {landUse,irrigated} from '../src/landuse.js'

test('Brianza field rows and farms stay clear of settlements, water and tracks',()=>{
  const tile=farmTile(-9000,-23000)
  const trees=[],courts=[]
  tile.scatter((...p)=>trees.push(p),(...p)=>courts.push(p))
  assert.ok(trees.length>0&&courts.length>0)
  for(const [x,n,h,angle] of [...trees,...courts]){
    assert.equal(waterLevel(x,n),null)
    assert.equal(terrainHeight(x,n),h)
    assert.equal(townAt(x,n),undefined)
    assert.equal(nearbyRail(x,n,angle===undefined?16:50),undefined)
  }
  assert.ok(cascina().attributes.position.array.every(Number.isFinite))
  for(const {east:x,north:n} of landmarks){
    const local=farmTile(Math.floor(x/2000)*2000+1000,Math.floor(n/2000)*2000+1000)
    assert.equal(local.cover(x,n,terrainHeight(x,n)),0)
  }
  farmTile(1000,1000).scatter(assert.fail,assert.fail)
})

// Collect the exact paths sent to the canvas without requiring a browser.
function polygons(tile){
  const paths=[]
  tile.paint({
    canvas:{width:384},setTransform(){},fillRect(){},
    beginPath(){paths.push([])},lineTo(x,n){paths.at(-1).push([x,n])},
    closePath(){},fill(){},stroke(){}
  })
  return paths
}

test('parallel groups turn around towns, with consistent edges across streaming seams',()=>{
  const {east:x,north:n}=landmarks.find(t=>t.name==='Grandate')
  assert.ok(Math.abs(Math.cos(fieldAngle(x+300,n,0)))<1e-8)
  assert.ok(Math.abs(Math.sin(fieldAngle(x,n+300,1)))<1e-8)
  const seam=tile=>polygons(tile).filter(p=>p.some(([e,y])=>e< -8000&&Math.abs(y+23000)<950)&&
    p.some(([e,y])=>e> -8000&&Math.abs(y+23000)<950))
  const west=seam(farmTile(-9000,-23000))
  assert.ok(west.length>2)
  assert.deepEqual(west,seam(farmTile(-7000,-23000)))
})

test('planted trees trace the painted field edges',()=>{
  const tile=farmTile(-9000,-23000),plots=polygons(tile)
  let total=0,aligned=0
  tile.scatter((x,n)=>{
    total++
    if(plots.some(poly=>poly.some(([a,b],i)=>{
      const [e,y]=poly[(i+1)%poly.length],dx=e-a,dy=y-b
      const t=Math.max(0,Math.min(1,((x-a)*dx+(n-b)*dy)/(dx*dx+dy*dy||1)))
      return (x-a-t*dx)**2+(n-b-t*dy)**2<6**2
    })))aligned++
  },()=>{})
  assert.ok(total>100&&aligned/total>.98,aligned+' of '+total+' close to an edge')
})

test('the plain is farmed as surveyed, with woods along the Ticino and none in Milan',()=>{
  const cover=(x,n)=>farmTile(Math.floor(x/2000)*2000+1000,Math.floor(n/2000)*2000+1000).cover(x,n,terrainHeight(x,n))
  const share=(x,n)=>{
    let sum=0
    for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++)sum+=cover(x+i*50,n+j*50)
    return sum/361
  }
  assert.ok(share(-19000,-46000)>.9&&share(3000,-62000)>.85&&share(28000,-56500)>.85)
  assert.ok(share(-29000,-62400)<.05)
  assert.equal(landUse(-37000,-60000),'r')
  assert.ok(irrigated(3000,-62000)>.95&&irrigated(-19000,-42000)<.05)
  for(let x=-4800;x<-400;x+=300)for(let n=-55900;n<-50500;n+=300)if(inMilan(x,n))assert.equal(cover(x,n),0)
  // Poplars stand along watered fields only.
  const poplars=(x,n)=>{
    let count=0
    farmTile(x,n).scatter((e,y,h,poplar)=>{if(poplar)count++},()=>{})
    return count
  }
  assert.ok(poplars(3000,-61000)>100)
  assert.equal(poplars(-19000,-43000),0)
})

test('rows run along their plots, and margins narrow to nothing at the edges',()=>{
  const size=1024,tile=farmTile(-9000,-23000),{data,margin}=tile.sow(size)
  const seen=new Set()
  let along=0,across=0
  for(let j=8;j<size-8;j+=3)for(let i=8;i<size-8;i+=3){
    const k=j*size+i,kind=data[2*k+1]/20
    seen.add(kind)
    if(margin[k]<255||kind===kinds.plain)continue
    // From deep inside a plot, the row should stay in it longer than a line across.
    const a=data[2*k]/255*Math.PI
    const reach=(c,s)=>{
      let d=0
      for(;d<90;d++){
        const x=Math.round(i+c*d),y=Math.round(j+s*d)
        if(x<0||y<0||x>=size||y>=size||margin[y*size+x]<40)break
      }
      return d
    }
    along+=reach(Math.cos(a),Math.sin(a))
    across+=reach(-Math.sin(a),Math.cos(a))
  }
  assert.ok(along>1.7*across,along+' along and '+across+' across')
  for(const kind of ['wheat','sheaves','maize','hay','plough','vines'])assert.ok(seen.has(kinds[kind]),kind)
  // Every painted corner lies on a border.
  for(const path of polygons(tile))for(const [x,n] of path){
    const i=Math.floor((x+10000)*size/2000),j=Math.floor((n+24000)*size/2000)
    if(i>=0&&j>=0&&i<size&&j<size)assert.ok(margin[j*size+i]<=60)
  }
})

test('rows and margins continue across a streaming seam',()=>{
  const size=1024,west=farmTile(-9000,-23000).sow(size),east=farmTile(-7000,-23000).sow(size)
  let same=0
  for(let j=0;j<size;j++){
    const a=j*size+size-1,b=j*size
    if(west.data[2*a]===east.data[2*b]&&west.data[2*a+1]===east.data[2*b+1])same++
    assert.ok(Math.abs(west.margin[a]-east.margin[b])<=68)
  }
  assert.ok(same/size>.93,same+' of '+size)
})
