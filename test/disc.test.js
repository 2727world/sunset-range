import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,tick} from '../public/core/life.js';
import {validSave,readSave} from '../public/core/save.js';
import {planThrow,discAt} from '../public/core/disc.js';
import {clearOfTimber} from '../public/core/terrain.js';
import {heightAt,creek,mouth,bounds} from '../public/core/range.js';
import {releaseHerd} from '../public/core/pasture.js';

function wait(s,n){
 for(let i=0;i<n;i++)tick(s,.05);
 assert(validSave(s));
}
const run=(s,a,seat=0)=>assert.equal(action(s,a,seat),'',a.op);
const launch=(s,value)=>run(s,{op:'throwDisc',value});
function start(){
 const s=createSave(6);run(s,{op:'turnout'});
 assert(action(s,{op:'throwDisc',value:0}));run(s,{op:'unlatch'});
 assert(action(s,{op:'throwDisc',value:.6}));run(s,{op:'lead',x:0,z:2});wait(s,180);
 return s;
}
test('the collie leaps for short throws, picks up long throws and keeps the best honest distance on return',()=>{
 let s=start();
 for(const power of [0,.2,.32]){
  launch(s,power);wait(s,12);
  assert(s.outing.dog.disc);
  if(!power)s=readSave(JSON.stringify(s));
  const before=structuredClone(s);
  assert(action(s,{op:'throwDisc',value:.4}));assert.deepEqual(before,s);
  wait(s,93);assert(!s.outing.dog.disc);
 }
 const stats=s.outing.dog.stats;
 assert.equal(stats.streak,3);assert.equal(stats.caught,3);assert.equal(stats.record,10.7);
 launch(s,1);wait(s,140);assert.equal(stats.streak,0);assert.equal(stats.record,10.7);
 run(s,{op:'abandonTrail'});assert.equal(s.today.dogPlay.caught,3);
 run(s,{op:'turnout',id:'walk'});run(s,{op:'abandonTrail'});
 assert.equal(s.totals.catches,3);assert.equal(s.totals.bestThrow,10.7);
});
test('projected trajectories stay on grass and cannot go through the fence, even with strong wind',()=>{
 const s=start();s.weather='wind';
 for(const x of [bounds.left+3,-80,-33,-15,12,20]){
  for(const z of [bounds.top+3,-166,-28,-9,14]){
   for(const side of [-1,-.2,0,.4,1]){
    Object.assign(s.outing.riders[0],{x,z,angle:side*Math.PI});
    const f=planThrow(s,0,.7,side);assert(!f.error);
    for(let i=2;i<31;i++){
     const v=discAt(f,i/30);
     assert(v.x<creek(v.z)&&v.z<mouth&&v.x>=bounds.left&&v.z>=bounds.top);
     assert(clearOfTimber(v.x,v.z,.27));
     assert(v.y>heightAt(v.x,v.z));
    }
   }
  }
 }
});
test('a lost animal takes precedence and a departing player cannot strand the dog',()=>{
 const s=start();
 const p=s.outing,seat=1;
 p.riders[seat]={...p.riders[0]};p.herd[0].leader=seat;
 run(s,{op:'throwDisc',value:.71},seat);wait(s,5);
 const invalid=structuredClone(s);invalid.outing.dog.disc.length=100;assert(!validSave(invalid));
 releaseHerd(s,seat,0);
 assert.equal(p.dog.seat,0);assert(validSave(s));
 run(s,{op:'fetch'});assert(!p.dog.disc);assert(p.dog.tag);
 assert(action(s,{op:'throwDisc',value:.62}));
 wait(s,520);assert(!p.dog.tag);
 for(const value of [null,2,false,-1,NaN])assert(action(s,{op:'throwDisc',value}));
});
