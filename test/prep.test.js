import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,tick,shiftEstimate} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {supply} from '../public/core/herd.js';
import {cents,valueOf} from '../public/core/accounts.js';
import {divide,byStock,cutting,packCount,targetGrip} from '../public/core/prep.js';
import {quoteGroup} from '../public/core/catering.js';
import {styles,sum} from '../public/core/catalog.js';
import {newRoom,enter,advance,view,intent,command,isView} from '../public/core/coop.js';
import {cook} from './recipe.js';
import {millByHand,finishKnife} from './hand-recipe.js';
const cut=(s,n=1400,task='whole')=>({op:'trim',task,grams:n,id:'F07',recipe:byStock(s.cuts[0]),value:true});
function act(s,op,details={}){
 const a={op,...details};
 for(const step of op==='mill'?millByHand(s,a):[a]){
  assert.equal(action(s,step),'',JSON.stringify(step));assert(validSave(s),step.op);
 }
}
function tray(s,n=8,style='house',g=styles[style].g,grip=targetGrip(style)){
 act(s,'trim',cut(s,n*g));act(s,'mill',{i:1,value:6});act(s,'weigh',{i:n,style,grams:g});
 act(s,'form',{value:grip});act(s,'pack');return s.lots.at(-1);
}
test('scale, trim, mill twice, press and pack preserve inventory and provenance even after a reload at every step',()=>{
 let s=createSave();const before=supply(s);
 const cost=valueOf(s.cuts[0],1400);
 const reload=()=>{s=readSave(JSON.stringify(s))};
 act(s,'trim',cut(s,1400,'clean'));reload();
 assert.equal(s.prep.scrap,35);assert.equal(s.prep.lot.grams,1365);
 assert.equal(supply(s).total+35,before.total);
 const init=s.prep.lot.tender;
 act(s,'mill',{i:2,value:5});reload();assert(s.prep.lot.tender>init);
 act(s,'weigh',{i:8,style:'house',grams:139});reload();
 act(s,'form',{value:40});reload();const thickness=s.prep.form.mm;
 act(s,'pack');reload();
 const formed=s.lots.at(-1);
 assert.equal(packCount(formed),8);assert.equal(formed.form.mm,thickness);assert.equal(s.prep.lot.grams,253);
 act(s,'packLoose');reload();assert(!s.prep);
 assert.equal(cents(sum(s.lots.slice(-2).map(b=>valueOf(b,b.grams)))),cents(cost));
 assert.equal(supply(s).total+35,before.total);
 act(s,'practice');
 assert(action(s,{op:'drop',i:0,lot:formed.id,style:'stuff'}));
 act(s,'drop',{i:0,lot:formed.id,style:'house'});
 const p=s.k.pans[0];assert.equal(p.g,139);assert.equal(p.mm,thickness);
 assert.equal(p.name,'整牛配比');assert.equal(s.lots.at(-2).grams,139*7);
});
test('all seven types, even small smash portions, are ordered and charged in exact tray units',()=>{
 for(const [style,r] of Object.entries(styles)){
  const s=createSave(),g=Math.ceil(r.g*.9),lot=tray(s,2,style,g);
  s.menu=[lot.id];act(s,'open');assert.equal(s.ticket.style,style);
  for(let i=0;i<2;i++)act(s,'drop',{i,lot:lot.id,style});
  assert.equal(lot.grams,0);assert.equal(s.k.used,g*2);assert(action(s,{op:'drop',i:2,lot:lot.id,style}));
 }
});
test('rough shaping and overworking change meat tenderness, thickness and juiciness',()=>{
 const a=tray(createSave()),b=tray(createSave(),8,'house',140,98);
 assert(b.tender<a.tender&&b.juice<a.juice&&b.form.mm<a.form.mm&&b.quality<a.quality);
});
test('bad input never partially consumes ingredients, grinds twice, or duplicates a shared tray',()=>{
 const s=createSave();
 const reject=a=>{const snapshot=structuredClone(s);assert(action(s,a));assert.deepEqual(s,snapshot)};
 for(const n of [1,23.4,8500,undefined,NaN])reject({...cut(s),grams:n});
 const a=cut(s);act(s,'trim',a);reject(a);reject({op:'mill',i:1,value:6});
 for(const step of finishKnife(s))act(s,step.op,step);
 reject({op:'mill',i:3,value:9});
 act(s,'mill',{i:1,value:4});reject({op:'mill',i:1,value:6});
 for(const [i,grams] of [[0,90],[2.1,95],[20,90],[5,1000]])reject({op:'weigh',i,style:'smash',grams});
 act(s,'weigh',{style:'smash',i:8,grams:90});act(s,'reshape');act(s,'packLoose');reject({op:'packLoose'});
 assert.equal(s.lots.length,3);
});
test('thaw and prep leftovers never outlive their refrigeration window',()=>{
 const s=createSave();act(s,'trim',cut(s));
 act(s,'sleep');act(s,'morning');assert.equal(s.prep.lot.fresh,1);
 act(s,'mill',{i:2,value:6});act(s,'sleep');assert(!s.prep);
 assert.equal(s.summary.coldWaste,3400);assert.equal(s.lots.length,0);
});
test('actual cut weights are conserved for uneven stock and the last pack',()=>{
 const s=createSave();
 for(let i=1;i<=90;i++){
  const b=s.cuts[0];b.parts=[i*7+20,i*4,65,0,120,i%7];
  assert.equal(sum(divide(b.parts,100)),100);
  const a=cut(s,sum(b.parts)),p=cutting(s,a);assert.deepEqual(p.take,b.parts);
 }
 s.cuts[0].parts=[0,0,0,0,0,999];assert(cutting(s,cut(s,100)).error);
});
test('pickup crew consumes every reserved patty, real sample on griddle, one payment, remaining dinner still runs',()=>{
 const s=createSave(),l=tray(s);const cost=valueOf(l,l.grams),q=quoteGroup(s,l,8);
 assert(quoteGroup(s,l,16).error);act(s,'convoy',{id:l.id,i:8});
 const cash=s.money;act(s,'open');assert.equal(s.ticket.group,8);assert.equal(l.grams,140);
 assert.equal(s.money,cash-q.fee);assert(validSave(s));
 cook(s,a=>action(s,a),n=>tick(s,n));act(s,'deliver');
 assert(s.review.accepted,JSON.stringify(s.review));assert.equal(s.review.base,q.price);
 assert.equal(l.grams,0);assert.equal(s.money,cash-q.fee+s.review.earned);
 assert.equal(s.totals.own,8);assert.equal(s.k.used,1120);assert(s.k.spent>=cost);
 assert(action(s,{op:'deliver'}));act(s,'next');assert.equal(s.ticket.person,'sam');assert.equal(s.ticket.id,1);
 act(s,'end');assert.equal(s.summary.house,8);
 assert.equal(s.summary.margin,cents(s.summary.income-s.summary.items-q.fee));
});
test('declined pickup and no-show cost the packing fee and the reserved beef, with no cash reward',()=>{
 const s=createSave(),l=tray(s);act(s,'convoy',{id:l.id,i:8});
 act(s,'convoy',{i:0});assert(!s.today.group);act(s,'convoy',{id:l.id,i:8});
 act(s,'open');act(s,'refuse');assert(!s.review.accepted);
 assert.equal(s.k.waste,980);assert.equal(s.review.earned,0);assert.equal(l.grams,140);
 act(s,'end');assert(s.summary.margin<0);
});
test('a crew can pass the same tray down the line and stale stage actions are rejected',()=>{
 const m=newRoom(2);
 for(let i=0;i<4;i++)enter(m,i,'班组'+i);
 for(let i=0;i<4;i++)command(m,i,{op:'ready',value:true});
 advance(m,4);const s=m.game;
 let i=0;
 for(const a of [cut(s),{op:'mill',i:2,value:5},{op:'weigh',grams:140,i:10,style:'house'},{op:'form',value:40},{op:'pack'}]){
  for(const step of a.op==='mill'?millByHand(s,a):[a]){
   const pkt=intent(view(m,i%4),step);
   assert.equal(command(m,i%4,pkt),'');assert(command(m,(i+1)%4,pkt));
   assert(isView(view(m,3)));i++;
  }
 }
 const l=s.lots.at(-1);assert.equal(l.grams,1400);
 const pkt=intent(view(m,1),{op:'convoy',id:l.id,i:8});
 assert(command(m,1,pkt));assert.equal(command(m,0,pkt),'');
 assert.equal(command(m,0,intent(view(m,0),{op:'open'})),'');
 assert.equal(s.ticket.group,8);assert.equal(s.ticket.sides.length,2);assert(isView(view(m,1)));
});

