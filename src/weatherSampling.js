// The same transition applies to the eye, sun, lake and reflected sky.
// Blend over a circular annulus fully inside the high-resolution grid.
export const weatherSampling=`
 vec3 weatherColumn(sampler2D localMap,sampler2D farMap,vec3 localArea,vec3 farArea,vec2 point){
   vec2 offset=(point-localArea.xy)/localArea.z;
   float fade=smoothstep(.32,.48,length(offset));
   if(fade<=0.)return texture2D(localMap,offset+.5).rgb;
   vec2 distant=(point-farArea.xy)/farArea.z;
   if(any(greaterThan(abs(distant),vec2(.495))))return vec3(0.);
   vec3 broad=texture2D(farMap,distant+.5).rgb;
   if(fade>=1.)return broad;
   return mix(texture2D(localMap,offset+.5).rgb,broad,fade);
 }`
