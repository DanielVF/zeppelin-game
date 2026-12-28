export const frontGondola={forward:34,down:14,length:18}
export const cabBase={down:1.38,height:1.7}
export const cabBottomDown=frontGondola.down+cabBase.down+cabBase.height/2
// Radius of the envelope along its length, bow first.
export const hullProfile=[[-75,.22],[-74.6,2],[-73.2,3.8],[-71,5.4],[-67,7.1],[-62,8.4],[-55,9.6],[-46,10.4],[-35,10.85],[-20,11],[0,11],[14,10.8],[25,10.3],[35,9.55],[44,8.45],[52,7.2],[60,5.6],[67,3.8],[72,2.05],[75,.5]]
// Smooth the profile with a monotone cubic, so light runs along the girders
// without a kink at each station.
const slopes=hullProfile.map(([z,r],i)=>{
 const rise=k=>(hullProfile[k+1][1]-hullProfile[k][1])/(hullProfile[k+1][0]-hullProfile[k][0])
 if(!i)return rise(0)
 if(i===hullProfile.length-1)return rise(i-1)
 const a=rise(i-1),b=rise(i)
 return a*b<=0?0:2*a*b/(a+b)
})
export function hullRadius(z){
 const last=hullProfile.length-1
 if(z<=hullProfile[0][0])return hullProfile[0][1]
 if(z>=hullProfile[last][0])return hullProfile[last][1]
 const i=hullProfile.findIndex(p=>p[0]>z)-1,[a,r]=hullProfile[i],[b,q]=hullProfile[i+1]
 const h=b-a,t=(z-a)/h,u=1-t
 return r*(1+2*t)*u*u+q*(1+2*u)*t*t+h*t*u*(slopes[i]*u-slopes[i+1]*t)
}
// Reach of the fins from the centre line. shipShade.js casts the same outline.
export const finRoot=36,finTip=74,finReach=17.6
export const finEdge=z=>finReach-9.6*(1-Math.min(1,Math.max(0,(z-finRoot)/24)))**1.7
// The captain's standing eye, from the middle of the ship. The cabin*.js
// files measure from here.
export const standingEye=[0,.78-frontGondola.down,1.35-frontGondola.forward-frontGondola.length/2]

// Project the centre of the front cab's underside onto world up.
export function cabAltitude({alt,pitch=0,roll=0}){
 const rad=Math.PI/180
 return alt+frontGondola.forward*Math.sin(pitch*rad)-cabBottomDown*Math.cos(pitch*rad)*Math.cos(roll*rad)
}
