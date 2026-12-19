// The simulation uses town-local metres and flight time. A route's point(s,lane)
// maps a position along it and a fractional lane (0 = front) onto the pavement.
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v))
const mix=(a,b,t)=>a+(b-a)*t
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const pick=(list,r)=>list[Math.floor(r()*list.length)]
const coats={
  fisherman:['#244c76','#375f85','#213457','#5785a2','#334967'],
  porter:['#81482e','#9e733a','#705234','#5e6341'],
  gentleman:['#393039','#273346','#34473a','#503a34'],
  lady:['#852c43','#345b48','#b2792a','#704261','#a1504a'],
  boy:['#a84c2f','#537690','#ddba79','#72814a','#ead9b4'],
  girl:['#c66246','#e7b342','#b84444','#9c7897','#85a485']
}
function resident(i,route,config,r){
  // Five children and two adults in every seven, staggered across doorways.
  const child=i%7!==1&&i%7!==4
  const role=child?pick(['boy','girl'],r):pick(['fisherman','porter','gentleman','lady'],r)
  const dress=role==='girl'||role==='lady'
  const {start,end,point,doors,gathering}=route
  const entrance=doors[Math.floor(i/config.paths.length)%doors.length]
  const [door,doorZ]=entrance
  const outside=i<config.outside
  const s=outside?mix(start,end,(i+.4)/config.outside):door
  const lane=.25+r()*.6
  const gap=([a,b])=>Math.abs(s-clamp(s,a,b))
  const bank=gathering.reduce((a,b)=>gap(a)<gap(b)?a:b)
  const curiosity=r(),energy=r()
  return {
    child,role,dress,route,bank,entrance,door,doorZ,s,lane,...point(s,lane),
    height:child?1.12+r()*.5:1.78+r()*.27,
    coat:pick(coats[role],r),cloth:pick(['#ede0bc','#fff2d9','#c5ad89','#b8c3b7'],r),
    legs:pick(['#343344','#483931','#494841','#323745'],r),
    skin:pick(['#d59a70','#f2bf8c','#bc7b52'],r),
    hair:pick(['#422b20','#683e25','#241d1c','#956136'],r),
    hat:r()<(child?.32:.86)?pick(['#e2b870','#c39b5d','#48342b','#323341'],r):null,
    speed:child?2.8+energy*2:1+energy*.65,
    range:child?640+curiosity*260:270+curiosity*265,
    responsive:!outside||child||curiosity>.46,delay:child?.15+r()*.9:2+r()*5,
    wave:r()<(child?.92:.37),jump:child&&energy>.35,
    phase:r()*6.28,heading:r()*6.28,pace:0,walking:false,
    mode:outside?'stroll':'inside',threshold:(i+.5)/config.total,
    wait:r()*3,attention:0,watching:false,linger:4+r()*14,
    destination:mix(start,end,r()),side:.25+r()*.5,
    slot:0,row:0
  }
}

function move(p,goal,side,dt,speed){
  const {point}=p.route
  // Take short steps along the route even around a sharp waterfront bend.
  const ds=clamp(goal-p.s,-.4,.4),dl=clamp(side-p.lane,-.1,.1)
  const d=distance(p,point(p.s+ds,p.lane+dl))
  const t=Math.min(1,speed*dt/Math.max(.0001,d))
  p.s+=ds*t
  p.lane+=dl*t
  const next=point(p.s,p.lane)
  const travel=distance(p,next)
  if(travel>.0001){
    p.heading=Math.atan2(next.x-p.x,next.z-p.z)
    p.pace+=travel*(p.child?5.6:4.5)
    p.walking=true
  }
  Object.assign(p,next)
  return Math.abs(goal-p.s)<.001&&Math.abs(side-p.lane)<.001
}

function doorway(p,dt,entering){
  const curb=p.route.point(p.door,p.lane)
  const target=entering?p.doorZ+.45:curb.z
  const dz=clamp(target-p.z,-p.speed*dt,p.speed*dt)
  p.z+=dz
  p.heading=entering?0:Math.PI
  p.walking=true
  p.pace+=Math.abs(dz)*5
  if(Math.abs(target-p.z)<.001)p.mode=entering?'inside':'stroll'
}

