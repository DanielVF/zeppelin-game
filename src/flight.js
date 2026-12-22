import {cabAltitude} from './cab.js'
// SI units, body axes forward / starboard / down. Cockpit angles in degrees.
const rad=Math.PI/180
const {sin,cos,abs,hypot,min,max,exp}=Math
const limit=(x,b)=>max(-b,min(b,x))
const wrap=x=>(x%360+360)%360
const airR=287.05, hydrogenR=4124, capacity=22000/12
// A slow pressure system and a moving temperature field over the lake.
// Dry-air lapse-rate atmosphere, referenced to the lake surface.
export function atmosphere(east,north,height,time){
 const base=288.15+1.6*sin(north/14000+time/3800)+.8*cos(east/7000-time/2400)
 const seaLevel=101325+850*sin(east/32000+north/46000-time/7200)
 const temperature=base-.0065*height
 const pressure=seaLevel*(temperature/base)**5.256
 return {temperature,pressure,density:pressure/(airR*temperature)}
}

export function flightState(height,east=0,north=0,time=0){
 const gas=21600/(hydrogenR/airR-1)/12
 const {temperature,pressure,density}=atmosphere(east,north,height,time)
 return {gas:Array(12).fill(gas),gasTemp:Array(12).fill(temperature),
   gasVolume:Array(12).fill(gas*hydrogenR*temperature/pressure),
   temperature,pressure,density,mass:21600+12*gas,
   freeHelm:false,freePitch:false,attack:0,slip:0,pitchRate:0,rollRate:0,yawRate:0,
   rudderAngle:0,elevatorAngle:0,staticLift:0}
}

// Positions in metres from the envelope centre. Keep the centre of gravity
// below the lift line so that a displacement starts a damped pendulum swing.
function balance(s,dt,solarGain){
 let mass=0,mx=0,mz=0,lift=0,lx=0
 function weight(kg,x,z){
   mass+=kg;mx+=kg*x;mz+=kg*z
 }
 weight(17000,0,1.6)
 weight(600,15,14)
 weight(s.fuel,-5,8)
 weight(s.cargo,34,14)
 weight(s.ballast[0],43,10)
 weight(s.ballast[1],-43,10)
 for(let i=0;i<12;i++){
   const x=55-10*i,h=s.alt+x*sin(s.pitch*rad)
   const temp=s.temperature-.0065*(h-s.alt),pressure=s.pressure*(temp/s.temperature)**5.256
   s.gasTemp[i]+=(temp+solarGain-s.gasTemp[i])*(1-exp(-dt/65))
   const specific=hydrogenR*s.gasTemp[i]/pressure
   s.gas[i]=min(s.gas[i],capacity/specific)
   const volume=s.gasVolume[i]=s.gas[i]*specific
   const displaced=volume*pressure/(airR*temp)
   lift+=displaced;lx+=displaced*x
   weight(s.gas[i],x,0)
 }
 s.mass=mass
 s.staticLift=lift-mass
 return {mass,cx:mx/mass,cz:mz/mass,lift,bx:lx/max(1,lift)}
}

