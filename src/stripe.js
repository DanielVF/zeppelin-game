export const stripeColors=['Black','White','Red','Orange','Green','Blue']

function classify(r,g,b){
 const high=Math.max(r,g,b),range=high-Math.min(r,g,b)
 if(high<60)return 1
 if(high>185&&range<high*.2)return 2
 if(high<75||range<high*.38)return 0
 // Hue in sixths of a turn, with red straddling zero.
 const hue=high===r?(g-b)/range:high===g?2+(b-r)/range:4+(r-g)/range
 if(hue<-.48||hue>4.55)return 0
 if(hue<.24)return 3
 if(hue<.84)return 4
 if(hue>1.25&&hue<2.8)return 5
 if(hue>=2.8)return 6
 return 0
}

// Flood each colour component once. Its covariance gives the long axis
// and the equivalent length and width of a uniformly filled rectangle.
export function stripeDetector(width,height){
 const size=width*height,mask=new Uint8Array(size),queue=new Int32Array(size)
 return function detect(data,previous={}){
   for(let i=0,j=0;i<size;i++,j+=4)mask[i]=classify(data[j],data[j+1],data[j+2])
   const best={}
   for(let start=0;start<size;start++){
     const id=mask[start]
     if(!id)continue
     let count=0,sx=0,sy=0,xx=0,xy=0,yy=0
     function visit(i){
       if(mask[i]!==id)return
       mask[i]=0
       queue[count++]=i
     }
     visit(start)
     for(let j=0;j<count;j++){
       const i=queue[j],x=i%width,y=(i/width)|0
       sx+=x;sy+=y;xx+=x*x;xy+=x*y;yy+=y*y
       if(x)visit(i-1)
       if(x<width-1)visit(i+1)
       if(y)visit(i-width)
       if(y<height-1)visit(i+width)
     }
     if(count<40)continue
     const x=sx/count,y=sy/count
     xx=xx/count-x*x;xy=xy/count-x*y;yy=yy/count-y*y
     const spread=Math.hypot(yy-xx,2*xy)
     const length=Math.sqrt(6*(xx+yy+spread)+1),thickness=Math.sqrt(6*(xx+yy-spread)+1)
     if(length<Math.min(width,height)*.18||length<thickness*3||count<length*thickness*.55)continue
     const color=stripeColors[id-1],prior=previous[color]
     let score=count
     if(prior&&Math.hypot(x-prior.x,y-prior.y)<length*.5)score*=1.35
     if(!best[color]||score>best[color].score)best[color]={x,y,length,color,score,area:count,angle:Math.atan2(-2*xy,yy-xx)*90/Math.PI}
   }
   // Preserve the original automatic axis for saved mappings.
   for(const hit of Object.values(best)){
     const score=hit.area*(hit.color===previous[0]?.color?1.35:1)
     if(!best[0]||score>best[0].score)best[0]={...hit,score}
   }
   return best
 }
}

// Require a short history before taking control. Median rejects isolated
// bad frames, then a time-based low pass smooths changes at different FPS.
export function stripeTracker(){
 let history=[],angle=0,lastSeen=-Infinity,target=null
 return {
   get target(){return target},
   sample(hit,now){
     if(now-lastSeen>200){
       history=[]
       target=null
     }
     if(hit){
       const dt=now-lastSeen
       lastSeen=now
       target=hit
       // A stripe has no arrow. Keep the previous sign near horizontal.
       let a=hit.angle
       const prior=history.at(-1)
       if(Math.abs(a)>82&&Math.abs(prior)>65)a=Math.sign(prior)*Math.abs(a)
       history.push(a)
       if(history.length>3)history.shift()
       if(history.length===3){
         const median=[...history].sort((a,b)=>a-b)[1]
         angle+=(median-angle)*(1-Math.exp(-dt/75))
       }else angle=0
     }
     if(!target||history.length<3)return null
     const value=Math.abs(angle)<=3?0:Math.sign(angle)*Math.min(1,(Math.abs(angle)-3)/42)
     return {color:target.color,angle,value}
   }
 }
}
