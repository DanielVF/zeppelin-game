import {cabBottomDown} from '../src/cab.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {mail,heavy,letters,ports,transfer} from '../src/dispatch.js'

test('each mail batch has three light jobs for every heavy one',()=>{
 for(const offset of [0,9,12,24]){
  const batch=mail(offset)
  assert.equal(batch.filter(heavy).length,batch.length/4)
  for(const m of batch)assert.notEqual(m.from,m.to)
 }
 assert.equal(letters({id:10,fast:'delivery'})[0],'Violin strings')
})

test('light cargo requires a slow hover below 80 m at both towns',()=>{
 const m={from:'Como',to:'Bellagio',cargo:0,status:'promised'}
 const [,east,north]=ports.find(p=>p[0]===m.from)
 const s={east,north,alt:109+cabBottomDown,groundSpeed:7/3.6,vz:0}
 assert.equal(transfer(m,s,30),'')
 for(const change of [{alt:110+cabBottomDown},{groundSpeed:7.01/3.6},{vz:1},{east:east+501},{end:'Ground contact'}]){
  assert.ok(transfer(m,{...s,...change},30))
 }
 m.status='aboard'
 assert.ok(transfer(m,s,30))
 const target=ports.find(p=>p[0]===m.to)
 assert.equal(transfer(m,{...s,east:target[1],north:target[2]},30),'')
})

test('heavy freight requires a low mooring approach',()=>{
 const m=mail().find(heavy)
 const [,east,north]=ports.find(p=>p[0]===m.from)
 const s={east,north,alt:60+cabBottomDown,groundSpeed:0,vz:0}
 assert.ok(transfer(m,s,0))
 assert.equal(transfer(m,s,30),'')
})
