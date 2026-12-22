import inland from './inland.js'

// Each church sits on a level churchyard cut into the slope. The steps
// descend across the contour, turning at each end of the retaining wall.
function churchyard({plot,slab},{x,z},left,right,front,back,flights){
  const site=plot(left,right,front,back,x,z)
  const level=site.max-Math.min(3,(site.max-site.min)*.15)
  const width=right-left,centre=(left+right)/2
  const base=Math.min(site.min,plot(left,right,front-flights*2.1,front,x,z).min)-level-2
  const granite='#9b9080', coping='#d6c5ab'
  slab(granite,centre,base,(front+back)/2,width,-base-.22,back-front)
  slab(coping,centre,-.22,(front+back)/2,width+.3,.22,back-front+.3)
  // Stone piers break up the exposed downhill ends of the terrace.
  for(const edge of [left,right]){
    for(let v=front+1;v<back;v+=5){
      slab(granite,edge,base,v,.8,-base-.45,1.3)
      slab(coping,edge,-.45,v,1,.3,1.5)
    }
  }
  const landing=2.3,span=width-2*landing
  const bottom=plot(left,right,front-flights*2.1,front-(flights-1)*2.1,x,z)
  const drop=Math.max(.3,level-bottom.min+.25)/flights
  for(let f=0;f<flights;f++){
    const side=f%2?-1:1,depth=front-(f+.5)*2.1
    const high=-f*drop,low=high-drop
    const steps=Math.max(Math.ceil(span/.65),Math.ceil(drop/.24))
    const terrace=(u,w,y)=>{
      slab(granite,u,base,depth,w,y-base-.16,2.1)
      slab(coping,u,y-.16,depth,w,.16,2.1)
    }
    terrace(centre-side*(width-landing)/2,landing,high)
    terrace(centre+side*(width-landing)/2,landing,low)
    for(let j=0;j<steps;j++){
      terrace(centre+side*span*((j+.5)/steps-.5),span/steps,high-drop*(j+1)/steps)
    }
  }
  return level
}

