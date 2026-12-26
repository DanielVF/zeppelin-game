// Signed shaft speed as a fraction of rated RPM. The telegraph scale
// specifies steady thrust, which varies with the square of prop speed.
const speedFor=power=>Math.sign(power)*Math.sqrt(Math.abs(power)/100)
export const propPower=speed=>100*speed*Math.abs(speed)

export function engineState(throttle){
 return {throttle,drive:[...throttle],propSpeed:throttle.map(speedFor),
   engineLag:[0,0,0,0],gearWait:[0,0,0,0]}
}

// Torque in units of rated shaft torque. The quadratic term is propeller
// drag, the other terms model drivetrain friction. Inertia is the time
// rated torque would take to reach full RPM without drag.
const drag=n=>.7*n*n+.27*n+.03
const inertia=1.1,brakeTorque=.24,shiftSeconds=.75,reactionSeconds=1

function turnProp(s,i,dt){
 const speed=s.propSpeed[i],rpm=Math.abs(speed),order=s.throttle[i]
 if(s.fuel<=0){
   s.drive[i]=s.engineLag[i]=s.gearWait[i]=0
 }else if(order*speed<0){
   // Disengage immediately. Only an opposing order applies the brake.
   s.drive[i]=s.engineLag[i]=0
   const next=rpm-(drag(rpm)+brakeTorque)*dt/inertia
   if(next>0)return Math.sign(speed)*next
   s.gearWait[i]=shiftSeconds
   return 0
 }else if(s.gearWait[i]>0){
   s.gearWait[i]=Math.max(0,s.gearWait[i]-dt)
   if(s.gearWait[i]>0)return 0
   s.drive[i]=order
 }else if(order===s.drive[i]){
   s.engineLag[i]=0
 }else if(s.engineLag[i]>=reactionSeconds-1e-9){
   s.drive[i]=order
   s.engineLag[i]=0
 }else{
   // Take the latest setting after a second. Continuous lever movement
   // and speed-hold corrections mustn't restart the reaction timer.
   s.engineLag[i]=Math.min(reactionSeconds,s.engineLag[i]+dt)
 }

 const target=speedFor(s.drive[i])
 const torque=target===0?0:drag(Math.abs(target))
 const next=rpm+(torque-drag(rpm))*dt/inertia
 if(target===0)return next>0?Math.sign(speed)*next:0
 if(Math.abs(next-Math.abs(target))<.0001)return target
 return Math.sign(target)*next
}

export function advanceEngines(s,dt){
 let load=0
 for(let i=0;i<4;i++){
   s.propSpeed[i]=turnProp(s,i,dt)
   // Scale the steady fuel and heat curves by actual shaft speed.
   // A disconnected propeller can still produce thrust while coasting.
   const power=100*Math.abs(speedFor(s.drive[i])*s.propSpeed[i])
   load+=power
   s.temp[i]+=(25+power*.72-s.temp[i])*dt/25
   if(s.temp[i]>90)s.hot=true
 }
 s.fuel=Math.max(0,s.fuel-load/400*.046*dt)
 return s.propSpeed.map(propPower)
}
