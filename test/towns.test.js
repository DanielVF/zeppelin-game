import test from 'node:test'
import assert from 'node:assert/strict'
import {Box3,Raycaster,Vector3} from 'three'
import {landmarks,sights,terrainHeight,waterLevel} from '../src/terrain.js'
import {estates,worldPoint,localPoint,plans,townAt,twoObjectTowns} from '../src/towns/plans.js'
import {park,drive} from '../src/towns/estates-monza.js'
import {buildTown} from '../src/towns/build.js'
import {surfaceMap} from '../src/towns/surfaces.js'
import {townViews} from '../src/towns/views.js'
import castles from '../src/towns/castles.js'
import castleDetails from '../src/towns/castles-details.js'
import starter from '../src/towns/starter.js'
import comoDetails from '../src/towns/como-details.js'
import westDetails from '../src/towns/west-details.js'
import plainWest from '../src/towns/plain-west-details.js'
import plainCanal from '../src/towns/plain-canal-details.js'
import plainNorth from '../src/towns/plain-north-details.js'
import plainSouth from '../src/towns/plain-south-details.js'
import plainAdda from '../src/towns/plain-adda-details.js'

const plainDetails={...plainWest,...plainCanal,...plainNorth,...plainSouth,...plainAdda}

test('plans use chart names and quay faces line up with the physical shoreline',()=>{
  for(const plan of plans.values()){
    assert.ok(sights.some(l=>l.name===plan.name),plan.name)
    for(const q of plan.quays??[]){
      const middle=(q.left+q.right)/2
      // A river mouth may leave no masonry at all. Otherwise test beside it.
      const x=q.gap&&middle>q.gap[0]&&middle<q.gap[1]?(q.left+q.gap[0])/2:middle
      if(q.gap&&q.gap[0]-q.left<1&&q.right-q.gap[1]<1)continue
      const land=worldPoint(plan,x,q.front+.1),water=worldPoint(plan,x,q.front-.1)
      assert.equal(waterLevel(water.east,water.north),0)
      assert.equal(waterLevel(land.east,land.north),null)
      assert.equal(terrainHeight(land.east,land.north),q.height)
      assert.equal(townAt(land.east,land.north),plan)
    }
  }
})

test('estate bearings locate compact dry sites and preserve town indices',()=>{
  assert.equal(estates.length,28)
  const nesso=landmarks.findIndex(t=>t.name==='Nesso')
  assert.ok(nesso>0)
  const plain=landmarks.findIndex(t=>t.name===twoObjectTowns[0])
  assert.deepEqual(landmarks.slice(plain).map(t=>t.name),twoObjectTowns)
  assert.deepEqual(sights,[...landmarks.slice(0,nesso),...estates.slice(0,16),...landmarks.slice(nesso,plain),
    ...estates.slice(16,17),...landmarks.slice(plain),...estates.slice(17)])
  for(const {name,east,north} of estates){
    const plan=plans.get(name)
    assert.equal(townAt(east,north)?.name,name)
    assert.equal(waterLevel(east,north),null,name)
    for(const [left,right,front,back] of plan.footprint){
      assert.ok(right-left<200&&back-front<200,name)
    }
  }
})

test('Villa Reale stands on level ground with an open axis from the avenue to the garden',()=>{
  const plan=plans.get('Villa Reale di Monza')
  assert.equal(sights[114].name,plan.name,'later towns never shift saved sight indices')
  // Terrain vertices are 50 m apart. Every corner under the grounds must be level.
  for(let x=-280;x<=255;x+=15)for(let z=-270;z<=300;z+=15){
    const {east,north}=worldPoint(plan,x,z)
    assert.ok(Math.abs(terrainHeight(east,north)+19)<1e-6,x+', '+z)
  }
  // No step where the grades meet each other or the surrounding survey.
  for(const x of [-95,0,95])for(let z=-900;z<400;z+=5){
    const a=worldPoint(plan,x,z),b=worldPoint(plan,x,z+5)
    assert.ok(Math.abs(terrainHeight(a.east,a.north)-terrainHeight(b.east,b.north))<2.5,x+', '+z)
  }
  const buildings=[[-60,60,-51,52],[-211,-48,-87,-42],[48,123,-85,-42],[120,135,-199,-72]]
  for(const [x,z,r] of plan.trees){
    // The view stays open as far as the stream. Trees close it on the far bank.
    assert.ok(z>200||Math.abs(x)>r+5,'tree on the axis at '+x+', '+z)
    assert.ok(!buildings.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r),'tree in a building at '+x+', '+z)
    const {east,north}=worldPoint(plan,x,z)
    assert.equal(townAt(east,north),plan)
  }
  // Wild woodland stays outside the whole park, and nothing blocks the drive.
  const [l,r,f,b]=park
  for(let x=l;x<=r;x+=10)for(let z=f;z<=b;z+=10){
    const {east,north}=worldPoint(plan,x,z)
    assert.equal(townAt(east,north),plan,'gap in the park at '+x+', '+z)
  }
  drive.slice(1).forEach(([c,d],i)=>{
    const [a,b]=drive[i]
    for(let t=0;t<=1;t+=.01)assert.ok(plan.trees.every(([x,z])=>Math.hypot(x-a-(c-a)*t,z-b-(d-b)*t)>5),'tree on the drive')
  })
})

