import * as T from 'three'
import {cabin} from './cabinMaterials.js'
import {builder,roundedRect,sheet,vec} from './cabinParts.js'
import {gooseneck} from './cabinFittings.js'
import {printed} from './cabinShader.js'

const {aluminium,nickel,steel,brass,wood,black,red}=cabin
const width=1.36,height=.98,settle=250

// The navigator's chart, clipped to a board beside the chart room door.
// Local axes: X right, Y up and Z out of the bulkhead into the bridge.
export function chartBoard(parent,wallChart){
 const build=builder(),out=vec(0,0,1)
 const w=width+.09,h=height+.09
 build.add(aluminium,sheet(roundedRect(new T.Shape(),-w/2,-h/2,w,h,.03),[],.01).translate(0,0,-.012))
 for(const y of [-1,1]){
   build.rod(nickel,vec(-width/2-.02,y*(height/2+.004),.007),vec(width/2+.02,y*(height/2+.004),.007),.009)
   for(const x of [-.5,0,.5]){
     build.box(steel,x,y*(height/2-.004),.013,.034,.05,.004)
     build.rivet(vec(x,y*(height/2+.018),.015),out,nickel,.007)
   }
 }
 for(const x of [-1,1])for(let i=-4;i<=4;i++)build.rivet(vec(x*(w/2-.014),i*.115,-.002),out,aluminium)
 // Pencils, a rule and dividers in the tray.
 const tray=-h/2-.035
 build.box(aluminium,0,tray,.045,.9,.004,.1)
 build.box(aluminium,0,tray+.012,.094,.9,.026,.003)
 for(const [x,material] of [[-.3,wood],[-.27,red],[.02,black]]){
   build.rod(material,vec(x,tray+.008,.03),vec(x+.17,tray+.008,.05),.0042)
   build.rod(cabin.ivory,vec(x+.17,tray+.008,.05),vec(x+.183,tray+.008,.0515),.003)
 }
 build.box(brass,.3,tray+.006,.05,.24,.004,.032)
 for(const side of [-1,1])build.rod(nickel,vec(-.05,tray+.01,.068),vec(-.18,tray+.007,.068+side*.012),.0024)
 build.rod(brass,vec(-.052,tray+.01,.068),vec(-.03,tray+.01,.068),.005)
 gooseneck(build,[vec(.22,h/2,.0),vec(.21,h/2+.07,.05),vec(.1,h/2+.12,.17),vec(0,h/2+.09,.27)],vec(0,-1,-.55))
 build.finish(parent)
 if(!wallChart)return ()=>false

 const canvas=document.createElement('canvas')
 canvas.width=1536;canvas.height=Math.round(1536*height/width)
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const paper=new T.Mesh(new T.PlaneGeometry(width,height),printed('chart',map,[.5,.98,.15]))
 paper.position.z=.004
 parent.add(paper)
 let state,painted,at=-settle
 // Paint only when someone can see it, a few times a second at most.
 paper.onBeforeRender=()=>{
   const key=wallChart.key(state),now=performance.now()
   if(key===painted||now-at<settle)return
   painted=key
   wallChart.paint(ctx,state)
   map.needsUpdate=true
   at=performance.now()
 }
 // True while a change still has to reach the paper.
 return s=>{
   state=s
   return painted!==undefined&&painted!==wallChart.key(s)
 }
}
