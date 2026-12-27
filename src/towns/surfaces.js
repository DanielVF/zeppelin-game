import * as T from 'three'
import {Assembly} from '../assembly.js'
import {rng,smooth} from '../math.js'

const {abs,floor,round,sin,cos,min,max,hypot}=Math
const plaster=1,tiles=2,stone=3,shutters=4,door=5

// Record just the spans that need a finish. Leave boats, trees and street
// furniture in the same batch with their existing paint.
export class TownAssembly extends Assembly {
  finishes=[]
  clear(){
    super.clear()
    this.finishes.length=0
  }
  wall(color,x,y,z,w,h,d,base){
    const start=this.p.length
    this.box(color,x,y,z,w,h,d)
    this.finishes.push({start,end:this.p.length,kind:base==null?stone:plaster,base:base??y-h/2,top:y+h/2})
  }
  roof(start){
    this.finishes.push({start,end:this.p.length,kind:tiles})
  }
  opening(start,arched=false){
    this.finishes.push({start,end:this.p.length,kind:arched?door:shutters})
  }
  mesh(){
    const mesh=super.mesh(),g=mesh.geometry
    // Normals are only used for CPU queries and assembly lighting. Packing
    // them saves nine bytes per vertex, more than the new coordinates cost.
    const {normal}=g.attributes
    const packed=new Int8Array(normal.array.length)
    for(let i=0;i<packed.length;i++)packed[i]=round(normal.array[i]*127)
    g.setAttribute('normal',new T.BufferAttribute(packed,3,true))
    if(!this.finishes.length)return mesh

    // Two UV coordinates in 1/256 repeats, the layer, and the distance
    // below the cornice in sixteenths of a metre.
    const finish=new T.BufferAttribute(new Int16Array(normal.count*4),4)
    const p=this.p
    for(const {start,end,kind,base,top} of this.finishes){
      if(kind===shutters||kind===door){
        // An arch is one rectangle and a fan. Map both to one door.
        const axis=p[start]===p[start+3]?2:0
        const a=p[start+axis],span=p[start+axis+3]-a
        const y=min(p[start+1],p[start+7]),height=abs(p[start+7]-p[start+1])+(kind===door?abs(span)/2:0)
        for(let i=start;i<end;i+=3)finish.setXYZW(i/3,round(256*(p[i+axis]-a)/span),round(256*(p[i+1]-y)/height),kind,0)
        continue
      }
      for(let i=start;i<end;i+=9){
        const nx=normal.getX(i/3),ny=normal.getY(i/3),nz=normal.getZ(i/3)
        if(kind!==tiles&&abs(ny)>.1)continue
        // Keep the courses parallel to each eave and measure tile length
        // up the actual slope. Drop whole repeats for large map coordinates.
        const axis=abs(nx)>abs(nz)?2:0
        const width=kind===tiles?6:kind===stone?10:14
        const u0=floor(p[i+axis]/width),v0=kind===tiles?p[start+1]:base
        const pitch=kind===tiles?1/(6*max(.01,hypot(nx,nz))):1/width
        for(let j=i;j<i+9;j+=3){
          const u=p[j+axis]/width-u0
          const v=(p[j+1]-v0)*pitch
          finish.setXYZW(j/3,round(256*u),round(256*v),kind,kind===plaster?round((top-p[j+1])*16):0)
        }
      }
    }
    g.setAttribute('finish',finish)
    return mesh
  }
}

// One shared, repeating single-channel array. Each layer has its own mip
// chain, so the edge of a window can never bleed into the roof next to it.
export function surfaceMap(){
  const size=128,area=size*size,data=new Uint8Array(area*6)
  const random=rng(9117)
  const grain=Float32Array.from({length:area},()=>random()-.5)
  const at=(x,y)=>grain[(x&127)+128*(y&127)]
  const mix=(a,b,t)=>a+(b-a)*t
  function noise(x,y,n,m=n){
    const a=floor(x),b=floor(y),u=smooth(x-a),v=smooth(y-b)
    const p=(a+1)%n,q=(b+1)%m
    return mix(mix(at(a,b),at(p,b),u),mix(at(a,q),at(p,q),u),v)
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const k=i+j*size,x=(i+.5)/size,y=(j+.5)/size
    const speck=grain[k],coarse=noise(x*4,y*4,4),fine=noise(x*32,y*32,32)
    const store=(layer,value)=>{data[layer*area+k]=round(255*min(1,max(0,value)))}
    store(0,.5)
    // Uneven limewash with vertical runs and fine grit.
    const streak=noise(x*32,y*4,32,4)
    store(plaster,.5+.13*coarse+.1*noise(x*12,y*12,12)+.08*fine+.09*streak+.07*speck)

    // Curved pan tiles with lit rolls, lapped edges and firing variation.
    const row=floor(j/8),tile=floor(i/8),u=x*16-tile,v=y*16-row
    const phase=(u+.12*at(tile,row)) * 2*Math.PI
    const roll=.115*cos(phase)+.076*sin(phase)
    const lap=v<.14?.11:v>.84?-.21:0
    store(tiles,.51+roll+lap+.26*at(tile,row)+.12*coarse+.08*speck)

    // Staggered cut stone. Slightly ragged joints catch the top light.
    const course=floor(j/8),joint=x*9+at(course,44)+.025*fine
    const ledge=v+.05*fine,edge=abs(joint-round(joint))
    store(stone,.5+.19*at((floor(joint)+9)%9,course)+.1*fine+.08*speck+
      (edge<.025||ledge<.11?-.2:ledge>.85?.11:0))

    // Louvered shutters around four panes of glass and a deep stone reveal.
    const d=abs(x-.5),h=abs(y-.5)
    const slat=j%6<2?.09:j%6===2?.28:.18
    const frame=d>.47||h>.48||abs(d-.29)<.015
    const glass=d<.235&&d>.014&&h>.012&&h<.414
    const pane=glass?.027+.16*y+.025*coarse:.62
    store(shutters,frame?.055:d>.29?slat:d>.26?.049:pane)
    const plank=i%12===0?.04:.15+.065*at(floor(i/12),38)
    const rim=hypot(d,max(0,y-.655)*1.45)
    // Fanlight over timber doors, with radial glazing bars.
    const spoke=abs(sin(6*Math.atan2(y-.655,(x-.5)*.69)))*rim
    const fan=spoke<.045?.34:.082
    const rail=abs(y-.64)<.02||abs(y-.1)<.02
    store(door,rim>.45?.046:rail?.29:y>.66?fan:d<.014?.046:plank)
  }
  const map=new T.DataArrayTexture(data,size,size,6)
  map.format=T.RedFormat
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}
