import {hillsideStreet} from './street.js'

// Waterfront entries select a quay and one or more houses facing it. An empty
// house list uses a small quay shelter at the stated x. A [house, offset] pair
// selects another arch on an ornate facade. Street entries
// give foot traffic counts and local pavement centrelines.
const routes={
  'San Siro':{
    total:42,quays:[[0,[0,1]],[1,[],57]],
    streets:[[5,[[-35,76],[-11,77],[12,76]]],[4,[[76,82],[76,66],[76,52]]]]
  },
  Cremia:{
    total:36,quays:[[0,[0,1]]],
    streets:[[4,[[-111,32],[-88,32],[-67,33]]],[5,[[-82.5,367],[-82.5,396],[-81,417],[-80,432]]]]
  },
  'Pianello del Lario':{
    total:42,quays:[[0,[0]],[1,[1]]],
    streets:[[5,[[-63,58],[-46,57],[-36,58],[-17,58],[0,59]]],[3,[[54,77],[76,77],[101,78]]]]
  },
  Dongo:{
    total:60,quays:[[0,[0]],[1,[2]]],
    streets:[[7,[[-23,53],[-14,53],[0,53],[22,53]]],[4,[[-134,130],[-110,130],[-89,133],[-66,134]]]]
  },
  Gravedona:{
    total:76,quays:[[0,[0]],[1,[1]],[2,[2,3]],[4,[4]]],
    streets:[[6,[[-15,57],[-14,75],[-15,98],[-13,122]]],[4,[[73,63],[73,78],[74,100],[73,117]]]]
  },
  Domaso:{
    total:54,quays:[[0,[0,1]],[1,[2]],[2,[[3,-1],4]]],
    streets:[[5,[[-21.5,73],[-21.5,96],[-21.5,116]]],[4,[[-106,115],[-79,115],[-72,129],[-48,134],[-26,141]]]]
  },
  'Gera Lario':{
    total:38,quays:[[0,[],-74],[1,[],0],[2,[1]]],
    streets:[[5,[[-83.5,243],[-83.5,271],[-83.5,288],[-83,299],[-68,301],[-38,301]]],
      [4,[[-15,292],[2,293],[20,290],[44,289]]]]
  },
  Sorico:{
    total:30,quays:[[0,[],-16],[1,[],73]],
    streets:[[5,[[-43,181],[-43,205],[-44,224],[-20,224],[3,227]]],[3,[[73,166],[69,177],[69,193],[66,204],[64,209]]]]
  },
  Menaggio:{
    total:76,quays:[[0,[0,1]],[1,[],1],[2,[],152]],
    streets:[[7,[[-12,65],[-9,92],[-6,114]]],[5,[[80,63],[80,83],[80,111],[82,124],[81,134],[66,138],[52,138]]]]
  },
  Varenna:{
    total:64,quays:[[0,[[0,-1]]],[1,[1,2,3,4]],[2,[5,6]]],
    streets:[[5,[[41,52],[39,74],[39,100],[37,108]]],[4,[[-61,107],[-63,127],[-64,143]]]]
  },
  Perledo:{
    total:22,square:[-19,20,-15,0],
    streets:[[5,[[-59,-18],[-56,-2],[-48,18],[-37,22]]],[3,[[67,50],[67,66],[66,91]]]]
  },
  Bellano:{
    total:72,quays:[[0,[0,1]],[1,[2,3]],[2,[4,5]],[3,[6]]],
    streets:[[5,[[-195,105],[-168,106],[-143,106.5],[-111,107],[-98,107]]],
      [6,[[74,106],[74,113],[78,122],[86,128],[92,132]]]]
  },
  Dervio:{
    total:44,quays:[[0,[],-54],[1,[],7],[2,[],85]],
    streets:[[5,[[-147,149],[-121,151],[-92,153]]],[5,[[34,253],[40,274],[44,297],[45,311],[70,308]]]]
  },
  Dorio:{
    total:24,quays:[[0,[],-15]],
    streets:[[4,[[-70,82],[-63,90],[-49,95],[-36,95]]],[3,[[85,248],[89,253],[94,259],[101,261]]]]
  },
  Colico:{
    total:76,quays:[[0,[0,1]],[1,[2]],[2,[],17],[3,[5]]],
    streets:[[6,[[-24,112],[-22,136],[-16,164],[-6,185],[7,204]]],[5,[[117,111],[141,112],[162,111],[185,109]]]]
  },
  Lierna:{
    total:54,quays:[[0,[],-96],[1,[0,1]],[2,[],192]],
    streets:[[5,[[-51,77],[-43,94],[-25,102],[-6,102],[18,102]]],[4,[[122,51],[125,63],[125,92],[124,101]]]]
  },
  'Mandello del Lario':{
    total:64,quays:[[0,[],-164],[1,[0]],[2,[],120]],
    streets:[[5,[[-114,109],[-87,109],[-58,109],[-27,110]]],[5,[[91,122],[90,145],[87,172],[85,192]]]]
  },
  'Abbadia Lariana':{
    total:54,quays:[[0,[0,1]],[1,[],193]],
    streets:[[6,[[-66,72],[-63,85],[-57,91],[-39,91],[-10,96]]],[4,[[34,65],[40,83],[40,98]]]]
  },
  Lecco:{
    total:140,quays:[[0,[],-268],[1,[0,[1,-1]]],[2,[],148],[3,[3]]],
    streets:[[8,[[-215,126],[-182,126.5],[-157,127],[-132,128]]],
      [8,[[-64,189],[-58,210],[-56,236],[-51,253],[-33,256]]],
      [7,[[107,168],[107.5,191],[107.5,214],[107.5,242],[114,256]]],
      [6,[[196,280],[196,303],[196,327],[195,351]]]]
  },
  Malgrate:{
    total:48,quays:[[0,[],-105],[1,[0]],[2,[],111]],
    streets:[[5,[[-76,52],[-76,71],[-76,91],[-69,96],[-47,100],[-32,106]]],[4,[[85,46],[85,66],[86,91]]]]
  },
  'Oliveto Lario':{
    total:39,quays:[[0,[],-82],[1,[0]],[2,[],108]],
    streets:[[5,[[-33,52],[-33,68],[-29,83],[-6,86],[21,85]]],[4,[[220,48],[220,61],[220,77],[219,85]]]]
  },
  Valmadrera:{
    total:28,square:[-15,31,-52,1],
    streets:[[6,[[-121,-97],[-121,-71],[-121,-47],[-121,-28],[-120,-13]]],
      [5,[[28,-93],[23,-68],[32,-33],[35,-14],[42,-1],[43,18]]],[4,[[6,130],[8,146],[16,170],[17,203]]]]
  }
}

