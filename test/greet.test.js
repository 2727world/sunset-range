import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {makeAnimal} from '../public/core/herd.js';
import {trailTick,grounds} from '../public/core/pasture.js';
import {greeting,companion} from '../public/core/greet.js';
import {validSave,readSave} from '../public/core/save.js';
import {command,view,intent,advance,newRoom,enter,leave} from '../public/core/coop.js';
import {sample,applySample,event,applyEvent} from '../public/core/sync.js';
const doIt=(s,op,args={})=>assert.equal(action(s,{op,...args}),'',op);
const json=v=>JSON.parse(JSON.stringify(v));
test('any nearby animal can approach a walker, including a calf in a crowded herd, and closes its eyes after three gentle strokes',()=>{
 for(const size of [4,16])for(const key of ['start','east','west','shade','spring']){
  const s=createSave();s.owns.field=true;s.herd[0].pregnant=0;
  while(s.herd.length<size)s.herd.push(makeAnimal(s.nextTag++,'angus','牛仔',9,310));
  doIt(s,'turnout');assert(action(s,{op:'greet',tag:101}));doIt(s,'unlatch');
  const {x,z}=grounds[key]||{x:0,z:12};doIt(s,'lead',{id:'guide',x,z});trailTick(s,24);
  for(const {id:tag} of s.outing.herd){
   if(!companion(s,0,tag))continue;
   const q=structuredClone(s),before=q.herd.find(c=>c.id===tag),trust=before.trust;
   doIt(q,'greet',{tag});
   for(let i=0;i<100;i++){
    trailTick(q,.12);
    const {h,ready}=greeting(q,0);
    if(ready&&q.outing.time-h.last>.62)doIt(q,'stroke',{i:h.n,tag});
    if(h.n===3)break;
   }
   assert.deepEqual(q.today.petted,[tag],key+' '+tag);assert(validSave(q));
   assert(before.checked);assert.equal(before.trust,trust+6);
   doIt(q,'greet',{tag});assert(!q.outing.riders[0].hello);
  }
 }
});
test('no touching from horseback or a distance, no double reward after reloading or leaving the interaction',()=>{
 let s=createSave();doIt(s,'turnout');doIt(s,'unlatch');
 doIt(s,'saddle');trailTick(s,3);
 doIt(s,'lead',{id:'guide',x:0,z:10});trailTick(s,10);
 assert(action(s,{op:'greet',tag:104}));
 doIt(s,'saddle');trailTick(s,2);doIt(s,'greet',{tag:104});
 assert(action(s,{op:'lead',x:1,z:2}));assert(action(s,{op:'saddle'}));
 assert(action(s,{op:'stroke',tag:103,i:0}));
 for(let j=0;j<2;j++){
  if(j)doIt(s,'greet',{tag:104});
  trailTick(s,8);
  for(let i=0;i<3;i++){
   doIt(s,'stroke',{tag:104,i});assert(action(s,{op:'stroke',tag:104,i:i+1}));
   s=readSave(JSON.stringify(s));trailTick(s,.95);
  }
  for(const bad of [{tag:0},{n:99},{since:9999},{last:-1}]){
   const copy=structuredClone(s);
   Object.assign(copy.outing.riders[0].hello,bad);assert(!validSave(copy));
  }
  doIt(s,'greet');
 }
 assert.deepEqual(s.today.petted,[104]);assert.equal(s.herd[3].trust,38);
});
test('two clients see the same approach and reward, another leader cannot pet a partner’s animal',()=>{
 const m=newRoom(57);
 const run=(i,op,args={})=>assert.equal(command(m,i,intent(view(m,i),{op,...args})),'',op);
 for(let i=0;i<2;i++)enter(m,i,'伙伴'+i);
 for(let i=0;i<2;i++)run(i,'ready',{value:true});
 advance(m,3);run(0,'turnout');run(1,'unlatch');
 for(let i=0;i<2;i++)run(i,'lead',{id:'guide',x:-17-i*4,z:-4});
 advance(m,26);
 assert(command(m,0,intent(view(m,0),{op:'greet',tag:102})));
 run(1,'greet',{tag:102});
 let v=json(view(m,0));advance(m,8);
 v=applySample(v,json(sample(m)));assert(greeting(v.game,1).ready);
 for(let i=0;i<3;i++){
  run(1,'stroke',{tag:102,i});v=applyEvent(v,json(event(m,0,v.revision)));
  advance(m,.9);v=applySample(v,json(sample(m)));
 }
 assert.deepEqual(v.game,json(m.game));assert.deepEqual(v.game.today.petted,[102]);
 run(0,'roundUp');assert(!m.game.outing.riders[1].hello);
 leave(m,1);assert(validSave(m.game));
});