test('a sold-out convoy books just the driver, and the receipt matches direct kitchen costs',()=>{
 const s=createSave();
 s.lots=[];
 const raw={...cut(s),grams:1120};assert.equal(action(s,raw),'');
 act(s,'mill',{i:1,value:6});act(s,'weigh',{style:'house',grams:140,i:8});
 act(s,'form',{value:44});act(s,'pack');
 const id=s.lots[0].id;
 act(s,'convoy',{i:8,id});act(s,'open');
 assert.equal(s.today.orders,1);
 cook(s);act(s,'deliver');
 const r=s.review;assert.equal(r.margin,cents(r.earned-r.cost));
 act(s,'next');assert.equal(s.state,'report');
 assert.equal(s.summary.bills.shift,15);assert.equal(s.summary.bills.settlement,Math.ceil(r.base*.08));
 assert.equal(s.summary.margin,r.margin);
});

test('a second freezer parcel traces back to the actual steer across recall, cooking and payment',()=>{
 const s=createSave();act(s,'contract',{tag:102,id:'whole'});
 for(let i=0;i<2;i++){act(s,'sleep');act(s,'morning')}
 const order=s.record[0];
 act(s,'thaw',{id:order.id,grams:1120});
 const b=s.cuts.at(-1);
 act(s,'trim',{...cut(s,1120),id:b.id,recipe:byStock(b)});
 act(s,'mill',{i:1,value:6});act(s,'weigh',{style:'house',grams:140,i:8});
 act(s,'form',{value:44});act(s,'pack');
 act(s,'convoy',{i:8,id:s.lots.at(-1).id});act(s,'open');
 const refused=readSave(JSON.stringify(s));act(refused,'refuse');assert(!refused.record[0].sales);
 cook(s);act(s,'deliver');
 const r=s.review;
 assert.equal(r.cost,s.today.group.cost);
 assert.equal(r.trace.batch,b.id);assert.equal(r.trace.order,order.id);
 assert.equal(r.trace.tag,102);assert.equal(r.trace.grade,order.quality);
 assert.deepEqual(order.sales,{grams:1120,patties:8,pay:r.earned,visits:1,ratings:r.score});
 assert.equal(s.totals.traced,8);
 assert(action(s,{op:'deliver'}));act(s,'next');assert(s.badges.includes('从牧场到餐桌'));
 assert.deepEqual(readSave(JSON.stringify(s)).record[0].sales,order.sales);
});

