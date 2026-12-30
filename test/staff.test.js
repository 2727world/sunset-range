import test from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick,work,shiftEstimate} from '../public/core/life.js';
import {validSave,readSave} from '../public/core/save.js';
import {agenda} from '../public/ui/field.js';
import {staffLine,skill,recordOf,pendingDrink,coverage,beforeService} from '../public/core/staff.js';
import {charges} from '../public/core/accounts.js';
import {barnReport,barnTargets,workSpot} from '../public/core/barn.js';
import {cupLevel,sideTaste,drinks} from '../public/core/sides.js';
import {newRoom,enter,advance,command,intent,view,isView} from '../public/core/coop.js';
import {sample,event,applyEvent,applySample} from '../public/core/sync.js';

const play=(s,op,props={})=>assert.equal(action(s,{op,...props}),'',op);
const staff=(s,id,task='hire',value)=>play(s,'staff',{id,task,value});
const reload=s=>readSave(JSON.stringify(s));
const copy=o=>JSON.parse(JSON.stringify(o));

test('a day contract costs cash once, survives reassignment and rest, expires without auto-renewal and keeps experience',()=>{
 const s=createSave(42),base=createSave(42),start=s.money,quote=shiftEstimate(s);
 for(const id of ['luz','cole','pip']){
  staff(s,id);
  assert.ok(action(s,{op:'staff',id,task:'hire'}));
 }
 assert.equal(start-s.money,44);
 assert.equal(s.today.flows.wages,-44);
 assert.equal(charges(s,false,3).shift,15);
 assert.equal(shiftEstimate(s).net,quote.net-44+14);
 staff(s,'luz','rest');work(s,12);
 assert.equal(s.barn,76);assert.match(staffLine(s,'luz'),/暂停/);
 staff(s,'luz','mode','beds');staff(s,'luz','resume');work(s,78);
 assert.equal(s.barn,100);assert.equal(s.waterTank,10);
 assert.equal(skill(s,'luz'),2);
 assert.equal(s.money,start-44);
 work(base,90);play(base,'sleep');play(s,'sleep');
 assert.equal(s.summary.profit,base.summary.profit-44);
 assert.equal(s.summary.cash,base.summary.cash-44);
 const next=reload(s);
 assert.equal(next.summary.hands.luz.work.bedStall,4);
 assert.equal(next.today.hands,undefined);
 const balance=next.money;
 play(next,'morning');tick(next,80);
 assert.equal(next.money,balance);
 assert.equal(skill(next,'luz'),2);staff(next,'luz');
 assert.equal(next.money,balance-14);
 assert.equal(recordOf(next,'luz').days,2);
});

test('a break at opening forfeits the contractor discount without refunding the signed wage',()=>{
 const s=createSave(42),balance=s.money;
 staff(s,'pip');staff(s,'pip','rest');
 assert.equal(charges(s,false,3).shift,29);
 assert.equal(s.money,balance-18);
 play(s,'open');assert.deepEqual(s.ticket.sides,[]);
 const n=s.today.orders;
 play(s,'end');assert.equal(s.summary.flows.wages,-18);
 assert.equal(s.summary.bills.shift,8+7*n);
 assert.equal(s.summary.hands.pip.paused,true);assert.ok(validSave(s));
});

test('the agenda accounts for delegated care and the opening estimate really matches unpaused work',()=>{
 const s=createSave(33);s.herd[3].age=2;
 const calf=s.herd[3],other=s.herd[2];
 assert.match(agenda(s)[1],/喂奶/);
 staff(s,'luz');
 assert.deepEqual(coverage(s).milk,[calf]);
 assert.match(agenda(s)[1],/放牧/);
 other.age=2;s.feedStock=1;
 assert.equal(coverage(s).milk.length,1);assert.match(agenda(s)[1],/代乳料/);
 other.age=8;staff(s,'luz','rest');
 assert.equal(beforeService(s),s);assert.match(agenda(s)[1],/喂奶/);
 staff(s,'luz','resume');staff(s,'luz','mode','beds');
 assert.match(agenda(s)[1],/喂奶/);
 staff(s,'luz','mode','care');
 s.minute=1019;
 assert.equal(beforeService(s).herd[3].fed,false);
 s.minute=900;
 const unchanged=structuredClone(s),est=beforeService(s);
 assert.deepEqual(s,unchanged);assert.equal(est.herd[3].fed,true);
 play(s,'open');
 assert.deepEqual(est.today.hands.luz,s.today.hands.luz);
 assert.equal(est.feedStock,s.feedStock);assert.equal(est.waterTank,s.waterTank);
 assert.equal(est.barn,s.barn);
});

