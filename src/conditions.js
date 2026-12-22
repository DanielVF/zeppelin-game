// Como, 45.945° N, 9.218° E. Use the host's UTC instant even on remote clients.
const local=new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Rome',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'})
const {sin,cos,acos,PI}=Math
const rad=PI/180,lat=45.945*rad
function smooth(a,b,x){
 const f=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return f*f*(3-2*f)
}
export const seasons=['Winter','Spring','Summer','Autumn']
export const seasonForDate=date=>Math.floor(Number(date.slice(5,7))/3)%4
export const periods=['Dawn','Morning','Afternoon','Dusk','Night','Late night']
export const validTime=t=>Number.isSafeInteger(t)&&t>=Date.UTC(1900,0,1)&&t<Date.UTC(2200,0,1)

function solar(day){
 const phase=2*PI*(day-81)/365.2425
 const dec=23.44*rad*sin(phase)
 const equation=9.87*sin(2*phase)-7.53*cos(phase)-1.5*sin(phase)
 const noon=12-9.218/15-equation/60
 const half=acos(-Math.tan(lat)*Math.tan(dec))/(15*rad)
 return {dec,noon,half}
}
function ordinal(midnight){
 return (midnight-Date.UTC(new Date(midnight).getUTCFullYear(),0,0))/86400000
}
export function preset(time,season,period,selectedDate){
 const {date,clock}=conditions(time)
 const day=season===''?(selectedDate||date):date.slice(0,4)+'-'+String(1+3*Number(season)).padStart(2,'0')+'-15'
 const midnight=Date.parse(day+'T00:00Z')
 const {noon,half}=solar(ordinal(midnight))
 if(period==='Dawn'||period==='Dusk')return midnight+Math.round((noon+(period==='Dawn'?-half:half))*3600000)
 const hour=({'Morning':'09:00','Afternoon':'15:00','Night':'22:00','Late night':'02:00'})[period]??(/^([01]\d|2[0-3]):[0-5]\d$/.test(period)?period:clock.slice(0,5))
 const wall=Date.parse(day+'T'+hour+'Z')
 // Resolve the UTC offset on the selected date, including summer time.
 const offset=Date.parse(local.format(wall).replace(' ','T')+'Z')-wall
 return wall-offset
}

let last
export function conditions(ms){
 const second=Math.floor(ms/1000)
 if(last?.second===second)return last
 const [date,clock]=local.format(second*1000).split(' ')
 const midnight=Date.parse(date+'T00:00Z')
 const utc=(second-midnight/1000)/3600
 const hour=Number(clock.slice(0,2))+Number(clock.slice(3,5))/60+Number(clock.slice(6))/3600
 const day=ordinal(midnight)+utc/24
 const {dec,noon,half}=solar(day)
 const angle=(utc-noon)*15*rad
 const east=-cos(dec)*sin(angle),south=sin(lat)*cos(dec)*cos(angle)-cos(lat)*sin(dec)
 const elevation=sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(angle)
 const daylight=smooth(-.16,.22,elevation)
 const twilight=smooth(-.2,0,elevation)*(1-smooth(0,.31,elevation))
 const darkness=1-smooth(-.12,.04,elevation)
 const lamps=1-smooth(22,25,hour<12?hour+24:hour)+smooth(5,7,hour)*(1-smooth(8,10,hour))
 const occupancy=.72*lamps
 const season=seasonForDate(date)
 const weight=peak=>smooth(.66,1,cos((day-peak)*2*PI/365.2425))
 const winter=smooth(.30,.94,cos((day-16)*2*PI/365.2425))
 const spring=weight(107),autumn=weight(294)
 const warmth=.5+.5*cos((day-190)*2*PI/365.2425)
 // Fair-weather envelopes in m/s. Morning drainage, afternoon lake
 // breeze, then short-lived local flows off the slopes (montivi).
 const tivano=(3.4+1.3*warmth)*smooth(4,6.5,hour)*(1-smooth(8,10.5,hour))
 const breva=(1.1+4.6*warmth)*smooth(10,14,hour)*(1-smooth(16,18+warmth*1.5,hour))
 const afterSunset=utc-noon-half
 const drainage=smooth(-.5,.75,afterSunset)*(1-smooth(1.5,4,afterSunset))
 const heat=smooth(0,.65,elevation)*(.32+.68*warmth)
 const afternoonSun=sin(lat)*sin(dec)+cos(lat)*cos(dec)*cos(angle-30*rad)
 const laggedHeat=smooth(0,.65,afternoonSun)*(.32+.68*warmth)
 return last={second,date,clock,hour,season,east,south,elevation,daylight,twilight,darkness,occupancy,
   winter,spring,autumn,snowline:650+1550*(1-winter)-380*spring,
   tivano,breva,drainage,heat,laggedHeat}
}