function dizzasco({b,slab,arch,hip,drum,marble,stone,iron,shadow,gold,slate}) {
  const plaster="#c9b78f", pale="#ddd9cb", grey="#a09d96", wood="#4a3426", red="#8e3f2c", bronze="#6f6238";
  const Y=x=>18-.54*Math.abs(x); // one roof pitch, carried down over the valley chapel

  // Nave, chapel and gables
  slab(plaster,0,-1,0,14,15.2,24);
  slab(plaster,-10.3,-1,7.5,6.6,11.6,9);
  for(const z of [-12,12]) b.face(plaster,[-7,14.2,z],[7,14.2,z],[0,18,z]);
  for(const z of [3,12]) b.face(plaster,[-7,10.6,z],[-13.6,10.6,z],[-7,14.2,z]);
  slab(stone,7.05,-1,1.7,.2,2,20.6);
  slab(stone,-3.3,-1,12.05,20.6,1.9,.2);
  slab(stone,-13.65,-1,7.5,.2,1.9,9);
  slab(pale,7.1,13.8,1.8,.3,.4,20.4);
  slab(pale,-7.1,13.8,-4.5,.3,.4,15);
  slab(pale,-13.7,10.2,7.5,.3,.4,9);

  // Thick slate slopes with raised courses
  const slope=(x1,z0,z1)=>{
    const q=(x,z,t)=>[x,Y(x)+t,z], T=.3, B=.05;
    b.face(slate,q(0,z0,T),q(x1,z0,T),q(x1,z1,T),q(0,z1,T));
    b.face(wood,q(0,z0,B),q(x1,z0,B),q(x1,z1,B),q(0,z1,B));
    b.face(slate,q(x1,z0,B),q(x1,z1,B),q(x1,z1,T),q(x1,z0,T));
    for(const z of [z0,z1]) b.face(slate,q(0,z,B),q(x1,z,B),q(x1,z,T),q(0,z,T));
    for(let a=.9;a<Math.abs(x1);a+=.9) b.rod("#555a5c",.045,q(Math.sign(x1)*a,z0,T),q(Math.sign(x1)*a,z1,T));
  };
  slope(7.6,-15.9,12.6); slope(-7.6,-15.9,2.5); slope(-14.2,2.5,12.6);
  b.rod(slate,.16,[0,18.3,-15.9],[0,18.3,12.6]);

  // Valley aisle with its rounded front corner
  const line=d=>{
    const p=[[-7,-12-d]];
    for(let i=0;i<=6;i++){const a=i*Math.PI/12;p.push([-8.8-(1.6+d)*Math.sin(a),-10.4-(1.6+d)*Math.cos(a)]);}
    return [...p,[-10.4-d,3]];
  };
  const wall=line(0), foot=line(.1), eave=line(.4), at=(p,y)=>[p[0],y,p[1]];
  for(let i=0;i<wall.length-1;i++){
    const j=i+1, ridge=k=>[-7,11.2,Math.max(-10.4,eave[k][1])];
    b.face(plaster,at(wall[i],-1),at(wall[j],-1),at(wall[j],9.5),at(wall[i],9.5));
    b.face(stone,at(foot[i],-1),at(foot[j],-1),at(foot[j],1.1),at(foot[i],1.1));
    b.face(stone,at(foot[i],1.1),at(foot[j],1.1),at(wall[j],1.1),at(wall[i],1.1));
    b.face(wood,at(wall[i],9.5),at(wall[j],9.5),at(eave[j],9.5),at(eave[i],9.5));
    b.face(slate,at(eave[i],9.5),at(eave[j],9.5),ridge(i));
    b.face(slate,at(eave[j],9.5),ridge(j),ridge(i));
    b.rod(slate,.11,at(eave[i],9.5),at(eave[j],9.5));
  }

  // Side openings: dark panes sunk behind projecting frames
  const win=(x,y,z,w,h,s)=>{
    slab(shadow,x+s*.03,y,z,.06,h,w);
    for(const e of [-1,1]) slab(stone,x+s*.09,y,z+e*(w/2+.09),.18,h,.18);
    for(const v of [y-.18,y+h]) slab(stone,x+s*.11,v,z,.22,.18,w+.36);
    for(const e of [-.2,.2]) b.rod(iron,.025,[x+s*.12,y,z+e*w],[x+s*.12,y+h,z+e*w]);
  };
  for(const z of [-9,-3.5,1]) win(-7,11.9,z,.9,1.3,-1);
  for(const z of [-5,-.5]) win(7,5,z,1.2,2.2,1);
  const lunette=(x,y,z,w,s)=>{
    arch(x+s*.04,y-.15,z,w+.4,w/2+.35,true,grey);
    arch(x+s*.09,y,z,w,w/2,true);
    slab(stone,x+s*.12,y-.2,z,.24,.18,w+.5);
  };
  lunette(-10.4,6.8,-3.5,1.7,-1); lunette(-13.6,7,7.5,2.2,-1); lunette(7,3,7,3.4,1);
  arch(-9,5.5,12.06,1.5,2,false,grey); arch(-9,5.7,12.11,1.1,1.6);

  // Doors, painted facade and open timber porch
  const door=(x,z,w,h)=>{
    slab(wood,x,0,z-.04,w,h,.08);
    for(const e of [-1,1]) slab(marble,x+e*(w/2+.14),0,z-.12,.28,h,.24);
    slab(marble,x,h,z-.15,w+.7,.32,.3);
    b.rod(shadow,.03,[x,0,z-.09],[x,h,z-.09]);
  };
  door(0,-12,2,3.9); door(-12.05,3,1.4,2.8);
  for(const e of [-1,1]){
    slab(stone,e*4,-1,-12.03,5.2,2.5,.14);
    slab(e<0?"#b98a5c":"#9a7b61",e*4,1.6,-12.02,5,6.2,.08);
    b.face("#718b98",[e*2,1.8,-12.1],[e*5.5,1.8,-12.1],[e*4.6,3.6,-12.1],[e*2.4,3,-12.1]);
    b.face(e<0?pale:red,[e*3,3.1,-12.14],[e*4.5,3.1,-12.14],[e*4.1,5.7,-12.14],[e*3.5,5.7,-12.14]);
    b.rod(red,.1,[e*6.3,13.6,-12.08],[0,16.9,-12.08]);
  }
  arch(0,4.35,-12.06,2.2,2.6,false,red); arch(0,4.55,-12.12,1.6,2.1,false,gold);
  slab(red,0,10.6,-12.04,12,.8,.12);
  slab(plaster,6.7,-1,-13.8,.6,15.2,3.6);
  for(const x of [6.35,7.05]) arch(x,1.5,-13.8,2,4.2,true);
  slab(stone,-6.6,-1,-15.2,.8,15.1,.8);
  for(let i=0;i<5;i++) slab(stone,3.95+.5*i,-1,-13.8,.5,1.22+.22*i,3);
  b.rod(wood,.17,[-6.6,13.7,-15.2],[6.5,13.7,-15.2]);
  b.rod(wood,.13,[0,13.7,-15.2],[0,17.8,-15.2]);
  for(const e of [-1,1]){
    b.rod(wood,.14,[e*6.5,Y(6.5)-.12,-15.2],[0,17.85,-15.2]);
    b.rod(wood,.12,[e*3.5,Y(3.5)-.1,-15.8],[e*3.5,Y(3.5)-.1,-12]);
  }

  // Uphill campanile: rubble shaft, plaster stages, open belfry
  const X=10.4,Z=-11.3;
  slab(stone,X,-1,Z,5,19,5); slab(pale,X,18,Z,4.9,7.2,4.9);
  for(const y of [12.4,18,21.6,25.1]) slab(grey,X,y,Z,5.2,.2,5.2);
  for(const e of [-1,1]) for(const f of [-1,1]) slab(pale,X+e*1.7,25.3,Z+f*1.7,1.5,4.6,1.5);
  for(let s=0;s<4;s++){
    const c=[1,0,-1,0][s], n=[0,1,0,-1][s], side=n!==0;
    const P=(u,y,o)=>[X+c*u+n*o,y,Z+n*u-c*o];
    const panel=(col,u,y,w,h,o)=>b.face(col,P(u-w/2,y,o),P(u+w/2,y,o),P(u+w/2,y+h,o),P(u-w/2,y+h,o));
    for(let r=0;r<20;r++) for(const e of [-1,1])
      panel(["#858279","#aaa69b","#77766f"][(r+s+e+1)%3],e*(1.1+(r*7%5)*.2),.3+r*.88,.85,.3,2.53);
    panel(shadow,0,14.7,.5,1.7,2.54);
    for(const y of [18.9,22.5]){
      const [ax,,az]=P(0,y,2.5);
      arch(ax,y,az,1.5,2.1,side,grey);
      panel(shadow,0,y+.45,.5,1.1,2.56);
    }
    for(let i=0;i<8;i++){
      const A=i*Math.PI/8,B=A+Math.PI/8,g=(a,o)=>P(.95*Math.cos(a),28+.95*Math.sin(a),o);
      const t=(a,o)=>P(.95*Math.cos(a),29.9,o);
      for(const o of [2.44,1.8]) b.face(pale,g(A,o),g(B,o),t(B,o),t(A,o));
      b.face(grey,g(A,2.44),g(B,2.44),g(B,1.8),g(A,1.8));
    }
    // Flared bell hung in each opening
    const ring=[[.2,27.7],[.36,27.4],[.42,26.8],[.62,26.4]];
    for(let k=0;k<3;k++) for(let i=0;i<10;i++){
      const v=(m,j)=>P(ring[m][0]*Math.cos(j*Math.PI/5),ring[m][1],1.5+ring[m][0]*Math.sin(j*Math.PI/5));
      b.face(bronze,v(k,i),v(k,i+1),v(k+1,i+1),v(k+1,i));
    }
    b.rod(iron,.09,P(-1,27.8,1.5),P(1,27.8,1.5));
    b.rod(iron,.07,P(0,26.2,1.5),P(0,27.7,1.5));
  }
  slab(pale,X,29.9,Z,5.3,.25,5.3); slab(grey,X,30.15,Z,5.6,.2,5.6);
  hip(X,30.35,Z,6,6,1.5,slate);
  drum(X,31.7,Z,.18,.35,iron,8);
  b.rod(iron,.06,[X,31.9,Z],[X,33.6,Z]); b.rod(iron,.06,[X-.45,33,Z],[X+.45,33,Z]);
}

