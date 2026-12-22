import * as T from 'three'

// A repeating relief map of broken bedding planes. Bake the slopes and
// crevice shadows once so the sun can move without retracing the cracks.
export function limestoneMap(){
  const size=512,heights=new Float32Array(size*size),rgba=new Uint8ClampedArray(size*size*4)
  const random=new Float32Array(256*256)
  let seed=395
  for(let i=0;i<random.length;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    random[i]=seed/4294967296
  }
  function noise(x,y,w,h){
    x*=w
    y*=h
    const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
    const a=i&(w-1),b=(i+1)&(w-1),c=(j&(h-1))*256,d=((j+1)&(h-1))*256
    return (1-v)*((1-u)*random[c+a]+u*random[c+b])+v*((1-u)*random[d+a]+u*random[d+b])-.5
  }
  const at=(x,y)=>heights[(x&511)+size*(y&511)]
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i/size,y=j/size,k=j*size+i
    const grit=noise(x,y,256,256),chips=noise(x,y,64,128)
    const u=x+.052*noise(x,y,8,4)+.009*noise(x,y,32,32)+.003*grit
    const v=y+.046*noise(x,y,4,4)+.007*noise(x,y,16,32)+.003*chips
    // Distance to the nearest two jittered centres gives irregular
    // polygonal joints. Wrap the centres so fractures cross tile edges.
    const px=16*u,py=8*v
    let first=10,second=10,block=0
    for(let y0=Math.floor(py)-1;y0<=Math.floor(py)+1;y0++){
      for(let x0=Math.floor(px)-1;x0<=Math.floor(px)+1;x0++){
        const id=(x0&15)+16*(y0&7)
        const dx=px-x0-.12-.76*random[id],dy=py-y0-.12-.76*random[id+128]
        const d=dx*dx+dy*dy
        if(d<first){
          second=first
          first=d
          block=random[id+256]-.5
        }else second=Math.min(second,d)
      }
    }
    // Offset bedding planes across joints and shade each recessed seam.
    const fault=noise(u,v,16,4)
    const bed=v*16+.84*noise(u,v,4,8)+.35*block
    const f=bed-Math.floor(bed)
    const fissure=Math.max(0,1-5*(second-first))*(.83+noise(u,v,8,8))
    const seam=Math.max(0,1-9*Math.min(f,1-f))*(.69+noise(u,v,8,16))
    const flake=noise(u,v,32,64)
    const ridge=Math.abs(fault+.32*noise(u,v,32,16))
    heights[k]=8*block+3*f-6*seam-5*fissure+20*ridge+5*flake+2*chips+.75*grit
    rgba[4*k+2]=174+58*block+78*flake+61*chips+46*grit+72*ridge-141*seam-112*fissure
    rgba[4*k+3]=125+121*fault+63*block+71*chips+48*flake
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=4*(j*size+i)
    rgba[k]=128+48*(at(i-1,j)-at(i+1,j))
    rgba[k+1]=128+48*(at(i,j-1)-at(i,j+1))
  }
  const map=new T.DataTexture(new Uint8Array(rgba.buffer),size,size)
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}
