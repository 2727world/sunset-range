import {manifest} from '../public/core/yard.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {supply,quoteCow,readyIn,foreignCost} from '../public/core/herd.js';
import {creditLimit,animalCost,cents,feedUnit,valueOf} from '../public/core/accounts.js';
import {newRoom,enter,advance,view,intent,command,isView} from '../public/core/coop.js';
import {sum} from '../public/core/catalog.js';
function ok(s,op,opt={}){assert.equal(action(s,{op,...opt}),'',op)}
function tomorrow(s){ok(s,'sleep');ok(s,'morning')}
function check(s){
 const r=s.summary;
 assert.equal(r.income+sum(Object.values(r.flows)),r.balance);
 assert.equal(r.cash-r.start,r.balance);
 assert.equal(r.fees,sum(Object.values(r.bills)));
 assert(validSave(s));
}
test('a single healthy steer can bridge to the next animal without buying a shipment',()=>{
 const s=createSave(),x=s.herd[1],initial=supply(s,140,60);
 assert.equal(initial.own,15600);assert.equal(initial.total,15600);
 assert.equal(initial.herd.filter(h=>!h.days).length,1);
 const q=quoteCow(x);
 assert.equal(q.grams,191800);
 assert.equal(Math.floor(q.grams/140),1370);
 assert.equal(Math.floor(q.grams/initial.daily),22);
 assert(readyIn(s.herd[2])>=45);
 const old=animalCost(x);
 for(let i=0;i<3;i++)ok(s,'cow',{tag:102,task:'offer',value:'mix',i});
 assert.equal(animalCost(x),cents(old+feedUnit*2));
 const raised=quoteCow(x);
 assert.equal(cents(valueOf(raised,raised.total)),cents(animalCost(x)+62));
 ok(s,'contract',{id:'whole',tag:102});
 assert.equal(s.shipments.length,1);assert.equal(supply(s).inbound,191800);
 tomorrow(s);assert.equal(s.freezer.length,0);
 tomorrow(s);const vault=s.freezer[0];
 assert.equal(vault.grams,187600);
 assert.equal(sum(s.cuts.at(-1).parts),4200);
 const before=supply(s);
 ok(s,'thaw',{id:vault.id,grams:2800});
 const pack=s.cuts.at(-1);
 assert.equal(pack.parent,vault.id);assert.equal(pack.own,true);
 assert.equal(pack.rate,raised.rate);assert.match(pack.source,/雪线/);
 assert.equal(supply(s).total,before.total);
 ok(s,'grind',{id:pack.id,grams:500,recipe:s.recipes[0]});
 assert.equal(supply(s).total,before.total);
 const lot=s.lots.at(-1),cash=s.money;
 ok(s,'practice');ok(s,'drop',{lot:lot.id,i:0,style:'house'});
 assert.equal(s.k.spent,cents(valueOf(lot,140)));assert.equal(s.money,cash);
 ok(s,'end');ok(s,'sleep');check(s);
 assert.equal(s.summary.used,140);assert.equal(s.summary.waste,140);
 assert.equal(s.summary.bills.vault,6);
 assert.equal(s.summary.margin,-cents(valueOf(lot,140)));
});
test('supplier cash paid at order, cost per kg follows batch, ageing and expiry write off only inventory',()=>{
 const s=createSave(),cost=foreignCost(s,'wagyu');
 ok(s,'source',{id:'wagyu'});ok(s,'sleep');check(s);
 assert.equal(s.summary.flows.inventory,-cost);
 assert.equal(s.summary.profit,-s.summary.fees);
 ok(s,'morning');
 const b=s.cuts.at(-1);assert.equal(b.own,false);
 assert.equal(cents(valueOf(b,2400)),cost);
 ok(s,'aging',{id:b.id});ok(s,'sleep');check(s);
 assert(s.summary.coldWaste>2000);
 assert.equal(s.summary.balance,-s.summary.fees);
 assert.equal(s.summary.profit,cents(-s.summary.fees-s.summary.spoilage));
});
test('finite credit, warning, rescue, and an actual game over that cannot be bypassed by reloading',()=>{
 const s=createSave();s.money=s.today.start=0;
 let i=0;
 do{
  ok(s,'sleep');check(s);assert(s.debt<=creditLimit);i++;
  if(!s.arrears)ok(s,'morning');
 }while(!s.arrears&&i<50);
 assert.equal(s.arrears,1);assert.equal(s.debt,creditLimit);assert(!s.failed);
 const rescued=readSave(JSON.stringify(s));ok(rescued,'morning');
 for(const [i,p] of manifest(rescued).entries())ok(rescued,'placeLoad',{i,...p.hint});
 for(const i of [0,1])ok(rescued,'tieLoad',{i});
 ok(rescued,'sleep');check(rescued);
 assert.equal(rescued.arrears,0);assert(rescued.money>=0);
 ok(s,'morning');ok(s,'sleep');check(s);assert(s.failed);
 const closed=readSave(JSON.stringify(s));assert(action(closed,{op:'morning'}));
 assert(action(closed,{op:'open'}));assert.equal(closed.state,'report');
 ok(closed,'restart');assert(validSave(closed));assert.equal(closed.money,540);
 assert.equal(closed.day,1);assert.equal(closed.herd.length,4);assert.equal(closed.run,1);
});
test('interest, auto repayment and early repayment never affect profit as a principal expense',()=>{
 const s=createSave();s.debt=90;ok(s,'repay',{value:30});ok(s,'sleep');check(s);
 assert.equal(s.summary.bills.interest,1);assert.equal(s.debt,45);
 assert.equal(s.summary.flows.repay,-45);assert.equal(s.summary.profit,-s.summary.fees);
 assert.equal(s.summary.balance,s.summary.profit-45);
});
test('boarding stops on the first warning and legacy debt and inventory survive a migration',()=>{
 const s=createSave();s.money=s.today.start=112;s.debt=320;
 for(const k of ['freezer','failed','arrears'])delete s[k];
 const restored=readSave(JSON.stringify(s));
 assert.equal(restored.debt,320);assert.equal(restored.cuts[0].parts[0],s.cuts[0].parts[0]);
 ok(restored,'chore',{id:'long'});
 assert.equal(restored.arrears,1);assert(!restored.failed);assert(restored.day<8);
 assert(validSave(restored));restored.freezer=[{grams:-12}];assert(!validSave(restored));
});
test('a single cooperative delivery, concurrent thaw and host-only restart preserve shared cash',()=>{
 const m=newRoom(42);
 for(let i=0;i<2;i++){enter(m,i,'店员'+i);command(m,i,{op:'ready',value:true})}
 advance(m,3.1);
 const run=(op,a={},i=0)=>command(m,i,intent(view(m,i),{op,...a}));
 assert.equal(run('contract',{id:'whole',tag:102}),'');
 for(let i=0;i<2;i++){assert.equal(run('sleep'),'');assert.equal(run('morning'),'')}
 const s=m.game,b=s.freezer[0];
 const packet=intent(view(m,1),{op:'thaw',grams:1400,id:b.id});
 assert.equal(command(m,0,packet),'');assert(command(m,1,packet));
 assert.equal(b.grams,186200);assert(isView(view(m,1)));
 s.debt=180;s.money=0;s.arrears=1;assert.equal(run('sleep'),'');assert(s.failed);
 assert(run('restart',{},1));assert.equal(run('restart'),'');assert(isView(view(m,0)));
 assert.equal(s.day,1);assert.equal(s.debt,0);assert.equal(s.freezer.length,0);
});

