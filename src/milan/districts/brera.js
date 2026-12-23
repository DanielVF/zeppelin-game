// Bespoke models for this district, authored like landmarks.js. A tile places
// them as {m:'brera/name',e,n,a,...props}. The third argument has add(draw): draw(kit) is then shown only up close.
const {sin,cos,PI,abs}=Math
const trim='#ead9bd',glass='#2b2f31',lead='#8f968f',tile='#8d5a46',stone='#dccbad'

// Origin: centre of the nave. The front faces local west, the choir east.
// tower is [x, z, side, shaft height, cone height]. lantern is [x, radius, top, cone].
function church(k,p,near){
  const {b,slab,window_,pyramid,drum}=k
  const {length:l,width:w,nave,top,low,rise,front,colour,trans,tower,lantern,apse,twin}=p
  const W=-l/2,E=l/2,h=w/2
  const brick=front!=='stone',edge=brick?'#c98f70':trim
  // Pitched roof along x with closed gables.
  const roof=(x0,x1,z,half,y,up,c=tile)=>{
    for(const s of [-1,1])b.face(c,[x0,y,z+s*(half+.5)],[x1,y,z+s*(half+.5)],[x1,y+up,z],[x0,y+up,z])
    for(const x of [x0+.2,x1-.2])b.face(colour,[x,y,z-half],[x,y,z+half],[x,y+up,z])
  }
  if(twin){
    // Two equal naves side by side under separate gables.
    for(const s of [-1,1]){
      const z=s*h/2,q=h/2
      slab(colour,0,-1,z,l,top+1,2*q-.1)
      roof(W,E,z,q,top,rise)
      const f=W-.35
      for(const u of [-1,1])slab(edge,W,-1,z+u*(q-.5),1.1,top+1.6,1)
      b.rod(edge,.35,[f,top,z-q],[f,top+rise+.4,z])
      b.rod(edge,.35,[f,top,z+q],[f,top+rise+.4,z])
      window_(f,.3,z,2.6,5.6,true,true)
      window_(f,9.5,z,3.2,3.2,true,false)
      for(const u of [-3.6,3.6])window_(f,6.5,z+u,1.1,5.5,true,true)
      drum(colour,E,-1,z,3.8,top-1,8)
      drum(tile,E,top-2,z,4.1,2.4,8,.1)
    }
    for(let x=W+5;x<E-3;x+=6.5)for(const s of [-1,1]){
      slab(edge,x-3.2,-1,s*h,1.1,top+.2,1.1)
      window_(x,5,s*(h+.05),1.2,6.5,false,true)
    }
  }else{
    const body=apse?E-nave*.9:E
    slab(colour,(W+body)/2,-1,0,body-W,low+1,w)
    slab(colour,(W+body)/2,-1,0,body-W,top+1,nave*2)
    roof(W,body,0,nave,top,rise)
    // Lean-to aisle roofs.
    for(const s of [-1,1])b.face(tile,[W,low,s*(h+.4)],[body,low,s*(h+.4)],[body,low+3,s*nave],[W,low+3,s*nave])
    if(trans){
      const [x,d,span]=trans,r=d/2,q=span/2,y=lantern?top-1:top-.4
      slab(colour,x,-1,0,d,y+1,span)
      for(const s of [-1,1])b.face(tile,[x+s*(r+.4),y,-q],[x+s*(r+.4),y,q],[x,y+rise*.85,q],[x,y+rise*.85,-q])
      for(const s of [-1,1]){
        b.face(colour,[x-r,y,s*q],[x+r,y,s*q],[x,y+rise*.85,s*q])
        window_(x,5,s*(q+.1),2,9,false,true)
      }
    }
    if(apse){
      const r=nave*.86,x=body-.2
      drum(colour,x,-1,0,r,top-1.6,14)
      drum(tile,x,top-2.6,0,r+.4,rise*.8,14,.1)
      for(const a of [-.9,0,.9])b.face(glass,...[[-1,5],[1,5],[1,top-6],[0,top-4.6],[-1,top-6]].map(([u,y])=>[x+(r+.12)*cos(a)-u*sin(a),y,(r+.12)*sin(a)+u*cos(a)]))
    }
    // Buttresses and windows along the flanks.
    for(let x=W+4;x<body-3;x+=6.6){
      if(trans&&abs(x-trans[0])<trans[1]/2+1.5)continue
      for(const s of [-1,1]){
        slab(edge,x-3.2,-1,s*h,.9,low+.4,1.2)
        window_(x,3.6,s*(h+.05),1.5,low*.52,false,brick)
        if(top-low>5)window_(x,low+3.4,s*(nave+.05),1.4,(top-low)*.42,false,brick)
      }
    }
    const f=W-.4
    if(front==='stone'){
      // Two orders under a pediment.
      slab(trim,W,-.5,0,1.3,low+.6,w+.6)
      slab(trim,W-.2,low,0,1.8,1,w+1.4)
      slab(trim,W,low+1,0,1.2,top-low-.6,nave*2+.4)
      slab(trim,W-.2,top-.2,0,1.8,.8,nave*2+1.4)
      b.face(trim,[f-.4,top+.5,-nave-.6],[f-.4,top+.5,nave+.6],[f-.4,top+rise+.9,0])
      for(const z of [-.92,-.55,.55,.92]){
        slab('#f1e5cf',W-.8,.4,z*h,.7,low-1,1)
        slab('#f1e5cf',W-.8,low+1,z*nave,.7,top-low-1.4,.9)
      }
      window_(W-.75,.4,0,2.8,6,true,false)
      if(top-low>4)window_(W-.75,low+1.7,0,2.6,(top-low)*.55,true,false)
      for(const s of [-1,1])if(h>9)window_(W-.75,.4,s*h*.74,1.8,4.2,true,false)
    }else{
      // Stepped Lombard screen front with a wheel window and slim buttresses.
      const high=top+rise+1.4,side=low+3.6
      for(const s of [-1,1])b.face(colour,[f,-1,0],[f,-1,s*h],[f,low+1.2,s*h],[f,side,s*nave],[f,top+1.2,s*nave],[f,high,0])
      for(const s of [-1,1]){
        b.rod(edge,.4,[f-.1,low+1.2,s*h],[f-.1,side,s*nave])
        b.rod(edge,.45,[f-.1,top+1.2,s*nave],[f-.1,high,0])
        for(const [z,y] of [[h-.5,low+1.4],[nave,top+1.6]]){
          slab(edge,f-.2,-1,s*z,1.5,y+1,1.5)
          if(front==='gothic')pyramid(edge,f-.2,y,s*z,1.2,5.5)
          else pyramid(edge,f-.2,y,s*z,1.1,2)
        }
        window_(f-.1,.3,s*(nave+h)/2,2,4.8,true,true)
        window_(f-.1,8,s*nave*.52,1.4,6.4,true,true)
      }
      if(front==='gothic')pyramid(edge,f-.1,high-.4,0,1.1,6)
      b.face(trim,...Array.from({length:14},(_,i)=>[f-.12,top-3.4+2.7*cos(i*PI/7),2.7*sin(i*PI/7)]))
      b.face(glass,...Array.from({length:14},(_,i)=>[f-.18,top-3.4+2.1*cos(i*PI/7),2.1*sin(i*PI/7)]))
      slab(trim,f-.3,0,0,.9,8.2,5.4)
      b.face(trim,[f-.75,8.2,-3.2],[f-.75,8.2,3.2],[f-.75,11.4,0])
      window_(f-.85,.2,0,3.2,7,true,true)
    }
  }
  if(lantern){
    const [x,r,y,cone]=lantern
    drum(colour,x,top-2,0,r,y-top+2,8)
    drum(edge,x,y,0,r+.5,.7,8)
    drum(tile,x,y+.7,0,r+.4,cone,8,.7)
    drum(edge,x,y+.6+cone,0,.9,2,8,.5)
    for(let i=0;i<8;i++){
      const a=(i+.5)*PI/4,c=cos(a),s=sin(a),q=r*cos(PI/8)+.1
      b.face(glass,...[[-.8,y-4.6],[.8,y-4.6],[.8,y-1.8],[0,y-1],[-.8,y-1.8]].map(([u,v])=>[x+q*c-u*s,v,q*s+u*c]))
    }
  }
  if(tower){
    const [x,z,d,y,cone]=tower,r=d/2
    slab(colour,x,-1,z,d,y+1,d)
    for(const t of [.42,.68,1])slab(edge,x,y*t-.7,z,d+.7,.7,d+.7)
    for(const s of [-1,1])for(const u of [-1,1]){
      window_(x+u*d*.2,y*.74,z+s*(r+.08),d*.24,y*.17,false,false)
      window_(x+s*(r+.08),y*.74,z+u*d*.2,d*.24,y*.17,true,false)
    }
    if(cone>8){
      // Brick cone between corner pinnacles, as at San Marco.
      drum(edge,x,y,z,r*.92,2,12)
      drum('#9a5b44',x,y+2,z,r*.86,cone-2,12,.15)
      for(const s of [-1,1])for(const u of [-1,1]){slab(edge,x+s*r*.82,y,z+u*r*.82,1,1.8,1);pyramid(edge,x+s*r*.82,y+1.8,z+u*r*.82,.8,2)}
    }else pyramid(tile,x,y,z,d*.78,cone||3)
    b.rod('#2f3a3c',.09,[x,y+(cone||3),z],[x,y+(cone||3)+2.4,z])
  }
  near?.add(({b,slab})=>{
    for(let i=0;i<3;i++)slab('#c3b69f',W-1.2-i*.5,0,0,2.4,.45-i*.15,w*.7)
    b.rod('#2f3a3c',.08,[W-.4,top+rise+1,0],[W-.4,top+rise+3.2,0])
  })
}

