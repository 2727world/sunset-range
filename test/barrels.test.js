import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {trailTick,herdReport} from '../public/core/pasture.js';
import {barrels,finishZ,turnAt,onRing,gradeOf,raceGoal,timeAt,workRadius} from '../public/core/barrels.js';
import {validSave,readSave} from '../public/core/save.js';
import {newRoom,command,enter,intent,advance,view,leave,isView} from '../public/core/coop.js';
import {sample,applySample} from '../public/core/sync.js';
import {dist} from '../public/core/range.js';
const go=(s,op,o={})=>assert.equal(action(s,{op,...o}),'');
function arrive(s,id){
 go(s,'barrel',{id});
 const q=s.outing.riders[0].race;
 for(let i=0;i<100&&q.mode==='approach';i++)trailTick(s,.27);
 assert.equal(q.mode,'ready');
 trailTick(s,1);assert.equal(timeAt(s.outing,q),0);return q;
}
function outing(){
 const s=createSave(718);
 go(s,'turnout');assert(action(s,{op:'barrel',id:'left'}));
 go(s,'saddle');trailTick(s,4);
 assert(action(s,{op:'barrel',id:'left'}));
 go(s,'unlatch');return s;
}
function complete(s,dt=.28,run=true){
 const q=s.outing.riders[0].race;
 for(let i=0;i<194&&q.mode!=='finish';i++){
  go(s,'lead',{...raceGoal(q),run});
  trailTick(s,dt);assert(validSave(s));
 }
 assert.equal(q.mode,'finish');return q.result;
}
test('both directions time three real arcs and a home crossing, slow practice cannot overwrite a personal best',()=>{
 const s=outing(),p=s.outing;
 const baseline=s.money;
 for(const id of ['right','left']){
  arrive(s,id);
  const best=complete(s);
  assert(best.record);assert.equal(gradeOf(best),3);
  assert.equal(best.splits.length,3);assert.equal(best.faults,0);
  assert.equal(s.bestRuns[id].time,best.time);
  assert.deepEqual(readSave(JSON.stringify(s)).bestRuns,s.bestRuns);
  trailTick(s,8);assert.equal(p.riders[0].race.result.time,best.time);
  arrive(s,id);
  const practice=complete(s,.54,false);
  assert.equal(practice.previous,best.time);assert(!practice.record);
  assert.equal(s.bestRuns[id].time,best.time);assert.equal(s.money,baseline);
 }
 assert.equal(s.today.barrels.n,4);assert.equal(s.totals.runs,4);
 go(s,'barrel',{id:'stop'});go(s,'lead',{id:'guide',x:0,z:25});
 trailTick(s,49);assert.equal(herdReport(s).inside,4);go(s,'stable');
 go(s,'closeDay');assert.equal(s.summary.barrels.n,4);assert(s.summary.logs.some(v=>v.includes('绕桶')));
 assert(!s.today.barrels);assert(validSave(s));
});
test('a shortcut, riding backwards, or waiting on a barrel cannot earn a split or stack contact penalties',()=>{
 const s=outing(),p=s.outing,r=p.riders[0],q=arrive(s,'right');
 const move=(goal,t=3)=>{go(s,'lead',{...goal,run:true});trailTick(s,t)};
 const turn=turnAt('right',0),b=barrels[0];
 move(onRing(turn,0));move(onRing(turn,.91));
 const forward=q.sweep;assert(forward>.5);
 move(onRing(turn,0));assert(q.sweep<forward);
 move({x:b.x-workRadius-1,z:b.z});assert.equal(q.angle,null);
 move(b);assert.equal(q.faults,1);
 const before=r.horse.metres;
 trailTick(s,7);assert.equal(q.faults,1);assert(dist(r,b)>.9);
 assert(r.horse.metres-before<.02,'stationary contact is not travel');
 assert.equal(q.index,0);
 move({x:0,z:0});move({x:0,z:finishZ+1});assert.equal(q.index,0);
 assert(!s.bestRuns);
 assert(action(s,{op:'saddle'}));assert(action(s,{op:'lead',id:'guide',x:0,z:25}));
 go(s,'barrel',{id:'stop'});go(s,'saddle');trailTick(s,2);assert(validSave(s));
});
test('a paused run resumes on the same arc and rejects damaged timers, direction, splits and ribbons',()=>{
 const s=outing(),q=arrive(s,'left');
 for(let j=0;j<8;j++){go(s,'lead',{...raceGoal(q),run:true});trailTick(s,.27)}
 assert(q.sweep>0);
 const saved=readSave(JSON.stringify(s));assert.deepEqual(saved.outing.riders[0].race,q);
 for(const overrides of [{angle:Infinity},{index:3},{start:1e8},{sweep:8},{id:'fake'},{splits:[1]},{faults:-1},{mode:'finish'}]){
  const v=structuredClone(saved);Object.assign(v.outing.riders[0].race,overrides);assert(!validSave(v));
 }
 complete(saved);assert(validSave(saved));
 for(const key of ['time','day','seat','faults','splits']){
  const bad=structuredClone(saved);bad.bestRuns.left[key]=-1;assert(!validSave(bad));
 }
});
test('a teammate can practise while another grazes, receives motion and a reliable result and can leave the course',()=>{
 const m=newRoom(123),doIt=(i,op,a={})=>assert.equal(command(m,i,intent(view(m,i),{op,...a})),'');
 for(let i=0;i<2;i++)enter(m,i,'牧手'+i);
 for(let i=0;i<2;i++)command(m,i,{op:'ready',value:true});
 advance(m,3);doIt(0,'turnout');doIt(1,'saddle');advance(m,4);doIt(0,'unlatch');
 doIt(0,'lead',{id:'guide',x:-19,z:-4});doIt(1,'barrel',{id:'right'});
 const p=m.game.outing,q=p.riders[1].race;
 for(let i=0;i<14;i++)advance(m,1);
 assert.equal(q.mode,'ready');
 const frozen=structuredClone(view(m,0));
 doIt(1,'lead',{...raceGoal(q),run:true});advance(m,.21);
 const next=applySample(frozen,JSON.parse(JSON.stringify(sample(m))));
 assert.deepEqual(next.game.outing.riders[1].race,q);
 for(let i=0;i<110&&q.mode!=='finish';i++){
  doIt(1,'lead',{...raceGoal(q),run:true});advance(m,.27);
 }
 assert.equal(q.mode,'finish');assert(m.revision>next.revision);
 assert.equal(m.game.bestRuns.right.seat,1);assert(isView(view(m,0)));
 doIt(1,'barrel',{id:'left'});advance(m,.1);leave(m,1);
 assert(!p.riders[1]);assert.equal(herdReport(m.game,0).total,p.herd.length);assert(validSave(m.game));
});

