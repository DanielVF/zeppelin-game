import {terrainHeight,waterLevel} from './terrain.js'
import {column,sunlight} from './weather.js'
import {clamp,smooth} from './math.js'

// The surroundings as polished metal sees them: a small panorama of sky,
// clouds, slopes and lake, worked out on the CPU. It lights the cabin and
// supplies its reflections. The view through the windows never reads it.
export const across=64,rows=32
const {PI,sin,cos,exp,abs,hypot}=Math
const reach=[120,300,600,1000,1600,2500,3800,5600,8000,11500]
const mix=(a,b,t)=>a+(b-a)*t
const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
const add=(a,b,k)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]

// The same sky as `scattering` in optics.js, without the sun's disc. Follow
// changes made there.
export function skyline({sunDir,hazeColor,daylight,twilight,moonlight,winter}){
 const day=daylight.value,dusk=twilight.value,cold=winter.value,sun=sunDir.value,haze=hazeColor.value.toArray()
 const low=(1-smooth((sun.y-.025)/.415))**2
 const direct=blend([1.06,1,.9],[1.75,.75,.19],low)
 const air=blend(blend(haze,blend([.39,.6,.86],[.67,.77,.86],cold*.56),day),[.105,.18,.3],dusk*.73)
 const zenith=blend(blend([.009,.112,.335],[.027,.097,.223],cold),[.009,.032,.118],dusk)
 const high=blend(add([.0009,.0016,.0048],[.005,.011,.031],moonlight.value),zenith,day)
 const up=smooth((sun.y+.045)/.08)
 const horizon=mu=>add(add(air,[.86,.37,.065],dusk*mu**6),[.32,.25,.16],day*mu**10)
 return {direct,horizon,sky(x,y,z){
   const mu=clamp(x*sun.x+y*sun.y+z*sun.z),h=Math.max(0,y)
   const belt=exp(-abs(h-.065)*17)*dusk
   const sky=add(blend(high,horizon(mu),exp(-h*7.3)),blend([.14,.051,.067],[.71,.29,.035],mu*mu),belt)
   // Spread the glare over a cell of the map, so it never flickers.
   return add(sky,direct,.43*(.023/(1.022-mu)+.003/(1.008-mu))*up)
 }}
}