function schignano({b,slab,arch,hip,drum,marble,stone,iron,shadow,gold,slate}) {
  const ochre='#d6a765', pale='#c9b48c', wood='#70442b', tile='#8a5a45', F=-12;
  // Extrude a convex XY outline between two z planes.
  const prism=(c,p,z0,z1)=>{
    b.face(c,...p.map(([x,y])=>[x,y,z0]));
    b.face(c,...p.map(([x,y])=>[x,y,z1]));
    p.forEach(([x,y],i)=>{const [u,v]=p[(i+1)%p.length];
      b.face(c,[x,y,z0],[u,v,z0],[u,v,z1],[x,y,z1]);});
  };
  const strip=(c,x,y,u,v,z0,z1,t)=>prism(c,[[x,y],[u,v],[u,v+t],[x,y+t]],z0,z1);
  // Wall mass with a roof falling outward from xi to xo; s chooses the side.
  const lean=(s,xi,yi,xo,yo,z0,z1,wall,roof,front=.25)=>{
    prism(wall,[[s*xi,-1],[s*xo,-1],[s*xo,yo],[s*xi,yi]],z0,z1);
    const e=xo+.35, ey=yo-.35*(yi-yo)/(xo-xi);
    strip(roof,s*xi,yi,s*e,ey,z0-front,z1+.25,.22);
  };
  const cross=(x,y,z,h)=>{
    b.rod(iron,.07,[x,y,z],[x,y+h,z]);
    b.rod(iron,.07,[x-h*.3,y+h*.65,z],[x+h*.3,y+h*.65,z]);
  };
  const ring=(c,r,t,at,n=16,a0=0,a1=Math.PI*2)=>{
    for(let i=0;i<n;i++) b.rod(c,t,at(r,a0+(a1-a0)*i/n),at(r,a0+(a1-a0)*(i+1)/n));
  };
  const disc=(c,r,at)=>b.face(c,...Array.from({length:24},(_,i)=>at(r,i*Math.PI/12)));

  // Raised nave, lower aisles, choir and side buildings
  prism(ochre,[[-4.2,-1],[4.2,-1],[4.2,13.3],[0,15.3],[-4.2,13.3]],F,12);
  for(const s of [-1,1]) {
    lean(s,4.2,12.1,7,10.6,F,12,ochre,slate,-.3);
    strip(slate,0,15.3,s*4.6,13.11,-11.7,12.25,.24);
    strip(marble,0,15.12,s*4.3,13.07,-12.4,-11.65,.5);
    strip(marble,s*4.2,11.92,s*7,10.42,-12.4,-11.65,.5);
  }
  slab(ochre,0,-1,13.3,9,12.8,2.8);
  hip(0,11.8,13.3,9.6,3.3,1.3,slate);
  lean(1,7,10.3,12.2,8.9,3.4,7.4,ochre,slate);
  lean(-1,7,10.2,11,8.8,5,11.5,pale,slate);
  lean(-1,7,7.4,14.3,5.2,-10.5,3,stone,tile);

  // Facade: piers, obelisks, hanging pilasters and corbel arcade
  for(const s of [-1,1]) {
    slab(stone,s*6.7,-1,-12.05,.8,12.1,.9);
    slab(stone,s*6.7,0,-12.1,1,1.3,1.1);
    slab(marble,s*6.7,11.1,-12.05,1.05,.22,1.1);
    hip(s*6.7,11.32,-12.05,.65,.65,1.6,stone);
    slab(stone,s*4.2,9.7,-12.1,.6,4.1,.7);
    slab(marble,s*4.2,9.45,-12.15,.8,.25,.85);
    slab(marble,s*4.2,13.8,-12.1,.85,.2,.95);
    hip(s*4.2,14,-12.1,.55,.55,1.5,stone);
    for(const x of [4.95,5.5,6.05]) corbel(s*x,11.7-(x-4.2)*.536-.45,.27);

    // Statue niche and subsidiary door
    const x=s*5.45;
    arch(x,6.5,-12.04,1.5,2.7,false,marble);
    arch(x,6.65,-12.08,1.1,2.35);
    ring(marble,.65,.09,(r,a)=>[x+r*Math.cos(a),8.45+r*Math.sin(a),-12.15],8,0,Math.PI);
    slab(marble,x,6.35,-12.2,1.7,.2,.55);
    drum(x,6.55,-12.28,.23,1.2,marble,8);
    drum(x,7.78,-12.28,.14,.3,marble,8);
    door(s*5.1,1.2,2.6);
  }
  function corbel(x,y,r) {
    ring(marble,r,.055,(q,a)=>[x+q*Math.cos(a),y+q*Math.sin(a),-12.06],6,0,Math.PI);
  }
  for(let i=-3;i<=3;i++) corbel(i*1.08,14.35-Math.abs(i)*.514,.52);
  function door(x,w,h) {
    const y=.54;
    for(const s of [-1,1]) slab(marble,x+s*(w/2+.15),y,-12.12,.3,h,.4);
    slab(marble,x,y+h,-12.12,w+.6,.35,.4);
    slab(marble,x,y+h+.35,-12.25,w+1,.18,.7);
    slab(wood,x,y,-12,w,h,.12);
    b.rod(shadow,.025,[x,y,-12.08],[x,y+h,-12.08]);
    for(let i=1;i<4;i++) b.rod(shadow,.025,[x-w/2,y+h*i/4,-12.08],[x+w/2,y+h*i/4,-12.08]);
  }
  door(0,2.1,4.3);
  const rose=(r,a,z=-12.12)=>[r*Math.cos(a),10.7+r*Math.sin(a),z];
  disc(shadow,1.2,(r,a)=>rose(r,a,-12.05));
  ring(stone,1.25,.15,rose,24);
  ring(marble,.27,.06,rose,10);
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4, c=rose(.87,a+Math.PI/8);
    b.rod(marble,.045,rose(.27,a),rose(1.12,a));
    ring(marble,.25,.035,(r,t)=>[c[0]+r*Math.cos(t),c[1]+r*Math.sin(t),-12.12],8);
  }
  cross(0,15.55,-12,1.6);
  for(let i=0;i<3;i++) slab(stone,0,0,-13.75+i*.4,14.6-i*.6,.18*(i+1),3.7-i*.8);

  // Side lunettes, plinth and simple windows
  slab(stone,7.03,0,-4,.16,1.1,14.6);
  for(const z of [-6.5,.3]) {
    arch(7.04,6.8,z,2.6,1.3,true,marble);
    arch(7.08,6.9,z,2.2,1.1,true);
    slab(stone,7.1,6.65,z,.3,.15,2.7);
  }
  for(const z of [-8,-4.5,-1,2]) for(const y of [1.3,3.5]) slab(shadow,-14.3,y,z,.1,1.2,.8);
  slab(shadow,-11,5,8.2,.1,1.7,1.1);

  // Campanile: four genuinely open belfry arches
  const X=9.5,Z=9.9,H=2.4;
  slab(pale,X,-1,Z,5.1,13.6,5.1);
  slab(stone,X,12.6,Z,5.35,.22,5.35);
  slab(ochre,X,12.82,Z,4.8,7.48,4.8);
  for(let k=0;k<4;k++) {
    const p=(u,y,d=H)=>{const [x,z]=[[u,-d],[d,u],[-u,d],[-d,-u]][k];return [X+x,y,Z+z];};
    const edge=[[-.8,20.3]];
    for(let i=0;i<=8;i++) edge.push([-.8*Math.cos(i*Math.PI/8),22.4+.8*Math.sin(i*Math.PI/8)]);
    edge.push([.8,20.3]);
    for(const s of [-1,1]) b.face(ochre,p(s*H,20.3),p(s*.8,20.3),p(s*.8,24),p(s*H,24));
    edge.slice(1).forEach(([u,y],i)=>{
      const [v,w]=edge[i];
      if(u!==v) b.face(ochre,p(v,w),p(u,y),p(u,24),p(v,24));
      b.face(pale,p(v,w),p(u,y),p(u,y,1.9),p(v,w,1.9));
      b.rod(marble,.1,p(v,w,2.44),p(u,y,2.44));
    });
    b.rod(stone,.12,p(-1.05,20.3,2.46),p(1.05,20.3,2.46));
  }
  b.rod(iron,.1,[X-2,22.3,Z],[X+2,22.3,Z]);
  drum(X,21.5,Z,.38,.7,gold,12);
  drum(X,21.15,Z,.58,.35,gold,12);
  slab(marble,X,24,Z,5.1,.3,5.1);
  hip(X,24.3,Z,5.9,5.9,1.5,slate);
  hip(X,24.5,Z,4.2,4.2,2.4,slate);
  drum(X,26.7,Z,.2,.65,stone,8);
  cross(X,27.3,Z,1.7);

  // Clock faces across the nave roof (-x)
  const clock=(r,a,d=.08)=>[X-H-d,18.3+r*Math.cos(a),Z+r*Math.sin(a)];
  disc(marble,1.42,(r,a)=>clock(r,a,.04));
  ring(iron,1.42,.05,clock,24);
  for(let i=0;i<12;i++) b.rod(iron,.045,clock(1.02,i*Math.PI/6),clock(1.27,i*Math.PI/6));
  b.rod(iron,.06,clock(0,0,.12),clock(.7,1.45,.12));
  b.rod(iron,.045,clock(0,0,.16),clock(1.1,4.8,.16));
}

