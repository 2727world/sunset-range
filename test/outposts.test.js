import test from 'node:test';
import assert from 'node:assert/strict';
import {draft,patrons,quoteLetter,todaysLetters} from '../public/core/letters.js';
import {highlands} from '../public/core/country.js';
import {station,nearPorch,porchPoint,inviteReady} from '../public/core/outposts.js';
import {clearOfTimber} from '../public/core/terrain.js';
import {createSave,action,tick} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {mold} from '../public/core/prep.js';
import {cook} from './recipe.js';

const ok=(s,op,a={})=>assert.equal(action(s,{op,...a}),'',op);
const until=(s,ready)=>{
 for(let i=0;i<102&&!ready();i++)tick(s,3);
 assert.ok(ready());
};
test('the seven stations are solid, with four separate clear approaches each',()=>{
 for(const f of highlands){
  const t=station(f);
  assert.equal(clearOfTimber(t.x,t.z,1),false);
  assert.equal(nearPorch(t,f),false);
  for(let i=0;i<4;i++){
   const u=porchPoint(t,i);
   assert.ok(clearOfTimber(u.x,u.z,2));assert.ok(nearPorch(t,u));
  }
 }
});
test('a small walk to reunite a calf earns the dinner request on the plot where it was found',()=>{
 const s=createSave();
 s.today.reunited='willow';
 assert.ok(inviteReady(s,highlands[0]));
 assert.ok(!inviteReady(s,highlands[1]));
});
test('a visit can add one dinner choice without overwriting a table, and every pennant is earned on the plate',()=>{
 for(const f of highlands){
  let s=createSave();
  const id=f.id,owner=f.neighbor,t=station(f);
  const pair=todaysLetters(s);
  ok(s,'invite',draft(s,'jo'));
  ok(s,'turnout');ok(s,'saddle');tick(s,4);
  ok(s,'unlatch',{task:'porch',id});
  assert.match(action(s,{op:'postNote',id}),/门廊/);
  until(s,()=>nearPorch(t,s.outing.riders[0])&&s.outing.herd.every(v=>v.ate&&v.drank));
  s=readSave(JSON.stringify(s));
  ok(s,'postNote',{id});assert.match(action(s,{op:'postNote',id}),/已经/);
  assert.deepEqual(todaysLetters(s),[owner,...pair.filter(i=>i!==owner)]);
  assert.equal(s.today.letter.id,'jo');
  ok(s,'droving',{id:'home'});
  until(s,()=>s.outing.riders[0].z>23&&s.outing.herd.every(v=>v.z>19));tick(s,11);
  ok(s,'stable');
  if(owner==='lyn'){s.lots[0].form=mold('smash',90,18);s.lots[0].grams=900}
  const letter=draft(s,owner);
  const q=quoteLetter(s,letter);
  assert.equal(q.error,undefined);assert.equal(q.bonus,patrons[owner].tip+6);
  ok(s,'invite',letter);ok(s,'limit',{value:1});ok(s,'open');
  assert.ok(validSave(s));
  s=readSave(JSON.stringify(s));assert.equal(s.ticket.person,owner);
  assert.equal(s.postcards?.[owner],undefined);
  cook(s,a=>{
   const err=action(s,a);
   if(!err&&a.op==='drop'&&owner==='tom')ok(s,'season',{i:0,id:'black'});
   return err;
  });
  ok(s,'deliver');assert.equal(s.review.stamp,true,owner+' '+s.review.notes);
  assert.equal(s.review.bonus,q.bonus);assert.equal(s.postcards[owner].visits,1);
  assert.ok(validSave(s));s.today.porch='made-up';assert.equal(validSave(s),false);
 }
});
