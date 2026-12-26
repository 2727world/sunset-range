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