test('the last cold bin can hold one full tray or loose beef, never an unstoreable remainder',()=>{
 const s=createSave();
 while(s.lots.length<13)tray(s,1);
 act(s,'trim',cut(s,280));act(s,'mill',{i:1,value:6});
 const before=structuredClone(s);
 assert.match(action(s,{op:'weigh',grams:140,style:'house',i:1}),/一个冷藏格/);
 assert.deepEqual(s,before);
 act(s,'weigh',{grams:140,style:'house',i:2});act(s,'form',{value:44});act(s,'pack');
 assert.equal(s.lots.length,14);assert.equal(s.prep,null);
 act(before,'packLoose');assert.equal(before.lots.at(-1).grams,280);assert.equal(before.prep,null);
});
test('explain why a remnant is unusable without consuming anything',()=>{
 const s=createSave(),b=s.cuts[0];
 for(const [meat,fat,reason] of [[0,120,/只剩牛脂/],[40,36,/不足 90/],[71,250,/不足 90/],[82,250,/最多可配 100/]]){
  b.parts=[meat,0,0,0,0,fat];const before=structuredClone(s);
  assert.match(action(s,cut(s,140)),reason);assert.deepEqual(s,before);
 }
 act(s,'trim',cut(s,100));assert.equal(s.prep.take[5],18);
});
test('legacy animal contracts remain readable but broken point-of-sale histories cannot poison the ledger',()=>{
 const s=createSave();act(s,'contract',{tag:102,id:'whole'});
 const h=s.record[0];
 for(const key of ['months','basis','sire','feed','trust','rate','total','plan'])delete h[key];
 assert.equal(readSave(JSON.stringify(s)).record[0].tag,102);
 for(const patch of [{breed:'unknown'},{id:null},{feed:'unknown'},{basis:'bad'},{sales:{patties:1,grams:140,pay:5,visits:0,ratings:85}}]){
  assert(!validSave({...s,record:[{...h,...patch}]}));
 }
});

