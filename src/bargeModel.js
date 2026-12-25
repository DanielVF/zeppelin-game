// The one canal barge, used on every waterway and in the port of Milan.
// Bow towards +x, water at y=0, middle of the hull at the origin. The kit needs
// face(color,...points), rod(color,radius,from,to) and box(color,x,y,z,w,h,d).
export const length=30,beam=4.6
export const loads=['sand','wood','stone','empty']

const tar='#3b2f27',side='#5d4632',inside='#7d6348',cap='#a3835a',deck='#94795a',floor='#867052'
const wood='#7a5b40',plank='#b08d60',dark='#2b2826',band='#8c3d2c'

// Distance from the middle, half width at the gunwale and at the bottom, height
// of the gunwale and of the bottom. Both ends rise and narrow, the bow more.
const frames=[[-15,1,.6,1.7,.2],[-13.5,1.62,1.2,1.38,-.2],[-11,2.15,1.8,1.1,-.45],[-8.4,2.3,2,1,-.45],
  [0,2.3,2,.95,-.45],[8.6,2.3,2,1,-.45],[11.2,2.1,1.7,1.18,-.45],[13.6,1.35,.95,1.6,-.15],[15,.6,.35,2.05,.35]]
const hold=[3,5]
// The boards of the hold lie above the water drawn around the hull.
const boards=.55

