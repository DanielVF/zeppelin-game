export const frontGondola={forward:34,down:14,length:18}
export const cabBase={down:1.38,height:1.7}
export const cabBottomDown=frontGondola.down+cabBase.down+cabBase.height/2
// Radius of the envelope along its length, bow first.
export const hullProfile=[[-75,.22],[-74.6,2],[-73.2,3.8],[-71,5.4],[-67,7.1],[-62,8.4],[-55,9.6],[-46,10.4],[-35,10.85],[-20,11],[0,11],[14,10.8],[25,10.3],[35,9.55],[44,8.45],[52,7.2],[60,5.6],[67,3.8],[72,2.05],[75,.5]]
// The captain's standing eye, from the middle of the ship. The cabin*.js
// files measure from here.
export const standingEye=[0,.78-frontGondola.down,1.35-frontGondola.forward-frontGondola.length/2]

// Project the centre of the front cab's underside onto world up.
export function cabAltitude({alt,pitch=0,roll=0}){
 const rad=Math.PI/180
 return alt+frontGondola.forward*Math.sin(pitch*rad)-cabBottomDown*Math.cos(pitch*rad)*Math.cos(roll*rad)
}