test('no paid shift from a visitor, invalid role, bad contract, negative balance, late sign-on or the trail',()=>{
 const s=createSave();
 const a={op:'staff',id:'cole',task:'hire'};
 for(const bad of [{id:'toString'},{id:'__proto__'},{value:'drinks'},{task:'mode'},{task:'resume'}]){
  assert.ok(action(s,{...a,...bad}));
 }
 assert.ok(action(s,a,1));s.minute=1230;assert.ok(action(s,a));
 s.minute=460;s.money=11;assert.ok(action(s,a));
 s.money=50;play(s,'turnout');assert.ok(action(s,a));
 assert.equal(s.money,50);assert.deepEqual(s.staff,[]);assert.equal(s.today.hands,undefined);
});

test('working the barn uses actual water and milk, handles the last half-finished bed and lets a player work alongside',()=>{
 let s=createSave(983);s.herd[3].age=2;s.waterTank=0;
 const feed=s.feedStock,manure=s.farm.compost;
 staff(s,'luz');tick(s,2);
 assert.equal(s.today.hands.luz.goal.op,'milk');
 s=reload(s);tick(s,24);
 assert.equal(s.today.fed,1);assert.equal(s.feedStock,feed-1);
 assert.ok(s.herd.slice(0,3).every(c=>!c.fed));
 assert.ok(s.herd.every(c=>c.water>=90));
 assert.equal(s.waterTank,0);
 assert.equal(s.today.hands.luz.work.pumpWell,1);
 for(let i=0;i<20&&s.today.hands.luz.goal?.op!=='fork';i++)tick(s,.2);
 const job=s.today.hands.luz.goal;
 assert.equal(job.op,'fork');
 const target=barnTargets(s).find(t=>t.i===job.i);
 play(s,'fork',{i:job.i,...workSpot(target,job)});
 tick(s,90);
 assert.equal(s.barn,100);assert.equal(barnReport(s).next,'done');
 assert.equal(s.farm.compost,manure+2);assert.equal(s.totals.barns,1);
 assert.equal(s.today.hands.luz.work.fork,3);assert.equal(s.today.hands.luz.work.bedStall,4);
 assert.ok(validSave(s));
});

test('farm hand cannot water a herd that is away and a hired tail rider respects a stay, a pause and a parked cow',()=>{
 const s=createSave();staff(s,'cole');staff(s,'luz');play(s,'turnout');
 const p=s.outing,v=p.herd[0],water=s.waterTank;
 play(s,'unlatch');tick(s,2);v.missed=true;v.parked=true;tick(s,6);
 assert.equal(v.missed,true);assert.equal(s.today.hands.cole.work.bring,undefined);
 v.parked=false;play(s,'waitHerd');tick(s,4);assert.equal(v.missed,true);
 staff(s,'cole','rest');play(s,'waitHerd');v.missed=true;tick(s,6);assert.equal(v.missed,true);
 assert.equal(water,s.waterTank);
 staff(s,'cole','mode','rear');staff(s,'cole','resume');
 tick(s,10);
 assert.equal(v.missed,false);assert.equal(s.today.hands.cole.work.bring,1);
 assert.equal(s.today.hands.cole.work.calm,undefined);
 assert.ok(validSave(s));assert.deepEqual(reload(s).outing.helper,p.helper);
});