// Find the closest part of each bank. Keep friends in loose groups of three
// with space behind them for adults, even at either end of the promenade.
function follow(group,ship){
  const {bank:[a,b],route}=group[0]
  let nearest=a,best=Infinity
  for(let s=a;s<=b;s++){
    const d=distance(ship,route.point(s,0))
    if(d<best){best=d;nearest=s}
  }
  for(const child of [true,false]){
    const members=group.filter(p=>p.child===child)
    const width=Math.min(b-a,Math.ceil(members.length/3)*2.65)
    const left=clamp(nearest-width/2,a,b-width)
    members.forEach((p,i)=>{
      p.slot=clamp(left+Math.floor(i/3)*2.65+[.4,1.3,.85][i%3],a,b)
      p.row=(child?.04:.56)+(i%3===2?.22:0)+.07*(1+Math.sin(p.phase))
    })
  }
}

export function makeCrowd(config,seed){
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const people=Array.from({length:config.total},(_,i)=>resident(i,config.paths[i%config.paths.length],config,random))
  const groups=new Map()
  for(const p of people){
    if(!groups.has(p.bank))groups.set(p.bank,[])
    groups.get(p.bank).push(p)
  }
  // A child who spots the ship alerts the other two in the same play group.
  for(const group of groups.values()){
    const kids=group.filter(p=>p.child)
    kids.forEach((p,i)=>p.friends=kids.slice(i-i%3,i-i%3+3))
  }
  const doorTimers=new Map()
  let excitement=0,refresh=0
  function step(dt,ship,activity){
    const range=Math.hypot(ship.x,ship.z,ship.y)
    const interest=clamp((720-range)/580)
    const base=config.outside/config.total
    // A close pass draws a first wave immediately, then word spreads indoors.
    const target=interest*activity
    excitement+=clamp(target-excitement,-dt/65,dt*(.009+.012*interest))
    const turnout=base*activity+(1-base)*(.46*target+.54*excitement)
    refresh-=dt
    if(refresh<=0){
      for(const group of groups.values())follow(group,ship)
      refresh=.45
    }
    for(const [key,t] of doorTimers)doorTimers.set(key,t-dt)
    for(const p of people){
      p.walking=false
      const near=Math.hypot(distance(ship,p),ship.y-p.y)<p.range
      const alerted=p.child&&p.mode==='stroll'&&range<875&&
        p.friends.some(q=>q!==p&&q.mode==='stroll'&&q.watching&&distance(p,q)<14)
      const interested=(near||alerted)&&p.responsive
      p.attention=clamp(p.attention+(interested?dt:-dt),0,p.delay+p.linger)
      p.watching=interested?p.attention>=p.delay:p.watching&&p.attention>0
      if(p.mode==='inside'){
        if(p.threshold>turnout||!near||p.attention<p.delay||doorTimers.get(p.entrance)>0)continue
        doorTimers.set(p.entrance,.65+random()*.55)
        p.mode='emerging'
        p.s=p.door
        Object.assign(p,p.route.point(p.s,p.lane))
        p.z=p.doorZ+.45
      }
      if(p.mode==='emerging'||p.mode==='entering'){
        doorway(p,dt,p.mode==='entering')
      }else if(!p.watching&&(p.threshold>turnout+.002||(!interested&&p.threshold>base))){
        if(move(p,p.door,.45,dt,p.speed*.8))p.mode='entering'
      }else if(p.watching){
        const goal=p.slot
        if(Math.abs(goal-p.s)>.08||Math.abs(p.lane-p.row)>.03)move(p,goal,p.row,dt,p.speed)
        else p.heading=Math.atan2(ship.x-p.x,ship.z-p.z)
      }else if((p.wait-=dt)<=0){
        if(move(p,p.destination,p.side,dt,p.child?p.speed*.68:p.speed)){
          p.wait=random()*(p.child?2:9)
          p.destination=mix(p.route.start,p.route.end,random())
          p.side=.23+random()*.6
        }
      }
    }
  }
  return {people,advance(seconds,ship,activity=1){
    while(seconds>1e-8){
      const dt=Math.min(seconds,.1)
      step(dt,ship,activity)
      seconds-=dt
    }
  }}
}