export function advance(s,dt,axes,air,engines){
 const {forward:F,right:R,down:D}=axes
 Object.assign(s,atmosphere(s.east,s.north,s.alt,s.time))
 const {mass,cx,cz,lift,bx}=balance(s,dt,air.solarGain??0)
 const rho=s.density
 const h=s.heading*rad
 // Carry inertial momentum through changes in wind and heading. Store the
 // horizontal air velocity as longitudinal speed and signed leeway.
 const old=s.wind??air.wind,w=s.wind=air.wind
 let ve=old.east+sin(h)*s.speed+cos(h)*s.slip
 let vn=old.north+cos(h)*s.speed-sin(h)*s.slip
 const project=a=>(ve-w.east)*a[0]+(vn-w.north)*a[1]+(s.vz-w.up)*a[2]
 const u=project(F),v=project(R),d=project(D)
 s.attack=hypot(u,d)<.2?0:Math.atan2(d,u)/rad
 const weight=mass*9.81
 let fx=-weight*F[2],fy=-weight*R[2],fz=-weight*D[2],L=0,M=0,N=0
 function force(x,y,z,a,b,c){
   fx+=a;fy+=b;fz+=c
   L+=y*c-(z-cz)*b
   M+=(z-cz)*a-(x-cx)*c
   N+=(x-cx)*b-y*a
 }
 const buoyancy=lift*9.81
 force(bx,0,0,buoyancy*F[2],buoyancy*R[2],buoyancy*D[2])
 const thrust=engines.map(power=>power*174)
 thrust.forEach((t,i)=>force(i%2?-21:19,i<2?-13.5:13.5,8.8,t,0,0))

 // Bounded servos. The assistants can move the hinges only.
 const error=wrap(s.target-s.heading+180)-180
 const steer=limit(error*1.48,27)-3*s.rate
 const climb=limit((s.height-cabAltitude(s))*.075,3)
 const trim=thrust.reduce((a,b)=>a+b,0)*.000047
 const plane=2.1*(climb*3.2-s.pitch)+3*(climb-s.vz)-4*s.pitchRate-trim
 // Ease automatic corrections into the existing hinge rate limit. Manual
 // inputs still get the full slew rate, including when centring the wheel.
 const move=(angle,input,free,command,lag)=>{
   const manual=free||input!==0
   const delta=limit(manual?26*input:command,26)-angle
   return angle+limit(manual?delta:delta*(1-exp(-dt/lag)),24*dt)
 }
 s.rudderAngle=move(s.rudderAngle,s.rudder,s.freeHelm,steer,.38)
 s.elevatorAngle=move(s.elevatorAngle,s.elevator,s.freePitch,plane,.45)

 // Hull strips see different flow from rotation and wind shear.
 const yaw=(s.yawRate-air.yaw)*rad,pitch=(s.pitchRate-air.pitch)*rad
 const roll=(s.rollRate-air.roll)*rad
 force(0,0,0,-rho*u*(1430+11*abs(u)+360*exp(-u*u/9)),0,0)
 const cross=a=>-.5*rho*350*a*(.62*abs(u)+1.1*abs(a))
 for(const x of [-55,-33,-11,11,33,55]){
   force(x,0,0,0,cross(v+x*yaw),cross(d-x*pitch))
 }
 L-=roll*(420000+60000*abs(u))

 // Each half-tail sees local incidence and a fraction of the propeller
 // slipstream on its side. Reverse blows forward, away from the fins.
 const wash=i=>Math.sqrt(max(0,thrust[i])*2/(rho*50))
 const port=.22*wash(0)+.4*wash(1),starboard=.22*wash(2)+.4*wash(3)
 function foil(axial,normal,angle){
   const speed=hypot(axial,normal)
   if(!speed)return [0,0]
   // Finite-span lift rolls off after stall. Blend toward flat-plate
   // behaviour at broadside and resolve lift perpendicular to local flow.
   const alpha=Math.atan2(normal,axial)+angle*rad*.52
   const separation=sin(alpha)**2
   const q=.5*rho*95*speed**2
   const lift=q*sin(2*alpha)*(.6+1.1/(1+7*separation))
   const drag=q*(.025+1.25*separation)
   return [(lift*normal-drag*axial)/speed,(-lift*axial-drag*normal)/speed]
 }
 for(const side of [-1,1]){
   const arm=side*11
   const [drag,y]=foil(u+(.33+.17*side)*(port+starboard),v-63*yaw-arm*roll,s.rudderAngle)
   force(-63,0,arm,drag,y,0)
   const [loss,z]=foil(u+(side<0?port:starboard),d+63*pitch+arm*roll,-s.elevatorAngle)
   force(-63,arm,0,loss,0,z)
 }

 // Effective inertias include entrained air, especially broadside.
 const ax=fx/mass,ay=fy/(mass*1.65),az=fz/(mass*1.65)
 const accel=i=>F[i]*ax+R[i]*ay+D[i]*az
 ve+=accel(0)*dt
 vn+=accel(1)*dt
 s.vz+=accel(2)*dt
 s.rollRate+=L*dt/(mass*115*rad)
 s.pitchRate+=M*dt/(mass*1850*rad)
 s.yawRate+=N*dt/(mass*1850*rad)
 // Body-axis rates rotate with the gondola. Resolve into compass and
 // horizon rates before updating attitude, particularly in a bank.
 const bank=s.roll*rad,tilt=s.pitch*rad
 s.rate=(s.pitchRate*sin(bank)+s.yawRate*cos(bank))/max(.1,cos(tilt))
 s.roll+=(s.rollRate+s.rate*sin(tilt))*dt
 s.pitch+=(s.pitchRate*cos(bank)-s.yawRate*sin(bank))*dt
 s.heading=wrap(s.heading+s.rate*dt)
 const heading=s.heading*rad
 s.speed=(ve-w.east)*sin(heading)+(vn-w.north)*cos(heading)
 s.slip=(ve-w.east)*cos(heading)-(vn-w.north)*sin(heading)
 s.groundSpeed=hypot(ve,vn)
 s.estimate[0]+=(ve-w.east)*dt;s.estimate[1]+=(vn-w.north)*dt
 s.east+=ve*dt;s.north+=vn*dt;s.alt+=s.vz*dt
}