test('巡群 reaches real cows, earns a bond only once per tag and keeps the same roster on reload',()=>{
 let s=createSave(48);staff(s,'cole');play(s,'turnout');
 play(s,'unlatch',{id:'willow',task:'grass'});
 for(let i=0;i<20;i++){tick(s,4);assert.ok(validSave(s));if(i===4)s=reload(s)}
 assert.equal(s.today.hands.cole.work.calm,4);
 assert.equal(new Set(s.today.hands.cole.seen).size,4);
 tick(s,48);assert.equal(s.today.hands.cole.work.calm,4);
});

test('washing costs no invented inventory, handles multiple racks and closes out the last guest',()=>{
 const s=createSave();s.dishes=14;s.hygiene=11;staff(s,'pip','hire','wash');
 tick(s,95);
 assert.equal(s.dishes,0);assert.equal(s.hygiene,100);
 assert.equal(s.today.hands.pip.work.wash,14);
 play(s,'open');assert.deepEqual(s.ticket.sides,[]);
 play(s,'end');assert.equal(s.summary.hands.pip.work.wash,15);
 assert.equal(s.dishes,0);assert.ok(validSave(s));
});

test('one pair of hands cannot scrub a rack while holding a drink, even across a long kitchen tick',()=>{
 const s=createSave();staff(s,'pip');play(s,'open');s.dishes=4;s.hygiene=71;
 tick(s,4.2);
 const before=s.today.hands.pip.wash,bits=s.today.washing?.bits;
 assert.ok(s.k.cup);assert.ok(before>0);
 tick(s,1.6);
 assert.equal(s.today.hands.pip.wash,before);
 assert.equal(s.today.washing?.bits,bits);
 const copy=structuredClone(s);
 for(let i=0;i<200;i++)tick(copy,.05);
 tick(s,10);
 assert.equal(s.today.hands.pip.work.drink,1);
 assert.deepEqual(s.today.hands.pip.work,copy.today.hands.pip.work);
 assert.ok(Math.abs(copy.today.hands.pip.wash-s.today.hands.pip.wash)<.01);
 tick(s,30);assert.equal(s.dishes,0);assert.equal(s.today.hands.pip.work.wash,4);
});

test('all nozzles, sizes and ice settings use one actual portion, survive closing mid-pour and pass the ordinary taste test',()=>{
 for(const id of Object.keys(drinks))for(const size of ['regular','large'])for(let ice=0;ice<4;ice++){
  let s=createSave();staff(s,'pip');play(s,'open');
  s.ticket.sides=[id];s.ticket.extras={[id]:{ice,size}};
  const stock=s.stock[id];
  tick(s,3.95);assert.equal(s.k.cup,null);
  tick(s,1.4);assert.ok(s.k.cup.running);assert.ok(s.k.cup.liquid>0);
  s=reload(s);assert.equal(s.k.cup.running,false);
  tick(s,12);const c=s.k.sides[0];
  assert.equal(s.k.cup,null);assert.equal(s.k.sides.length,1);
  assert.equal(c.type,id);assert.equal(c.ice,ice);assert.equal(c.size,size);
  assert.equal(s.stock[id],stock-1);
  assert.equal(c.spill,0);assert.ok(cupLevel(c)>=.9&&cupLevel(c)<.94);
  assert.equal(sideTaste(c,{size,ice},s.k.time).penalty,0);
  assert.equal(s.today.hands.pip.work.drink,1);assert.ok(validSave(s));
 }
});

