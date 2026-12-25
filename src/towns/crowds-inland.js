import {hillsideStreet} from './street.js'

// Town-local frontages [left, right, z, house indices], followed by
// independent side streets [startX, startZ, endX, endZ].
const layout={
  Dizzasco:[[[6,81,21,[12,13]],[-96,-25,17,[8,9]]],
    [[-2,47,46,47],[-58,47,-6,47],[28,-3,84,-3]]],
  Schignano:[[[-143,-68,-38,[0,1,2,3,4]],[-150,-89,15,[32]]],
    [[-19,-32,-19,24],[-14,22,42,22],[45,-42,45,14]]],
  Pigra:[[[-28,47,-8,[0,1,2,3,4]],[-2,73,20,[10,11,12,13,14]]],
    [[-2,-34,54,-34],[-7,43,49,43],[-76,38,-20,38]]],
  Zelbio:[[[-23,52,30,[7,8,9,10]],[-62,13,7,[4,5,6]]],
    [[-74,-20,-18,-20],[-38,53,18,53],[56,-34,56,22]]],
  "Lanzo d'Intelvi":[[[32,107,-42,[7,8,9,10]],[-103,-28,-50,[3,4,5,6]]],
    [[-18,-50,38,-50],[10,16,10,71],[-86,-22,-30,-22]]],
  'Pellio Intelvi':[[[-101,-26,-6,[4,5,6,7]],[14,89,6,[12,13,14,15]]],
    [[-22,-4,32,-18],[-1,30,55,30],[-84,17,-28,17]]],
  "Casasco d'Intelvi":[[[4,79,-24,[8,9]]],
    [[19,-13,19,43],[-52,-7,4,-7],[-42,54,14,54]]],
  'San Fedele Intelvi':[[[-99,-24,30,[4,5,6,7,8]],[-43,32,-49,[10,11,12,13]]],
    [[-3,-25,49,-25],[-61,-25,-7,-25],[-19,18,-19,73]]],
  Porlezza:[[[-108,-33,45,[11,12,13,14]],[22,97,-67,[5,6,7,8]]],
    [[-4,-44,52,-44],[-26,-85,-26,-29],[-92,-42,-36,-42]]],
  Carlazzo:[[[-94,-19,-6,[5,6,7,8,9]],[-130,-55,-30,[0,1,2,3,4]]],
    [[-46,19,10,19],[51,-34,51,22],[22,39,78,39]]],
  'Claino con Osteno':[[[-2,73,-31,[3,4,5,6,7]],[9,84,-6,[8,9,10,11,12]]],
    [[-8,-48,-8,8],[-22,27,34,27],[-42,-37,-42,19]]],
  Premana:[[[19,94,-25,[25,26,27,28,29]],[-36,39,-52,[20,21,22,23]],[-120,-45,-20,[2,3,4,5]]],
    [[-75,29,-31,29],[-27,29,17,29],[21,29,65,29]]],
  Dubino:[[[15,90,25,[13,14,15,16,17]],[-99,-24,-17,[3,4,5,6,7]]],
    [[1,-35,1,21],[-61,11,-5,11],[9,9,9,65]]],
  'Novate Mezzola':[[[-136,-61,-23,[0,1,2,3]],[-93,-18,13,[5,6,7,8]]],
    [[8,-17,64,-17],[-60,36,-6,36],[68,-18,68,38]]],
  Valbrona:[[[54,129,-2,[15,16,17,18,19]],[53,128,-29,[20,21,22]]],
    [[-34,-22,22,-22],[-43,39,13,39],[48,-18,48,38]]],
  Magreglio:[[[-37,38,-21,[4,5,6,7]],[-41,34,2,[2,3,8,9]]],
    [[-18,29,38,29],[-65,25,-9,25],[-80,-16,-80,40]]],
  Civate:[[[-118,-43,-41,[0,1,2,3,4]],[44,119,-58,[9,10,11,12]]],
    [[-38,-54,-38,2],[-23,19,-23,75],[20,-38,76,-38]]],
  Canzo:[[[-108,-33,-52,[3,4,5,6]],[60,135,-50,[8,9,10,11]]],
    [[-73,-29,-17,-29],[-50,49,6,49],[13,49,69,49]]],
  'Albese con Cassano':[[[-88,-13,24,[9,10,11,12]],[-130,-55,-4,[4,5,6,7]]],
    [[-21,-21,35,-21],[-69,-21,-13,-21],[-7,49,49,49]]],
  Oggiono:[[[-135,-60,-64,[0,1,2,3]],[67,142,53,[9,10,11,12]]],
    [[-45,-52,11,-52],[18,-52,74,-52],[-95,-41,-39,-41]]],
  Calolziocorte:[[[-60,15,-59,[3,4,5,6,7]],[-59,16,67,[13,14,15,16]]],
    [[-69,-36,-17,-36],[-13,-36,37,-36],[29,49,29,105]]],
  Chiasso:[[[-171,-96,-65,[0,1,2,3]],[21,96,-66,[5,6,7]]],
    [[6,-83,6,-27],[-34,60,-34,116],[67,-43,123,-43]]],
  'Cantù':[[[-32,43,-71,[4,5,6,7]],[-146,-71,-111,[0,1,2,3]]],
    [[-39,104,17,104],[-62,-123,-62,-67],[54,-86,54,-34]]],
  Camerlata:[[[-129,-54,39,[5,6,7,8,9]],[-126,-51,3,[0,1,2,3,4]],[-122,-47,-52,[43,44,45,46]]],
    [[-9,-4,-9,52],[26,-2,26,54],[-44,-8,-44,48]]],
  Albate:[[[-107,-32,-39,[11,12,13,14,15]],[-119,-44,-7,[29,30,31,32]],[65,140,-78,[6,7,8,9,10]]],
    [[29,-28,29,28],[-23,-11,-23,43],[-81,-18,-25,-18]]],
  Grandate:[[[-105,-30,-40,[0,1,2,3,4]],[-99,-24,-4,[5,6,7,8]]],
    [[21,-47,21,-4],[23,0,23,54],[-10,-78,-10,-22]]],
  Erba:[[[-17,58,-8,[0,5,14,15]],[-65,10,80,[28,29,30,31,32]],[-105,-30,-54,[42,43,44,45]]],
    [[-32,-24,-32,32],[-15,-49,41,-49],[28,13,84,13]]],
  Incino:[[[-89,-14,-1,[9,10,11,12]],[11,86,38,[37,38,39,40]],[-44,31,-119,[30,31,32,33]]],
    [[14,-47,14,9],[-54,19,2,19],[17,-1,73,-1]]],
  Pusiano:[[[-133,-58,11,[5,6,7,8,9]],[37,112,18,[14,15,16,17,18]]],
    [[-34,-33,-34,23],[-15,38,41,38],[-49,59,7,59]]],
  'Barzanò':[[[-65,10,36,[22,23,24,25,26]],[39,114,-35,[13,14,15,16,17]]],
    [[34,-52,34,4],[6,30,62,30],[-84,-4,-28,-4]]],
  Seveso:[[[-154,-79,14,[1,2,3,4,5]],[75,150,14,[8,9,10,11,12]]],
    [[-42,37,-42,93],[42,37,42,93],[-66,-5,-52,49]]],
  Inverigo:[[[-39,36,61,[23,24,25,26]],[-111,-36,-14,[5,6,7,8]]],
    [[40,-24,40,32],[-69,48,-13,48],[-94,15,-38,15]]],
  Giussano:[[[-37,38,-87,[0,1,2,3,4]],[-41,34,42,[6,7,8,9]]],
    [[-28,-64,28,-64],[-40,65,16,65],[46,27,46,83]]],
}

