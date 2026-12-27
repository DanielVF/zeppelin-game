import test from 'node:test'
import assert from 'node:assert/strict'
import {markClearance} from '../src/clearance.js'
import {scenario} from '../src/weather.js'
import {sampleMaps} from '../src/weatherGrid.js'

const reach=(data,p)=>(255-data[4*p+3])*.92-1.5

test('a ray can never jump past the nearest cloudy cell',()=>{
 const size=48,data=new Uint8Array(size*size*4),clouds=[[5,7],[30,12],[31,12],[20,44]]
 for(const [x,y] of clouds)data[4*(y*size+x)+2]=90
 markClearance(data,size)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const nearest=Math.min(...clouds.map(([a,b])=>Math.hypot(a-x,b-y)))
  const allowed=reach(data,y*size+x)
  assert(allowed<=Math.max(0,nearest-1))
  assert(allowed>=nearest*.9-3)
 }
})

test('every weather map marks its own clouds and leaves clear maps open',()=>{
 const fields=sampleMaps({east:3500,north:4300,time:175,mission:0,worldTime:Date.UTC(2026,5,21,4,16),weather:scenario('golden')})
 for(const {data} of fields.flatMap(f=>f.far?[f,f.far]:[f])){
  for(let p=0;p<data.length;p+=4)assert.equal(data[p+3]===255,data[p+2]>0)
 }
 assert(markClearance(new Uint8Array(64),4).every((v,i)=>i%4!==3||v===0))
})