function houseDoor(plan,[index,offset]){
  const {x,z,width,depth}=plan.houses[index]
  const count=Math.floor(width/4.2)
  return [x+width*((Math.floor(count/2)+offset+.5)/count-.5),z-depth/2-.08]
}

export function northernCrowd(plan,ground){
  if(!Object.hasOwn(routes,plan.name))return
  const layout=routes[plan.name]
  const shelters=[],paths=[]
  const streets=layout.streets.map(([count,points])=>hillsideStreet(count,points,ground,.14))
  for(const [quayIndex,houses,shelterX] of layout.quays??[]){
    const {left,right,front,height}=plan.quays[quayIndex]
    const y=height+.07
    const doors=houses.map(door=>houseDoor(plan,Array.isArray(door)?door:[door,0]))
    if(shelterX!==undefined){
      doors.push([shelterX,front+16])
      shelters.push([shelterX,y,front+16])
    }
    const start=left+4,end=right-4
    paths.push({start,end,doors,point:(x,lane)=>({x,z:front+5+lane*4,y}),
      gathering:[[start+2,end-2]]})
  }
  if(layout.square){
    const [left,right,z,shelterX]=layout.square
    const route=hillsideStreet(0,[[left,z],[right,z]],ground,.14)
    const door=shelterX-left,doorZ=z+3
    const y=ground(shelterX,doorZ)+.14
    paths.push({...route,doors:[[door,doorZ,y]],gathering:[[2,route.end-2]]})
    streets.push(route)
    shelters.push([shelterX,y,doorZ])
  }
  const centreY=layout.square?paths[0].point(paths[0].end/2,.5).y:6
  const radius=Math.ceil(Math.max(...streets.flatMap(route=>route.sections.map(({x,y,z})=>Math.hypot(x,y-centreY,z))),
    ...(plan.quays??[]).map(({left,right,front,back})=>Math.hypot(Math.max(-left,right),Math.max(-front,back))))+12)
  const {total}=layout
  return {outside:Math.round(total*.27),total,radius,paths,streets,shelters}
}
