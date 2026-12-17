// Equatorial coordinates to the scene's east, up, south frame. Longitude
// increases eastward. Day zero is J2000.0, noon UTC on 1 January 2000.
const rad=Math.PI/180
const {sin,cos,atan2,hypot}=Math
export function observer(ms,east=0,north=0){
 const day=ms/86400000-10957.5
 const latitude=(45.945+north/111150)*rad
 const longitude=9.218+east/77540
 const sidereal=((280.46061837+360.98564736629*day+longitude)%360)*rad
 return {day,sidereal,sinLat:sin(latitude),cosLat:cos(latitude)}
}
export function horizontal(site,ra,dec){
 const h=site.sidereal-ra
 const meridian=cos(dec)*cos(h)
 return [-cos(dec)*sin(h),site.cosLat*meridian+site.sinLat*sin(dec),
   site.sinLat*meridian-site.cosLat*sin(dec)]
}

// Truncated lunar longitude and latitude series. Include evection,
// variation, the annual equation and topocentric horizontal parallax.
export function moonAt(site){
 const t=site.day
 const l=(218.31645+13.17639648*t)*rad
 const d=(297.85019+12.19074912*t)*rad
 const m=(134.9634+13.06499295*t)*rad
 const s=(357.52911+.98560028*t)*rad
 const f=(93.2721+13.22935024*t)*rad
 const lon=l+rad*(6.289*sin(m)+1.274*sin(2*d-m)+.658*sin(2*d)+.214*sin(2*m)
   -.186*sin(s)-.114*sin(2*f)+.059*sin(2*d-2*m)+.057*sin(2*d-s-m)+.053*sin(2*d+m))
 const lat=rad*(5.128*sin(f)+.28*sin(m+f)+.277*sin(m-f)+.173*sin(2*d-f))
 const tilt=(23.4393-.00000036*t)*rad
 const x=cos(lat)*cos(lon),y=cos(lat)*sin(lon)*cos(tilt)-sin(lat)*sin(tilt)
 const z=cos(lat)*sin(lon)*sin(tilt)+sin(lat)*cos(tilt)
 const direction=horizontal(site,atan2(y,x),atan2(z,hypot(x,y)))
 const distance=385001-20905*cos(m)-3699*cos(2*d-m)-2956*cos(2*d)
 direction[1]-=6371/distance
 const length=hypot(...direction)
 const sunLon=l-d+rad*(1.915*sin(s)+.02*sin(2*s))
 const fraction=(1-cos(lat)*cos(lon-sunLon))/2
 const waxing=sin(lon-sunLon)>0
 const phase=fraction<.015?'New moon':fraction>.985?'Full moon':
   Math.abs(fraction-.5)<.035?(waxing?'First quarter':'Last quarter'):
   (waxing?'Waxing ':'Waning ')+(fraction<.5?'crescent':'gibbous')
 return {direction:direction.map(v=>v/length),fraction,phase,radius:1737/(distance*length)}
}
