import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,serve} from '../public/core/life.js';
import {inventory,stockRows,openSource,validBook} from '../public/core/stock.js';
import {readSave} from '../public/core/save.js';
import {supply} from '../public/core/herd.js';
import {millByHand} from './hand-recipe.js';
import {cook} from './recipe.js';
import {styles} from '../public/core/catalog.js';
import {byStock,grossWeight,trims} from '../public/core/prep.js';

const ok=(s,op,args={})=>assert.equal(action(s,{op,...args}),'',op);
function check(s){
 const v=inventory(s);
 assert.equal(v.left,supply(s).total);
 for(const b of v.rows){
  assert.equal(b.unclassified,0,b.id);
  assert.equal(b.grams,b.left+b.inbound+b.draw+b.trim+b.expired+b.bulk+b.dry,b.id);
  assert.equal(b.draw,b.paid+b.other+b.cooking);
 }
 assert.deepEqual(inventory(readSave(JSON.stringify(s))),v);
 return v;
}
const next=s=>{ok(s,'sleep');ok(s,'morning');return check(s)};
test('starter and market batches: source balances, fixed weights and no pooling scraps',()=>{
 const s=createSave(),v=check(s);
 assert.equal(v.left,15600);assert.equal(v.ready,13);assert.equal(v.loose,2000);
 assert.equal(v.chilled,13600);assert.equal(v.rows[0].left,10800);
 assert.equal(inventory(s,'smash').ready,21);
 ok(s,'source',{id:'wagyu'});
 const order=s.shipments.at(-1);
 assert.equal(check(s).inbound,2400);assert.equal(inventory(s).ships,17);
 const arrived=next(s);
 assert.equal(arrived.inbound,0);assert.equal(arrived.rows[0].chilled,2400);
 assert.equal(arrived.rows[0].possible,17);
 ok(s,'sellCut',{id:order.id});
 assert.equal(check(s).rows[0].bulk,2400);
});
test('a tagged cow remains one balance through delivery, thaw, merge, trim and drying',()=>{
 const s=createSave();
 ok(s,'contract',{id:'whole',tag:102});const id=s.record[0].id;
 const row=()=>check(s).rows.find(x=>x.id===id);
 assert.equal(row().grams,191800);assert.equal(row().left,0);assert.equal(row().ships,1370);
 next(s);next(s);
 assert.equal(row().chilled,4200);assert.equal(row().frozen,187600);assert.equal(row().possible,1370);
 ok(s,'thaw',{id,grams:1120});ok(s,'combine',{id});
 assert.equal(row().left,191800);assert.equal(row().chilled,5320);
 const b=row().cuts[0];ok(s,'trim',{id:b.id,task:'lean',value:true,recipe:byStock(b),grams:1120});
 assert.equal(row().trim,67);assert.equal(row().pending,1053);assert.equal(row().left,191733);
 ok(s,'aging',{id:b.id});next(s);assert(row().dry>0);assert.equal(row().expires,1053);
 next(s);assert.equal(row().pending,0);assert.equal(row().expired,1053);
 ok(s,'sellFrozen',{id});assert.equal(row().bulk,186480);
});
test('accepted market recipes are credited to the exact source',()=>{
 const s=createSave();ok(s,'source',{id:'highland'});next(s);
 const x=s.cuts.at(-1);
 ok(s,'grind',{id:x.id,recipe:s.recipes[0],grams:800});
 ok(s,'feature',{id:s.lots.at(-1).id});ok(s,'open');
 const row=()=>check(s).rows.find(b=>b.id===x.id);
 const t=s.ticket;
 assert.equal(t.lot,s.lots.at(-1).id);
 cook(s);const hot=row().cooking;assert(hot>0);
 assert.equal(serve(s),'');assert.equal(row().paid,hot);assert.equal(row().count,t.patties);
 assert.equal(row().other,0);
});
test('resuming 0.4 balances preserves prior sales without inventing the cause of depletion',()=>{
 const s=createSave();ok(s,'contract',{tag:102,id:'butcher'});next(s);next(s);
 const b=s.cuts.at(-1);
 b.parts[0]-=500;s.record[0].sales={patties:1,grams:140,pay:21,visits:1,ratings:80};
 delete s.meatBook;
 const upgraded=readSave(JSON.stringify(s)),v=stockRows(upgraded).find(x=>x.id===b.id);
 assert.equal(v.grams,38300);assert.equal(v.total,191800);
 assert.equal(v.left,37800);assert.equal(v.paid,140);assert.equal(v.unclassified,360);
 assert.deepEqual(inventory(readSave(JSON.stringify(upgraded))),inventory(upgraded));
});
test('mixed trays, double orders and substituted weights are counted per label',()=>{
 const s=createSave();
 s.lots[0].form={style:'house',g:150};s.lots[1].form={style:'thick',g:200};s.menu=['G12'];
 const v=inventory(s);
 assert.equal(v.ready,8);assert.equal(v.listed,0);assert.equal(v.fixed,4);
 assert.equal(inventory(s,'thick').listed,4);
});
test('the journal bounds exhausted receipts, retains live orders and rejects invalid entries',()=>{
 const s=createSave();
 for(let n=1;n<150;n++)openSource(s,{id:'T'+n,breed:'angus',own:false,grams:2400,source:'外采'});
 assert(s.meatBook.length<=64);assert(s.meatBook.some(b=>b.id==='F07'));assert(validBook(s.meatBook));
 s.meatBook[0].bulk=2500;assert(!validBook(s.meatBook));assert.throws(()=>readSave(JSON.stringify(s)));
});