test('replenishment only buys cases we need and the cash book reconciles',()=>{
 const s=createSave();s.stock.tomato=3;s.stock.sesame=2;s.stock.american=0;
 const start=s.money;ok(s,'chore',{id:'supplies'});
 assert.equal(s.money,start-5-9-6);assert.equal(s.stock.tomato,9);
 assert.equal(s.stock.sesame,8);assert.equal(s.stock.american,6);assert.equal(s.stock.pickle,8);
 assert(action(s,{op:'chore',id:'supplies'}));
 ok(s,'sleep');check(s);assert.equal(s.summary.flows.inventory,-20);
});
test('only book enough staff for the menu, allow a short shift, and clear the limit after closing',()=>{
 const s=createSave();
 assert(action(s,{op:'limit',value:-1}));ok(s,'limit',{value:1});
 ok(s,'open');assert.equal(s.today.orders,1);ok(s,'end');
 assert.equal(s.summary.bills.shift,15);check(s);ok(s,'morning');
 assert.equal(s.today.limit,undefined);
 for(const k of ['sesame','potato','brioche','rye','whole','wrap'])s.stock[k]=0;
 s.stock.whole=1;
 ok(s,'open');assert.equal(s.today.orders,1);
 ok(s,'end');assert.equal(s.summary.bills.shift,15);
});
