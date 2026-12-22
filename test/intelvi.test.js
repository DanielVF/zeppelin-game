import test from 'node:test'
import assert from 'node:assert/strict'
import {buildTown} from '../src/towns/build.js'
import {plans,worldPoint} from '../src/towns/plans.js'
import {terrainHeight} from '../src/terrain.js'
import details from '../src/towns/inland-details.js'

test('Intelvi churches have clear survey views and foundations away from houses',()=>{
  for(const name of ['Dizzasco','Schignano','Pigra',"Lanzo d'Intelvi","Casasco d'Intelvi",'San Fedele Intelvi']){
    const plan=plans.get(name)
    const {x,z,title}=plan.parish
    const town=buildTown(plan,details[name])
    const church=town.getObjectByName(title)
    assert.ok(church,name)
    church.geometry.computeBoundingBox()
    const {min,max}=church.geometry.boundingBox
    for(const h of plan.houses){
      assert.ok(h.x+h.width/2<=x+min.x||h.x-h.width/2>=x+max.x||
        h.z+h.depth/2<=z+min.z||h.z-h.depth/2>=z+max.z,name+' churchyard overlaps a house')
    }
    const [ex,ez,ey,tx,tz,ty]=plan.views.church
    assert.deepEqual([tx,tz],[x,z])
    assert.ok(ty>church.position.y&&ty<church.position.y+max.y,name)
    for(let i=0;i<=50;i++){
      const t=i/50
      const {east,north}=worldPoint(plan,ex+(tx-ex)*t,ez+(tz-ez)*t)
      assert.ok(ey+(ty-ey)*t>terrainHeight(east,north),name+' view obstructed by hillside')
    }
  }
})
