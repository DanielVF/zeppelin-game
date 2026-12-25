import {observer,moonAt,horizontal} from '../src/astronomy.js'
import stars from '../src/stars.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {conditions,preset} from '../src/conditions.js'
import {windAt,thermalAt} from '../src/wind.js'
import {checkpoint,restore} from '../src/checkpoint.js'
import {start,hullWind} from '../src/simulation.js'

const now=Date.UTC(2026,4,22,10)
const at=(season,time)=>conditions(preset(now,season,time))

test('Como follows Italian summer time and seasonal day length',()=>{
 assert.equal(conditions(now).clock,'12:00:00')
 assert.equal(conditions(Date.UTC(2026,0,22,10)).clock,'11:00:00')
 assert.ok(at(0,'Dawn').clock>at(2,'Dawn').clock)
 assert.ok(at(0,'Dusk').clock<at(2,'Dusk').clock)
 for(const season of [0,1,2,3]){
   assert.equal(at(season,'Morning').season,season)
   assert.ok(Math.abs(at(season,'Dusk').elevation)<.01)
   assert.equal(at(season,'Afternoon').clock,'15:00:00')
   assert.ok(at(season,'Night').occupancy>10*at(season,'Late night').occupancy)
 }
 assert.ok(at(0,'Morning').snowline<at(2,'Morning').snowline-1000)
})

test('Tivano reverses into Breva, with weaker winter afternoons and no nocturnal thermals',()=>{
 const flow=(season,time)=>windAt(-6250,-260,80,30,1,at(season,time)).north
 assert.ok(flow(2,'Morning')< -1)
 assert.ok(flow(2,'Afternoon')>2)
 assert.ok(flow(0,'Afternoon')<flow(2,'Afternoon'))
 assert.equal(thermalAt(2280,1080,500,0,1,at(2,'Night')).up,0)
 const s=start()
 s.worldTime=preset(now,2,'Morning')
 assert.ok(hullWind(s).wind.north<0)
 s.worldTime=preset(now,2,'Afternoon')
 assert.ok(hullWind(s).wind.north>0)
})

test('custom clock survives a checkpoint and rejects invalid instants',()=>{
 const s=start(),view={station:1,external:true,yaw:0,pitch:0,zoom:1}
 s.worldStart=now
 assert.equal(restore(checkpoint(s,view)).flight.worldStart,now)
 s.worldStart=1e16
 assert.equal(restore(checkpoint(s,view)),null)
})


// USNO 2026 primary phases, in UTC.
test('lunar disk tracks full, last quarter, new and first quarter',()=>{
 for(const [d,h,m,fraction,phase] of [[3,10,3,1,'Full moon'],[10,15,48,.5,'Last quarter'],
     [18,19,52,0,'New moon'],[26,4,47,.5,'First quarter']]){
   const moon=moonAt(observer(Date.UTC(2026,0,d,h,m)))
   assert.ok(Math.abs(moon.fraction-fraction)<.01)
   assert.equal(moon.phase,phase)
   assert.ok(Math.abs(Math.hypot(...moon.direction)-1)<1e-9)
 }
 const late=at(0,'Late night')
 assert.equal(late.occupancy,0)
 assert.ok(moonAt(observer(Date.UTC(2026,0,3,0))).direction[1]>.8)
 assert.ok(moonAt(observer(Date.UTC(2026,0,18,0))).direction[1]<0)
})

test('catalogue holds every figure star of the 88 constellations',()=>{
 const figures={}
 for(const star of stars)for(const code of star[5]?.split(' ')??[])(figures[code]??=[]).push(star[4])
 assert.equal(Object.keys(figures).length,88)
 assert.ok(Object.values(figures).every(names=>names.length>1))
 const includes=(code,names)=>assert.deepEqual(names.filter(n=>!figures[code].includes(n)),[],code)
 includes('UMa',['Dubhe','Merak','Phecda','Megrez','Alioth','Mizar','Alkaid'])
 includes('UMi',['Polaris','Yildun','Kochab','Pherkad'])
 includes('Cas',['Caph','Schedar','Ruchbah','Segin'])
 includes('Ori',['Betelgeuse','Bellatrix','Mintaka','Alnilam','Alnitak','Saiph','Rigel','Meissa'])
 assert.ok(stars.filter(s=>s[2]<=4.5).length>900)
})

test('stars rotate with the season over Como, Polaris stays north',()=>{
 assert.ok(stars.every((s,i)=>!i||stars[i-1][2]<=s[2]))
 const position=(name,month)=>{
   const [ra,dec]=stars.find(s=>s[4]===name)
   return horizontal(observer(Date.UTC(2026,month,15,22)),ra*Math.PI/12,dec*Math.PI/180)
 }
 for(const month of [0,6]){
   const [x,y,z]=position('Polaris',month)
   assert.ok(Math.abs(x)<.02&&z<0&&Math.abs(Math.asin(y)*180/Math.PI-46)<1)
 }
 assert.ok(position('Sirius',0)[1]>.4)
 assert.ok(position('Sirius',6)[1]<0)
 assert.ok(position('Vega',6)[1]>.96)
})