function pigra({b,slab,arch,hip,drum,marble,stone,iron,shadow,gold,slate}) {
  const wall='#ddd9cc', trim='#ece9df', tile='#965b46', damp='#99958a', S=[-1,1];
  const {PI,sin,cos}=Math;
  const rod=(c,r,p,q)=>b.rod(c,r,p,q);
  // Extrude a convex XY outline along z.
  const prism=(c,p,z0,z1)=>{
    for(const z of [z0,z1]) b.face(c,...p.map(([x,y])=>[x,y,z]));
    p.forEach(([x,y],i)=>{
      const [u,v]=p[(i+1)%p.length];
      b.face(c,[x,y,z0],[u,v,z0],[u,v,z1],[x,y,z1]);
    });
  };
  // Real arched opening; P maps across/up/inward to world space.
  const archWall=(P,w,r,base,spring,top,d)=>{
    const quad=(u,y,v,q)=>{
      for(const k of [0,d]) b.face(wall,P(u,y,k),P(v,q,k),P(v,top(v),k),P(u,top(u),k));
      b.face(trim,P(u,y,0),P(v,q,0),P(v,q,d),P(u,y,d));
    };
    for(let i=0;i<16;i++){
      const a=i*PI/16,e=a+PI/16;
      quad(r*cos(a),spring+r*sin(a),r*cos(e),spring+r*sin(e));
    }
    for(const s of S){
      quad(s*r,base,s*w,base);
      if(spring>base) b.face(trim,P(s*r,base,0),P(s*r,spring,0),P(s*r,spring,d),P(s*r,base,d));
    }
  };
  const cross=(x,y,z,h)=>{
    rod(iron,.09,[x,y,z],[x,y+h,z]);
    rod(iron,.09,[x-h*.3,y+h*.68,z],[x+h*.3,y+h*.68,z]);
  };

  // Nave: shallow bays, damp plinth, lunettes and downpipes.
  slab(wall,0,-1,.75,13.6,14,22.5);
  for(const s of S){
    slab(damp,s*6.8,-1,.75,.24,2.9,22.3);
    slab(stone,s*6.8,1.9,.75,.4,.14,22.3);
    for(const z of [-9.9,-5.6,-1.2,3.2,7.6,11.5]) slab(trim,s*6.8,-1,z,.54,13.2,.94);
    slab(trim,s*6.85,12.2,.8,.7,.4,22.5);
    slab(trim,s*6.9,12.6,.8,.95,.4,22.6);
    for(const z of s>0?[-7.8,1,9.6]:[-7.8,9.6]){
      const x=s*6.84;
      arch(x,6,z,2.1,1.05,true,shadow);
      slab(stone,s*6.85,5.86,z,.16,.14,2.4);
      for(let i=1;i<6;i++) rod(iron,.03,[x+s*.05,6,z],[x+s*.05,6+sin(i*PI/6),z+cos(i*PI/6)]);
    }
    for(const z of [-9.9,-1.2,11.5]) rod(iron,.1,[s*7.2,0,z],[s*7.2,12.9,z]);
    rod(iron,.12,[s*7.55,13.05,-10.4],[s*7.55,13.05,12.5]);
  }
  slab(stone,6.85,0,9.6,.2,4.5,1.9);
  slab(shadow,6.87,0,9.6,.26,4.2,1.5);
  slab(trim,0,12.4,12.05,13.7,.6,.5);

  // Front-gabled, rear-hipped roof with tile courses.
  const R=(s,t,z)=>[s*7.55*(1-t),13.1+4.3*t,z];
  const end=t=>12.55-7*t;
  for(const s of S){
    b.face(slate,R(s,0,-10.5),R(s,0,end(0)),R(s,1,end(1)),R(s,1,-10.5));
    for(let t=.1;t<.95;t+=.1) rod('#514f4b',.045,R(s,t,-10.4),R(s,t,end(t)));
    rod(tile,.12,R(s,0,end(0)),R(s,1,end(1)));
  }
  b.face(slate,R(-1,0,end(0)),R(1,0,end(0)),R(1,1,end(1)));
  for(let t=.1;t<.95;t+=.1) rod('#514f4b',.045,R(-1,t,end(t)),R(1,t,end(t)));
  b.face(trim,R(-1,0,-10.5),R(1,0,-10.5),R(1,0,12.55),R(-1,0,12.55));
  rod(tile,.15,R(1,1,-10.5),R(1,1,end(1)));

  // Facade: paired pilasters, attic shoulders, recessed giant arch.
  for(const s of S){
    const x=s*5.35;
    slab(wall,x,-1,-11.1,3.3,18,1.4);
    slab(stone,x,-1,-11.9,3.2,1.8,.44);
    for(const [u,w] of [[4.25,1.1],[6.35,1.2]]){
      slab(trim,s*u,.8,-11.95,w,11.4,.6);
      slab(trim,s*u,12.2,-11.9,w+.16,.3,.9);
      slab(trim,s*u,12.5,-11.9,w+.32,.35,1.1);
    }
    [0,1,2].forEach(i=>slab(trim,x,15.2+i*.3,-11.2,3.5+i*.26,.3,1.8+i*.3));
    for(const u of [4.4,6.35]){
      slab(stone,s*u,17,-11.2,1,.35,1);
      hip(s*u,17.35,-11.2,1.2,1.2,.9,slate);
      drum(s*u,18.15,-11.2,.14,.25,stone,8);
    }
    prism(trim,[[0,18.9],[s*3.85,16.5],[s*3.85,16.95],[0,19.35]],-12.25,-10.4);
    prism(trim,[[0,18.55],[s*3.7,16.25],[s*3.7,16.62],[0,18.92]],-12.05,-10.5);
  }
  archWall((u,y,d)=>[u,y,-11.9+d],3.7,2.9,-1,13,u=>19-Math.abs(u)*.65,1.35);
  slab(wall,0,-1,-11,7.3,17.1,.8);
  for(let i=0;i<16;i++){
    const p=j=>[3.08*cos(j*PI/16),13+3.08*sin(j*PI/16),-11.95];
    rod(trim,.13,p(i),p(i+1));
  }
  arch(0,9.85,-11.44,4,2,false,trim);
  arch(0,10,-11.49,3.5,1.75,false,shadow);
  for(let i=1;i<6;i++) rod(iron,.035,[0,10,-11.54],[1.7*cos(i*PI/6),10+1.7*sin(i*PI/6),-11.54]);
  slab(stone,0,19.1,-11.3,1.3,.4,1.3);
  for(const x of S) for(const z of S) slab(stone,x*.36,19.5,-11.3+z*.36,.2,1.1,.2);
  slab(stone,0,20.6,-11.3,1.25,.25,1.25);
  cross(0,20.85,-11.3,1.7);

  // Open porch on slim stone columns.
  slab(stone,0,0,-13.65,6,.18,4.3);
  arch(0,.18,-11.44,2.9,5.2,false,stone);
  arch(0,.18,-11.49,2.2,4.75,false,shadow);
  rod(iron,.04,[0,.2,-11.54],[0,4.8,-11.54]);
  const top=()=>7.65;
  archWall((u,y,d)=>[u,y,-15.5+d],2.8,2.1,5,5,top,.45);
  for(const s of S){
    archWall((u,y,d)=>[s*(2.8-d),y,-13.7+u],1.8,1.4,5,5,top,.45);
    for(const z of [-15.15,-12.2]){
      slab(stone,s*2.45,.18,z,.75,.4,.65);
      drum(s*2.45,.58,z,.24,4.05,stone,12);
      slab(stone,s*2.45,4.63,z,.78,.4,.76);
    }
    b.face(slate,[s*3.3,7.7,-15.95],[s*3.3,7.7,-11.4],[s*1.7,9.4,-11.4]);
    rod(tile,.09,[s*3.3,7.7,-15.85],[s*1.7,9.4,-11.5]);
  }
  b.face(slate,[-3.3,7.7,-15.95],[3.3,7.7,-15.95],[1.7,9.4,-11.4],[-1.7,9.4,-11.4]);
  b.face(trim,[-3.3,7.68,-15.95],[3.3,7.68,-15.95],[3.3,7.68,-11.4],[-3.3,7.68,-11.4]);

  // Tower at viewer right, with a genuinely open belfry.
  const X=-9.1,Z=2.5,F=-6.9;
  slab(wall,X,-1,Z,4.4,23.9,4.4);
  for(const x of S) for(const z of S) slab(wall,X+x*1.475,22.9,Z+z*1.475,1.45,4.4,1.45);
  slab(wall,X,27.3,Z,4.4,1.8,4.4);
  slab(trim,X,29.1,Z,4.9,.4,4.9);
  hip(X,29.5,Z,5.5,5.5,1.2,slate);
  cross(X,30.6,Z,3);
  for(const s of S){
    slab(stone,X+s*2.2,22.75,Z,.5,.18,1.9);
    slab(stone,X,22.75,Z+s*2.2,1.9,.18,.5);
  }
  // Bells and swing wheels on the two photographed faces.
  for(const side of [true,false]){
    const at=(out,y,u)=>side?[X+out,y,Z+u]:[X+u,y,Z-out];
    [[24.1,.6,.25],[24.35,.48,.55],[24.9,.34,.35]].forEach(([y,r,h])=>{
      const p=at(1.65,y,0); drum(p[0],y,p[2],r,h,'#77705a',14);
    });
    rod(iron,.12,at(1.65,25.4,-.75),at(1.65,25.4,.75));
    const w=a=>at(1.75+1.1*cos(a),25.4+1.1*sin(a),.68);
    for(let i=0;i<12;i++){
      rod(iron,.045,w(i*PI/6),w((i+1)*PI/6));
      if(i%2) rod(iron,.03,at(1.75,25.4,.68),w(i*PI/6));
    }
  }
  // Large nave-side clock with projecting hood.
  const C=(r,a,o)=>[F+o,20.75+r*cos(a),Z-r*sin(a)];
  for(const [c,r,o] of [[iron,1.82,.06],[marble,1.7,.11]])
    b.face(c,...Array.from({length:32},(_,i)=>C(r,i*PI/16,o)));
  for(let i=0;i<12;i++){
    rod(iron,.055,C(1.2,i*PI/6,.15),C(1.55,i*PI/6,.15));
    const a=(i-6)*PI/12;
    b.face(iron,C(1.9,a,0),C(1.9,a+PI/12,0),C(1.9,a+PI/12,.4),C(1.9,a,.4));
  }
  rod(iron,.08,C(0,0,.2),C(.95,1.75,.2));
  rod(iron,.06,C(0,0,.23),C(1.45,2.4,.23));
  drum(F+.2,20.67,Z,.1,.16,gold,8);
}

