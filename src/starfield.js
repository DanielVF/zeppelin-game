import * as T from 'three'
import stars from './stars.js'
import {horizontal} from './astronomy.js'
import {pointScale,pointGLSL} from './pointLights.js'

// One vertex per catalogue entry. Keep the points behind clouds and
// mountains, but in front of the sky sphere in both the sky and lake pass.
export function starfield(scene,light){
 const geometry=new T.BufferGeometry()
 const coords=new T.Float32BufferAttribute(new Float32Array(stars.length*3),3)
 geometry.setAttribute('position',coords)
 geometry.setAttribute('photometry',new T.Float32BufferAttribute(stars.flatMap(s=>s.slice(2,4)),2))
 const material=new T.ShaderMaterial({
   uniforms:{...light,pointScale},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
   vertexShader:`
     #include <common>
     #include <logdepthbuf_pars_vertex>
     ${pointGLSL}
     attribute vec2 photometry;
     uniform vec3 moonDir;
     uniform float moonlight,daylight,twilight;
     varying vec3 radiance;
     void main(){
       vec3 d=normalize(position);
       float brilliance=pow(10.,-.16*(photometry.x+1.44));
       float extinction=smoothstep(.01,.27,d.y);
       float visibility=clamp(1.-daylight-.8*twilight,0.,1.);
       float glare=1.-moonlight*(.23+.75*pow(max(0.,dot(d,moonDir)),28.));
       vec3 color=mix(vec3(.67,.84,1.),vec3(1.,.64,.37),smoothstep(-.18,1.52,photometry.y));
       // Compress real flux (10^-.4 per magnitude) with a gamma of 1/2. Third
       // magnitude lands near display white, and fainter stars stay behind the
       // ones that draw each constellation. The shoulder keeps the tint of the
       // brightest and limits their film bloom.
       float flux=pow(10.,-.2*(photometry.x-3.));
       radiance=color*1.16*flux/(1.+.2*flux)*extinction*visibility*glare*smoothstep(.006,.01,distance(d,moonDir));
       float dimming;
       gl_PointSize=pointSize(4.2+7.*brilliance,3.5,dimming);
       radiance*=dimming;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       #include <logdepthbuf_vertex>
     }`,
   fragmentShader:`
     #include <logdepthbuf_pars_fragment>
     varying vec3 radiance;
     void main(){
       #include <logdepthbuf_fragment>
       vec2 p=gl_PointCoord-.5;
       float r=dot(p,p);
       // Fade out inside the sprite so bright stars never show its square edge.
       gl_FragColor=vec4(radiance,(exp(-32.*r)+.16*exp(-12.*r))*(1.-smoothstep(.1,.25,r)));
     }`
 })
 const points=new T.Points(geometry,material)
 points.frustumCulled=false
 scene.add(points)
 let last
 return (camera,site)=>{
   points.visible=light.daylight.value<.8
   if(!points.visible)return
   points.position.copy(camera.position)
   if(last===site.day)return
   last=site.day
   stars.forEach(([ra,dec],i)=>{
     const [x,y,z]=horizontal(site,ra*Math.PI/12,dec*Math.PI/180)
     coords.setXYZ(i,x*32000,y*32000,z*32000)
   })
   coords.needsUpdate=true
 }
}
