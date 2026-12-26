// Shared architectural primitives for bespoke Milan district models.
const {sin,cos,PI}=Math
const dark='#2b2826'

// Pitched roof along x with closed gables.
export const gable=({b},c,x0,x1,half,y,rise,wall,z=0)=>{
  for(const s of [-1,1])b.face(c,[x0,y,z+s*(half+.4)],[x1,y,z+s*(half+.4)],[x1,y+rise,z],[x0,y+rise,z])
  for(const x of [x0+.05,x1-.05])b.face(wall,[x,y,z-half],[x,y,z+half],[x,y+rise,z])
}

// Roof sloping from a high wall at z0 to a low eave at z1.
export const lean=({b},c,x0,x1,z0,y0,z1,y1)=>b.face(c,[x0,y0,z0],[x1,y0,z0],[x1,y1,z1],[x0,y1,z1])

// Regular n-sided prism or frustum, optionally capped.
export const prism=({b},c,x,y,z,r,h,n,top=r,a=PI/n,cap)=>{
  const at=(i,q,v)=>[x+q*cos(a+i*2*PI/n),v,z+q*sin(a+i*2*PI/n)]
  for(let i=0;i<n;i++){
    b.face(c,at(i,r,y),at(i+1,r,y),at(i+1,top,y+h),at(i,top,y+h))
    if(cap)b.face(cap,[x,y+h,z],at(i,top,y+h),at(i+1,top,y+h))
  }
}

// Openings around a polygon, a little proud of each face.
export const ring=(k,x,y,z,r,n,w,h,each=1,a=PI/n,c=dark)=>{
  const d=r*cos(PI/n)+.08,l=2*r*sin(PI/n)
  for(let i=0;i<n;i++)for(let j=0;j<each;j++){
    const t=a+(i+.5)*2*PI/n,u=(j-(each-1)/2)*l/each
    const at=(s,v)=>[x+d*cos(t)-(u+s)*sin(t),v,z+d*sin(t)+(u+s)*cos(t)]
    k.b.face(c,at(-w/2,y),at(w/2,y),at(w/2,y+h),at(0,y+h+w*.45),at(-w/2,y+h))
  }
}
