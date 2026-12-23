import {landmarks,terrainHeight} from '../terrain.js'
import {plans,worldPoint} from './plans.js'
import {riverAt} from '../rivers.js'
import {piazza} from './piazza.js'
import {westernCrowd} from './crowds-west.js'
import {northernCrowd} from './crowds-north.js'
import {inlandCrowd} from './crowds-inland.js'

// Resolve routes once, outside the simulation worker. The scenery builder,
// survey cameras and moving figures must use the same local coordinates.
export const population=new Map()
for(const site of landmarks){
  const layout=plans.get(site.name)
  const plan=layout??{...site,angle:site.side*Math.PI/2,seed:site.east*31+site.north}
  function ground(x,z){
    const {east,north}=worldPoint(plan,x,z)
    const h=terrainHeight(east,north),river=riverAt(east,north)
    // Streets and their walkers cross streams on a low footbridge.
    return river&&river.distance<4?Math.max(h,river.level+1.6):h
  }
  const crowd=layout?(plan.crowd??westernCrowd(plan,ground)??northernCrowd(plan,ground)??inlandCrowd(plan,ground))
    :piazza(site,ground)
  if(!crowd)continue
  // Prefer the gathering place nearest the town centre for the survey.
  const centres=crowd.paths.flatMap(path=>path.gathering.map(([a,b])=>path.point((a+b)/2,.5)))
  const centre=centres.reduce((a,b)=>Math.hypot(a.x,a.z)<Math.hypot(b.x,b.z)?a:b)
  // Include the uphill ends of remote streets as well as the main square.
  let radius=crowd.radius
  for(const route of crowd.streets){
    for(const {x,y,z} of route.sections??[]){
      radius=Math.max(radius,Math.hypot(x,y-centre.y,z)+4)
    }
  }
  population.set(site.name,{plan,crowd:{...crowd,radius},centre})
}
