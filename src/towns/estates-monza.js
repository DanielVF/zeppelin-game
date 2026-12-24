// Villa Reale di Monza. Outlines come from OpenStreetMap, turned onto the axis
// of the palace and made symmetrical about it. Local x runs north, z runs east
// into the garden and the court opens west toward the Milan avenue.
export const level=-19

// Garden paths and water, in the same local metres.
export const walks=[
  [[-55,45],[-63,47],[-82,51],[-94,60],[-97,75],[-90,91],[-85,105],[-79,125],[-70,161],[-52,193],[-35,214]],
  [[-55,45],[-30,55],[0,58],[25,53],[50,48],[69,68],[82,98],[87,122],[85,153],[84,178]],
  [[84,178],[59,186],[38,197],[22,206],[-1,208],[-25,208],[-35,214]],
  [[69,68],[102,78],[140,92],[158,100],[142,112],[124,135],[112,152],[108,160],[85,153]],
  [[84,178],[105,185],[127,193],[151,201],[164,188],[175,177],[178,164],[183,145]],
  [[50,48],[60,36],[74,30],[100,27],[140,25]]
]
export const roggia=[[168,165],[148,191],[118,181],[62,174],[29,194],[-17,199],[-51,223],[-76,247],[-84,291]]
export const pond=[[168,165],[164,163],[157,166],[156,170],[153,174],[151,178],[151,181],[153,183],
  [157,184],[160,183],[164,181],[168,179],[171,176],[172,172],[172,168]]

// The formal park, drawn for the game. One drive runs round the grounds and
// joins both side approaches. Straight rides divide three bosquets to the south.
export const park=[-250,228,-197,290]
export const drive=[[-47,-187],[-236,-187],[-236,276],[214,276],[214,-187],[151,-187],[151,-11]]
export const approaches=[[[-60,-8],[-236,-8]],[[60,-11],[214,-11]]]
const west=-236,east=-110,nodes=[-8,90,178,276]
export const rides=[
  [[east,-8],[east,276]],
  [[west,90],[-90,90]],
  [[west,178],[-61,178]],
  // Two mapped walks to the north carry on as far as the drive.
  [[140,25],[214,25]],
  [[183,145],[214,145]],
  ...nodes.slice(1).flatMap((z,i)=>[[[west,nodes[i]],[east,z]],[[west,z],[east,nodes[i]]]])
]
export const bosquets=nodes.slice(1).map((z,i)=>[(west+east)/2,(nodes[i]+z)/2])
// Four hedged lawns fill the ground between the stables and the avenue wall.
export const plats=[[-194,-128],[-118,-52]].flatMap(([l,r])=>[[-170,-138],[-128,-96]].map(([f,b])=>[l,r,f,b]))

const reach=(path,x,z)=>Math.min(...path.slice(1).map(([c,d],i)=>{
  const [a,b]=path[i],u=c-a,v=d-b
  const t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)))
  return Math.hypot(x-a-u*t,z-b-v*t)
}))

// The lawn on the axis stays open from the garden stairs to the water.
function parkTrees(){
  let seed=1777
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const trees=[]
  const buildings=[[-60,60,-51,52],[-211,-48,-87,-42],[48,123,-85,-42],[120,135,-199,-72]]
  const routes=[[drive,3],...approaches.map(p=>[p,3]),...rides.map(p=>[p,2]),...walks.map(p=>[p,2]),[roggia,4.5]]
  function plant(x,z,r){
    if(routes.some(([path,half])=>reach(path,x,z)<half+r*.6+.6)||Math.hypot(x-162,z-174)<13+r)return
    if(buildings.some(([a,b,c,d])=>x>a-r&&x<b+r&&z>c-r&&z<d+r))return
    if(trees.some(([u,v,q])=>Math.hypot(x-u,z-v)<(r+q)*.8))return
    trees.push([x,z,r])
  }
  // Matched rows on both sides of the drive and the side approaches.
  for(const path of [drive,...approaches])for(let i=1;i<path.length;i++){
    const [a,b]=path[i-1],[c,d]=path[i],length=Math.hypot(c-a,d-b),n=Math.floor(length/12)
    const u=(c-a)/length,v=(d-b)/length
    for(let k=0;k<n;k++)for(const s of [-8.5,8.5]){
      const t=(k+.5)*length/n,x=a+u*t-v*s,z=b+v*t+u*s
      if(z>-191)plant(x,z,4.4)
    }
  }
  // Bosquets on a regular grid, open around each centre.
  for(const [x,z] of bosquets)for(let u=-45;u<=45;u+=10)for(let v=-30;v<=30;v+=10)
    if(Math.hypot(u,v)>23)plant(x+u,z+v,4.2)
  // Six clipped limes stand on each lawn before the stables.
  for(const [l,r,f,b] of plats)for(const i of [-1,0,1])for(const j of [-1,1])
    plant((l+r)/2+i*21,(f+b)/2+j*7,3.4)
  // Two rows carry the garden axis past the stream to the drive.
  for(const s of [-1,1])for(let z=217;z<262;z+=11)plant(s*20,z,4.4)
  // The older landscape garden keeps its looser groves around the mapped walks.
  for(let z=52;z<262;z+=11)for(let x=-98;x<200;x+=11){
    const u=x+random()*8,v=z+random()*8,r=4.6+random()*3.6,keep=random()
    const axis=Math.abs(u)<(v<205?52:30)
    const glade=Math.hypot((u-120)/26,(v-58)/20)<1||Math.hypot((u-118)/17,(v-214)/14)<1
    if(!axis&&!glade&&keep>.3)plant(u,v,r)
  }
  // Double rows along Viale Cesare Battisti, clear of the round point.
  for(let z=-732;z<-226;z+=12)for(const x of [-21,-11,11,21])trees.push([x,z,4.6])
  return trees
}

export default [{
  name:'Villa Reale di Monza',
  east:4372-.392,north:-39075+1.961,angle:1.76846,seed:1780,marker:[0,28],district:'Giardini Reali',
  // The park is grass, with gravel laid by the model.
  streetHeight:-Infinity,
  footprint:[...[[-256,-92],[-92,72],[72,234]].flatMap(([l,r])=>
    [[-262,-76],[-76,110],[110,296]].map(([f,b])=>[l,r,f,b])),
    [-28,28,-390,-200],[-28,28,-570,-390],[-28,28,-742,-570]],
  // The survey heights include the roofs. Each pad is [left,right,front,back],
  // and its two heights belong to the front and back edges.
  grade:[
    {box:[-290,265,-275,305],heights:[level,level],blend:90},
    {box:[-100,100,-815,-275],heights:[-23.4,level],blend:80}
  ],
  trees:parkTrees(),
  views:{
    court:[-14,-176,-9,0,10,-9,1.35],
    garden:[-24,190,-13,0,40,-9,1.5],
    gondola:[-150,-330,75,0,-20,-14,1.5],
    avenue:[0,-820,95,0,0,-12,2.2],
    park:[-330,150,150,-20,110,-19,1.1],
    aerial:[-150,-300,290,0,-20,-19,1.25]
  }
}]
