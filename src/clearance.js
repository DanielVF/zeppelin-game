// Store the distance to the nearest cloudy cell in a map's alpha channel, so
// rays can jump over clear air. Alpha counts down from 255 inside a cloud,
// one step per cell. The chamfer runs up to 8% long; the shader allows for it.
export function markClearance(data,size){
 const d=new Float32Array(size*size)
 for(let p=0;p<d.length;p++)d[p]=data[4*p+2]?0:255
 const relax=(p,q,step)=>{if(d[q]+step<d[p])d[p]=d[q]+step}
 for(let j=0,p=0;j<size;j++)for(let i=0;i<size;i++,p++){
  if(i)relax(p,p-1,1)
  if(j){
   relax(p,p-size,1)
   if(i)relax(p,p-size-1,Math.SQRT2)
   if(i<size-1)relax(p,p-size+1,Math.SQRT2)
  }
 }
 for(let j=size-1,p=d.length-1;j>=0;j--)for(let i=size-1;i>=0;i--,p--){
  if(i<size-1)relax(p,p+1,1)
  if(j<size-1){
   relax(p,p+size,1)
   if(i)relax(p,p+size-1,Math.SQRT2)
   if(i<size-1)relax(p,p+size+1,Math.SQRT2)
  }
 }
 for(let p=0;p<d.length;p++)data[4*p+3]=255-Math.floor(d[p])
 return data
}
