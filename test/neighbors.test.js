import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,servicePlan,tick} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {newRoom,enter,advance,command,view,intent,isView} from '../public/core/coop.js';
import {progress,giftCount,guestLine,neighbors,rememberWork,conversation,validLine} from '../public/core/neighbors.js';
import {cook} from './recipe.js';
import {draft} from '../public/core/letters.js';
import {feedHerd,maintain} from './chores.js';

const ok=(s,op,extra={})=>assert.equal(action(s,{op,...extra}),'',op);
const resume=s=>readSave(JSON.stringify(s));
const plate=s=>{cook(s,a=>action(s,a),dt=>tick(s,dt));ok(s,'deliver');assert(s.review.score>=70,s.review.notes.join(' '))};
const feed=s=>feedHerd(s,a=>ok(s,a.op,a));
const grind=s=>ok(s,'grind',{id:'F07',grams:800,recipe:s.recipes[1]});
function finish(s){while(s.ticket){plate(s);ok(s,'next')}ok(s,'morning')}
test('a day in the valley matters to real returning customers. Two complete services, a birth and Jo’s bottle',()=>{
 let s=createSave();feed(s);ok(s,'open');
 assert.deepEqual(s.today.line,['sam','jo','tom']);
 finish(s);
 assert.equal(giftCount(s),0);
 assert.deepEqual(s.regulars.sam.promise,{met:1});
 feed(s);const preview=guestLine(s,servicePlan(s).orders);
 assert.deepEqual(preview.slice(0,2),['ben','sam']);
 assert.deepEqual(s.regulars.sam.promise,{met:1});
 ok(s,'open');plate(s);s=resume(s);ok(s,'next');
 assert.equal(s.ticket.person,'sam');plate(s);
 assert.equal(s.review.story,'gift');assert.equal(giftCount(s),1);
 assert.deepEqual(resume(s).regulars.sam.promise,{met:1,ready:2,route:1,gift:2});
 assert(action(s,{op:'deliver'}));ok(s,'next');finish(s);
 const calf=s.herd.find(c=>c.age<3);assert.equal(calf.born,3);
 for(const i of [0,1,2]){
  ok(s,'cow',{tag:calf.id,task:'offer',i,value:'hay'});
  assert.equal(progress(s,'jo'),i<2?-1:0);
 }
 grind(s);ok(s,'open');s=resume(s);
 assert.equal(s.ticket.person,'jo');plate(s);assert.equal(s.review.story,'gift');
 assert.equal(giftCount(s),2);ok(s,'end');assert.equal(giftCount(resume(s)),2);
});
test('a night off, a one-table limit, and a missed ticket all preserve a visit. Automatic meals do not count',()=>{
 let s=createSave();ok(s,'open');plate(s);ok(s,'end');ok(s,'morning');
 s.owns.silo=true;ok(s,'sleep');ok(s,'morning');
 assert.deepEqual(s.regulars.sam.promise,{met:1});
 feed(s);ok(s,'sleep');s=resume(s);ok(s,'morning');
 assert.deepEqual(s.regulars.sam.promise,{met:1,ready:3,route:1});
 s.regulars.lyn={visits:1,best:90,promise:{met:2,ready:3,route:0}};
 grind(s);ok(s,'limit',{value:1});ok(s,'open');
 const id=s.ticket.person;assert(['lyn','sam'].includes(id));
 ok(s,'refuse');ok(s,'next');s=resume(s);
 assert.equal(giftCount(s),0);assert.equal(s.regulars[id].promise.ready,3);
 ok(s,'morning');grind(s);ok(s,'open');
 assert.deepEqual(s.today.line.slice(0,2),['lyn','sam']);
 plate(s);ok(s,'next');plate(s);assert.equal(giftCount(s),2);
});
test('a letter and the special walk-in keep priority, and full evenings do not duplicate the same guest in the queue',()=>{
 for(let day=1;day<=112;day++){
  const s=createSave(day*7);s.day=day;
  for(const id of Object.keys(neighbors))s.regulars[id]={house:id==='ben',promise:{met:1,ready:2,route:0}};
  for(const first of [null,'ray','jo','ben','sam','lyn']){
   s.today.letter=first&&first!=='ray'?{id:first}:undefined;
   s.today.group=first==='ray'?{n:16}:undefined;
   const line=guestLine(s,10);assert(validLine({...s.today,line,orders:10}));
   if(first)assert.equal(line[0],first);
   if(day%5===0)assert.equal(line[first&&first!=='lyn'?1:0],'lyn');
   for(const n of [0,1,3,5,8])assert.deepEqual(guestLine(s,n),line.slice(0,n));
  }
 }
 const s=createSave();s.day=2;s.regulars.sam={visits:1,best:95,promise:{met:1}};
 feed(s);ok(s,'invite',draft(s,'sam'));ok(s,'open');assert.deepEqual(s.today.line.slice(0,2),['sam','ben']);
 plate(s);assert.equal(s.review.story,'gift');assert(s.review.letter);ok(s,'next');assert.equal(s.ticket.person,'ben');
});
test('all sixteen paths use earned work and only two satisfactory meals unlock an object. No earnings change',()=>{
 const inputs={
  sam:[{pasture:{full:true,fresh:2}},{handFed:2}],jo:[{},{petted:[101,102]}],
  ray:[{freight:{}},{packed:true}],ida:[{picture:{}},{finds:[{id:'Fox'}]}],
  tom:[{bales:1},{mucked:true}],mae:[{tea:true},{dogPlay:{caught:2}}],
  ben:[{made:500},{repaired:true}],lyn:[{barrels:{clear:1}},{herded:[104]}]
 };
 for(const id in neighbors)for(const route of [0,1]){
  const s=createSave(),r=s.regulars[id]={},review={score:70,accepted:true};
  conversation(s,r,{...review,score:69});assert(!r.promise);
  conversation(s,r,review);assert.equal(review.story,'met');
  if(id==='jo'&&!route)s.herd.push({age:2,fed:true});
  Object.assign(s.today,inputs[id][route]);rememberWork(s);assert(!r.promise.ready);
  s.day++;rememberWork(s);assert.equal(r.promise.route,route,id);
  for(const miss of [{accepted:false,score:91},{accepted:true,score:69}])conversation(s,r,miss);
  assert(!r.promise.gift);assert.equal(s.money,540);
  const win={...review};conversation(s,r,win);assert.equal(win.story,'gift');
  s.day++;conversation(s,r,{score:95,accepted:true});assert.equal(r.promise.gift,2);
 }
 const s=createSave();s.day++;s.regulars.ben={promise:{met:1}};
 ok(s,'chore',{id:'food'});assert.equal(progress(s,'ben'),-1);
 maintain(s,a=>ok(s,a.op,a),'repair');assert.equal(progress(s,'ben'),1);
});
test('old open tickets survive and invalid dates, wrong lines and forged ready markers are rejected',()=>{
 const s=createSave();ok(s,'open');plate(s);ok(s,'next');
 for(const edit of [
  q=>q.met=2,q=>q.route=1,q=>q.gift=1,q=>Object.assign(q,{ready:1,route:0}),
  (_,a)=>a.today.line[1]='tom',(_,a)=>a.today.line.pop(),(_,a)=>a.today.line='sam',
  (_,a)=>a.ticket.id=3,(_,a)=>a.today.repaired=2
 ]){
  const a=resume(s);edit(a.regulars.sam.promise,a);assert(!validSave(a));
 }
 delete s.today.line;delete s.regulars.sam.promise;
 const old=resume(s);plate(old);ok(old,'next');assert.equal(old.ticket.person,'tom');assert(validSave(old));
});
test('partners feed the herd and share one physical gift. A duplicate delivery cannot grant another',()=>{
 const m=newRoom(42);
 for(const i of [0,1])assert.equal(enter(m,i,'伙伴'+i),'');
 const go=(i,op,a={})=>assert.equal(command(m,i,intent(view(m,i),{op,...a})),'',op);
 for(const i of [0,1])go(i,'ready',{value:true});
 advance(m,3);const s=m.game;
 const serve=()=>{
  cook(s,a=>command(m,1,intent(view(m,1),a)),dt=>advance(m,dt));
  const stale=intent(view(m,0),{op:'deliver'});go(1,'deliver');
  assert(command(m,0,stale));assert(isView(view(m,1)));
 };
 go(0,'open');serve();go(0,'end');go(0,'morning');
 feedHerd(s,a=>go(a.tag%2,a.op,a));go(0,'open');serve();go(0,'next');assert.equal(s.ticket.person,'sam');
 serve();for(const i of [0,1])assert.equal(giftCount(view(m,i).game),1);
});