test('a quicker time with a fault and a slower clean gold ride preserve both accomplishments, in either order',async()=>{
 const {bestOf,topMedal}=await import('../public/core/barrels.js');
 const fast={day:1,time:1470,splits:[410,759,1120],faults:1,seat:0};
 const clean={day:2,time:1548,splits:[430,776,1150],faults:0,seat:1};
 const s=createSave();s.day=2;
 for(const [a,b] of [[fast,clean],[clean,fast]]){
  const best=bestOf(a,b);
  assert.equal(best.time,fast.time);assert.equal(gradeOf(best),2);assert.equal(topMedal(best),3);
  assert.equal(a.wonGold,undefined);assert.equal(b.wonGold,undefined);
  s.bestRuns={left:best};
  assert.equal(action(s,{op:'wear',id:9,i:1,style:1}),'');
  assert.ok(validSave(readSave(JSON.stringify(s))));
  best.wonGold='gold';assert.ok(!validSave(s));
 }
});

test('a standing horse accelerates, turns, finishes and stops at an obstacle at real display rates',()=>{
 // 19.95 Hz leaves a 0.125 ms tail in each tick. The final case switches
 // between short and long frames without restarting the simulation.
 for(const rates of [[15],[19.95],[60],[104],[120],[144],[165],[240],[360],[144,27,360,104,19.95,60,240]]){
  const s=createSave(38);
  go(s,'turnout');go(s,'unlatch');go(s,'saddle');
  const p=s.outing,r=p.riders[0],h=r.horse;
  let frame=0;
  const run=(limit,done=()=>false,before=()=>{})=>{
   const start=p.time;
   while(!done()&&p.time<start+limit){
    before();
    trailTick(s,1/rates[frame++%rates.length]);
   }
  };
  run(8,()=>h.mode==='ride');assert.equal(h.mode,'ride',String(rates));
  go(s,'barrel',{id:'right'});
  const q=r.race;
  run(12,()=>q.mode==='ready');assert.equal(q.mode,'ready',String(rates));
  assert.equal(r.speed,0);
  const metres=h.metres;
  let next=p.time;
  run(19,()=>q.mode==='finish',()=>{
   if(p.time>=next){go(s,'lead',{...raceGoal(q),run:true});next+=.29}
  });
  assert.equal(q.mode,'finish',String(rates));
  assert.equal(q.faults,0);assert.equal(q.splits.length,3);
  assert(q.result.time>1100&&q.result.time<1550);
  assert(h.metres-metres>77&&h.metres-metres<93);
  assert(validSave(s));
  go(s,'barrel',{id:'right'});run(6,()=>r.race.mode==='ready');
  go(s,'lead',{...barrels[0],run:true});run(5);
  const blocked=h.metres;
  run(1);assert.equal(r.race.faults,1);assert(h.metres-blocked<.002);
 }
});
