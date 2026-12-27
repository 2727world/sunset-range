import test from 'node:test';
import assert from 'node:assert/strict';
import {newDriver,mowerStep,alignRow} from '../public/core/mower.js';
import {finished,lanes,plotX,plotZ} from '../public/core/farm.js';
import {createSave,action} from '../public/core/life.js';

function travel(s,u,move,n,dt=1/30){
 const commands=[];
 for(let i=0;i<n;i++){
  const cmd=mowerStep(u,s,move,dt,i*dt*1000);
  if(cmd){commands.push(cmd.to);assert.equal(action(s,cmd),'')}
 }
 return commands;
}
const straight={forward:1};
test('a lowered cutter reaches all eight segments at both low and high frame rates',()=>{
 for(const hz of [15,30,60,120]){
  const s=createSave(),u=newDriver(s,0);
  assert.deepEqual(travel(s,u,straight,6*hz,1/hz),[]);
  assert.equal(s.fuel,34);alignRow(u,0);u.low=true;
  assert.deepEqual(travel(s,u,straight,6*hz,1/hz),[0,1,2,3,4,5,6,7]);
  assert.equal(s.farm.rows[0].mask,finished);
  assert.equal(s.fuel,33.2);
  alignRow(u,0);
  assert.deepEqual(travel(s,u,straight,6*hz,1/hz),[]);
 }
});
test('separate seats, turns, brakes, dusk and an empty fuel tank stop the cutter safely',()=>{
 const s=createSave(),u=newDriver(s,1);
 assert.equal(u.x,plotX(1));u.low=true;
 travel(s,u,{right:1},12);
 assert(u.yaw<0);assert.equal(u.speed,0);
 travel(s,u,straight,3);
 assert(u.x>plotX(1));
 mowerStep(u,s,null,.05,100);assert.equal(u.speed,0);
 alignRow(u,2);const start=u.z;
 s.minute=1200;travel(s,u,straight,90);assert.equal(u.z,start);
 s.minute=1199;s.fuel=0;travel(s,u,straight,90);assert.equal(u.z,start);
 s.fuel=.1;assert.deepEqual(travel(s,u,straight,90),[0]);assert.equal(s.fuel,0);
});
test('ignore duplicate network steps, retry a lost step, then fill only the gap on a second pass',()=>{
 const s=createSave(),u=newDriver(s,0);
 u.low=true;u.z=plotZ(0)+1.527;
 const run=ms=>mowerStep(u,s,straight,.01,ms);
 assert.deepEqual(run(20),{op:'mow',i:0,to:0});
 assert.equal(run(130),undefined);
 const retry=run(990);assert.equal(retry.to,0);
 assert.equal(action(s,retry),'');assert.equal(run(3000),undefined);
 for(let to=1;to<lanes;to++)if(to!==4)assert.equal(action(s,{op:'mow',i:0,to}),'');
 alignRow(u,0);
 assert.deepEqual(travel(s,u,straight,180),[4]);assert.equal(s.farm.rows[0].end,4);
 const next=newDriver(s,0);assert.equal(next.showBundle,0);
 assert.equal(action(s,{op:'bale',i:0,task:'keep'}),'');
 mowerStep(next,s,null,.05,12000);assert.equal(next.showBundle,-1);
});
