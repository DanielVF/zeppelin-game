import test from 'node:test'
import assert from 'node:assert/strict'
import {start,operate} from '../src/simulation.js'
import {createFlightControls} from '../src/flightControls.js'
import {stickValue} from '../src/gamepad.js'
import {checkpoint,restore} from '../src/checkpoint.js'

const pilot={id:'a',station:5},other={id:'b',station:2}
const bind=(surface,value=0)=>({type:'bind',surface,value})

test('centred sticks, inversion, dead zone and unplugged axes',()=>{
 assert.equal(stickValue(.07,false),0)
 assert.equal(stickValue(-1,true),1)
 assert.equal(stickValue(2,true),-1)
 assert.equal(stickValue(undefined,false),null)
})

test('split control blocks orders and manual station inputs, leaving other systems live',()=>{
 const s=start(),c=createFlightControls()
 const act=(station,type,value)=>operate(s,station,{type,value},c.bindings)
 c.command(s,pilot,bind('rudder',.5),0)
 c.command(s,other,bind('rudder',1),0)
 const heading=s.target
 act(1,'order',90)
 act(2,'target',30)
 act(2,'free',0)
 act(2,'nudge',1)
 assert.deepEqual([s.target,s.freeHelm,s.rudder],[heading,true,.5])
 act(1,'course',850)
 c.command(s,other,bind('elevator',-.5),0)
 act(1,'course',900)
 act(3,'free',0)
 act(3,'elevator',0)
 act(3,'dump',0)
 assert.deepEqual([s.height,s.freePitch,s.elevator,s.ballast[0]],[850,true,-.5,1080])
 c.leave(s,pilot.id)
 assert.equal(s.freeHelm,false)
 assert.equal(s.rudder,0)
 assert.equal(s.freePitch,true)
 act(1,'order',90)
 assert.equal(s.target,90)
})

test('only owner, host or captain can release and old packets cannot retake control',()=>{
 const s=start(),c=createFlightControls()
 c.command(s,pilot,bind('rudder'),0)
 const cmd={surface:'rudder',token:c.bindings.rudder.token,type:'unbind'}
 c.command(s,other,cmd,1)
 c.command(s,other,{...cmd,type:'stick',value:1},2)
 assert.equal(s.rudder,0)
 assert.equal(s.freeHelm,true)
 c.command(s,{...other,station:1},cmd,3)
 assert.equal(c.bindings.rudder,null)
 c.command(s,pilot,bind('rudder',-.25),4)
 c.command(s,pilot,{...cmd,type:'stick',value:1},5)
 c.command(s,pilot,cmd,6)
 assert.equal(s.rudder,-.25)
 c.command(s,{id:'host'},{...cmd,token:c.bindings.rudder.token},7)
 assert.equal(s.freeHelm,false)
})

test('both axes can belong to one player and expire separately, even when paused',()=>{
 const s=start(),c=createFlightControls()
 c.command(s,pilot,bind('rudder',1),0)
 c.command(s,pilot,bind('elevator',1),0)
 const saved=restore(checkpoint({...s,bindings:c.bindings},{station:1,external:false,bridgeX:0,bridgeZ:4,yaw:0,pitch:0,zoom:1}))
 assert.equal(saved.flight.freeHelm,false)
 assert.equal(saved.flight.elevator,0)
 s.paused=true
 c.command(s,pilot,{surface:'rudder',type:'stick',token:c.bindings.rudder.token,value:0},1500)
 c.expire(s,2100)
 assert.equal(s.freeHelm,true)
 assert.equal(s.freePitch,false)
 c.expire(s,3501)
 assert.equal(s.freeHelm,false)
})

test('wheels follow independent axis commands before the control surfaces move',async()=>{
 const {helmRotation}=await import('../src/bridgeStations.js')
 const {wheelAngle}=await import('../src/altitude.js')
 const s=start(),c=createFlightControls()
 c.command(s,pilot,bind('rudder',.5),0)
 c.command(s,pilot,bind('elevator',-.5),0)
 assert.equal(helmRotation(s),-Math.PI/2)
 assert.equal(wheelAngle(s),-13)
 c.leave(s,pilot.id)
 assert.equal(helmRotation(s),-Math.PI*s.rudderAngle/26)
 assert.equal(wheelAngle(s),s.elevatorAngle)
})
