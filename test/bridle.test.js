import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {makeAnimal} from '../public/core/herd.js';
import {validSave,readSave} from '../public/core/save.js';
import {trailTick,herdReport} from '../public/core/pasture.js';
import {constrain,dist,waypoint,hinge,mouth} from '../public/core/range.js';
import {mounted,horseSpace} from '../public/core/horse.js';
import {raceGoal} from '../public/core/barrels.js';

function outing(count=1,size=4){
 const s=createSave(113),seats=Array.from({length:count},(_,i)=>i);
 s.herd[0].pregnant=0;s.owns.field=true;s.grass=[100,100];
 while(s.herd.length<size)s.herd.push(makeAnimal(s.nextTag++,'angus','小牛',8,350));
 function send(i,op,a={}){assert.equal(action(s,{op,...a},i,seats),'',i+' '+op)}
 send(0,'turnout');
 const p=s.outing,rs=p.riders.filter(Boolean);
 const go=(i,key)=>send(i,'lead',{id:'guide',...waypoint(p,i,key)});
 return {s,rs,p,seats,go,send};
}

test('pressing on the long rail never snaps a handler to the slot, including a diagonal pass at the hinge',()=>{
 for(const x of [-35,-18.7,-6,7.9,21.3]){
  const p={time:4,opened:0};
  const r={x,z:mouth-.8,angle:0};
  for(let i=0;i<10;i++){
   const q=constrain(p,r,x,r.z+.142,.38);
   assert.equal(q.x,x);
   assert(q.z<mouth-.5);
   r.z=q.z;
  }
  const h=horseSpace(p,r,x,mouth+.01);
  assert(h.z+1.6<mouth-.14);
  assert.equal(h.x,x);
 }
 const p={time:11,opened:1},x=hinge-.63;
 const q=constrain(p,{x,z:mouth+.1},x+.18,mouth-.12,.38);
 assert(q.x<hinge-.58&&q.x>x-.02&&q.z<mouth);
});

test('a player cannot walk through the face of a parked cow, then can release it and lead it back',()=>{
 const {s,p,rs:[r],send,go}=outing();
 send(0,'unlatch');go(0,'west');trailTick(s,26);
 const v=p.herd[0];send(0,'stayCow',{tag:v.id});
 const spot={x:v.x,z:v.z};
 Object.assign(r,{x:v.x,z:v.z+4,tx:v.x,tz:v.z+4});v.angle=0;
 send(0,'lead',{x:v.x,z:v.z-4,value:0,move:true});
 for(let i=0;i<95;i++){
  trailTick(s,.05);
  assert(dist(r,v)>1.93);assert.equal(dist(v,spot),0);
  assert(dist(r,p.dog)>.57);
 }
 send(0,'whistle');go(0,'gate');trailTick(s,38);
 assert.equal(herdReport(s).inside,4);assert(validSave(s));
});

test('steering around a parked horse survives a save, recall at a crowded gate and another dismount',()=>{
 const keys=['spring','shade','east','west'];
 for(const count of [1,2,3,4]){
  const {s,p,rs,send,seats,go}=outing(count,count>2?16:4);
  for(const i of seats)send(i,'saddle');
  trailTick(s,4);assert(rs.every(mounted));
  send(0,'unlatch');
  for(const trip of [0,1]){
   for(const i of seats)go(i,keys[(count+i+trip*2)%4]);
   trailTick(s,23);
   for(const i of seats)send(i,'saddle');
   trailTick(s,2);assert(validSave(s));
   for(const i of seats)go(i,trip?'gate':keys[(count+i+2)%4]);
   const saved=readSave(JSON.stringify(s));
   for(const a of [saved,s]){
    trailTick(a,33);
    const r=a.outing.riders[0];
    assert(dist(r,{x:r.tx,z:r.tz})<3.1,'blocked beside the saddle');
   }
   for(const r of rs)assert(dist(r,{x:r.tx,z:r.tz})<3.1,'destination');
   for(const i of seats)send(i,'saddle');
   trailTick(s,19);assert(rs.every(mounted));assert(validSave(s));
  }
  assert.equal(herdReport(s).inside,p.herd.length);
 }
});

test('four partners riding at once have separate chutes and clear the line after their finish',()=>{
 for(const opposite of [true,false]){
  const {s,rs,send,seats}=outing(4,16);
  for(const i of seats)send(i,'saddle');
  trailTick(s,4);send(0,'unlatch');
  for(const i of seats)send(i,'barrel',{id:i%2&&opposite?'left':'right'});
  trailTick(s,15);assert(rs.every(r=>r.race.mode==='ready'));
  assert.equal(new Set(rs.map(r=>r.race.lane)).size,4);
  for(let j=0;j<155&&!rs.every(r=>r.race.result);j++){
   for(const i of seats)if(!rs[i].race.result)send(i,'lead',{...raceGoal(rs[i].race),run:true});
   trailTick(s,.26);
   for(const r of rs)for(const other of rs)if(r!==other)assert(dist(r,other)>.97);
  }
  assert(rs.every(r=>r.race.result));assert.equal(s.today.barrels.n,4);
  assert(validSave(s));
 }
});
