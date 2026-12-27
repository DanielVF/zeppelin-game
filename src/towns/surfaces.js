import * as T from 'three'
import {Assembly} from '../assembly.js'
import {rng,smooth} from '../math.js'

const {abs,floor,round,sin,cos,min,max,hypot}=Math
const plaster=1,tiles=2,stone=3,shutters=4,door=5,closed=6,ironwork=7

// Keep the material coordinates in the existing town batches. The fourth
// component carries distance from the cornice, or a detail of an opening.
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
  // Cut stone on walls of any shape, such as round towers.
  masonry(start){
    this.finishes.push({start,end:this.p.length,kind:stone,base:0})
  }
  roof(start){
    this.finishes.push({start,end:this.p.length,kind:tiles})
  }
  opening(start,arched=false,shut=false){
    // Keep the occupancy of a room identical in the glass and its distant
    // glow. A model-local seed also survives recentering in the index.
    const h=sin(this.p[start]*13+this.p[start+1]*17+this.p[start+2]*31)*43758
    const room=arched||shut?0:1+floor((h-floor(h))*4095)
    this.finishes.push({start,end:this.p.length,kind:arched?door:shut?closed:shutters,room})
    return room/4096
  }
  flowers(start){
    this.finishes.push({start,end:this.p.length,kind:0})
  }
  globes(start){
    this.finishes.push({start,end:this.p.length,kind:0,globe:true})
  }
  railing(start){
    this.finishes.push({start,end:this.p.length,kind:ironwork})
  }
  // The catalogue takes one building at a time before the batch is finished.
  // Compute coordinates before it crops foundations or recentres the model.
  finishAttribute(offset=0,cut=-Infinity){
    const p=this.p
    const finish=new T.BufferAttribute(new Int16Array((p.length-offset)/3*4),4)
    const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
    for(let k=this.finishes.length-1;k>=0;k--){
      const {start,end,kind,base,top,room=0,globe}=this.finishes[k]
      if(start<offset)break
      if(kind===0){
        for(let i=start;i<end;i+=3)finish.setW((i-offset)/3,globe?32:16)
        continue
      }
      if(kind>=shutters){
        // A round-headed door is one rectangle and a fan. Fit both to the
        // same image. Repeat the wrought iron across the entire balcony.
        const axis=p[start]===p[start+3]?2:0
        const left=p[start+axis],span=p[start+axis+3]-left
        const y=min(p[start+1],p[start+7]),height=abs(p[start+7]-p[start+1])+(kind===door?abs(span)/2:0)
        const repeat=kind===ironwork?max(1,round(abs(span)/1.25)):1
        for(let i=start;i<end;i+=3)finish.setXYZW((i-offset)/3,round(256*repeat*(p[i+axis]-left)/span),round(256*(p[i+1]-y)/height),kind,room)
        continue
      }
      for(let i=start;i<end;i+=9){
        a.fromArray(p,i)
        b.fromArray(p,i+3).sub(a)
        c.fromArray(p,i+6).sub(a)
        const {x:nx,y:ny,z:nz}=b.cross(c).normalize()
        const paving=kind===stone&&ny>.99
        if(!paving&&kind!==tiles&&abs(ny)>.1)continue
        // Keep courses parallel to each eave and measure tile length up
        // the actual slope. Drop whole repeats for large map coordinates.
        const axis=abs(nx)>abs(nz)?2:0
        const width=kind===tiles?4.8:kind===stone?8:14
        const u0=floor(p[i+axis]/width),v0=paving?floor(p[i+2]/width)*width:kind===tiles?p[start+1]:base
        const pitch=kind===tiles?1/(width*max(.01,hypot(nx,nz))):1/width
        for(let j=i;j<i+9;j+=3){
          const height=kind===plaster?max(cut,p[j+1]):p[j+1]
          const u=p[j+axis]/width-u0,v=((paving?p[j+2]:height)-v0)*pitch
          const below=kind===plaster?top-height:paving?1:0
          finish.setXYZW((j-offset)/3,round(256*u),round(256*v),kind,round(below*16))
        }
      }
    }
    return finish
  }
  mesh(){
    const mesh=super.mesh(),g=mesh.geometry
    const {normal}=g.attributes
    const packed=new Int8Array(normal.array.length)
    for(let i=0;i<packed.length;i++)packed[i]=round(normal.array[i]*127)
    g.setAttribute('normal',new T.BufferAttribute(packed,3,true))
    if(this.finishes.length)g.setAttribute('finish',this.finishAttribute())
    return mesh
  }
}

