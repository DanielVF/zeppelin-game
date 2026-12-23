import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import encoded from '../src/elevation-data.js'
import {elevation,project} from '../src/elevation.js'
import {region,terrainHeight,waterLevel,sights} from '../src/terrain.js'
import {bounds,cityLimit,inMilan,milanStarts} from '../src/milan.js'
import {woodland} from '../src/forest.js'
import {landscapeTile} from '../src/shore.js'
import {start,step,operate} from '../src/simulation.js'
import {validStart} from '../src/sandbox.js'
import {scenario,validWeather,weatherAt,column} from '../src/weather.js'
import {checkpoint,restore} from '../src/checkpoint.js'
import registration from '../data/milan/registration.json' with {type:'json'}

test('all original 50 m DEM nodes match the pre-extension grid before local insets',()=>{
  const bytes=Buffer.from(encoded,'base64')
  const legacy=Buffer.alloc(1601*1601*2)
  let h=0,k=0,p=0
  for(let n=region.south;n<=region.north;n+=50)for(let x=region.west;x<=region.east;x+=50){
    const code=bytes[k++]
    h=code===255?256*bytes[k++]+bytes[k++]:h+code-127
    if(n>=-45100)p=legacy.writeUInt16LE(h,p)
  }
  assert.equal(k,bytes.length)
  assert.equal(p,legacy.length)
  assert.equal(createHash('sha256').update(legacy).digest('hex'),
    '901a4873b0ad46c329e5e74bf22b804b82547d419cb8876f20d5419e4099aa4d')
})

test('southern terrain has measured nodes, continuous interpolation and dry negative heights',()=>{
  for(const [x,n,h] of [[-40000,-65100,122],[40000,-65100,76],[0,-65100,95],
    [-2050,-45100,149],[-2050,-45125,151],[-2050,-45150,153]]){
    assert.equal(elevation(x,n),h)
    assert.equal(waterLevel(x,n),null)
    assert.equal(terrainHeight(x,n),h-198)
  }
  // The raw cathedral sample includes roofs. Construction uses a street grade.
  assert.equal(elevation(-2050,-53450),137)
  assert.ok(Math.abs(terrainHeight(-2050,-53450)+198-119.7)<.1)
  const {land,water}=landscapeTile(-4000,-54000)
  assert.equal(water.length,0)
  for(let i=0;i<land.length;i+=3)assert.equal(land[i+1],terrainHeight(land[i],-land[i+2]))
  const controls=registration['1910full'].controls
  for(const {world} of controls)assert.ok(inMilan(...world))
  const [e,n]=project(9.19151574945349,45.4641541573201)
  const [x,y]=controls.find(c=>c.name==='Duomo').world
  assert.ok(Math.hypot(x-e,y-n)<.01)
  assert.ok(bounds.south-region.south>9000)
  assert.ok(!sights.some(t=>inMilan(t.east,t.north)))
})

test('every edge of clockwise milan-v1 excludes forest on the interior side',()=>{
  const woods=woodland(-2500,-53000)
  let area=0
  for(let i=1;i<cityLimit.length;i++){
    const [x,n]=cityLimit[i-1],[e,y]=cityLimit[i]
    area+=(x*y-n*e)/2
    assert.ok(inMilan(x,n))
    const dx=e-x,dy=y-n,length=Math.hypot(dx,dy)
    for(const t of [.1,.5,.9]){
      const a=x+dx*t,b=n+dy*t
      assert.ok(inMilan(a+dy/length,b-dx/length))
      assert.ok(!inMilan(a-dy/length,b+dx/length))
      assert.deepEqual(woods.cover(a+dy/length,b-dx/length,-50,0,150,0),[0,0])
    }
  }
  assert.ok(Math.abs(area+19684879.3501)<.01)
})

test('Milan starts, below-datum weather and waypoints round-trip in free flight',()=>{
  for(const {name,...place} of milanStarts)assert.ok(validStart({...place,speed:76}),name)
  const s=start(0,0,{east:-2054,north:-53446,alt:150,heading:180,speed:76})
  const w=s.weather=scenario('deck')
  Object.assign(w.layers[0],{east:s.east,north:s.north,radius:3000,base:-90,variation:0,coverage:1})
  assert.ok(validWeather(w))
  const [field]=weatherAt(s)
  assert.equal(column(field,s.east,s.north).base,-90)
  assert.equal(column(field,s.east,-45100),null)
  operate(s,5,{type:'waypoint',value:0,north:-66000})
  assert.deepEqual(s.waypoint,[0,region.south])
  assert.deepEqual(restore(checkpoint(s,{station:6,external:true,yaw:0,pitch:0,zoom:1})).flight,s)
  s.north=-45100
  step(s,1/30)
  assert.ok(s.north< -45100&&!s.end)
  s.north=region.south
  step(s,1/30)
  assert.equal(s.end,'Outside the flight region')
})
