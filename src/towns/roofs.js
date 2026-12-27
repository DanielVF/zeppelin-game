// Tile slopes share a ridge. On a gable the ridge extends to the verge
// and a triangle of plaster closes the attic behind the projecting tiles.
export function tileRoof(b,x,y,z,w,d,h,color,gable){
  const along=w>d
  const a=Math.max(w,d)/2+.58,f=Math.min(w,d)/2+.58
  const ridge=gable?a:Math.max(0,a-.91*f)
  const point=(u,v,r)=>along?[x+u,y+v,z+r]:[x+r,y+v,z+u]
  const start=b.p.length
  for(const s of [-1,1]){
    const p=point(-a,0,s*f),q=point(a,0,s*f)
    const u=point(-ridge,h,0),v=point(ridge,h,0)
    b.face(color,p,q,v,...(ridge?[u]:[]))
    if(!gable)b.face(color,point(s*a,0,-f),point(s*a,0,f),point(s*ridge,h,0))
  }
  b.roof(start)
  // Dark timber at the eaves and a narrow roll of lighter ridge tiles.
  const timber='#583b30'
  for(const s of [-1,1]){
    b.face(timber,point(-a,0,s*f),point(a,0,s*f),point(a,-.34,s*f),point(-a,-.34,s*f))
    if(ridge)b.face(color,point(-ridge,h-.2*h/f,s*.2),point(ridge,h-.2*h/f,s*.2),point(ridge,h+.23,0),point(-ridge,h+.23,0))
    if(gable){
      const end=s*(a-.58)
      b.face(gable,point(end,0,-f),point(end,0,f),point(end,h,0))
      for(const t of [-1,1])b.face(timber,point(s*a,0,t*f),point(s*a,h,0),point(s*a,h-.32,0),point(s*a,-.32,t*f))
    }else b.face(timber,point(s*a,0,-f),point(s*a,0,f),point(s*a,-.34,f),point(s*a,-.34,-f))
  }
  b.face(timber,point(-a,-.34,-f),point(a,-.34,-f),point(a,-.34,f),point(-a,-.34,f))
}