test('castles stand at their mapped positions, inside grounds kept clear of other buildings',()=>{
  // OpenStreetMap centres. Only Brivio moves, six metres back from the river.
  const mapped={'Castel Baradello':[45.7942,9.0859],"Castello dell'Innominato":[45.8152,9.4266],
    'Forte di Fuentes':[46.1477,9.4040],'Castello di Carimate':[45.70301,9.11565],'Castello di Brivio':[45.7415,9.4486],
    'Castello di Monguzzo':[45.7758,9.2259],'Castello di Casiglio':[45.7942,9.2005],Castelgrande:[46.1929,9.0218],
    'Castello di Montebello':[46.1912,9.0266],'Castello di Sasso Corbaro':[46.1881,9.0301],
    'Castello Visconteo di Locarno':[46.1679,8.7933]}
  assert.deepEqual(castles.map(c=>c.name),Object.keys(mapped))
  assert.deepEqual(sights.slice(-castles.length).map(s=>s.name),Object.keys(mapped),'saved sight indices stay put')
  for(const {name} of castles){
    const plan=plans.get(name),[lat,lon]=mapped[name]
    assert.ok(Math.hypot(plan.east-(lon-9.218)*77540,plan.north-(lat-45.945)*111150)<8,name+' is off its site')
    const town=buildTown(plan,castleDetails[name])
    const {geometry,position}=town.children.find(m=>m.name===name)
    const p=geometry.attributes.position
    assert.ok(p.count<25000,name+' has '+p.count+' vertices')
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      assert.ok(plan.footprint.some(([l,r,f,b])=>x>=l-1&&x<=r+1&&z>=f-1&&z<=b+1),name+' leaves its grounds at '+x+', '+z)
    }
    // Walls and towers all reach down into the hillside.
    const {min,max}=new Box3().setFromBufferAttribute(p)
    assert.ok(max.y+position.y>terrainHeight(plan.east,plan.north)+3,name)
    assert.ok(min.y+position.y<terrainHeight(plan.east,plan.north),name)
  }
})

test('two object towns pair a church with one other building among shared houses',()=>{
  assert.equal(twoObjectTowns.length,30)
  for(const name of twoObjectTowns){
    const plan=plans.get(name),town=buildTown(plan,plainDetails[name])
    const [church,other]=plan.objects
    assert.deepEqual(town.children.map(m=>m.name).filter(n=>n!=='Town blocks'),[church,other],name)
    assert.ok(plan.houses.length+plan.blocks.length*4>25,name)
    let vertices=0
    for(const {geometry} of town.children)vertices+=geometry.attributes.position.count
    assert.ok(vertices<33000,name+' has '+vertices+' vertices')
    // Every shared building stands within a short walk of the church.
    for(const {x,z} of plan.houses)assert.ok(Math.hypot(x-plan.church.x,z-plan.church.z)<230,name)
    for(const spec of [plan.church,plan.other]){
      const {east,north}=worldPoint(plan,spec.x,spec.z)
      assert.equal(townAt(east,north),plan,name)
      const {min,max}=new Box3().setFromBufferAttribute(town.getObjectByName(spec.name).geometry.attributes.position)
      assert.ok(max.x-min.x<=spec.width+3&&max.z-min.z<=spec.length+3,spec.name+' leaves its plot')
    }
  }
})

test('rotated local positions agree with Three.js, and the starter is repeatable',()=>{
  const town=buildTown(starter)
  const point=worldPoint(starter,25,33)
  const expected=town.localToWorld(town.position.clone().set(25,0,33))
  assert.equal(point.east,expected.x)
  assert.equal(point.north,-expected.z)
  const p=localPoint(starter,point.east,point.north)
  assert.ok(Math.hypot(p.x-25,p.z-33)<1e-8)
  assert.deepEqual(town.children.map(m=>m.name),['Waterfront','Town blocks','Parish church'])
  const repeat=buildTown(starter)
  for(const mesh of town.children){
    const attr=mesh.geometry.attributes
    assert.ok(attr.position.array.every(Number.isFinite))
    assert.deepEqual(attr.color.array,repeat.getObjectByName(mesh.name).geometry.attributes.color.array)
  }
})