test('the server handles a two-drink ticket and never replaces discarded drinks or claims player cups',()=>{
 for(const which of ['early','late','manual','done','abandon']){
  const s=createSave();staff(s,'pip','hire','drinks');play(s,'open');
  assert.deepEqual(s.ticket.sides,['cola']);
  s.ticket.sides.push('tea');s.ticket.extras.tea={size:'regular',ice:0};
  const start=s.stock.cola;
  if(which==='early')play(s,'useCup');
  if(which==='manual'){play(s,'side',{id:'cola'});play(s,'binCup')}
  tick(s,5.6);
  if(which==='late'){
   const {serial,liquid}=s.k.cup;
   assert.ok(action(s,{op:'binCup'}));
   play(s,'useCup');assert.equal(s.k.cup.liquid,liquid);
   assert.equal(s.k.cup.serial,serial);assert.equal(s.k.cup.running,false);
   play(s,'binCup');
  }
  if(which==='abandon'){
   play(s,'refuse');assert.equal(s.k.cup,null);
   play(s,'next');assert.equal(s.k.cup,null);
   assert.ok(validSave(s));continue;
  }
  tick(s,30);
  assert.equal(s.k.cup,null);assert.equal(pendingDrink(s),undefined);
  assert.equal(s.stock.cola,start-Number(which!=='early'));
  if(which==='done'){
   assert.deepEqual(s.k.sides.map(c=>c.type),['cola','tea']);
   play(s,'removeSide',{i:0});tick(s,15);assert.equal(s.k.sides.length,1);
   assert.equal(s.today.hands.pip.work.drink,2);
  }else assert.equal(s.k.sides.length,0);
  assert.ok(validSave(s));
 }
});

test('staff migration and validation reject malformed rosters, assignments, serials and impossible payroll',()=>{
 const old=createSave();delete old.staff;
 assert.deepEqual(reload(old).staff,[]);
 const s=createSave();staff(s,'cole');staff(s,'pip');staff(s,'luz');work(s,2);
 for(const change of [
  a=>a.staff=null,a=>a.staff.pop(),a=>a.staff.push(a.staff[0]),a=>a.staff[0].xp=-1,
  a=>a.today.handRev='bad',a=>a.today.hands.luz.goal.x=80,a=>a.today.hands.pip.serial=8,
  a=>a.today.hands.cole.seen=[1,1],a=>a.today.hands.pip.mode='beds',a=>a.today.flows.wages=44
 ]){
  const a=copy(s);change(a);assert.equal(validSave(a),false);assert.throws(()=>reload(a));
 }
 play(s,'turnout');s.outing.helper.speed=-1;assert.equal(validSave(s),false);
});

test('the WebSocket authority publishes motion samples, reliable inventory barriers and a single manual handoff',()=>{
 const m=newRoom(42);
 for(let i=0;i<2;i++)assert.equal(enter(m,i,'牧人'+i),'');
 const request=(i,op,v={})=>command(m,i,intent(view(m,i),{op,...v}));
 for(let i=0;i<2;i++)assert.equal(request(i,'ready',{value:true}),'');
 advance(m,3);
 const a={task:'hire',id:'luz'};
 assert.ok(request(1,'staff',a));
 const stale=intent(view(m,0),{op:'staff',...a});
 assert.equal(request(0,'staff',a),'');assert.ok(command(m,0,stale));
 assert.equal(request(0,'staff',{task:'hire',id:'pip'}),'');
 let client=copy(view(m,1));
 function update(dt){
  advance(m,dt);
  if(client.revision===m.revision)client=applySample(client,copy(sample(m)));
  else client=applyEvent(client,copy(event(m,1,client.revision)));
  assert.ok(client);assert.ok(isView(client));
  assert.deepEqual(client.game.today.hands,copy(m.game.today.hands));
 }
 update(.2);update(9.1);assert.equal(client.game.waterTank,6);
 assert.equal(request(0,'open'),'');
 client=copy(view(m,1));update(4.1);update(.92);update(.1);
 assert.ok(client.game.k.cup.running);
 const handover=intent(view(m,0),{op:'useCup'});
 assert.equal(request(1,'useCup'),'');assert.ok(command(m,0,handover));
 assert.equal(m.game.k.cup.running,false);
 assert.equal(request(1,'pour',{value:true}),'');assert.equal(m.tap,1);
 update(.28);
 assert.equal(request(1,'pour',{value:false}),'');
 update(2);
 assert.equal(m.game.stock.cola,7);
 assert.equal(m.game.today.flows.wages,-32);
});
