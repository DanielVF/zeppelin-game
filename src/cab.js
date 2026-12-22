export const frontGondola={forward:34,down:14,length:18}
export const cabBase={down:1.38,height:1.7}
export const cabBottomDown=frontGondola.down+cabBase.down+cabBase.height/2

// Project the centre of the front cab's underside onto world up.
export function cabAltitude({alt,pitch=0,roll=0}){
 const rad=Math.PI/180
 return alt+frontGondola.forward*Math.sin(pitch*rad)-cabBottomDown*Math.cos(pitch*rad)*Math.cos(roll*rad)
}
