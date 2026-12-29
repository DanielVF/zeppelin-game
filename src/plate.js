import {clamp} from './math.js'
import {bowFront,frontAt} from './cabinPlan.js'
// Dimensions in bridge coordinates. The tripod feet sweep a 90 cm circle.
export const parked={bridgeX:-1.7,bridgeZ:3.4,yaw:-90,pitch:-7}
// Where it used to stand. Links saved with it there move to the new place.
const formerly={bridgeX:-.95,bridgeZ:3.12,yaw:0,pitch:-7}
// The front element overhangs the tripod. At the travel stop there is
// 4 cm between the glass and the window, with the feet still inside.
export const lensReach=.42
export const travel={side:1.80,front:x=>Math.max(bowFront+.46,frontAt(x,.46)),aft:4.01}
export function lensPosition({bridgeX,bridgeZ,yaw,pitch}){
 const pan=yaw*Math.PI/180,tilt=pitch*Math.PI/180
 const reach=lensReach*Math.cos(tilt)
 return {x:bridgeX+reach*Math.sin(pan),y:lensReach*Math.sin(tilt),z:bridgeZ-reach*Math.cos(pan)}
}
// Nominal focal lengths in mm on a 13 × 18 cm plate. Retain the original
// 36 degree vertical field for the standard lens.
export const lenses=[120,200,300]
export const lensFov=({lens})=>360/Math.PI*Math.atan(Math.tan(Math.PI/10)*200/lens)
// Metres. The lens gives a 36 degree field on the 13 cm side of the plate.
const plateHeight=.4*Math.tan(Math.PI/10)
const nearestFocus=2
export const stops=[4.5,5.6,8,11,16,22,32,45]
export const times=[1,2,5,10,25,50,100,200]
export const initialRig={...parked,lens:200,iris:2,shutter:5,focus:16,tilt:0,shift:0,rise:0}
export const limits={iris:[0,stops.length-1],shutter:[0,times.length-1],focus:[0,100],tilt:[-12,12],shift:[-35,35],rise:[-35,35]}
export {clamp}
export const focusDistance=r=>r.focus===0?Infinity:nearestFocus/(r.focus/100)**2
// Thin lens in metres. The blur disc on the plate has radius
// f² / 2N × |1/z − 1/s|. Return it as a fraction of the plate height,
// per dioptre of defocus, at the nominal extension used for framing.
export const blurScale=({lens,iris})=>(lens/1000)**2/(2*stops[iris]*plateHeight)
// Tilting the lens by θ turns the sharp plane about a line f / sin θ from
// the lens. In dioptres this is sin θ / f per unit of image slope.
export const tiltSlope=({lens,tilt})=>Math.sin(tilt*Math.PI/180)*1000/lens
export const exposure=r=>50/times[r.shutter]*(8/stops[r.iris])**2
export function restoreRig(saved){
 const r={...initialRig}
 if(!saved)return r
 if(Object.entries(formerly).every(([k,v])=>saved[k]===v))saved={...saved,...parked}
 if(lenses.includes(saved.lens))r.lens=saved.lens
 for(const [k,[a,b]] of Object.entries(limits))if(Number.isInteger(saved[k]))r[k]=clamp(saved[k],a,b)
 if(Number.isFinite(saved.yaw))r.yaw=saved.yaw%360
 if(Number.isFinite(saved.pitch))r.pitch=clamp(saved.pitch,-80,80)
 if(canRoll(saved.bridgeX,saved.bridgeZ)){
   r.bridgeX=saved.bridgeX;r.bridgeZ=saved.bridgeZ
 }
 return r
}
export function canRoll(x,z){
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<=travel.side&&z>=travel.front(x)-1e-9&&z<=travel.aft&&
   !(Math.abs(x-.59)<.83&&Math.abs(z+.31)<.68)&&
   !(x>1.01&&Math.abs(z-1.65)<1.34)&&!(x< -1.01&&Math.abs(z-1.65)<1.16)
}

// Integrate broad RGB basis spectra against the published chart 85 contour.
// Equal grid intervals mean factors of four in exposure. The tungsten test
// and missing weak responses make this an artistic approximation for daylight.
export function orthoWeights(csv){
 const rows=csv.trim().split(/\r?\n/).slice(1).map(line=>line.split(',').map(Number))
 const weights=[[610,24],[540,30],[455,25]].map(([centre,width])=>
   rows.reduce((sum,[nm,h])=>sum+(h?4**h:0)*Math.exp(-.5*((nm-centre)/width)**2),0))
 const total=weights.reduce((a,b)=>a+b)
 return weights.map(v=>v/total)
}
