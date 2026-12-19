// A strip of pavement in local [x,z,height] coordinates. Use the same cross
// sections for the masonry and the people, including around bends on slopes.
export function street(count,points){
  let length=0
  const sections=points.map(([x,z,y],i)=>{
    const [a,b]=points[Math.max(0,i-1)]
    const [c,d]=points[Math.min(i+1,points.length-1)]
    length+=Math.hypot(x-a,z-b)
    const scale=1.12/Math.hypot(c-a,d-b)
    return {x,z,y,s:length,dx:(b-d)*scale,dz:(c-a)*scale}
  })
  function point(s,lane){
    const i=sections.findIndex((v,i)=>i>0&&s<=v.s)
    const a=sections[i-1],b=sections[i],t=(s-a.s)/(b.s-a.s)
    const side=2*lane-1
    return {
      x:a.x+(b.x-a.x)*t+side*(a.dx+(b.dx-a.dx)*t),
      z:a.z+(b.z-a.z)*t+side*(a.dz+(b.dz-a.dz)*t),
      y:a.y+(b.y-a.y)*t
    }
  }
  function near(x,z,radius){
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i],dx=b.x-a.x,dz=b.z-a.z
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)))
      if(Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<radius)return true
    }
    return false
  }
  return {count,start:0,end:length,point,sections,near}
}

export function hillsideStreet(count,points,ground,clearance=.15,step=4){
  const samples=[]
  for(let i=1;i<points.length;i++){
    const [x,z]=points[i-1],[a,b]=points[i]
    const steps=Math.ceil(Math.hypot(a-x,b-z)/step)
    for(let j=0;j<steps;j++)samples.push([x+(a-x)*j/steps,z+(b-z)*j/steps,0])
  }
  samples.push([...points.at(-1),0])
  const route=street(count,samples)
  // Use the uphill edge of the strip so both lanes stay above the slope.
  for(const section of route.sections){
    const {x,z,dx,dz}=section
    section.y=Math.max(ground(x,z),ground(x-dx,z-dz),ground(x+dx,z+dz))+clearance
  }
  return route
}

export function paveStreet(b,route){
  const foot=([x,y,z])=>[x,y-4,z]
  const wall=(a,c)=>b.face('#978571',a,c,foot(c),foot(a))
  let left,right
  for(const {x,y,z,dx,dz} of route.sections){
    const l=[x-dx,y,z-dz],r=[x+dx,y,z+dz]
    if(left){
      b.face('#cbb899',left,right,r,l)
      wall(l,left)
      wall(right,r)
    }else wall(l,r)
    left=l
    right=r
  }
  wall(right,left)
}
