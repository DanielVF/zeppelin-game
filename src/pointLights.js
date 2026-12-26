// Stars and lamps are drawn as points measured in pixels, but the lake's mirror
// has fewer pixels than the screen. This is how many it has for each one there.
export const pointScale={value:1}
// Shrink a point to match. Below the smallest size that draws cleanly, dim it
// instead, so a reflection never sends back more light than its source.
export const pointGLSL=`
 uniform float pointScale;
 float pointSize(float size,float least,out float dimming){
   float wanted=size*pointScale,drawn=max(wanted,min(size,least));
   dimming=wanted*wanted/(drawn*drawn);
   return drawn;
 }`
