import test from 'node:test';
import assert from 'node:assert/strict';
import {penStep} from '../public/core/pens.js';
import {walkStep,cowFits,free,cowBody} from '../public/core/navigation.js';
import {createSave,action,tick} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {dist} from '../public/core/range.js';

test('a walker can exit a tight ring in all 24 directions without crossing a muzzle, rail or trough',()=>{
 for(const n of [4,6,8])for(let run=0;run<24;run++){
  const gap=n===4?2.25:n===6?2.43:2.91;
  const cows=Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n;
   const x=-16+Math.sin(a)*gap,z=1.1+Math.cos(a)*gap;
   return {c:{id:i,field:0,trust:89,health:99},body:cowBody(x,z,a+Math.PI,1),size:1,home:[x,z,a+Math.PI],stride:0,turn:0};
  });
  const b=cows.map(c=>c.body),p={x:-16,z:1.1};
  const clear=()=>b.every(v=>cowFits(v,null,b,v))&&free(p.x,p.z,null,b);
  assert.ok(clear());
  const a=run*Math.PI/12,x=Math.sin(a),z=Math.cos(a);
  let best=0;
  for(let frame=1;frame<=180;frame++){
   const dt=1/30;
   const before={...p};
   walkStep(p,x*3*dt,z*3*dt,null,b);
   assert.ok(dist(p,before)<=.10001);
   for(const c of cows)penStep(c,frame*dt,dt,p,null,b,null,{x,z,step:true,hold:false});
   assert.ok(clear());
   best=Math.max(best,(p.x+16)*x+(p.z-1.1)*z);
   if(best>3.7)break;
  }
  assert.ok(best>2.25,[n,run,best]);
 }
});

test('the pasture call opens a path through parked cattle without cancelling their stay, even after a reload',()=>{
 for(const ride of [false,true]){
  let s=createSave(42);
  const op=a=>assert.equal(action(s,a),'');
  op({op:'turnout'});if(ride){op({op:'saddle'});tick(s,4)}
  op({op:'unlatch'});tick(s,2);
  const r=s.outing.riders[0];
  Object.assign(r,{x:0,z:0,tx:0,tz:0,speed:0,angle:Math.PI,heading:0});
  if(ride)Object.assign(r.horse,{x:0,z:0,speed:0,angle:Math.PI});
  for(const [i,v] of s.outing.herd.entries()){
   const a=i*Math.PI/2;
   Object.assign(v,{x:3.5*Math.sin(a),z:3.5*Math.cos(a),angle:a+Math.PI,parked:true});
  }
  op({op:'makeWay'});assert.match(action(s,{op:'makeWay'}),/让路/);
  s=readSave(JSON.stringify(s));assert(s);
  const u=s.outing.riders[0];
  for(let i=0;i<39;i++){
   op({op:'lead',x:u.x,z:u.z-1.1,move:true,value:0});tick(s,.08);
  }
  assert(u.z< -5.5,[ride,u.z]);
  assert(s.outing.herd.every(v=>v.parked));
  assert(validSave(s));
  tick(s,1);op({op:'makeWay'});
 }
});