function lanzo({b,slab,arch,drum,marble,stone,iron,shadow,slate}) {
  const wall='#d9cfb9', grey='#a69e8f', roof='#85877b', bronze='#6b5a36';
  const tx=7, tz=7.6, S=[-1,1];
  const arc=(r,y,n,span)=>Array.from({length:n+1},(_,i)=>[r*Math.cos(i*span/n),y+r*Math.sin(i*span/n)]);
  // P maps (along, up, inward) onto a wall plane
  const poly=(P,c,pts,d)=>b.face(c,...pts.map(p=>P(...p,d)));
  const disc=(P,c,y,r,d)=>poly(P,c,arc(r,y,16,2*Math.PI).slice(1),d);
  const pierced=(P,c,w,y,spring,r,top)=>{
    for(const s of S) poly(P,c,[[s*w,y],[s*r,y],[s*r,top],[s*w,top]],0);
    const a=[[r,y],...arc(r,spring,8,Math.PI),[-r,y]];
    a.slice(1).forEach((q,i)=>{
      const p=a[i];
      b.face(c,P(...p,0),P(...q,0),P(...q,.5),P(...p,.5));
      if(i&&i<9) poly(P,c,[p,q,[q[0],top],[p[0],top]],0);
    });
  };
  // Nave, rubble plinth, slab roof and polygonal apse
  slab(wall,0,-1,0,14,14,24);
  slab(stone,0,-1,0,14.2,4,23.8);
  b.face(wall,[-7,13,-12],[7,13,-12],[0,17,-12]);
  for(const s of S){
    const e=s*7.6;
    b.face(roof,[0,17.15,-12.8],[e,12.8,-12.8],[e,12.8,12],[0,17.15,12]);
    b.face(roof,[0,17.15,12],[e,12.8,12],[s*3.6,12.8,15]);
    b.rod(slate,.12,[0,17.05,-12.8],[e,12.7,-12.8]);
    b.rod(iron,.1,[e,12.7,-12.8],[e,12.7,12]);
    for(let i=1;i<7;i++) b.rod(slate,.04,[s*i,17.16-i*.572,-12.8],[s*i,17.16-i*.572,12]);
    [3.5,.2,-3.2,-6.7,-10].forEach((z,i)=>{
      arch(s*7.03,5.9,z,2.4,1.2,true,marble);
      arch(s*7.06,6,z,1.9,.95,true);
      if(i<3) slab(shadow,s*7,10.5,z,.08,.9,.2);
    });
    for(const z of [2.1,-5.1]) b.rod(iron,.08,[s*7.2,0,z],[s*7.2,12.6,z]);
    const C=(u,y,d)=>[s*(5.2-.811*u-.585*d),y,13.3+.585*u-.811*d];
    poly(C,wall,[[-2.22,-1],[2.22,-1],[2.22,13],[-2.22,13]],0);
    poly(C,stone,[[-2.25,-1],[2.25,-1],[2.25,3],[-2.25,3]],-.06);
    for(const [c,r,d] of [[marble,.8,-.03],[shadow,.55,-.06]])
      poly(C,c,[[-r,3.6],...arc(r,6,8,Math.PI),],d);
  }
  slab(wall,0,-1,14.5,6.8,14,.2);
  slab(stone,0,-1,14.55,6.8,4,.24);
  b.face(roof,[0,17.15,12],[-3.6,12.8,15],[3.6,12.8,15]);
  // Plain gable front with arched covered passage
  disc((x,y)=>[x,y,-12.04],shadow,14.2,.65);
  arch(0,9,-12.04,1.2,2.4);
  arch(0,0,-12.04,1.9,3.6);
  for(const s of S){
    pierced((u,y,d)=>[s*(2.6-d),y,u-13.9],wall,1.9,-1,3.6,1.45,6.6);
    b.face(roof,[0,8.25,-12],[s*3,6.45,-12],[s*3,6.45,-16],[0,8.25,-16]);
  }
  slab(wall,0,-1,-15.9,5.2,7.6,.2);
  b.face(wall,[-2.6,6.6,-15.9],[2.6,6.6,-15.9],[0,8.1,-15.9]);
  // Columned side porch
  slab(stone,8.5,-.5,.1,3,.65,4.8);
  slab(stone,7.1,.15,.1,.24,3.3,2.3);
  slab(shadow,7.12,.15,.1,.28,3,1.7);
  for(const s of S){
    const z=.1+s*1.8, q=.1+s*2.5;
    drum(9.4,.15,z,.2,3.3,stone);
    slab(stone,9.4,3.4,z,.55,.2,.55);
    slab(wall,8.3,3.6,z,2.4,.4,.4);
    b.face(roof,[7,5.5,.1],[10.1,5.5,.1],[10.1,3.95,q],[7,3.95,q]);
    b.rod(slate,.08,[10.1,5.5,.1],[10.1,3.95,q]);
  }
  slab(wall,9.5,3.6,.1,.38,.4,4);
  b.face(wall,[9.67,4,-2],[9.67,4,2.2],[9.67,5.3,.1]);
  disc((u,y)=>[9.71,y,.1+u],shadow,4.5,.24);
  // Tower: paired openings below an open belfry
  slab(grey,tx,-1,tz,5.2,24.2,5.2);
  slab(stone,tx,-1,tz,5.4,3.4,5.4);
  for(const [y,w] of [[18.2,5.6],[23.05,5.5],[28,6]]) slab(stone,tx,y,tz,w,.25,w);
  for(const [i,k] of [[1,0],[-1,0],[0,1],[0,-1]]){
    const P=(u,y,d)=>[tx+i*(2.6-d)+k*u,y,tz+k*(2.6-d)+i*u];
    pierced(P,grey,2.6,23.2,25.9,.95,28);
    for(const u of [-.55,.55]){
      const [x,,z]=P(u,0,-.04);
      arch(x,19.2,z,.9,2.3,!!i);
    }
    const [cx,,cz]=P(0,0,0), [x,,z]=P(0,0,1.1);
    drum(cx,19.2,cz,.13,1.8,marble,8);
    for(const [y,r,h] of [[24.1,.6,.2],[24.3,.46,.45],[24.75,.32,.35]]) drum(x,y,z,r,h,bronze);
    b.rod(iron,.08,[x,25,z],[x,25.9,z]);
    b.rod(iron,.08,P(-1.4,25.9,1.1),P(1.4,25.9,1.1));
    b.face(slate,P(-2.1,28.25,.5),P(2.1,28.25,.5),[tx,32.9,tz]);
  }
  // Clock beneath projecting hood, piazza side
  const K=(u,y,d=0)=>[9.72+d,y,tz-u];
  slab(slate,10,17.85,tz,.9,.16,3.6);
  slab('#c58e70',9.6,14.7,tz,.1,2.9,2.8);
  disc(K,marble,16.15,1.15,0);
  for(const [u,v] of arc(1,0,12,2*Math.PI).slice(1)) b.rod(iron,.03,K(u*.9,16.15+v*.9),K(u*1.05,16.15+v*1.05));
  for(const [u,y] of [[.75,15.75],[-.42,16.5]]) b.rod(iron,.04,K(0,16.15,.04),K(u,y,.04));
  for(const [y,u] of [[13,-.8],[13,.8],[8,0]]) slab(shadow,9.6,y,tz+u,.08,.9,.2);
  drum(tx,32.8,tz,.2,.35,iron);
  b.rod(iron,.05,[tx,33.1,tz],[tx,34,tz]);
  b.rod(iron,.05,[tx,33.7,tz-.3],[tx,33.7,tz+.3]);
}

