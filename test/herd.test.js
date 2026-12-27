import test from 'node:test';
import assert from 'node:assert/strict';
import {ranchStart,tend,nightHerd,nightCold,purchase,phase,metrics,processCow,startMeat,grind,orderBeef,storeRecipe,cutBatch} from '../public/core/herd.js';
import {breeds,sum} from '../public/core/catalog.js';
const setup=()=>({...ranchStart(),seed:7,day:1,money:5000,weather:'clear',owns:{}});
test('pasture and feeding change tomorrow’s beef, pedigree survives calving',()=>{
 const a=setup(),b=setup();const c=a.herd[0],d=b.herd[0];
 assert.equal(phase(c),'成牛');assert.equal(phase(a.herd.at(-1)),'幼犊');
 assert(tend(a,c,'mate','hereford'));
 for(let i=0;i<9;i++){
  for(const h of [a,b]){h.day++;h.weather=i%3===0?'heat':'clear'}
  for(const op of ['water','groom','walk','feed'])tend(a,c,op,'mix');
  const n=a.feedStock;assert(tend(a,c,'feed','mix'));assert.equal(n,a.feedStock);
  nightHerd(a,[]);nightHerd(b,[]);
 }
 assert.equal(a.herd.length,5);assert.match(a.herd.at(-1).parent,/黑莓/);
 assert(metrics(c).quality>metrics(d).quality+8);
 assert(c.kg>d.kg);assert(c.trust>d.trust);
});
test('processing contract and two-night delivery apply exactly once',()=>{
 const s=setup(),x=s.herd[1];assert(processCow(s,s.herd[0],'prime'));assert(processCow(s,s.herd[3],'whole'));
 assert.equal(processCow(s,x,'prime'),'');assert.equal(s.herd.length,3);
 assert(processCow(s,x,'prime'));const sale=s.shipments[0];
 nightCold(s,[]);s.day++;assert.equal(s.cuts.length,0);nightCold(s,[]);s.day++;
 assert.equal(s.cuts[0].id,sale.id);assert.equal(sum(s.cuts[0].parts),4200);assert.equal(4200+s.freezer[0].grams,sale.grams);assert.equal(s.money,4938+sale.income);
 nightCold(s,[]);assert.equal(s.money,4938+sale.income);
});
test('grinding conserves mass and invalid recipes cannot partially consume ingredients',()=>{
 const s=setup();startMeat(s);
 assert.equal(sum(s.lots.map(b=>b.grams))+sum(s.cuts.map(b=>sum(b.parts))),15600);
 assert.equal(s.lots.length,2);
 const initial=structuredClone(s);
 for(const mix of [[100],[66,35,0,0,0,-1],[40,0,0,0,0,60],[20,20,20,20,10,11],[0,0,100,0,0,0]]){
  assert(grind(s,'F07',{name:'无效',mix,grind:6},3000));
 }
 assert.deepEqual(initial,s);
 const r={name:'草原',grind:5,mix:[40,20,10,15,10,5]};
 assert.equal(storeRecipe(s,r),'');assert(storeRecipe(s,r.name));
 assert.equal(grind(s,'F07',r,800),'');
 assert.equal(s.lots.at(-1).grams,800);assert.equal(s.lots.at(-1).age,4);
 assert.equal(s.lots.at(-1).own,true);
});
test('chiller extends storage without extending raw ground meat',()=>{
 const s=setup();s.owns.cold=true;startMeat(s);s.cuts[0].aging=true;
 for(let i=0;i<13;i++){nightCold(s,[]);s.day++}
 assert(!s.lots.length);assert.equal(s.cuts.length,2);
 assert.equal(grind(s,'F07',s.recipes[0],200),'');
 for(let i=0;i<5;i++){nightCold(s,[]);s.day++}
 assert(!s.cuts.length);assert(!s.lots.length);
});
test('every supplier ships cuts; new calves respect barn and reserved spaces',()=>{
 const s=setup();
 for (const breed of Object.keys(breeds))assert.equal(orderBeef(s,breed),'');
 nightCold(s,[]);assert.equal(s.cuts.length,10);
 for(let i=0;i<3;i++)assert.equal(purchase(s,'hereford'),'');
 assert(purchase(s,'brahman'));
 assert.equal(sum(cutBatch({grams:4901},1).parts),4901);
});

test('grooming by hand earns trust only once per day and resets at night',()=>{
 const s=setup(),c=s.herd[0];
 const before=c.trust;
 assert.equal(tend(s,c,'brush'),'');
 assert.equal(c.trust,before+19);assert.equal(c.clean,100);
 assert(tend(s,c,'groom'));assert(tend(s,c,'brush'));
 assert.equal(c.trust,before+19);
 nightHerd(s,[]);s.day++;
 const next=c.trust;
 assert.equal(tend(s,c,'groom'),'');
 assert.equal(c.trust,next+12);assert(tend(s,c,'brush'));
});
