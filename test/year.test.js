import {maintain,cleanBarn,feedHerd,waterHerd} from './chores.js';
import test from 'node:test';
import {createSave,action,readyStock,tick,guests} from '../public/core/life.js';
import {sum} from '../public/core/catalog.js';
import {stockRows} from '../public/core/stock.js';
import {validSave} from '../public/core/save.js';
import {supply,readyIn,siblings} from '../public/core/herd.js';
import {timeline} from '../public/core/forecast.js';
import {byStock} from '../public/core/prep.js';
import {cook} from './recipe.js';
import {millByHand} from './hand-recipe.js';
import assert from 'node:assert/strict';
// A deterministic rancher, using only public commands. One game year = 112 nights.
function year(policy,seed=42,days=112){
 const s=createSave(seed),q=(op,o={})=>{const err=action(s,{op,...o});if(err)throw new Error('d'+s.day+' '+JSON.stringify({op,...o})+' '+err)};
 const chore=id=>q('chore',{id}),cow=(task,tag,value)=>q('cow',{task,tag,value}),send=a=>q(a.op,a);
 let requested=0,done=0,sales=0,used=0,lost=0,batches=0,income=0,profit=0,firstReady=0,net=0,group=0,harvests=[];
 for(let i=1;i<=days;i++){
  if(s.day!==i)throw Error('day '+s.day);
  const before=supply(s);
  if(!firstReady&&s.herd.find(x=>x.id===103&&!readyIn(x)))firstReady=i;
  if(i===1||policy!=='diner'&&before.total+before.inbound<18000&&i>3){
   const c=s.herd.filter(c=>!readyIn(c)&&c.id!==101)[0];
   if(c&&s.herd.length>1){
    q('contract',{id:'whole',tag:c.id});harvests.push([i,c.id]);net+=s.shipments.at(-1).grams;
   }
  }
  if(s.money>550&&!s.owns.awning)q('upgrade',{id:'awning'});
  if(s.money>650&&!s.owns.pump)q('upgrade',{id:'pump'});
  if(s.money>770&&!s.owns.solar)q('upgrade',{id:'solar'});
  if(s.barn<65)cleanBarn(s,send);
  for(const c of s.herd)cow('brush',c.id);
  if(s.feedStock<s.herd.length+1)chore('hay');
  waterHerd(s,send);feedHerd(s,send);
  for(const c of s.herd)if(c.health<75)cow('vet',c.id);
  for(const [id,n] of Object.entries(s.stock))if(n<3)q('stock',{id});
  if(s.condition<48)maintain(s,send,'repair');
  if(s.hygiene<60||s.dishes>4)maintain(s,send,'wash');
  const limit=policy==='steady'?(timeline(s,140,6).limit??12)-Math.ceil((guests(s)+1)*200/140):48;
  const n=policy!=='diner'?([48,32,16,8].slice(+(s.rep<80)+ +(s.rep<65)+ +(s.rep<50)).find(n=>n<=limit)||0):0;
  // Make the standard batches from a single package, reserving the rest for the next morning.
  function prep(g,formed){
   let b=s.cuts.find(b=>sum(b.parts)>=g);
   if(!b&&formed){
    const any=s.cuts.find(b=>sum(siblings(s,b).map(k=>sum(k.parts)))>=g);
    if(any){q('combine',{id:any.id});b=s.cuts.at(-1)}
   }
   if(!b){
    const box=s.freezer.find(b=>b.grams>=g);if(!box)return false;
    q('thaw',{id:box.id,grams:formed?g:2800});b=s.cuts.at(-1);
   }
   const r=byStock(b);
   q('trim',{id:b.id,grams:g,value:true,recipe:r,task:'whole'});
   for(const a of millByHand(s,{op:'mill',value:6,i:1}))q(a.op,a);
   batches++;
   if(formed){
    q('weigh',{style:'house',grams:140,i:formed});q('form',{value:44});q('pack');
    q('convoy',{id:s.lots.at(-1).id,i:formed});
   }else q('packLoose');
   return true;
  }
  if(n)prep(n*140,n);
  let need=(guests(s)+1)*200-sum(readyStock(s).filter(l=>!l.form).map(l=>l.grams));
  while(need>=90){
   const b=s.cuts.find(b=>sum(b.parts)>=90);
   const g=Math.min(need,b?sum(b.parts):8400);
   if(!prep(g))break;
   need-=g;
  }
  if(!readyStock(s).length)break;
  q('open');requested+=s.today.orders;
  while(s.ticket){
   const t=s.ticket;
   cook(s,a=>action(s,a),n=>tick(s,n));
   q('deliver');done++;
   if(s.review.accepted){sales+=t.group||1;if(t.group)group++}
   assert.ok(t.own);
   q('next');
  }
  assert.equal(s.state,'report');assert.ok(validSave(s),'invalid after day '+i);
  for(const b of stockRows(s)){
   assert.equal(b.unclassified,0,'untraced beef from '+b.id+' on day '+i);
   assert.equal(b.grams,b.left+b.inbound+b.draw+b.bulk+b.expired+b.trim+b.dry,'total '+b.id+' on day '+i);
   assert.equal(b.cooking,0);
  }
  const d=s.summary;
  assert.equal(d.income+sum(Object.values(d.flows)),d.balance);
  assert.equal(d.cash-d.start,d.balance);
  used+=d.used||0;income+=d.income;profit+=d.profit;lost+=(d.coldWaste||0)+(d.trim||0);
  assert.equal(net+15600,supply(s).total+supply(s).inbound+used+lost,'d'+i+' mass');
  if(s.failed)break;
  q('morning');
 }
 assert.equal(s.totals.own,sales);
 return {day:s.day,requested,done,sales,batches,group,net,used,lost,remaining:supply(s).total,income,profit:Math.round(profit),cash:s.money,debt:s.debt,firstReady,harvests};
}
for(const policy of ['diner','rush','steady']){
 test('self-supplied farm and diner • '+policy,t=>{
  const run=year(policy);t.diagnostic(JSON.stringify(run));
  assert.ok(run.cash>0);assert.equal(run.debt,0);
  if(policy==='rush'){
   // Reserving every possible large convoy should outpace the growing steer.
   assert.ok(run.day>=25&&run.day<47);
   assert.ok(run.remaining<90);assert.equal(run.harvests.length,1);
  }else{
   assert.equal(run.day,113);
   assert.ok(run.done>=run.requested*.97);
   assert.equal(run.firstReady,47);
   assert.ok(run.sales>600);
   if(policy==='steady'){
    assert.ok(run.group>=90);assert.ok(run.sales>1900);
    assert.deepEqual(run.harvests,[[1,102],[47,103]]);
   }else assert.deepEqual(run.harvests,[[1,102]]);
  }
 });
}