// Two tiers of paired arches around the main court, with the bronze Napoleon.
function cortile({b,slab,drum,window_,blob},{w,d}){
  const bay=3.7,deep=.75
  for(const [span,off,side] of [[w,d/2,false],[w,-d/2,false],[d,w/2,true],[d,-w/2,true]]){
    const n=Math.round(span/bay),step=span/n,s=Math.sign(off),face=off-s*deep
    const put=(c,u,y,wide,h,t=deep)=>side?slab(c,off-s*t/2,y,u,t,h,wide):slab(c,u,y,off-s*t/2,wide,h,t)
    for(const [y,h] of [[0,8.3],[9.3,7.6]]){
      put(stone,0,y+h,span,1,1)
      put('#cdbb9b',0,y+h-1.3,span,1.3)
      for(let i=0;i<=n;i++)put(trim,-span/2+i*step,y,.95,h-1)
      for(let i=0;i<n;i++){
        const u=-span/2+(i+.5)*step
        if(side)window_(face+s*.35,y+.2,u,step-1.1,h-1.6,true,false)
        else window_(u,y+.2,face+s*.35,step-1.1,h-1.6,false,false)
      }
    }
    put(trim,0,17.9,span,.7,.95)
  }
  slab('#cfc4b0',0,0,0,5.2,.6,5.2)
  slab('#b9aa98',0,.6,0,2.6,3.2,2.6)
  slab(trim,0,3.8,0,3,.35,3)
  // Canova's figure with staff and a small Victory.
  const bronze='#3a453b'
  for(const z of [-.3,.3])b.rod(bronze,.24,[0,4.1,z],[0,5.8,z*.6])
  blob(bronze,0,6.6,0,.45,.95,.6)
  blob(bronze,0,7.8,0,.28,.35,.28)
  b.rod(bronze,.07,[0,4.1,1.1],[0,8.2,1.1])
  b.rod(bronze,.14,[0,7,.4],[0,6.7,1.1])
  b.rod(bronze,.14,[0,7,-.4],[.3,7,-1.1])
}

// Rotating copper dome and the older turret above the palace roof.
function specola({b,slab,drum,dome},{up}){
  slab('#d9c39c',0,up-4,0,13,8,9)
  slab(trim,0,up+4,0,13.6,.6,9.6)
  drum('#e3d2b0',2.4,up+4.6,0,3.9,2.6,16)
  dome(['#7f9a8c','#8aa596'],2.4,up+7.2,0,4,4,16,'#6d877a')
  b.face('#2f3a38',[6.2,up+7.6,-.5],[6.2,up+7.6,.5],[3.4,up+11.25,.5],[3.4,up+11.25,-.5])
  drum('#e3d2b0',-4.1,up+4.6,0,2,2,12)
  dome(['#7f9a8c','#8aa596'],-4.1,up+6.6,0,2.1,2.1,12)
}

export const models={church,cortile,specola}