export function createOutlook(){
 const data=new Float32Array(across*rows*3)
 const ground=new Float32Array(across*reach.length),wet=new Uint8Array(ground.length)
 const outlook={data,beam:0,version:0}
 let site,stamp
 // Look out in every direction from here. Rarely needed, as hills are far.
 function survey(east,north){
   const at=[Math.round(east/250),Math.round(north/250)].join()
   if(at===site)return
   site=at
   for(let i=0;i<across;i++)for(let j=0;j<reach.length;j++){
     const a=(i+.5)/across*2*PI-PI,e=east+sin(a)*reach[j],n=north+cos(a)*reach[j],k=i*reach.length+j
     ground[k]=terrainHeight(e,n)
     wet[k]=waterLevel(e,n)===null?0:1
   }
 }
 // Direct sun at the ship, past the ridges and through the clouds.
 function beam({east,north,alt},light,air){
   const {x,y,z}=light.sunDir.value,flat=hypot(x,z)
   if(y<=0)return 0
   let clear=1
   for(let d=150;d<14000&&d*y/flat<2600;d=d*1.3+80){
     const over=alt+d*y/flat-terrainHeight(east+x/flat*d,north-z/flat*d)
     clear=Math.min(clear,smooth(.5+over/(d*.02)))
     if(!clear)return 0
   }
   return clear*sunlight(air.layers??[],air,east,north,alt)
 }
 outlook.update=(state,light,air)=>{
   const {east,north,alt}=state,sun=light.sunDir.value
   const cloudy=air.layers?.length
   const next=[Math.round(east/250),Math.round(north/250),Math.round(alt/25),...sun.toArray().map(v=>Math.round(v*90)),
     Math.round(light.daylight.value*60),Math.round(light.moonlight.value*20),Math.round(light.hazeScale.value*10),
     cloudy?JSON.stringify(state.weather)+Math.floor(state.time/20):''].join()
   if(next===stamp)return false
   stamp=next
   survey(east,north)
   outlook.beam=beam(state,light,air)
   const {sky,horizon}=skyline(light),day=light.daylight.value,night=light.moonlight.value
   const hazy=light.hazeScale.value,snowline=light.snowline.value,cold=light.winter.value
   const lit=.65*day*Math.max(0,sun.y)*(cloudy?.35+.65*outlook.beam:1)+.59*day+.006+.09*night
   for(let i=0;i<across;i++){
     const a=(i+.5)/across*2*PI-PI,sa=sin(a),ca=cos(a)
     for(let j=0;j<rows;j++){
       const el=((j+.5)/rows-.5)*PI,ce=cos(el),y=sin(el),x=sa*ce,z=-ca*ce,slope=y/ce
       let hit=-1
       for(let k=0;k<reach.length;k++)if(ground[i*reach.length+k]>alt+slope*reach[k]){hit=k;break}
       const steep=y<0?Math.min(1,Math.max(0,alt-ground[i*reach.length])/reach[0]/-slope):0
       let c,far=13000
       if(hit<0&&y>=0)c=sky(x,y,z)
       else{
         hit=hit<0?reach.length-1:hit
         const k=i*reach.length+hit,h=ground[k]
         far=hit?reach[hit]:reach[0]*steep
         if(wet[k]){
           // The lake mirrors the sky more the flatter it is seen.
           const fresnel=.03+.97*(1-Math.min(1,abs(y)))**5
           c=add([.006*lit,.05*lit,.075*lit],sky(x,abs(y),z),fresnel)
         }else{
           const wild=blend([.055,.105,.04],[.2,.19,.17],smooth((h-900)/900))
           const snow=smooth((h-snowline+150)/300)*(.35+.65*cold)
           const facing=hit?clamp(.75+.6*(-(x*sun.x+z*sun.z))):1
           c=blend(wild,[.62,.7,.78],snow).map(v=>v*lit*facing)
         }
         const veil=1-exp(-far*.00009*(hazy+.15))
         c=blend(c,horizon(Math.max(0,x*sun.x+z*sun.z)),veil)
       }
       data.set(c,(j*across+i)*3)
     }
   }
   if(cloudy)overcast(state,air,day,night)
   outlook.version++
   return true
 }
 // Lay the clouds over the panorama, sampled on a coarser grid.
 function overcast({east,north,alt},air,day,night){
   const sunny=Math.max(0,air.elevation)
   for(const l of air.layers){
     const middle=(l.low+l.high)/2,inside=alt>l.low&&alt<l.high
     for(let i=0;i<across;i+=4)for(let j=0;j<rows;j+=2){
       const a=(i+2)/across*2*PI-PI,el=((j+1)/rows-.5)*PI,y=sin(el)
       if(!inside&&(middle-alt)*y<=0)continue
       const d=inside?0:Math.min(15000,(middle-alt)/y),c=column(l,east+sin(a)*cos(el)*d,north+cos(a)*cos(el)*d)
       if(!c)continue
       const thick=inside?Math.min(400,c.top-c.base):(c.top-c.base)/Math.max(.12,abs(y))
       const cover=1-exp(-3*c.density*Math.max(0,thick)/l.visibility)
       // White above, grey below, and lit within when the bank is thin.
       const bright=y<0?.62+.3*sunny:.33+.25*(1-cover)+.1*sunny
       const tone=[1,1.04,1.1].map(v=>v*(bright*day+.004+.05*night))
       for(let u=0;u<4;u++)for(let v=0;v<2;v++){
         const at=((j+v)*across+i+u)*3
         for(let k=0;k<3;k++)data[at+k]=mix(data[at+k],tone[k],cover)
       }
     }
   }
 }
 return outlook
}
// The cabin and the skin of the ship see the same surroundings, so whichever
// asks first in a frame does the work.
export const surroundings=createOutlook()
