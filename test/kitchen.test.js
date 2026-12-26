import test from 'node:test';
import assert from 'node:assert/strict';
import {newTicket,operate,judge} from '../public/core/kitchen.js';
import {heatStep,displayProbe} from '../public/core/fire.js';
import {styles} from '../public/core/catalog.js';
import {fixture,cook} from './recipe.js';
test('check all seven cooking methods with fresh, fully stocked orders',()=>{
 const tried=new Set();let score=0;const cases=360;
 for(let n=2;n<cases+2;n++){
   const s=fixture(n,n%40+2);const t=s.ticket;
   tried.add(t.style);cook(s);
   const r=judge(s);
   assert(!r.error&&r.accepted&&!r.unsafe,JSON.stringify({r,t}));
   score+=r.score;
 }
 assert.equal(tried.size,Object.keys(styles).length);assert(score/cases>85);
});
test('shared heat debt, contact side, probe, retained heat and cooling',()=>{
 const s=fixture(),k=s.k;
 const put=i=>operate(s,{op:'drop',i,lot:s.ticket.lot,style:'house'});
 const old=k.plates[1];assert.equal(put(0),'');assert(k.plates[1]<old);const t=k.plates[0];put(1);assert(k.plates[0]<t);
 heatStep(k,9.25);assert(k.pans[0].brown[0]>k.pans[0].brown[1]);
 assert.equal(displayProbe(k),null);operate(s,{op:'probe',i:0});assert.equal(displayProbe(k),'—');
 heatStep(k,.7);assert.match(displayProbe(k),/°C/);
 operate(s,{op:'flip',i:0});heatStep(k,8);assert.equal(displayProbe(k),null);
 assert(operate(s,{op:'lift',i:0}));operate(s,{op:'add',id:'potato'});assert.equal(operate(s,{op:'lift',i:0}),'');
 const p=k.stack.at(-1),early=p.core;heatStep(k,38);assert(p.core<early);assert(p.peak>=early);
});
test('inventory, back to pan, stale input and safety check',()=>{
 const s=fixture(),t=s.ticket,before=s.lots[0].grams;
 const op=(op,extra={})=>operate(s,{op,i:0,lot:t.lot,style:t.style,...extra});
 assert.equal(op('drop'),'');assert(op('drop'));op('add',{id:t.bun});op('lift');op('undo');
 assert(s.k.pans[0]);op('lift');op('close');assert(op('add',{id:'tomato'}));assert(op('drop',{i:-1}));
 assert.equal(s.lots[0].grams,before-140);
 const result=judge(s);assert(!result.accepted&&result.unsafe);assert.equal(result.earned,0);
});
test('cooking too long darkens both surfaces, food and topping changes affect review',()=>{
 const s=fixture();cook(s);const good=judge(s);assert(good.score>85);
 const p=s.k.stack.find(x=>x.type==='meat');p.brown=[2.3,2.6];assert(judge(s).score<good.score-25);
 const q=fixture();q.ticket={...q.ticket,bun:'whole',lot:q.lots.at(-1).id,cheese:'swiss'};
 cook(q);q.ticket.bun='rye';q.ticket.cheese='blue';
 assert(judge(q).score<85);
});
test('stock shortages constrain orders',()=>{
 const s=fixture();
 for(const k in s.stock)s.stock[k]=0;
 assert.equal(newTicket(s,0),null);
 s.stock.potato=1;s.lots.forEach(x=>x.grams=89);assert.equal(newTicket(s,0),null);
 s.lots[0].grams=90;assert.equal(newTicket(s,0).style,'smash');
});
test('heat integration independent of frame rate',()=>{
 const source=fixture(),k=source.k;operate(source,{op:'drop',style:'house',lot:source.ticket.lot,i:0});
 const other=structuredClone(k);heatStep(k,8);for(let i=0;i<800;i++)heatStep(other,.01);
 assert(Math.abs(k.pans[0].core-other.pans[0].core)<.5);
});

test('low stock reserves every filling and topping for new orders and regulars',()=>{
 const seen=new Set(),s=fixture(1,7);
 const usual={bun:'sesame',style:'stuff',cheese:'cheddar',patties:2,veg:[],sides:[],sauces:[],toast:'any',amount:'normal'};
 for(const key of ['mae','jo','tom','sam','ida','ben','lyn','ray'])s.regulars[key]={last:usual};
 for(let seed=1;seed<=1800;seed++){
  s.seed=seed;s.stock.cheddar=seed%5;s.stock.onion=seed%3;
  const stock={...s.stock},q=newTicket(s,0);seen.add(q.style);
  assert.deepEqual(s.stock,stock);
  if(q.repeat)assert(s.stock.cheddar>=4);
  const onion=(q.style==='okla'?q.patties:0)+Number(q.veg.includes('onion'));
  const cheese=(Number(q.style==='stuff')+Number(q.cheese==='cheddar'))*q.patties;
  assert(onion<=stock.onion&&cheese<=stock.cheddar);
 }
 assert.equal(seen.size,7);
 s.day=5;
 for(let i=0;i<20;i++){
  s.seed=i;const q=newTicket(s,0);assert.equal(q.person,'lyn');assert.equal(q.surprise,false);
 }
});
test('undo keeps the original toast and charcoal grate rather than refunding cooked food',()=>{
 const s=fixture(),k=s.k;
 const run=(op,props={})=>assert.equal(operate(s,{op,i:2,...props}),'');
 run('toast',{id:'potato'});heatStep(k,3);const toast={...k.toast},left=s.stock.potato;
 run('takeToast');run('undo');assert.deepEqual(k.toast,toast);assert.equal(s.stock.potato,left);
 run('takeToast');run('drop',{style:'fire',lot:s.ticket.lot});run('lift');run('undo');
 assert(k.pans[2].grill);assert.equal(k.pans[0],null);
});

test('moving a patty between griddle and grill preserves both faces and the probe',()=>{
 const s=fixture(),k=s.k;
 const run=(op,i,to)=>operate(s,{op,i,to,style:'fire',lot:s.ticket.lot});
 assert.equal(run('drop',2),'');const grams=s.lots[0].grams;
 heatStep(k,9);run('probe',2);const p=k.pans[2],mark=p.marks[0],core=p.core;
 assert(mark>0);assert.equal(p.marks[1],0);assert(run('transfer',2,8));assert(run('transfer',2,2));
 run('lid',2);assert(run('transfer',2,1));run('lid',2);assert.equal(run('transfer',2,1),'');
 assert.equal(k.pans[2],null);assert.equal(k.pans[1],p);assert(!p.grill);
 assert.equal(p.core,core);assert.equal(k.probe.index,1);
 run('flip',1);heatStep(k,8);
 assert.deepEqual(p.marks,[mark,0]);assert(p.brown[1]>0);assert.equal(s.lots[0].grams,grams);
 run('drop',0);assert(run('transfer',1,0));assert.equal(k.pans[1],p);
});
