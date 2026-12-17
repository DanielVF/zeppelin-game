import test from 'node:test'
import assert from 'node:assert/strict'
import {start,operate,step,hullWind} from '../src/simulation.js'
import {weatherAt,scenario,validWeather,presets,column,transmission,interpolate,sunlight} from '../src/weather.js'
import {weatherMaps} from '../src/weatherMaps.js'
import {checkpoint,restore} from '../src/checkpoint.js'

const noon=Date.UTC(2026,6,15,12)
const state=id=>({...start(),weather:scenario(id),worldTime:noon})
const view={station:1,external:true,yaw:0,pitch:0,zoom:1}
test('weather presets fit a flight link and replay at the same position and time',()=>{
 for(const id in presets){
  const s=state(id)
  assert.ok(validWeather(s.weather))
  const link=checkpoint(s,view)
  const {flight}=restore(link)
  assert.deepEqual(flight.weather,s.weather)
  const sample=a=>weatherAt(a).map(l=>column(l,a.east,a.north))
  assert.deepEqual(sample({...flight,worldTime:noon}),sample(s))
 }
})
test('reject inverted layers, unknown effects and unordered keys on reload',()=>{
 for(const patch of [{base:900},{kind:'unknown'},{keys:[{at:20},{at:20}]},{keys:[{at:90,top:210}]}]){
  const s=state('deck')
  Object.assign(s.weather.layers[0],patch)
  assert.equal(restore(checkpoint(s,view)),null)
 }
})
test('time interpolation is continuous, including partial keys',()=>{
 const l=scenario('shore').layers[0]
 assert.equal(interpolate(l,180).base,240)
 assert.equal(interpolate(l,360).base,160)
 assert.equal(interpolate(l,600).top,550)
 assert.equal(interpolate(l,2000).base,380)
})
test('a 200 m patch at 500 m optical range transmits about 30 percent',()=>{
 const s=state('deck')
 Object.assign(s.weather.layers[0],{coverage:1,variation:0,visibility:500})
 const f=weatherAt(s)
 assert.ok(Math.abs(transmission(f,[0,0,400],[0,200,400])-.301)<.001)
 assert.equal(transmission(f,[0,0,100],[0,200,100]),1)
 assert.equal(transmission(f,[0,0,700],[0,200,700]),1)
})
test('the chart loses obscured sights and retains them below a ceiling',()=>{
 const s=state('deck')
 const l=s.weather.layers[0]
 Object.assign(l,{coverage:1,base:0,variation:0,visibility:80})
 operate(s,5,{type:'sight',value:0})
 assert.equal(s.sightIssue,'Obscured by weather')
 assert.equal(s.plot.length,0)
 l.base=300
 operate(s,5,{type:'sight',value:0})
 assert.equal(s.plot.length,1)
})
test('fog responds to moisture, remains local, and a short shower ends',()=>{
 const s=state('autumn')
 let [l]=weatherAt(s)
 assert.ok(column(l,s.east,s.north).density>0)
 assert.equal(column(l,5000,0),null)
 s.weather.dew=-10
 assert.equal(column(l,s.east,s.north).density,0)
 const storm=state('shower')
 const [rain]=weatherAt(storm)
 assert.ok(column(rain,rain.east,rain.north).density>0)
 storm.time=900
 const [spent]=weatherAt(storm)
 assert.equal(column(spent,spent.east,spent.north).density,0)
})
test('sunlight and delayed envelope warming respond to the overhead bank',()=>{
 const s=state('white'),clear=state('clear'),fields=weatherAt(s)
 assert.ok(sunlight(fields,fields[0].air,s.east,s.north,s.alt)<.01)
 assert.ok(hullWind(clear).solarGain>hullWind(s).solarGain)
 step(s,1/30)
 step(clear,1/30)
 assert.ok(clear.gasTemp[0]>s.gasTemp[0])
 assert.ok(clear.gasTemp[0]-s.gasTemp[0]<.01)
})
test('weather map encodes the same vertical columns used by sight lines',()=>{
 const s=state('deck'),maps=weatherMaps()
 const [f]=maps(s,'deck')
 const {width,data}=f.texture.image
 const i=width/2,p=(i*width+i)*4
 const d=f.span/(2*width)
 const c=column(weatherAt(s)[0],f.east+d,f.north+d)
 assert.ok(Math.abs(data[p+2]/255-c.density)<.005)
 assert.ok(Math.abs(data[p]/255*(f.high-f.low)+f.low-c.base)<1)
})

test('fine ground fog reaches across the lake while local banks retain their radius',()=>{
 const s=state('lakefog')
 s.alt=1000
 const fog=s.weather.layers[0]
 const maps=weatherMaps()
 const [near]=maps(s,'regional')
 const far=near.far
 assert.ok(near.span/2<3500)
 assert.ok(far.span/2>26000)
 // Find the far-grid samples on the lake near the Laglio bend.
 const density=map=>{
  const {data,width}=map.texture.image
  const ix=Math.floor((.5+(-5300-map.east)/map.span)*width)
  const iy=Math.floor((.5+(-6000-map.north)/map.span)*width)
  return data[4*(iy*width+ix)+2]
 }
 assert.ok(density(far)>0)
 fog.radius=2300
 assert.equal(density(maps(s,'local')[0].far),0)
})

test('clear cells taper cumulus to zero thickness on both weather maps',()=>{
 const [near]=weatherMaps()(state('spring'),'spring')
 for(const map of [near,near.far]){
  const {data}=map.texture.image
  let clear=0,cloudy=0
  for(let p=0;p<data.length;p+=4){
   if(data[p+2]===0){
    assert.equal(data[p+1],data[p])
    clear++
   }else if(data[p+1]>data[p])cloudy++
  }
  assert.ok(clear>0&&cloudy>0)
 }
})
