export const frontGondola={forward:34,down:14,length:18}
export const cabBase={down:1.38,height:1.7}
export const cabBottomDown=frontGondola.down+cabBase.down+cabBase.height/2
// Radius of the envelope along its length, bow first: a full, rounded bow, a
// parallel middle and a long tapering tail, after the P class and L 30. Those
// were slimmer. This ship keeps her length and beam.
export const hullProfile=[[-75,.22],[-74.6,2.1],[-73.2,4.1],[-71,5.75],[-67,7.6],[-62,9.05],[-55,10.2],[-46,10.82],[-36,11],[-10,11],[10,11],[20,10.72],[30,10.05],[40,8.95],[50,7.4],[58,5.75],[65,4],[70,2.55],[73.5,1.35],[75,.5]]
// Two ellipsoids of full beam that fill nearly the same space, for shadows:
// the middle of each along the ship, and half its length.
export const hullShades=[[1,70],[-37,39]]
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
// Reach of the fins from the centre line. They stay within the beam of the
// hull, so the ship can set her cars down without striking her tail.
// shipShade.js casts the same outline.
export const finRoot=42,finTip=67,finReach=10.6,finRise=2.4,finSweep=16
export const finEdge=z=>finReach-finRise*(1-Math.min(1,Math.max(0,(z-finRoot)/finSweep)))**1.7
// Middle of each motor car along the ship.
export const motorCars=[-17.3,22.7]
// The captain's standing eye, from the middle of the ship. The cabin*.js
// files measure from here.
export const standingEye=[0,.78-frontGondola.down,1.35-frontGondola.forward-frontGondola.length/2]

// Project the centre of the front cab's underside onto world up.
export function cabAltitude({alt,pitch=0,roll=0}){
 const rad=Math.PI/180
 return alt+frontGondola.forward*Math.sin(pitch*rad)-cabBottomDown*Math.cos(pitch*rad)*Math.cos(roll*rad)
}