test('opening quote matches the first ticket, charges the test cook and rounds fees up exactly once',()=>{
 const s=createSave();
 act(s,'limit',{value:1});
 for(const price of [.85,1,1.15,1.35]){
  const trial=structuredClone(s);trial.price=price;
  const forecast=shiftEstimate(trial);
  assert.equal(forecast.regular,1);
  act(trial,'open');assert.equal(trial.ticket.price,forecast.price);
  cook(trial);act(trial,'deliver');const r=trial.review;
  assert.equal(forecast.per,r.cost);
  act(trial,'next');const d=trial.summary;
  assert.equal(forecast.net,cents(d.profit-r.tip));
  const fixed=d.fees-d.bills.settlement;
  const result=n=>n-Math.ceil(n*.08)-fixed-r.cost;
  assert(result(forecast.minimum)>=0&&result(forecast.minimum-1)<0);
 }
 const a=shiftEstimate(s);s.today.items=7.19;
 assert.equal(shiftEstimate(s).net,cents(a.net-7.19));
});
test('the group-only shift can lose money despite accepting the order, and normal diners change the projection',()=>{
 const s=createSave(),l=tray(s);
 act(s,'convoy',{id:l.id,i:8});
 const full=shiftEstimate(s);assert.equal(full.regular,3);
 act(s,'limit',{value:1});
 const alone=shiftEstimate(s);
 assert.equal(alone.regular,0);assert(alone.net<0&&full.net>alone.net);
 act(s,'open');cook(s);act(s,'deliver');const tip=s.review.tip;
 act(s,'next');assert.equal(cents(s.summary.profit-tip),alone.net);
});

test('the main pasture is credited from actual fresh grazing through thaw, hand grinding, plating and payment',()=>{
 let s=createSave(832);
 act(s,'turnout');act(s,'unlatch',{id:'willow'});tick(s,90);
 act(s,'droving',{id:'home'});tick(s,95);act(s,'stable');
 assert.deepEqual(s.herd[1].fields,{willow:1});
 act(s,'turnout',{id:'walk'});act(s,'unlatch',{id:'cedar'});tick(s,113);
 act(s,'droving',{id:'home'});tick(s,110);act(s,'stable');
 assert.deepEqual(s.herd[1].fields,{willow:1});
 act(s,'contract',{tag:102,id:'whole'});
 const order=s.record[0],origin={id:'willow',days:1};
 assert.deepEqual(order.finish,origin);
 for(let i=0;i<2;i++){act(s,'sleep');act(s,'morning')}
 s=readSave(JSON.stringify(s));
 act(s,'thaw',{id:order.id,grams:1120});act(s,'combine',{id:order.id});
 const b=s.cuts.at(-1);assert.deepEqual(b.finish,origin);
 act(s,'trim',{...cut(s,1120),id:b.id,recipe:byStock(b)});
 act(s,'mill',{i:1,value:6});act(s,'weigh',{style:'house',grams:140,i:8});
 act(s,'form',{value:44});act(s,'pack');
 act(s,'convoy',{i:8,id:s.lots.at(-1).id});act(s,'open');
 cook(s);act(s,'deliver');
 const r=s.review;assert(r.score>=70);
 assert.deepEqual(r.trace.finish,origin);assert.equal(r.trace.tag,102);
 assert.equal(s.localDishes.willow.served,1);assert.equal(s.record[0].sales.pay,r.earned);
 assert.ok(r.notes.at(-1).includes('白杨湾'));assert.equal(cents(r.earned-r.cost),r.margin);
 assert.equal(readSave(JSON.stringify(s)).reviews[0].trace.finish.days,1);
 const bad=structuredClone(s);bad.meatBook[0].finish.id='false';assert(!validSave(bad));
});