// Independently filtered layers, including the tiny joinery and ironwork.
// A repeat of pan tiles measures 4.8 m, a repeat of masonry measures 8 m.
export function surfaceMap(){
  const size=128,area=size*size,data=new Uint8Array(area*8)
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
    const streak=noise(x*32,y*4,32,4)
    store(plaster,.5+.11*coarse+.08*noise(x*12,y*12,12)+.07*fine+.09*streak+.085*speck)

    // Rounded coppi. A sun-struck lip overhangs the darker head below.
    const row=floor(j/8),tile=floor(i/8),u=x*16-tile,v=y*16-row
    const phase=(u+.1*at(tile,row))*2*Math.PI
    const roll=.064*cos(phase)+.022*sin(phase)
    const lap=v<.14?.15:v>.84?-.24:0
    store(tiles,.52+roll+lap*.72+.28*at(tile,row)+.21*coarse+.09*speck)

    // Split courses vary in length and height, with worn mortar edges.
    const course=y*16+.16*fine+.075*speck,band=(floor(course)+16)%16
    const blocks=9+round(6*at(band,70)),joint=x*blocks+at(band,44)+.085*fine+.04*speck
    const ledge=course-floor(course),edge=abs(joint-round(joint))
    store(stone,.49+.31*at((floor(joint)+blocks)%blocks,band)+.16*fine+.14*speck+
      (edge<.04||ledge<.12?-.19:ledge>.82?.11:0))

    // Dark values carry the shutter pigment. Highlights pick out the
    // pale stone casing, projecting sill and painted casements.
    const d=abs(x-.5),h=abs(y-.5)
    const slat=j%5===0?.09:j%5===1?.36:.21
    const louvre=h>.416||h<.024||d>.46||abs(d-.316)<.018?.15:slat
    const glass=.035+.11*y+.06*coarse+(x<.5?.026:0)
    const pane=d<.012||abs(h-.145)<.009?.76:glass
    const trim=h>.46?(y<.021?.24:.89):d>.474?.085:d<.31&&d>.255?.76:d>.226&&d<.255?.048:null
    store(shutters,trim??(d>.31?louvre:d>.204||h>.415?.75:pane))
    store(closed,h>.46||d>.41?.8:d>.37||d<.018?.055:d>.33||d<.05||h<.027||h>.405?.16:slat)

    // Timber double doors recessed inside a limestone arch.
    const rim=hypot(d,max(0,y-.655)*1.45)
    const spoke=abs(sin(6*Math.atan2(y-.655,(x-.5)*.69)))*rim
    const panel=min(.155-abs(d-.195),.116-abs(abs(y-.31)-.15))
    const wood=panel<0?.15:panel<.016?.32:panel<.034?.054:.13+.025*speck+.08*streak
    store(door,rim>.437?.78+.09*fine:rim>.37?.026:y>.65?(spoke<.032?.34:.062):d<.013?.04:wood)

    const spindle=abs(x*5-round(x*5))
    const scroll=abs(hypot((d-.25)*1.25,h)-.226)
    store(ironwork,h>.438||abs(h-.35)<.018||spindle<.083||scroll<.023?1:0)
  }
  const map=new T.DataArrayTexture(data,size,size,8)
  map.format=T.RedFormat
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.magFilter=T.LinearFilter
  map.minFilter=T.LinearMipmapLinearFilter
  map.generateMipmaps=map.needsUpdate=true
  return map
}
