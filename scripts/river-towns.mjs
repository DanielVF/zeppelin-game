// Print the ground each town occupies, as rectangles in map metres. Used by
// build-rivers.py, which leaves the rivers inside towns as they are.
import {plans,worldPoint} from '../src/towns/plans.js'

const towns=[...plans.values()].map(plan=>({name:plan.name,
  boxes:[...plan.footprint,...(plan.quays??[]).map(q=>[q.left,q.right,q.front,q.back])].map(([l,r,f,b])=>
    [[l,f],[r,f],[r,b],[l,b]].map(([x,z])=>{
      const p=worldPoint(plan,x,z)
      return [p.east,p.north]
    }))}))
process.stdout.write(JSON.stringify(towns))
