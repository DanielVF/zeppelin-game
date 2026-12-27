// This module also runs in the simulation worker. Keep rendering imports out.
import southComo from './south-como.js'
import erba from './erba.js'
import brianza from './brianza.js'
import como from './como.js'
import resorts from './resorts.js'
import west from './west.js'
import east from './east.js'
import tremezzo from './tremezzo.js'
import inland from './inland.js'
import north from './north.js'
import lario from './lario.js'
import lecco from './lecco.js'
import centralEstates from './estates-central.js'
import eastEstates from './estates-east.js'
import bellagioEstates from './estates-bellagio.js'
import westEstates from './estates-west.js'
import monzaEstates from './estates-monza.js'
import castles from './castles.js'
import plainWest from './plain-west.js'
import plainCanal from './plain-canal.js'
import plainNorth from './plain-north.js'
import plainSouth from './plain-south.js'
import plainAdda from './plain-adda.js'
import {makeRoom} from './riverside.js'

export function worldPoint(plan,x,z){
  const c=Math.cos(plan.angle??0),s=Math.sin(plan.angle??0)
  return {east:plan.east+c*x+s*z,north:plan.north+s*x-c*z}
}

export function localPoint(plan,east,north){
  const c=Math.cos(plan.angle??0),s=Math.sin(plan.angle??0)
  const dx=east-plan.east,dn=north-plan.north
  return {x:c*dx+s*dn,z:s*dx-c*dn}
}

const estateGroups={'estates-central':centralEstates,'estates-east':eastEstates,'estates-west':westEstates,
  'estates-bellagio':bellagioEstates,'estates-monza':monzaEstates,castles}
export const estates=Object.values(estateGroups).flat().map(plan=>({
  name:plan.name,...worldPoint(plan,...(plan.marker??[0,0]))
}))
// A church and one other building from photographs, with shared houses around them.
const twoObjectGroups={'plain-west':plainWest,'plain-canal':plainCanal,'plain-north':plainNorth,
  'plain-south':plainSouth,'plain-adda':plainAdda}
export const twoObjectTowns=Object.values(twoObjectGroups).flat().map(p=>p.name)
const groups={como:[como],resorts,west,east,tremezzo,inland,north,lario,lecco,
  'south-como':southComo,erba,brianza,...estateGroups,...twoObjectGroups}
export const planSources=new Map(Object.entries(groups).flatMap(([file,group])=>group.map(p=>[p.name,file])))
const registered=Object.values(groups).flat().map(p=>makeRoom(p,worldPoint))
export const plans=new Map(registered.map(p=>[p.name,p]))
if(plans.size!==registered.length)throw Error('Duplicate town plan')

// Index the small number of cells touched by each plan. Most terrain samples
// need no local transforms, even when many lakeside towns have been added.
const cells=new Map()
const cell=(x,n)=>Math.floor(x/1000)*1000+Math.floor(n/1000)
for(const plan of plans.values()){
  if(!plan.footprint?.length||!Number.isFinite(plan.east)||!Number.isFinite(plan.north))
    throw Error(plan.name+' needs a footprint and a finite origin')
  for(const q of plan.quays??[]){
    if(!(q.left<q.right&&plan.waterFront<q.front&&q.front<q.back&&q.height>0))
      throw Error(plan.name+' has an invalid quay or waterFront')
  }
  const bounds=[...plan.footprint,...(plan.quays??[]).map(q=>[q.left,q.right,plan.waterFront,q.back])]
  const radius=Math.ceil(Math.max(...bounds.map(([a,b,c,d])=>
    Math.hypot(Math.max(Math.abs(a),Math.abs(b)),Math.max(Math.abs(c),Math.abs(d)))))/1000)
  for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
    const key=cell(plan.east+i*1000,plan.north+j*1000)
    if(!cells.has(key))cells.set(key,[])
    cells.get(key).push(plan)
  }
}

// Level building ground on inland sites where the regional survey is too
// lumpy. Applied after the raw survey, so elevation() still returns it.
const graded=[...plans.values()].flatMap(plan=>(plan.grade??[]).map(pad=>{
  const [l,r,f,b]=pad.box,centre=worldPoint(plan,(l+r)/2,(f+b)/2)
  return {...pad,plan,...{x:centre.east,n:centre.north},radius:Math.hypot(r-l,b-f)/2+pad.blend}
}))
export function estateGround(east,north,height){
  for(const {plan,box:[l,r,f,b],heights:[front,back],blend,x:cx,n,radius} of graded){
    if(Math.abs(east-cx)>radius||Math.abs(north-n)>radius)continue
    const {x,z}=localPoint(plan,east,north)
    const away=Math.hypot(Math.max(l-x,0,x-r),Math.max(f-z,0,z-b))
    if(away>=blend)continue
    const t=1-away/blend,s=Math.max(0,Math.min(1,(z-f)/(b-f)))
    height+=(front+(back-front)*s-height)*t*t*(3-2*t)
  }
  return height
}

export function townAt(east,north){
  const nearby=cells.get(cell(east,north))
  if(!nearby)return
  for(const plan of nearby){
    const {x,z}=localPoint(plan,east,north)
    if(plan.footprint.some(([l,r,f,b])=>x>=l&&x<r&&z>=f&&z<b))return plan
  }
}

export function quayAt(east,north){
  const nearby=cells.get(cell(east,north))
  if(!nearby)return
  for(const plan of nearby){
    if(!plan.quays)continue
    const {x,z}=localPoint(plan,east,north)
    if(z<plan.waterFront)continue
    for(const q of plan.quays){
      if(x>=q.left&&x<q.right&&z<=q.back){
        // Behind the quay face a river mouth stays open ground.
        if(q.gap&&x>q.gap[0]&&x<q.gap[1]&&z>=q.front)return
        return {q,x,z}
      }
    }
  }
}