export function drawBarge(b,load='empty'){
  const lerp=(p,q,t)=>p+(q-p)*t
  for(let i=1;i<frames.length;i++){
    const p=frames[i-1],q=frames[i],open=i>hold[0]&&i<=hold[1]
    for(const s of [-1,1]){
      // A point on the side, from the bottom (0) to the gunwale (1).
      const at=([x,top,low,high,keel],t,out=0)=>[x,lerp(keel,high,t),s*(lerp(low,top,t)+out)]
      b.face(tar,at(p,0),at(q,0),at(q,.62),at(p,.62))
      b.face(side,at(p,.62),at(q,.62),at(q,1),at(p,1))
      // Rubbing strake, proud of the side.
      b.face(cap,at(p,.72,.07),at(q,.72,.07),at(q,.84,.07),at(p,.84,.07))
      b.face(cap,at(p,1,.06),at(q,1,.06),at(q,1,-.16),at(p,1,-.16))
      if(open)b.face(inside,at(p,1,-.16),at(q,1,-.16),[q[0],boards,s*(q[1]-.2)],[p[0],boards,s*(p[1]-.2)])
    }
    const h=f=>open?boards:f[3]-.1
    b.face(open?floor:deck,[p[0],h(p),-p[1]+.1],[q[0],h(q),-q[1]+.1],[q[0],h(q),q[1]-.1],[p[0],h(p),p[1]-.1])
  }
  for(const [x,top,low,high,keel] of [frames[0],frames.at(-1)])b.face(band,[x,keel,-low],[x,keel,low],[x,high,top],[x,high,-top])
  // Bulkheads at the ends of the hold, and two beams across it.
  for(const i of hold){
    const [x,top,,high]=frames[i]
    b.face(inside,[x,boards,-top+.15],[x,boards,top-.15],[x,high-.1,top-.15],[x,high-.1,-top+.15])
  }
  for(const x of [-2.75,2.95])b.box(wood,x,.93,0,.22,.16,4.4)

  // Cabin with a rounded roof, a door towards the helm and a stove pipe.
  const [aft,fore,w,low,eave]=[-12.1,-9,1.3,.95,2.15]
  const roof=[[-w-.14,eave-.03],[-.75,eave+.27],[0,eave+.36],[.75,eave+.27],[w+.14,eave-.03]]
  for(const s of [-1,1]){
    b.face('#6f5138',[aft,low,s*w],[fore,low,s*w],[fore,eave,s*w],[aft,eave,s*w])
    for(const x of [aft+.85,fore-.85]){
      b.box(cap,x,eave-.48,s*(w+.02),.62,.52,.06)
      b.box('#35464a',x,eave-.48,s*(w+.05),.46,.36,.04)
    }
  }
  for(const x of [aft,fore])b.face('#64482f',[x,low,-w],[x,low,w],[x,eave,w],...roof.slice(1,-1).reverse().map(([z,y])=>[x,y,z]),[x,eave,-w])
  for(let i=1;i<roof.length;i++){
    const [z,y]=roof[i-1],[u,v]=roof[i]
    b.face('#77644f',[aft-.15,y,z],[fore+.15,y,z],[fore+.15,v,u],[aft-.15,v,u])
  }
  b.box(band,aft-.03,1.62,.3,.05,1.25,.72)
  b.rod(dark,.08,[fore-.6,2.3,-.6],[fore-.6,3.05,-.6])

  // Steering oar over the stern post, and the boatman who works it.
  b.rod(wood,.1,[-14.75,1.5,0],[-14.75,2.2,0])
  b.rod(plank,.07,[-12.75,2.62,.3],[-18,.55,-.5])
  b.face(plank,[-17.2,.62,-.38],[-19.1,-.15,-.67],[-19.1,.35,-.67],[-17.2,1.12,-.38])
  for(const z of [.52,.78])b.rod('#3d3a3b',.1,[-13.15,1.25,z],[-13.15,2.05,z*.6+.26])
  b.box('#d8cfba',-13.15,2.34,.65,.3,.62,.46)
  b.box('#5b3b2e',-13.15,2.3,.65,.33,.5,.3)
  b.rod('#d8cfba',.06,[-13.05,2.55,.45],[-12.8,2.6,.31])
  b.rod('#c08d6c',.12,[-13.15,2.66,.65],[-13.15,2.92,.65])
  b.rod('#c9ae72',.24,[-13.15,2.9,.65],[-13.15,2.95,.65])
  b.rod('#c9ae72',.13,[-13.15,2.94,.65],[-13.15,3.07,.65])

  // Towing mast, bitts and a coil of rope on the foredeck.
  b.rod(wood,.1,[9.3,.9,0],[9.3,4.4,0])
  b.rod(dark,.025,[9.3,4.2,0],[14.7,2.05,0])
  for(const [x,y] of [[13.1,1.5],[-13.9,1.4]])for(const s of [-1,1])b.rod(dark,.09,[x,y-.1,s*.85],[x,y+.4,s*.85])
  b.rod('#b9a06d',.42,[11.4,1.08,.5],[11.4,1.26,.5])
  // Quant pole along the side deck.
  b.rod(plank,.045,[-8,1.06,-2.2],[1.5,1.03,-2.2])

  // Cargo in three bays between the beams.
  const bays=[[-8,-3.05],[-2.45,2.65],[3.25,8.2]]
  if(load==='sand')for(const [i,[u,v]] of bays.entries()){
    const m=(u+v)/2+.3*(i-1),top=1.75+.13*(i%2),r=1.95
    for(const s of [-1,1])b.face(s>0?'#cdb888':'#c5af7e',[u,.7,s*r],[v,.7,s*r],[m+1,top,s*.2],[m-1,top,s*.2])
    b.face('#c9b382',[u,.7,-r],[u,.7,r],[m-1,top,.2],[m-1,top,-.2])
    b.face('#c9b382',[v,.7,-r],[v,.7,r],[m+1,top,.2],[m+1,top,-.2])
    b.face('#d5c293',[m-1,top,-.2],[m+1,top,-.2],[m+1,top,.2],[m-1,top,.2])
  }
  if(load==='wood')for(const [i,[u,v]] of bays.entries()){
    const n=3+i%2
    for(let j=0;j<n;j++){
      const inset=.12*((i+j)%3)
      b.box(j%2?plank:'#9b7850',(u+v)/2,boards+.2+.4*j,0,v-u-.3-inset,.34,3.5-.25*j)
      for(const x of [u+.9,v-.9])b.box(wood,x,boards+.4+.4*j,0,.12,.07,3.5-.25*j)
    }
  }
  if(load==='stone')for(const [i,[u,v]] of bays.entries())for(let j=0;j<3;j++)for(const s of [-1,1]){
    if((i*5+j*3+s)%7===0)continue
    const l=(v-u)/3,h=.62+.17*((i+j*2+s+1)%3)
    b.box(['#a39c8e','#b5ab98','#948f86'][(i+j+s+1)%3],u+l*(j+.5),boards+h/2,s*.92,l-.22,h,1.45)
  }
  if(load==='empty'){
    b.box(plank,-5.2,boards+.12,.7,4,.2,1.1)
    b.rod('#b9a06d',.5,[5.6,boards,-.6],[5.6,boards+.22,-.6])
  }
}