test('target portions include trim loss and survive a resumed cut and a milling pass',()=>{
 for(const style in styles)for(const k in trims)for(let n=1;n<=60;n++){
  const grams=grossWeight(style,n,k);
  const net=g=>g-Math.round(g*trims[k].loss);
  assert.equal(net(grams),styles[style].g*n);
  assert.ok(net(grams-1)<net(grams));
 }
 const s=createSave(),b=s.cuts[0],grams=grossWeight('smash',4,'lean');
 ok(s,'trim',{id:b.id,task:'lean',value:true,style:'smash',grams,recipe:byStock(b)});
 const copy=readSave(JSON.stringify(s));
 assert.equal(copy.prep.plan,'smash');assert.equal(copy.prep.lot.grams,360);
 const id=copy.prep.lot.id;
 for(const [task,i,value] of [['x',0,250],['x',1,500],['x',2,750],['z',3,500]])ok(copy,'slice',{id,task,i,value});
 ok(copy,'mill',{value:6,i:1});ok(copy,'crank',{id,i:4});
 assert.equal(readSave(JSON.stringify(copy)).prep.plan,'smash');
 copy.prep.plan='nonsense';assert.throws(()=>readSave(JSON.stringify(copy)));
});

test('an eight-burger convoy and one sample balance at every step, including rejection',()=>{
 for(const outcome of ['accepted','rejected','refused']){
  const s=createSave(),b=s.cuts[0];
  ok(s,'trim',{id:b.id,recipe:byStock(b),task:'whole',value:true,grams:1120});
  for(const cmd of millByHand(s,{op:'mill',value:6,i:1}))ok(s,cmd.op,cmd);
  ok(s,'weigh',{style:'house',grams:140,i:8});ok(s,'form',{value:44});ok(s,'pack');
  const tray=s.lots.at(-1);
  const row=()=>check(s).rows.find(r=>r.id===b.id);
  ok(s,'convoy',{id:tray.id,i:8});ok(s,'limit',{value:1});ok(s,'open');
  assert.equal(row().cooking,980);assert.equal(tray.grams,140);
  if(outcome==='refused'){
   ok(s,'refuse');assert.equal(row().other,980);
  }else{
   if(outcome==='accepted')cook(s);
   else{
    ok(s,'add',{id:'sesame'});ok(s,'drop',{i:0,style:'house',lot:tray.id});ok(s,'lift',{i:0});ok(s,'close');
   }
   assert.equal(row().cooking,1120);ok(s,'deliver');
   assert.equal(s.review.accepted,outcome==='accepted');
   assert.equal(row().paid,outcome==='accepted'?1120:0);
   assert.equal(row().other,outcome==='accepted'?0:1120);
  }
  assert.equal(row().cooking,0);ok(s,'next');
  assert.equal(s.summary.used,row().draw);assert.equal(s.summary.waste,row().other);
 }
});
test('discarding a taste test debits the selected source precisely once',()=>{
 const s=createSave(),l=s.lots[0];
 ok(s,'practice');ok(s,'drop',{i:0,style:'house',lot:l.id});
 assert.equal(check(s).rows[0].cooking,140);ok(s,'discard',{i:0});ok(s,'end');
 const v=check(s);assert.equal(v.ready,12);assert.equal(v.rows[0].other,140);
 ok(s,'sleep');assert.equal(s.summary.used,140);assert.equal(s.summary.waste,140);check(s);
});