test('village finishes share the existing batches and stay off the trees',()=>{
  const map=surfaceMap(),{width,height,depth,data}=map.image
  assert.ok(map.generateMipmaps)
  assert.ok(data.byteLength<=128*1024)
  assert.deepEqual(data,surfaceMap().image.data)
  assert.ok(data.subarray(0,width*height).every(v=>v===128))
  const town=buildTown(starter)
  const layers=new Set()
  let bending=0
  for(const {geometry} of town.children){
    const {position,finish,normal,treeSway}=geometry.attributes
    assert.equal(finish.count,position.count)
    assert.ok(finish.array.byteLength+normal.array.byteLength<=12*position.count)
    for(let i=0;i<position.count;i++){
      const layer=finish.getZ(i)
      layers.add(layer)
      assert.equal(layer,finish.getZ(i-i%3))
      if(treeSway?.getZ(i)>0){
        bending++
        assert.equal(layer,0)
      }
      // Each opening uses one complete image, including the fan of an arch.
      if(layer===4||layer===5){
        assert.ok(finish.getX(i)>=0&&finish.getX(i)<=256)
        assert.ok(finish.getY(i)>=0&&finish.getY(i)<=256)
      }
    }
  }
  assert.ok(bending>0)
  assert.deepEqual(layers,new Set(Array.from({length:depth},(_,i)=>i)))
})

test('submerged plots are rejected before construction',()=>{
  const plan={name:'Wet',east:-10840,north:-14100}
  for(const item of [{blocks:[[-30,30,-30,30]]},{houses:[{x:0,z:0,width:20,depth:12}]},
    {churches:[{name:'Chapel',x:0,z:0,angle:1}]}]){
    assert.throws(()=>buildTown({...plan,...item}),/crosses water/)
  }
})

test('stationary smoke outlets sit on exposed stacks',()=>{
  const ray=new Raycaster(),down=new Vector3(0,-1,0)
  function checkOutlet(town,source){
    const {east,north,alt}=source
    ray.set(new Vector3(east,alt+50,-north),down)
    const hit=ray.intersectObject(town,true)[0]
    assert.ok(hit&&Math.abs(hit.point.y-alt)<.001,town.name)
  }
  const argegno=buildTown(plans.get('Argegno'),westDetails.Argegno)
  argegno.updateMatrixWorld(true)
  const sources=argegno.userData.smokeSources
  assert.ok(sources.filter(({domestic})=>domestic).length>=6)
  const steamer=sources.find(({kind})=>kind==='steamer')
  assert.equal(steamer.domestic,false)
  assert.ok(steamer.strength>0&&steamer.strength<1)
  for(const source of sources)checkOutlet(argegno,source)

  const plan=plans.get('Brienno')
  const brienno=buildTown(plan,westDetails.Brienno)
  brienno.updateMatrixWorld(true)
  const industrial=brienno.userData.smokeSources.find(({kind})=>kind==='industrial')
  assert.equal(industrial.domestic,false)
  const {east,north}=worldPoint(plan,-110,35)
  assert.equal(industrial.east,east)
  assert.equal(industrial.north,north)
  checkOutlet(brienno,industrial)
})

test('Como retains its ten landmarks, clear above the street blocks',()=>{
  const city=buildTown(plans.get('Como'),comoDetails)
  for(const name of ['Duomo di Como','Broletto','Torre civica','Teatro Sociale','San Fedele',
    'Porta Torre','Hotel Metropole Suisse','Hotel Barchetta','Palace Hotel','Villa Olmo']){
    const mesh=city.getObjectByName(name)
    assert.ok(mesh?.geometry.attributes.position.count>0,name)
    const {position,uplight}=mesh.geometry.attributes
    assert.equal(uplight.count,position.count,name)
    assert.ok(uplight.array.some((value,i)=>i%2===1&&value===100),name)
    mesh.geometry.computeBoundingBox()
    assert.ok(Number.isFinite(mesh.geometry.boundingBox.max.y))
  }
  const dome=city.getObjectByName('Duomo di Como')
  const streets=city.getObjectByName('Città murata')
  const {uplight,normal}=streets.geometry.attributes
  let lit=0,walls=0
  for(let i=0;i<normal.count;i++){
    if(Math.abs(normal.getY(i))>.1)assert.equal(uplight.getY(i),0)
    else {
      walls++
      if(uplight.getY(i)>0)lit++
    }
  }
  assert.ok(lit>0&&lit<walls/2)
  streets.geometry.computeBoundingBox()
  assert.ok(dome.position.y+dome.geometry.boundingBox.max.y>streets.geometry.boundingBox.max.y)
})

test('preview cameras clear the terrain and water views start on a lake',()=>{
  for(const site of sights){
    const views=townViews(site)
    assert.ok(views.aerial&&views.gondola)
    for(const {east,north,alt,target} of Object.values(views)){
      assert.ok(alt>terrainHeight(east,north),site.name)
      assert.ok(target.every(Number.isFinite))
    }
    if(views.water)assert.notEqual(waterLevel(views.water.east,views.water.north),null,site.name)
  }
})