function casasco({b,slab,arch,hip,drum,marble,stone,iron,shadow,gold,slate}) {
  const green='#a4ac9a', cream='#d9cfb1', grey='#979b99', rubble='#8f897d', clay='#bd8f7a';
  const {PI,sin,cos}=Math, T=9.7, Z=-8;
  const pair=f=>[-1,1].forEach(f);
  // Relief projects d from the facade wall
  const R=(c,x,y,w,h,d)=>slab(c,x,y,-12-d/2,w,h,d);
  const prism=(c,p,d,e,m=(u,y,z)=>[u,y,z])=>{
    for(const z of [d,e]) b.face(c,...p.map(q=>m(...q,z)));
    p.forEach((q,i)=>{
      const r=p[(i+1)%p.length];
      b.face(c,m(...q,d),m(...r,d),m(...r,e),m(...q,e));
    });
  };
  const rake=(c,w,y,h,t,d,e)=>pair(s=>prism(c,[[s*w,y],[0,y+h],[0,y+h-t],[s*w*(1-t/h),y]],d,e));
  // Masonry above an open round arch
  const spandrel=(y,r,top,c,d,e,m)=>{
    for(let i=0;i<8;i++){
      const [p,q]=[i,i+1].map(j=>[r*cos(j*PI/8),y+r*sin(j*PI/8)]);
      prism(c,[p,q,[q[0],top(q[0])],[p[0],top(p[0])]],d,e,m);
    }
  };
  const disc=(c,x,y,z,r)=>b.face(c,...Array.from({length:24},(_,i)=>[x+r*cos(i*PI/12),y+r*sin(i*PI/12),z]));

  // Nave, flank, conjectural chancel
  slab(rubble,0,-1,0,14,15.4,24);
  prism(rubble,[[-7,14.4],[7,14.4],[0,17.4]],11,12);
  rake(slate,7.6,14.35,3.25,.3,-11.9,12.3);
  slab(rubble,0,-1,13,8,11,3);
  hip(0,10,12.8,8.8,4.2,1.8,slate);
  for(const z of [0,6]) pair(s=>arch(s*7.03,8,z,1.6,3,true));

  // Portal, balcony, niche backing
  R('#40342b',0,0,2.3,3.4,.06);
  R(grey,0,3.4,2.3,2.5,.5);
  R(cream,0,4.9,2.3,.8,.6);
  R(marble,0,3.4,3.3,.5,.7);
  R(stone,0,4.1,3.9,.25,1.1);
  R(grey,0,5.9,6.7,.35,.8);
  R(green,0,6.25,14,6.35,.3);
  spandrel(9.3,.8,x=>11.3-Math.abs(x)*.6,grey,-12.7,-12.3);
  rake(grey,3.1,9.55,1.95,.3,-13,-12.3);
  pair(s=>{
    R(grey,s*5.25,-1,3.5,6.9,.8);
    R(grey,s*2.3,-1,2.4,5.7,.5);
    R(stone,s*5.25,-1,3.7,2.1,.9);
    for(const y of [1.8,2.6,3.4]) R(shadow,s*5.25,y,3.5,.04,.82);
    R(grey,s*5.25,4.4,3.7,.3,1);
    R(marble,s*1.4,-1,.5,4.4,.7);
    R(grey,s*5.25,5.9,3.8,.35,1.1);
    for(const x of [1.8,2.3,2.8]) drum(s*x,4.7,-12.3,.15,1.2,cream,8);
    // Paired Ionic pilasters
    for(const x of [4,6.35]){
      R(cream,s*x,6.25,.9,5.8,.65);
      R(marble,s*x,12.05,1.1,.4,.75);
      pair(t=>b.rod(marble,.2,[s*x+t*.45,12.1,-12.4],[s*x+t*.45,12.1,-12.85]));
    }
    // Niche piers, leaded lights
    for(const x of [1,2.6]) R(grey,s*x,6.25,.4,2.95,.8);
    R('#344b55',s*1.8,6.6,1,2.3,.36);
    R(grey,s*1.85,9.2,2.1,.35,.95);
    prism(grey,[[s*.8,9.55],[s*2.9,9.55],[s*.8,10.82]],-12.7,-12.3);
  });
  // San Maurizio, arm raised
  R(stone,0,6.25,1.1,.45,.9);
  [[.25,.9],[.34,.5],[.26,.7],[.17,.36]].reduce((y,[r,h])=>(drum(0,y,-12.65,r,h,clay,8),y+h),6.7);
  b.rod(clay,.09,[.2,8.6,-12.65],[.35,9.65,-12.7]);

  // Entablature and pediment
  R(cream,0,12.6,14.1,1.6,.6);
  for(let x=-7;x<=7;x+=.5) R(cream,x,13.95,.24,.25,.86);
  R(cream,0,14.2,15.4,.3,1.15);
  prism(green,[[-7.2,14.5],[7.2,14.5],[0,17.4]],-12.4,-12);
  rake(cream,7.8,14.5,3.2,.5,-13.2,-11.8);
  disc(marble,0,15.7,-12.45,.65);
  disc(shadow,0,15.7,-12.48,.48);
  for(let i=0;i<6;i++){
    const x=.4*cos(i*PI/6), y=.4*sin(i*PI/6);
    b.rod(gold,.03,[x,15.7+y,-12.52],[-x,15.7-y,-12.52]);
  }
  slab(stone,0,17.6,-12.5,.3,2.1,.3);
  slab(stone,0,18.8,-12.5,1.3,.3,.26);

  // Tower, set back on viewer's left
  slab(rubble,T,-1,Z,5.6,24,5.6);
  for(let k=0;k<4;k++){
    const c=[1,0,-1,0][k], s=[0,1,0,-1][k];
    const m=(u,y,d)=>[T+u*c+d*s,y,Z+u*s-d*c];
    const [px,,pz]=m(1.95,0,1.95), [bx,,bz]=m(0,0,1.6);
    slab(rubble,px,23,pz,1.7,4,1.7);
    spandrel(25.4,1.1,()=>27,rubble,2,2.8,m);
    // Bell, yoke, swinging wheel
    [[.72,.22],[.57,.6],[.38,.4]].reduce((y,[r,h])=>(drum(bx,y,bz,r,h,iron),y+h),23.7);
    b.rod(iron,.1,m(-1.15,24.9,1.6),m(1.15,24.9,1.6));
    const p=j=>m(.95,24.8+.9*sin(j*PI/6),2.1+.9*cos(j*PI/6));
    for(let i=0;i<12;i++) b.rod(iron,.04,p(i),p(i+1));
  }
  slab(rubble,T,27,Z,5.6,1,5.6);
  slab('#c9a681',T,28,Z,6.4,.8,6.4);
  hip(T,28.8,Z,7.4,7.4,1.7,slate);
  b.rod(iron,.06,[T,30.4,Z],[T,32,Z]);
  b.rod(iron,.06,[T-.5,31.4,Z],[T+.5,31.4,Z]);

  // Clock, hood, irregular openings
  disc(marble,T,21.2,-10.84,1.35);
  const hand=(a,r,q)=>b.rod(iron,.04,[T-r*sin(a),21.2+r*cos(a),-10.9],[T-q*sin(a),21.2+q*cos(a),-10.9]);
  for(let i=0;i<12;i++) hand(i*PI/6,1,1.2);
  hand(4.55,0,.7);
  hand(4.29,0,1.1);
  pair(s=>prism(stone,[[T,22.7],[T+s*1.6,22.5],[T+s*1.6,22.65],[T,22.9]],-11.4,-10.8));
  arch(T,17.2,-10.84,1.1,2.1);
  slab(shadow,T,14.2,-10.8,.45,1.6,.08);
}

