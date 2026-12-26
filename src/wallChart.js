// Paint the navigator's chart on a canvas for the back wall of the bridge.
// It walks the chart's own SVG, so both always show the same map.
const paths=new WeakMap()
function outline(node){
 const d=node.getAttribute('d')
 let kept=paths.get(node)
 if(kept?.d!==d)paths.set(node,kept={d,path:new Path2D(d)})
 return kept.path
}
const number=(node,name,fallback=0)=>node.hasAttribute(name)?Number(node.getAttribute(name)):fallback

function place(ctx,node){
 for(const [,kind,list] of (node.getAttribute('transform')??'').matchAll(/(\w+)\(([^)]*)\)/g)){
   const [a,b=0]=list.trim().split(/[\s,]+/).map(Number)
   if(kind==='translate')ctx.translate(a,b)
   else if(kind==='rotate')ctx.rotate(a*Math.PI/180)
   else if(kind==='scale')ctx.scale(a,a)
 }
}
const inherited=['fill','stroke','stroke-width','stroke-dasharray','stroke-linecap','stroke-linejoin','font-size','font-weight','text-anchor','paint-order']
const plain={fill:'#000',stroke:'none','stroke-width':'1','stroke-dasharray':'none','stroke-linecap':'butt','stroke-linejoin':'miter','font-size':'10','font-weight':'600','text-anchor':'start','paint-order':'fill'}

function paintNode(ctx,node,outer,look){
 const kind=node.localName
 if(kind==='title'||kind==='defs'||node.hasAttribute('hidden')||node.style?.display==='none')return
 const style={...outer}
 for(const name of inherited)if(node.hasAttribute(name))style[name]=node.getAttribute(name)
 ctx.save()
 place(ctx,node)
 ctx.globalAlpha*=number(node,'opacity',1)
 if(kind==='g'||kind==='svg')for(const child of node.children)paintNode(ctx,child,style,look)
 else{
   const ink=value=>value==='none'||value==='transparent'?null:value==='currentColor'?look.color:
     value.startsWith('url(')?look.pattern(value.slice(5,-1)):value
   const fill=ink(style.fill),stroke=ink(style.stroke)
   ctx.fillStyle=fill;ctx.strokeStyle=stroke
   ctx.lineWidth=Number(style['stroke-width'])
   ctx.lineCap=style['stroke-linecap'];ctx.lineJoin=style['stroke-linejoin']
   ctx.setLineDash(style['stroke-dasharray']==='none'?[]:style['stroke-dasharray'].split(/[\s,]+/).map(Number))
   if(kind==='text'){
     // Set the type at a round size. Tiny sizes lose their spacing.
     const size=Number(style['font-size'])/100
     ctx.translate(number(node,'x'),number(node,'y'));ctx.scale(size,size)
     ctx.lineWidth/=size
     ctx.font=style['font-weight']+' 100px "Barlow Condensed", sans-serif'
     ctx.textAlign=style['text-anchor']==='middle'?'center':style['text-anchor']
     if(stroke)ctx.strokeText(node.textContent,0,0)
     if(fill)ctx.fillText(node.textContent,0,0)
   }else{
     let shape
     if(kind==='path')shape=outline(node)
     else{
       shape=new Path2D()
       if(kind==='circle')shape.arc(number(node,'cx'),number(node,'cy'),number(node,'r'),0,2*Math.PI)
       else shape.rect(number(node,'x'),number(node,'y'),number(node,'width'),number(node,'height'))
     }
     if(fill)ctx.fill(shape,node.getAttribute('fill-rule')??'nonzero')
     if(stroke)ctx.stroke(shape)
   }
 }
 ctx.restore()
}

// Hatching tiles from the chart, drawn large enough for the closest zoom.
function patterns(svg){
 const made=new Map(),detail=8
 return (ctx,id)=>{
   if(!made.has(id)){
     const source=svg.querySelector('#'+id),tile=document.createElement('canvas')
     tile.width=number(source,'width')*detail;tile.height=number(source,'height')*detail
     const c=tile.getContext('2d')
     c.scale(detail,detail)
     for(const child of source.children)paintNode(c,child,plain,{color:'#000'})
     const pattern=ctx.createPattern(tile,'repeat')
     pattern.setTransform(new DOMMatrix().scale(1/detail))
     made.set(id,pattern)
   }
   return made.get(id)
 }
}

// `view` is [x, y, zoom, width] on paper `size` units wide and high. Show all
// of it, with more of the map to fill the board.
export function chartPainter(svg,rose,{size:[w,h],scale}){
 const pattern=patterns(svg)
 return (ctx,world,[x,y,zoom,width])=>{
   const {canvas}=ctx,k=Math.min(canvas.width/width,canvas.height/h)
   const look={color:'#413521',pattern:id=>pattern(ctx,id)}
   ctx.setTransform(1,0,0,1,0,0)
   ctx.globalAlpha=1
   const paper=ctx.createRadialGradient(canvas.width/2,canvas.height/2,0,canvas.width/2,canvas.height/2,canvas.width*.62)
   paper.addColorStop(0,'#fff5d8');paper.addColorStop(.84,'#eadbb3');paper.addColorStop(1,'#d2b581')
   ctx.fillStyle=paper;ctx.fillRect(0,0,canvas.width,canvas.height)
   ctx.setTransform(k,0,0,k,canvas.width/2-w/2*k,canvas.height/2-h/2*k)
   ctx.translate(x,y);ctx.scale(zoom,zoom)
   paintNode(ctx,world,plain,look)
   // Compass rose, scale and credit, as on the chart table.
   const unit=canvas.height/1000
   ctx.setTransform(1.5*unit,0,0,1.5*unit,110*unit,canvas.height-175*unit)
   paintNode(ctx,rose,plain,look)
   ctx.setTransform(unit,0,0,unit,0,canvas.height)
   const perKm=1000*scale*zoom*k/unit
   const km=[.5,1,2,5,10,20].find(n=>n*perKm>=90)??20
   ctx.strokeStyle=ctx.fillStyle='#413521';ctx.lineWidth=3;ctx.setLineDash([])
   ctx.beginPath();ctx.moveTo(48,-62);ctx.lineTo(48,-42);ctx.lineTo(48+km*perKm,-42);ctx.lineTo(48+km*perKm,-62);ctx.stroke()
   ctx.font='bold 22px Georgia';ctx.textAlign='center';ctx.fillText(km+' km',48+km*perKm/2,-52)
   ctx.font='16px "Barlow Condensed", sans-serif';ctx.textAlign='left';ctx.fillText('© OpenStreetMap contributors',20,-14)
 }
}
