import {home,region,terrainHeight} from './terrain.js'
import {validTime} from './conditions.js'
import {validWeather} from './weather.js'

export const freeFlight={east:home[0],north:home[1],alt:200,heading:171,speed:76}

// Allow room for the entire hull, including on steep slopes.
export function minimumAltitude({east,north,heading}){
 const angle=heading*Math.PI/180
 let minimum=20
 for(let d=-80;d<=80;d+=5){
   minimum=Math.max(minimum,terrainHeight(east+d*Math.sin(angle),north+d*Math.cos(angle))+20)
 }
 return Math.ceil(minimum)
}
export function validStart(p){
 return !!p&&Object.keys(p).length===5&&Object.keys(freeFlight).every(k=>Number.isFinite(p[k]))&&
   p.east>=region.west&&p.east<=region.east&&p.north>=region.south&&p.north<=region.north&&
   p.heading>=0&&p.heading<360&&p.speed>=0&&p.speed<=120&&p.alt<=3000&&p.alt>=minimumAltitude(p)
}
export function validPreset(p){
 return !!p&&Object.keys(p).length===3&&validStart(p.start)&&
   (p.clock===null||validTime(p.clock))&&(p.weather===null||validWeather(p.weather))
}
