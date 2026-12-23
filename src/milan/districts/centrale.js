// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'centrale/name',e,n,a,...props}. The third argument has add(draw), shown only up close.
const stone='#cdbd9f',pale='#e0d2b5',plaster='#d0b283',tile='#87513f',dark='#2b2826',lead='#83877f'

// Ring of wall over an arched passage along z.
const arch=({b},c,x,y,w,h,z0,z1,top)=>{
  const n=10,r=w/2,at=(i,z)=>[x-r*Math.cos(i*Math.PI/n),y+h-r+r*Math.sin(i*Math.PI/n),z]
  for(let i=0;i<n;i++){
    const p=at(i,z0),q=at(i+1,z0),u=at(i,z1),v=at(i+1,z1)
    b.face(c,p,q,v,u)
    b.face(c,p,q,[q[0],top,z0],[p[0],top,z0])
    b.face(c,u,v,[v[0],top,z1],[u[0],top,z1])
  }
}
const pediment=({b},c,x,y,z,w,d,h)=>{
  const l=x-w/2,r=x+w/2,f=z+d/2,k=z-d/2
  for(const v of [f,k])b.face(c,[l,y,v],[r,y,v],[x,y+h,v])
  b.face(lead,[l-.3,y,f+.3],[x,y+h+.15,f+.3],[x,y+h+.15,k-.3],[l-.3,y,k-.3])
  b.face(lead,[r+.3,y,f+.3],[x,y+h+.15,f+.3],[x,y+h+.15,k-.3],[r+.3,y,k-.3])
}

// Porta Nuova. Origin: middle of the arch. x runs along the wall, +z faces the city.
function porta(k,props,near){
  const {slab,window_,drum,hip}=k
  // Central arch with paired Doric columns on both fronts.
  for(const s of [-1,1])slab(stone,s*4.4,-.5,0,3.4,12,5.6)
  arch(k,stone,0,0,5.4,8.2,-2.8,2.8,11.5)
  for(const s of [-1,1])for(const f of [-1,1])for(const x of [3.3,5.5]){
    slab(pale,s*x,-.4,f*3.5,1.35,1.3,1.35)
    drum(pale,s*x,.9,f*3.5,.5,6.6,10,.42)
    slab(pale,s*x,7.5,f*3.5,1.2,.4,1.2)
  }
  slab(pale,0,8.75,0,12.8,.0+.75,8.4)
  slab(stone,0,9.5,0,12.2,1.5,7.6)
  slab(pale,0,11,0,13.2,.45,8.8)
  pediment(k,stone,0,11.45,0,12.6,8.2,2.3)
  // Low links and the two toll lodges, whose wings reach toward the city.
  for(const s of [-1,1]){
    slab(plaster,s*9.4,-.5,-1.6,6.8,6.1,4)
    slab(pale,s*9.4,5.6,-1.6,7,.4,4.6)
    slab(plaster,s*16.6,-.5,0,7.8,8.1,9.6)
    slab(pale,s*16.6,-.5,0,8.1,1.1,9.9)
    slab(pale,s*16.6,7.5,0,8.6,.5,10.4)
    hip(tile,s*16.6,8,0,8.6,10.4,1.9)
    near?.add(({window_})=>{
      for(const f of [-1,1])for(const x of [-2.3,0,2.3]){
        window_(s*16.6+x,1.2,f*4.85,1.1,2.4,false,false,dark)
        window_(s*16.6+x,5,f*4.85,.95,1.4,false,false,dark)
      }
      for(const z of [-2.8,0,2.8])window_(s*20.56,1.2,z,1.1,2.4,true,false,dark)
      for(const x of [-1.8,1.8])for(const z of [.45,-3.65])window_(s*9.4+x,1,z,1.4,3,false,false,dark)
    })
  }
}
// Small chapel on a Greek cross. The door faces +z.
function cappella(k){
  const {slab,window_,drum,dome,b}=k
  slab(plaster,0,-.5,0,17,7.5,6.4);slab(plaster,0,-.5,0,6.4,7.5,17)
  slab(pale,0,7,0,17.4,.35,6.8);slab(pale,0,7,0,6.8,.35,17.4)
  pediment(k,plaster,0,7.35,0,6.8,17.2,1.7)
  for(const s of [-1,1]){
    b.face(tile,[-8.7,7.35,s*3.4],[8.7,7.35,s*3.4],[8.7,9.05,0],[-8.7,9.05,0])
    b.face(plaster,[s*8.6,7.35,-3.4],[s*8.6,7.35,3.4],[s*8.6,9.05,0])
    window_(s*8.56,3,0,1.3,2.8,true,false);window_(0,s>0?0:3,s*8.56,s>0?1.9:1.3,s>0?3.6:2.8,false,false)
  }
  drum(pale,0,8,0,3,2.4,12);dome([lead,'#777c75'],0,10.4,0,3.2,2.2,12)
}
// Country oratory: one gabled room, porch front and a bell gable. The door faces +z.
function oratorio(k){
  const {slab,window_}=k
  slab(plaster,0,-.5,0,8.6,8,19.4)
  pediment(k,plaster,0,7.5,0,8.6,19.4,2.6)
  slab(plaster,0,9.4,8.9,2.2,2.6,.9);pediment(k,pale,0,12,8.9,2.4,1.1,.8)
  window_(0,9.9,9.4,1,1.7,false,false)
  window_(0,-.1,9.76,1.7,3.3,false,false);window_(0,4.6,9.76,1.2,1.2,false,false)
  for(const s of [-1,1])for(const z of [-5,1.5])window_(s*4.36,3.2,z,1,2.4,true,false)
}
export const models={porta,cappella,oratorio}
