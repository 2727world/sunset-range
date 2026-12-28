import {feedHerd,waterHerd} from './chores.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,isSave,action,tick,readyStock,volume,seasonGoal} from '../public/core/life.js';
import {cook} from './recipe.js';
function act(s,op,data={}){
 const err=action(s,{op,...data});assert.equal(err,'',JSON.stringify({op,data,err}));
}
test('morning, dusk, three real tickets, persistence during cooking, next morning',()=>{
 let s=createSave();
 feedHerd(s,a=>act(s,a.op,a),'mix');waterHerd(s,a=>act(s,a.op,a));
 const calls=[['grind',{recipe:s.recipes[1],id:s.cuts[0].id,grams:600}],['open',{}]];
 for(const [a,b] of calls)act(s,a,b);
 assert.equal(s.minute,1020);assert.equal(s.today.orders,3);
 assert.equal(s.herd.length,4);
 for(let i=0;i<3;i++){
   assert.equal(i,s.ticket.id);
   cook(s,a=>action(s,a),n=>{tick(s,n);s=JSON.parse(JSON.stringify(s));assert(isSave(s))});
   act(s,'deliver');const value=s.money;assert(action(s,{op:'deliver'}));assert.equal(s.money,value);assert(s.review.accepted,JSON.stringify(s.review));
   act(s,'next');
 }
 assert.equal(s.state,'report');assert.equal(s.summary.good,3);assert(s.summary.income>50);assert.equal(s.record.length,0);
 assert.equal(s.day,2);assert(seasonGoal(s)[0].got);act(s,'morning');
 assert(s.herd.length===4);assert.equal(s.state,'ranch');assert(isSave(s));
});
test('expiring supplies, feed shortage, work late, recover on next morning',()=>{
 const s=createSave();
 act(s,'chore',{id:'long'});act(s,'morning');assert.equal(s.day,8);
 assert.equal(volume(s),0);assert(action(s,{op:'open'}));
 act(s,'grind',{id:'F07',recipe:s.recipes[0],grams:500});act(s,'open');
 tick(s,500);assert(s.review&&!s.review.accepted);act(s,'end');
 act(s,'morning');assert(s.hygiene>0);
});
test('36-day ledger and preserved meat provenance through delivery and tasting',()=>{
 const s=createSave();act(s,'contract',{tag:102,id:'prime'});
 for(let i=0;i<2;i++){act(s,'sleep');act(s,'morning')}
 const lot=s.cuts.at(-1);assert(lot.source.includes('雪线'));
 act(s,'grind',{id:lot.id,recipe:s.recipes[0],grams:600});
 const l=s.lots.at(-1);assert(l.own);assert.equal(l.batch,lot.id);act(s,'practice');
 act(s,'add',{id:'brioche'});act(s,'drop',{i:0,lot:l.id,style:'house'});tick(s,9);
 act(s,'flip',{i:0});tick(s,9);act(s,'lift',{i:0});act(s,'deliver');
 assert.equal(s.state,'ranch');assert(s.log[0].text.includes('试煎'));
 for(let i=0;i<34;i++){act(s,'sleep');act(s,'morning');assert(isSave(s))}
 assert.equal(s.records.length,35);assert(s.money>200);
 s.money=9;act(s,'sleep');assert.equal(s.debt,60);assert(s.money>0&&s.money<60);
});
test('menu exclusion, re-supply and equipment investments',()=>{
 const s=createSave();
 act(s,'menu',{id:s.lots[0].id});assert.equal(readyStock(s).length,1);
 act(s,'upgrade',{id:'pump'});assert(action(s,{op:'upgrade',id:'pump'}));
 act(s,'open');assert.equal(s.ticket.lot,s.lots[1].id);
 act(s,'refuse');act(s,'end');act(s,'morning');
 assert(s.herd.every(c=>c.water===100));
});

test('invalid save structures cannot replace a working ranch or crash the ledger',async()=>{
 const {validSave}=await import('../public/core/save.js');
 const s=createSave(84);
 for(const change of [
  f=>{f.herd[0].history=[null]},f=>{f.herd[1].id=f.herd[0].id},f=>{f.herd[0].sire='missing'},
  f=>{f.log=[{}]},f=>{f.today.km=null},f=>{f.regulars.jo={last:{}}},f=>{f.reviews=[{notes:{}}]},
  f=>{f.lots[0].fat=NaN}
 ]){
  const copy=structuredClone(s);change(copy);assert.equal(validSave(copy),false);
 }
 assert(validSave(s));
});

test('counter retains the exact burger and sides across reload without charging twice',async()=>{
 const {readSave}=await import('../public/core/save.js');
 let s=createSave(5);act(s,'open');
 for(let i=0;i<3;i++){
   cook(s);const dish=structuredClone({stack:s.k.stack,sides:s.k.sides});
   const meat=dish.stack.filter(p=>p.type==='meat');
   const source=s.lots.find(l=>l.id===meat[0].lot);
   act(s,'deliver');const cash=s.money;
   s=readSave(JSON.stringify(s));
   assert.deepEqual(s.served,dish);assert.equal(s.k.stack.length,0);
   assert.equal(s.review.trace.name,source.name);assert.equal(s.review.trace.source,source.source);
   assert.equal(s.review.trace.grams,meat.reduce((n,p)=>n+p.g,0));
   assert(action(s,{op:'deliver'}));assert.equal(s.money,cash);
   act(s,'next');assert.equal(s.served,null);
 }
 assert(s.reviews.every(r=>r.trace&&!r.stack));
});

test('a regular remembers a chef-designed burger and rewards the blend across new batches',async()=>{
 const {readSave}=await import('../public/core/save.js');
 const {newTicket}=await import('../public/core/kitchen.js');
 const s=createSave(40);act(s,'sleep');act(s,'morning');act(s,'open');
 assert.equal(s.day,2);assert(s.ticket.surprise);assert.equal(s.ticket.person,'ben');
 const original=s.ticket;
 s.ticket={...original,style:'house',bun:'brioche',lot:'G11',patties:1,cheese:'swiss',
  veg:['pickle','bacon'],sauces:['bbq'],toast:'any',amount:'normal'};
 cook(s);s.ticket=original;act(s,'deliver');
 assert(s.review.accepted&&s.review.score>=70);assert(readSave(JSON.stringify(s)).regulars.ben.house);
 const remembered=s.regulars.ben;
 assert.deepEqual(remembered.last.veg,['pickle','bacon']);
 assert.deepEqual(remembered.last.sauces,['bbq']);
 act(s,'end');act(s,'morning');act(s,'sleep');act(s,'morning');assert.equal(s.day,4);
 act(s,'grind',{id:'F07',grams:500,recipe:{...remembered.recipe,grind:8}});
 act(s,'grind',{id:'F07',grams:500,recipe:{...remembered.recipe,name:'别名'}});
 act(s,'open');
 const q=s.ticket;
 assert(q.repeat&&q.matchingHouse&&!q.surprise);assert.equal(q.lot,s.lots.at(-1).id);
 const wrong=newTicket({...s,lots:s.lots.slice(0,1)},0);
 assert(!wrong.matchingHouse);assert.equal(wrong.price+4,q.price);
 s.stock.bacon=0;const fallback=newTicket(s,0);assert(!fallback.repeat&&fallback.surprise);
});
