import test from 'node:test';
import assert from 'node:assert/strict';
import {draft,patrons,quoteLetter,todaysLetters} from '../public/core/letters.js';
import {createSave,action,servicePlan,shiftEstimate,tick} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {mold} from '../public/core/prep.js';
import {newRoom,enter,advance,command,view,intent,isView} from '../public/core/coop.js';
import {cook} from './recipe.js';

const ok=(s,op,extra={})=>assert.equal(action(s,{op,...extra}),'',op);
const resume=s=>readSave(JSON.stringify(s));
function plate(s){
 cook(s,a=>{
  const err=action(s,a);
  if(!err&&a.op==='drop'&&s.ticket.person==='tom')ok(s,'season',{i:0,id:'black'});
  return err;
 });
}
function invite(s,id,extra={}){
 const plan={...draft(s,id),...extra};
 ok(s,'invite',plan);
 return plan;
}
test('every invitation can be earned at the griddle with a resumable order and correct tips',()=>{
 const found=new Set();
 for(let day=1;day<=4;day++)for(const id of todaysLetters({day})){
  found.add(id);const p=patrons[id];let s=createSave();s.day=day;
  if(id==='lyn'){
   assert.ok(quoteLetter(s,draft(s,id)).error);
   s.lots[0].form=mold('smash',90,18);s.lots[0].grams=900;
  }
  const a=invite(s,id),q=quoteLetter(s,a);assert.equal(q.error,undefined);
  ok(s,'limit',{value:1});
  assert.equal(servicePlan(s).orders,1);assert.equal(shiftEstimate(s).regular,0);
  s=resume(s);ok(s,'open');s=resume(s);
  assert.equal(s.ticket.person,id);assert.equal(s.ticket.letter,a.title);
  const money=s.money;
  plate(s);s=resume(s);ok(s,'deliver');
  assert.equal(s.review.stamp,true,id+' '+s.review.notes);
  assert.equal(s.review.bonus,p.tip);
  assert.equal(s.review.earned,q.price+s.review.tip);
  assert.equal(s.today.tips,s.review.tip);assert.equal(s.money,money+s.review.earned);
  assert.equal(s.review.cost,q.cost);
  assert.equal(s.postcards[id].visits,1);
  const old=s.money;assert.ok(action(s,{op:'deliver'}));assert.equal(s.money,old);
  ok(s,'next');s=resume(s);assert.ok(s.summary.logs.some(x=>x.includes(a.title)));
  assert.equal(s.summary.good,1);assert.equal(s.summary.tips,s.summary.income-q.price);
 }
 assert.deepEqual([...found].sort(),Object.keys(patrons).sort());
});
test('a cold slice counts as cheese but cannot earn the guest’s hot melt stamp',()=>{
 const s=createSave();invite(s,'jo');ok(s,'open');
 cook(s,a=>a.op==='season'&&a.id==='american'?'':a.op==='close'?
  action(s,{op:'add',id:'american'})||action(s,a):action(s,a));
 ok(s,'deliver');const r=s.review;
 assert.ok(r.accepted);assert.ok(!r.stamp);
 assert.match(r.notes.join(),/融化芝士/);assert.doesNotMatch(r.notes.join(),/少了美式/);
 assert.equal(r.bonus,0);assert.equal(s.postcards,undefined);assert.ok(validSave(s));
});
test('saved chalkboard order keeps its name and combination, verifies source and pays a garden bonus once',()=>{
 let s=createSave();s.farm.produce.tomato=[19];
 const a=invite(s,'jo',{title:'晚风牧场堡',veg:'tomato',bun:'brioche',cheese:'gouda'});
 const q=quoteLetter(s,a);
 ok(s,'limit',{value:1});ok(s,'open');plate(s);ok(s,'deliver');
 assert.equal(s.review.cost,q.cost);assert.equal(s.review.bonus,11);
 ok(s,'next');ok(s,'morning');s=resume(s);
 const comeback=draft(s,'jo',true);assert.deepEqual(comeback,{...a,rerun:true});
 assert.ok(action(s,{op:'invite',...comeback,sauce:'chili'}));
 ok(s,'invite',comeback);
 const price=quoteLetter(s,comeback);assert.equal(price.bonus,6);assert.equal(price.price,q.price+4);
 ok(s,'open');plate(s);ok(s,'deliver');
 assert.equal(s.review.bonus,6);assert.equal(s.postcards.jo.visits,2);assert.equal(s.totals.letters,2);
 assert.equal(Object.keys(s.postcards).length,1);assert.ok(validSave(s));
});
test('a booking neither consumes stock before opening nor bypasses unavailable ingredients',()=>{
 const s=createSave();const before=structuredClone(s.stock);
 const a=invite(s,'jo');
 assert.deepEqual(s.stock,before);assert.equal(servicePlan(s).orders,4);
 assert.ok(action(s,{op:'convoy',i:8,id:s.lots[0].id}));
 assert.ok(action(s,{op:'invite',...draft(s,'tom')}));
 const bad=structuredClone(s);bad.today.letter.veg='ranch';assert.ok(!validSave(bad));
 s.stock[a.sauce]=0;
 assert.match(action(s,{op:'open'}),/来信/);
 assert.equal(s.minute,420);assert.equal(s.k,null);
 ok(s,'invite',{id:'cancel'});assert.equal(servicePlan(s).orders,3);
 assert.ok(action(s,{op:'invite',...a,lot:'missing'}));s.stock[a.sauce]=1;
 ok(s,'invite',a);ok(s,'open');tick(s,356);
 assert.ok(s.review&&!s.review.stamp);assert.equal(s.review.earned,0);
 assert.equal(s.today.good,0);assert.equal(s.totals.letters,undefined);
 assert.ok(validSave(s));ok(s,'next');assert.equal(s.ticket.person,'sam');
});
test('coop host approves a single booking, teammates can earn one shared stamp with a full combo',()=>{
 const m=newRoom(212);
 const act=(i,a)=>command(m,i,intent(view(m,i),a));
 for(let i=0;i<4;i++)enter(m,i,'玩家'+i);
 for(let i=0;i<4;i++)act(i,{op:'ready',value:true});
 advance(m,3);
 const a={op:'invite',...draft(m.game,'jo'),title:'牧场夜班'};
 assert.match(act(2,a),/房主/);
 const old=intent(view(m,0),a);
 assert.equal(act(0,a),'');assert.match(command(m,0,old),/同步/);
 assert.equal(act(0,{op:'open'}),'');assert.equal(m.game.ticket.sides.length,2);
 cook(m.game,a=>act(a.op==='season'?1:a.op==='add'?2:0,a),n=>advance(m,n));
 assert.equal(act(3,{op:'deliver'}),'');
 assert.equal(m.game.review.stamp,true);assert.equal(m.game.totals.letters,1);
 for(let i=0;i<4;i++)assert.ok(isView(JSON.parse(JSON.stringify(view(m,i)))));
});
