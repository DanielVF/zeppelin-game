// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'lazzaretto/name',e,n,a,...props}. The third argument has add(draw), shown only up close.
const {sin,cos,PI}=Math
const brick='#a9674c',pale='#dccbaa',tile='#87513f',lead='#83877f',dark='#2b2826'

// San Carlo al Lazzaretto: an octagon whose arches were once open on every side.
function sancarlo(k,_,near){
  const {drum,slab,window_,b}=k,n=8,a0=PI/8
  const ring=(c,y,r,h,top=r)=>{
    const at=(i,q,v)=>[q*cos(a0+i*PI/4),v,q*sin(a0+i*PI/4)]
    for(let i=0;i<n;i++)b.face(c,at(i,r,y),at(i+1,r,y),at(i+1,top,y+h),at(i,top,y+h))
    if(top>.1)b.face(c,...Array.from({length:n},(_,i)=>at(i,top,y+h)))
  }
  ring(pale,-.5,9.4,1.1);ring(brick,.6,8.8,7.4);ring(pale,8,9.3,.6);ring(tile,8.6,9.3,1.9,6.3)
  ring(brick,10,6,3.8);ring(pale,13.8,6.4,.5);ring(tile,14.3,6.4,2.6,1.3)
  ring(pale,16.9,1.1,1.8);ring(lead,18.7,1.3,1.3,.05)
  for(let i=0;i<n;i++){const t=a0+i*PI/4;slab(pale,8.7*cos(t),.6,8.7*sin(t),.9,7.4,.9,-t)}
  near?.add(({window_})=>{
    for(const s of [-1,1]){
      window_(0,.6,s*8.2,3.2,5.8,false,false,dark);window_(s*8.2,.6,0,3.2,5.8,true,false,dark)
      window_(0,10.9,s*5.6,1.3,2,false,false,dark);window_(s*5.6,10.9,0,1.3,2,true,false,dark)
    }
  })
}
export const models={sancarlo}
