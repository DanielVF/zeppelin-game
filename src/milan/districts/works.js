// Industrial models shared by every district, placed as {m:'works/name',e,n,a,...props}.
import {stack} from '../landmarks.js'
const {sin,cos,PI}=Math
const iron='#4a5150',rust='#6f5a4a',brick='#96634a'

// Telescopic gasholder: a guide frame of columns around a bell that stands partly raised.
function gasholder({b,drum},{r=16,h=14,fill=.6}){
  const n=Math.max(8,Math.round(r*.8)),at=(i,y,q=r+.9)=>[q*cos(i*2*PI/n),y,q*sin(i*2*PI/n)]
  drum(brick,0,-.5,0,r+.6,1.7,24)
  drum(rust,0,1.2,0,r,h*fill,24)
  // Shallow domed crown.
  drum(rust,0,1.2+h*fill,0,r,r*.12,24,.3)
  for(let i=0;i<n;i++){
    b.rod(iron,.24,at(i,0),at(i,h+1.5))
    for(const y of [h*.5,h+1.3])b.rod(iron,.15,at(i,y),at(i+1,y))
  }
}
export const models={stack:(k,{h,r})=>stack(k,h,r),gasholder}
