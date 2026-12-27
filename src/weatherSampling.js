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
 }
 // Horizontal metres of clear air around a point, from the alpha channel.
 // Linear filtering spreads a cloud by one cell beyond its texel centre.
 float mapClearance(sampler2D map,vec3 area,vec2 point){
   float cells=(1.-texture2D(map,(point-area.xy)/area.z+.5).a)*255.;
   return max(0.,cells*.92-1.5)*area.z/float(textureSize(map,0).x);
 }
 float weatherClearance(sampler2D localMap,sampler2D farMap,vec3 localArea,vec3 farArea,vec2 point){
   float edge=(length(point-localArea.xy)/localArea.z);
   float broad=mapClearance(farMap,farArea,point);
   if(edge>=.48)return broad;
   // Between the grids, either may hold a cloud. Inside, the fine grid
   // cannot see past its own blend with the wide one.
   float fine=mapClearance(localMap,localArea,point);
   return min(fine,edge>.32?broad:max(broad,(.32-edge)*localArea.z));
 }`
