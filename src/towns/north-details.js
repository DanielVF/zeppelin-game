// Santa Maria del Tiglio. The stepped ashlar courses continue around the
// three projecting apses. The centre of the west front carries the tower.
function tiglio({b,slab,plot,finish,arch,shadow,marble,slate}){
  const x=106,z=6,angle=.61
  const {min,max}=plot(-13.5,13.5,-15,14,x,z,angle)
  const grey='#918c84',pale='#ded4be',mortar='#a09787',roof='#635f56'
  const towerZ=-11
  function ring(cx,cz,y,h,r,top,c,n=8){
    const point=(i,height,radius)=>{
      const a=(i+.5)*2*Math.PI/n
      return [cx+radius*Math.sin(a),height,cz-radius*Math.cos(a)]
    }
    for(let i=0;i<n;i++){
      b.face(c,point(i,y,r),point(i+1,y,r),point(i+1,y+h,top),point(i,y+h,top))
    }
  }
  function course(y,h,c){
    slab(c,0,y,0,18,h,20)
    slab(c,0,y,towerZ,7,h,5.5)
    if(y<10)for(const [cx,cz] of [[-9,0],[9,0],[0,10]])ring(cx,cz,y,h,3.7,3.7,c,12)
  }
  const base=min-max-2
  course(base,-base,grey)
  for(let i=0;i<14;i++)course(i,1,i%2?grey:pale)
  for(const [cx,cz] of [[-9,0],[9,0],[0,10]]){
    ring(cx,cz,9.6,.4,3.7,4,mortar,12)
    ring(cx,cz,10,2.6,4,.01,roof,12)
    for(const s of [-1,1]){
      slab(mortar,cx+s*3.6,0,cz,.4,9.8,.6)
      slab(mortar,cx,0,cz+s*3.6,.6,9.8,.4)
    }
  }
  for(const s of [-1,1]){
    b.face(mortar,[-9,14,10*s],[9,14,10*s],[0,19,10*s])
    b.face(slate,[0,19,-10.5],[0,19,10.5],[9.6*s,14,10.5],[9.6*s,14,-10.5])
    for(const t of [-1,1]){
      slab(mortar,s*8.8,0,t*9.8,.8,14,.8)
      arch(s*9.04,7,t*6,1,3,true)
    }
    arch(s*6.2,7,-10.04,.6,2.4)
    arch(s*12.84,4,0,1.1,2.2,true)
  }
  arch(0,4,13.84,1.1,2.2)
  // Square portal and pale archivolt below the octagon.
  slab(mortar,0,14,towerZ,7,5,5.5)
  for(let y=15;y<=19;y+=2)slab(pale,0,y,towerZ,7.1,.45,5.6)
  arch(0,0,-13.81,5.2,6.5,false,marble)
  arch(0,0,-13.86,4.4,6,false,grey)
  arch(0,0,-13.91,3.8,5.7,false,pale)
  slab(shadow,0,0,-13.96,3.1,3.9,.08)
  arch(-1.75,7,-13.82,.6,2)
  arch(0,12,-13.82,.4,2)
  // Each bell opening sits on one flat facet. Cap the tower with a low
  // stone helmet and a fine finial as on the early postcard.
  const radius=3.55
  ring(0,towerZ,19,13,radius,radius,mortar)
  for(const y of [19,22.8,26.7,28,32]){
    ring(0,towerZ,y-.28,.28,radius,3.85,grey)
    ring(0,towerZ,y,.22,3.85,radius,pale)
  }
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,s=Math.sin(a),c=Math.cos(a)
    const point=(u,y)=>[3.31*s+c*u,y,towerZ-3.31*c+s*u]
    for(const [y,h,n] of [[20,1.9,2],[23.7,2.2,3],[28.5,3.1,i%2?1:2]]){
      const step=2.32/n,r=Math.min(.54,step*.39)
      for(let j=0;j<n;j++){
        const u=(j-(n-1)/2)*step
        const arc=[point(u+r,y)]
        for(let k=0;k<=6;k++)arc.push(point(u+r*Math.cos(k*Math.PI/6),y+h-r+r*Math.sin(k*Math.PI/6)))
        b.face(shadow,...arc,point(u-r,y))
      }
    }
  }
  ring(0,towerZ,32.2,.9,radius,3.2,grey)
  ring(0,towerZ,33.1,1.3,3.2,.2,roof)
  slab(marble,0,34.4,towerZ,.32,1,.32)
  slab(slate,0,35.4,towerZ,.15,1.9,.15)
  slab(slate,0,36.6,towerZ,1.25,.14,.15)
  finish('Santa Maria del Tiglio',x,max,z,angle)
}

export default {Gravedona:{landmarks:tiglio}}