// Match the centre bay and footing of the ordinary house model.
function entrance(house,ground){
  const {x,z,width,depth}=house
  const bays=Math.floor(width/4.2)
  const front=z-depth/2
  const doorX=x+width*((Math.floor(bays/2)+.5)/bays-.5)
  const nx=Math.ceil(width/12),nz=Math.ceil(depth/12)
  let y=house.base??ground(x,z)
  for(let i=0;i<=nx;i++){
    for(let j=0;j<=nz;j++){
      y=Math.max(y,ground(x+width*(i/nx-.5),front+depth*j/nz))
    }
  }
  return [doorX,front-.08,y]
}

export function inlandCrowd(plan,ground){
  const walks=plan.walks??(Object.hasOwn(layout,plan.name)?layout[plan.name]:null)
  if(!walks)return
  const [frontages,lanes]=walks
  const streets=lanes.map(([x,z,endX,endZ])=>
    hillsideStreet(Math.max(2,Math.round(Math.hypot(endX-x,endZ-z)/16)),[[x,z],[endX,endZ]],ground,.15,2))
  const approaches=[]
  const paths=frontages.map(([left,right,z,homes])=>{
    // The curb must clear the hillside across each ramp entrance as well.
    const path=hillsideStreet(0,[[left,z],[right,z]],ground,.42,2)
    const ramps=new Map()
    const doors=homes.map(index=>{
      const [x,front,y]=entrance(plan.houses[index],ground)
      const s=x-left
      const curb=path.point(s,1)
      const approach=hillsideStreet(0,[[x,curb.z],[x,front]],ground,.15,2)
      for(const section of approach.sections){
        const t=section.s/approach.end
        section.y=Math.max(section.y,curb.y+(y-curb.y)*t)
      }
      approach.sections[0].y=curb.y
      approach.sections.at(-1).y=y
      approaches.push(approach)
      ramps.set(s,approach)
      return [s,front,y]
    })
    const gathering=[[path.end*.12,path.end*.88]]
    function approach(s,z){
      const ramp=ramps.get(s)
      return ramp.point(Math.max(0,Math.min(ramp.end,z-ramp.sections[0].z)),.5).y
    }
    return {...path,doors,gathering,approach}
  })
  const capacity=paths.reduce((sum,path)=>sum+path.doors.length,0)
  const total=Math.min(capacity*4+paths.length*3,56)
  const radius=Math.ceil(Math.max(...[...paths,...streets].flatMap(path=>
    path.sections.map(({x,z})=>Math.hypot(x,z)))))+15
  return {outside:Math.ceil(total*.28),total,radius,paths,streets:[...paths,...streets,...approaches]}
}