function sanFedele({b,slab,arch,hip,drum,marble,stone,iron,shadow,gold,slate}) {
  const plaster='#aaa598', trim='#8f8b81';
  // Wall frame: u along, v up, d outward
  const frame=(x,z,h,nx,nz)=>(u,v,d=0)=>[x-nz*u+nx*(h+d),v,z+nx*u+nz*(h+d)];
  const quad=(c,P,u,v,U,V,d=0)=>b.face(c,P(u,v,d),P(U,v,d),P(U,V,d),P(u,V,d));
  const ring=(r,y,n=24)=>Array.from({length:n},(_,i)=>[r*Math.cos(i*Math.PI/12),y+r*Math.sin(i*Math.PI/12)]);
  const disc=(c,P,u,y,r,d)=>b.face(c,...ring(r,y).map(q=>P(u+q[0],q[1],d)));
  // Wall with a real arched hole and reveal
  const hole=(c,P,w,y0,y1,r,sill,spring,d,e)=>{
    quad(c,P,-w,y0,-r,y1,d); quad(c,P,r,y0,w,y1,d);
    if(sill>y0) quad(c,P,-r,y0,r,sill,d);
    const a=[[r,sill],...ring(r,spring,13),[-r,sill]];
    a.slice(1).forEach((q,i)=>{const p=a[i];
      b.face(c,P(...p,d),P(...q,d),P(...q,e),P(...p,e));
      if(i&&i<13) b.face(c,P(...p,d),P(...q,d),P(q[0],y1,d),P(p[0],y1,d));});
  };
  const cross=(x,y,z)=>{b.rod(iron,.06,[x,y,z],[x,y+1.6,z]);b.rod(iron,.06,[x-.5,y+1.1,z],[x+.5,y+1.1,z]);};

  // Nave and slate gable
  const F=frame(0,0,12,0,-1);
  hole(stone,F,7,-1,14.5,3.1,-1,6,0,-.4);
  for(const s of [-1,1]){
    quad(stone,frame(0,0,7,s,0),-12,-1,12,14.5);
    b.face(s<0?stone:plaster,[-7,14.5,12*s],[7,14.5,12*s],[0,18.7,12*s]);
    const p=(x,h,z)=>[s*x,18.75-.6*x+h,z], f=-12.5, k=12.4;
    for(const h of [0,.3]) b.face(slate,p(0,h,f),p(7.6,h,f),p(7.6,h,k),p(0,h,k));
    for(const z of [f,k]) b.face(slate,p(0,0,z),p(7.6,0,z),p(7.6,.3,z),p(0,.3,z));
    b.face(slate,p(7.6,0,f),p(7.6,.3,f),p(7.6,.3,k),p(7.6,0,k));
    slab(marble,s*4.7,11.4,-12.02,1.2,1.2,.16); disc(shadow,F,s*4.7,12,.42,.14);
  }
  quad(plaster,frame(0,0,12,0,1),-7,-1,7,14.5);
  for(let y=1;y<14;y+=1) for(const s of [-1,1]) b.rod(trim,.025,[s*7,y,-12],[s*(y<10?4:0),y,-12]);
  quad(shadow,F,-.15,15.2,.15,17,.05); quad(shadow,F,-.85,16,.85,16.3,.08); cross(0,19,-12.2);

  // Projecting portal with stepped orders and colonnettes
  slab(trim,0,9.6,-12.4,8.5,.28,1);
  for(let i=0;i<4;i++){
    const r=3.1-i*.45,d=.5-i*.45;
    hole(i%2?stone:marble,F,i?r+.45:4,-1,i?6.45+r:9.6,r,-1,6,d,d-.45);
    for(const s of [-1,1]){
      if(!i) b.face(marble,F(4*s,-1),F(4*s,9.6),F(4*s,9.6,d),F(4*s,-1,d));
      if(i<3){const [x,,z]=F(s*(r-.2),0,d-.25);
        b.rod(marble,.15,[x,.2,z],[x,5.5,z]); slab(trim,x,5.5,z,.45,.43,.43);}
    }
  }
  arch(0,-1,-10.7,3.5,8.75,false,marble);
  quad('#4b3020',F,-1.2,.2,1.2,5.1,-1.22); slab(trim,0,5.1,-10.8,3.1,.35,.3);
  arch(0,5.5,-10.78,2.8,1.4,false,'#647f91');
  for(const u of [-.7,0,.7]) disc(gold,F,u,6,.25,-1.16);
  slab(stone,0,-1,-12.2,7.4,1.15,2.8);

  // Plaster chapels, sloping slate roofs
  const wing=(s,x,z0,z1,h,rise)=>{
    const z=(z0+z1)/2,y=h+.25,X=s*(x+.4),i=s*6.9;
    slab(plaster,s*(x+6.5)/2,-1,z,x-6.5,h+1,z1-z0); slab(trim,s*(x+6.7)/2,h,z,x-6.3,.23,z1-z0+.4);
    const a=[X,y,z0-.4],c=[X,y,z1+.4],e=[i,y+rise,z0+1.3],f=[i,y+rise,z1-1.3];
    b.face(slate,a,c,f,e); b.face(slate,a,e,[i,y,z0-.4]); b.face(slate,c,f,[i,y,z1+.4]);
  };
  wing(-1,10.2,-2.8,2,10.5,1.5); wing(-1,9.4,2,5,8.4,.9); wing(-1,14.3,5,11.4,7,2);
  wing(1,11,-4,2.7,10.5,1.8); wing(1,14.2,5,11.4,6.2,1.8);
  arch(9.2,6,-4.08,1.2,2.8); arch(-11.8,4.3,4.92,2,1); arch(-14.38,4.3,8.2,2,1,true);
  for(const x of [-12.5,-8.7,8.7,12.2]) arch(x,4,11.48,2,1);
  for(const x of [-12.5,12.2]){slab(marble,x,0,11.42,1.7,3.1,.16);slab('#4b3020',x,0,11.5,1.2,2.8,.14);}
  for(const [z,y] of [[-8,4],[-5,7.5]]){slab(trim,-7,y-.15,z,.2,2.5,1.5);slab(shadow,-7.1,y,z,.12,2.2,1.2);}

  // Broad curved apse
  const C=(i,o,y)=>[(6+o)*Math.cos(i*Math.PI/20),y,12+(2.5+o)*Math.sin(i*Math.PI/20)];
  for(let i=0;i<20;i++){
    for(const [c,o,y,Y] of [[plaster,0,-1,13],[trim,.12,-1,1],[trim,.3,12.9,13.3]]) b.face(c,C(i,o,y),C(i+1,o,y),C(i+1,o,Y),C(i,o,Y));
    b.face(slate,C(i,.38,13.3),C(i+1,.38,13.3),[0,16,12]);
  }
  slab(trim,0,-1,14.48,.8,13.9,.3);
  for(const m of [6,14]) b.face(shadow,...[-1.5,-1.2,-.7,0,.7,1.2,1.5].map(q=>C(m+q,.09,9.4+Math.sqrt(1-q*q/2.25))));

  // Campanile, viewer left
  const x=9.3,z=5.5;
  slab(stone,x,-1,z,5.4,25.6,5.4);
  for(const y of [19.8,24.45]) slab(trim,x,y,z,5.65,.2,5.65);
  for(const [nx,nz] of [[0,-1],[-1,0],[0,1],[1,0]]){
    const P=frame(x,z,2.7,nx,nz),[X,,Z]=P(0,0,-.9);
    hole(stone,P,2.7,24.6,30,.95,25.6,28.4,0,-.7); quad(shadow,P,-.12,17.6,.12,18.7,.05);
    drum(X,26.3,Z,.62,.18,'#4b5749'); drum(X,26.48,Z,.45,.75,'#59675a');
    b.rod(iron,.09,P(-1.1,27.4,-.9),P(1.1,27.4,-.9));
    if(nx>0) continue; // outer face: no clock evidence
    disc(trim,P,0,22.2,1.35,.06); disc('#e8e6dc',P,0,22.2,1.25,.12);
    const mark=(a,r,q)=>b.rod(shadow,.04,...[r,q].map(k=>P(-k*Math.sin(a),22.2+k*Math.cos(a),.17)));
    for(let i=0;i<12;i++) mark(i*Math.PI/6,.92,1.13);
    mark(2.27,0,.65); mark(2.09,0,1);
  }
  slab(trim,x,30,z,6.3,.2,6.3); slab(slate,x,30.2,z,6.8,.16,6.8);
  hip(x,30.36,z,6.8,6.8,1.1,slate); cross(x,31.4,z);
}

// Churchyard limits in local metres, then the number of stair flights.
const churches={
  Dizzasco:[dizzasco,-14,14,-16,12.5,1],
  Schignano:[schignano,-15,13,-14,15,3],
  Pigra:[pigra,-12,8,-16,12.5,1],
  "Lanzo d'Intelvi":[lanzo,-8,11,-16.5,15,1],
  "Casasco d'Intelvi":[casasco,-9,13,-13.5,15,2],
  'San Fedele Intelvi':[sanFedele,-15,15,-14,15,1]
}

export default Object.fromEntries(inland.filter(plan=>plan.parish).map(({name,parish})=>{
  const [model,...yard]=churches[name]
  return [name,{landmarks(kit){
    const level=churchyard(kit,parish,...yard)
    model(kit)
    kit.finish(parish.title,parish.x,level,parish.z)
  }}]
}))
