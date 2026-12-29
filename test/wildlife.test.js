import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {trailTick} from '../public/core/pasture.js';
import {validSave,readSave} from '../public/core/save.js';
import {kinds,observation,behavior,animal,collection,viewpoint} from '../public/core/wildlife.js';
import {creek,dist} from '../public/core/range.js';
import {newRoom,enter,command,intent,advance,view} from '../public/core/coop.js';
import {sample,applySample} from '../public/core/sync.js';

const send=(s,op,q={})=>assert.equal(action(s,{op,...q}),'');
function valley(seed=1){
 const s=createSave(seed);
 send(s,'turnout');send(s,'unlatch');return s;
}
test('both on foot and on horseback, a quiet observer can find all four animals and record their habits',()=>{
 for(let seed=0;seed<12;seed++){
  const s=valley(seed),p=s.outing;
  if(seed%2){send(s,'saddle');trailTick(s,4)}
  for(let k=0;k<4;k++){
   const id=kinds[(k+Math.floor(seed/2))%4];
   assert(action(s,{op:'observe',id:'unknown'}));
   for(let i=0;i<200;i++){
    if(i%100===0)send(s,'lead',{...viewpoint(s,id),id:'track',run:true});
    trailTick(s,.25);
    const q=observation(s,0,id);
    if(q.improved)send(s,'observe',{id,value:p.time});
    if(q.rare)break;
   }
   assert(s.sightings?.[id]?.gold,seed+' '+id);
   assert(action(s,{op:'observe',id}));
   assert(validSave(s));
   const duck=animal(p,'Drake');assert(duck.x>creek(duck.z));
  }
  assert.deepEqual(collection(s),{found:4,gold:4,total:8});
  assert(!s.today.picture);assert.equal(s.money,540);
  send(s,'abandonTrail');
  const restored=readSave(JSON.stringify(s));assert.deepEqual(restored.sightings,s.sightings);
  send(s,'closeDay');assert(!s.today.finds);assert.equal(collection(s).total,8);
  assert(s.summary.logs.some(l=>l.includes('8/8')));
 }
});
test('a whistle sends wildlife away, flight and distant observations cannot be claimed',()=>{
 const s=valley(),p=s.outing,r=p.riders[0],id='Fawn';
 assert.match(action(s,{op:'observe',id}),/木门/);
 send(s,'lead',{...viewpoint(s,id),id:'track'});trailTick(s,19);
 const v=animal(p,id);assert(dist(r,v)<14);assert.equal(v.flight,0);
 const from={...v};
 send(s,'whistle');trailTick(s,.35);
 assert(v.flight>0);assert(dist(v,from)>.32);
 assert.match(action(s,{op:'observe',id}),/惊/);
 send(s,'lead',{x:0,z:9,run:true,id:'guide'});trailTick(s,10);
 assert.match(action(s,{op:'observe',id}),/14/);assert(!s.sightings);
});
test('the host checks a short shutter delay, publishes observations once and sends only motion in disposable packets',()=>{
 const m=newRoom(111),go=(i,op,q={})=>assert.equal(command(m,i,intent(view(m,i),{op,...q})),''),id='Fox';
 for(let i=0;i<2;i++)enter(m,i,'牧手'+i);
 for(let i=0;i<2;i++)command(m,i,{op:'ready',value:true});
 advance(m,3);go(0,'turnout');go(0,'unlatch');
 const s=m.game,p=s.outing;
 go(1,'lead',{...viewpoint(s,id),id:'track'});
 const prev=structuredClone(view(m,1));
 for(let i=0;i<200&&!observation(s,1,id).rare;i++)advance(m,.25);
 assert(observation(s,1,id).gold);
 const msg=JSON.parse(JSON.stringify(sample(m)));
 assert.deepEqual(applySample(prev,msg).game.outing.fauna,p.fauna);
 msg.trip.fauna[0][0]=-200;assert(!applySample(prev,msg));
 while(behavior(p,id).rare)advance(m,.05);
 assert(!observation(s,1,id,p.time+.5).rare);
 assert(!observation(s,1,id,p.time-5).rare);
 const shot=intent(view(m,1),{op:'observe',id,value:p.time-.24});
 const active=m.players[1].work.trail;
 assert.equal(command(m,1,shot),'');assert(command(m,1,shot));
 assert.equal(m.players[1].work.trail,active+1);
 assert.deepEqual(s.today.finds,[{id,seat:1,gold:true}]);assert(validSave(s));
});
test('a visit from before the field guide upgrade resumes with tracks and rejects corrupt wildlife or stamps',()=>{
 const s=valley();
 trailTick(s,15);delete s.outing.fauna;
 const c=readSave(JSON.stringify(s));assert.equal(c.outing.fauna.length,4);
 assert.deepEqual(c.outing.herd,s.outing.herd);
 for(const change of [
  v=>{v.outing.fauna[0].phase=-1},v=>{v.outing.fauna[1].x=0},v=>{v.outing.fauna.pop()},
  v=>{v.sightings={bad:{day:1}}},v=>{v.sightings={Hare:{day:1,gold:2}}},
  v=>{v.today.finds=[{id:'Fox',gold:true,seat:0}]}
 ]){
  const bad=structuredClone(c);change(bad);assert(!validSave(bad));
 }
});

test('a deer crowded against the old northern tree line keeps both its muzzle and new destination valid',()=>{
 const s=valley(32),p=s.outing,v=animal(p,'Fawn');
 Object.assign(v,{x:-24,tx:-24,z:-29.8,tz:-29.8,flight:1});
 Object.assign(p.herd[0],{x:-24,z:-28.7,visited:true});
 trailTick(s,.05);
 assert(v.z>=-29.84&&v.tz>=-29.84);
 assert(validSave(s));assert.deepEqual(readSave(JSON.stringify(s)).outing.fauna,p.fauna);
});
