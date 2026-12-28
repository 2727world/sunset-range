import test from 'node:test';
import assert from 'node:assert/strict';
import {controls,steer,followAngle,wrapAngle} from '../public/core/steering.js';
import {createSave,action,tick} from '../public/core/life.js';
import {validSave} from '../public/core/save.js';
const move=(k=[],x=0,y=0)=>controls(new Set(k),{x,y});

test('turning changes the next forward direction, not position or speed',()=>{
 const turn=steer(0,move(['KeyD']),Math.PI/2/2.64);
 assert.equal(Math.hypot(turn.x,turn.z),0);
 assert.ok(Math.abs(turn.angle+Math.PI/2)<1e-12);
 const step=steer(turn.angle,move(['KeyW']),1);
 assert.ok(step.x>.999&&Math.abs(step.z)<1e-9);
 const reverse=steer(step.angle,move(['KeyS']),1);
 assert.ok(reverse.x<-.6&&reverse.angle===step.angle);
 const strafe=steer(0,move(['KeyW','KeyR']),1);
 assert.ok(strafe.x>0&&strafe.z<0&&Math.hypot(strafe.x,strafe.z)<=1);
});
test('steady analog input, keyboard aliases, angular wrap and frame rates',()=>{
 const analog=move([],.12,-.99);
 assert.equal(analog.right,0);assert.ok(analog.forward>.97);
 assert.deepEqual(move(['ArrowUp']),move(['ArrowUp','KeyW']));
 assert.equal(move(['KeyD'],1,-1).right,1);
 for(const hz of [30,60,120]){
  let a=0;
  for(let i=0;i<hz*7;i++)a=steer(a,move(['KeyA']),1/hz).angle;
  assert.ok(Math.abs(a-wrapAngle(7*2.64))<1e-10);
 }
 assert.ok(Math.abs(followAngle(3.13,-3.13,1/24))>3.1);
});
test('a close-up rider can pivot, back up and resume a normal waypoint',()=>{
 const s=createSave(82);
 assert.equal(action(s,{op:'turnout'}),'');
 assert.equal(action(s,{op:'unlatch'}),'');
 const me=s.outing.riders[0],x=me.x,z=me.z;
 assert.ok(action(s,{op:'lead',x,z,value:100}));
 assert.equal(action(s,{op:'lead',x,z,value:-Math.PI/2}),'');
 tick(s,.2);assert.equal(me.x,x);assert.equal(me.angle,Math.PI/2);
 assert.equal(action(s,{op:'lead',x:x-1,z,value:-Math.PI/2}),'');
 tick(s,.2);assert.ok(me.x<x);assert.equal(me.angle,Math.PI/2);
 assert.ok(validSave(s));
 assert.equal(action(s,{op:'lead',x:0,z:0}),'');tick(s,1);
 assert.ok(me.z<z&&me.heading==null);
});
