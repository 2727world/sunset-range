import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {validSave,readSave} from '../public/core/save.js';
import {stockRows} from '../public/core/stock.js';
import {draft} from '../public/core/letters.js';
import {vehicleStep} from '../public/core/pilot.js';
import {restartTruck} from '../public/core/navigation.js';
import {atBay,distance,loading,haulStep,fuelRate,endHaul} from '../public/core/route.js';
import {depot,atEnd} from '../public/core/freight.js';
import {openCrossing,gridGap,waitingAtGrid} from '../public/core/crossing.js';
import {phoneCalls,quoteMeal,mealOffer,doorstep} from '../public/core/takeaway.js';
import {cook} from './recipe.js';
const send=(s,op,id)=>assert.equal(action(s,{op,id}),'',op);
const deny=(s,...ops)=>ops.forEach(op=>assert(action(s,{op}),op));
const resume=s=>readSave(JSON.stringify(s));
function prepare(day=1,id='cream',s=createSave()){
 s.day=day;
 send(s,'lunchOrder',id);deny(s,'deliver','open','sleep','startHaul','handMeal');
 cook(s,a=>action(s,a),n=>tick(s,n));
 send(s,'deliver');assert(validSave(s));return s;
}
function drive(s,vent='auto',hz=20){
 const dt=1/hz;
 let r=s.today.route,t=restartTruck(r),speed=0,reloaded=false;
 const fuel=s.fuel;
 for(let j=0;j<240*hz;j++){
  tick(s,dt);
  if(!r.busy&&vent!=='shut'&&(vent==='always'?!r.vent:r.vent?r.steam<16:r.steam>=64))send(s,'compressor');
  const near=atBay(r)&&distance(r)<2.47;
  const brake=near||openCrossing(r)&&gridGap(r)<28;
  const v=vehicleStep({t,speed,move:brake?{brake:true}:{forward:1},dt,route:r,fuel:s.fuel,locked:loading(r)});
  assert(!v.stopped);
  t=v.t;speed=v.speed;s.fuel-=Math.abs(v.travel)*fuelRate;
  const previous=waitingAtGrid(r)&&brake&&!speed?[r.temperature,r.condition,r.elapsed]:null;
  const event=haulStep(s,t.x,t.z,t.angle,speed,dt,v.travel);
  if(previous&&waitingAtGrid(r))assert.deepEqual(previous,[r.temperature,r.condition,r.elapsed]);
  if(event==='doorstep')break;
  if(near&&r.parked&&!r.busy){
   assert(action(s,{op:'transferHay',id:'wrong'}));send(s,'transferHay');
   assert(validSave(s));
  }
  if(j%251===0||event)assert.deepEqual(resume(s).today.route,r);
  if(r.metres>91&&!reloaded){
   s=resume(s);r=s.today.route;t=restartTruck(r);speed=0;reloaded=true;
  }
 }
 assert(reloaded&&atEnd(r)&&doorstep(s));
 assert(Math.abs(s.fuel+r.litres-fuel)<.0001);
 assert(!r.bumps);return resume(s);
}
test('three unique callers each day. Cook all 12 lunches, drive with real controls, unbox, hand off once and open dinner',()=>{
 const all=new Set();
 for(let day=1;day<=56;day++){
  const ids=phoneCalls({day});
  assert.equal(new Set(ids.map(id=>depot(id).who)).size,3);
  if(day>4)continue;
  for(const id of ids){
   const start=createSave(),{t,grams,offer}=quoteMeal({...start,day},id);
   start.fuel=offer.need;
   const cash=start.money,lot=start.lots.find(l=>l.id===t.lot),before=lot.grams;
   let s=prepare(day,id,start);all.add(id);
   const source=()=>stockRows(s).find(v=>v.lots.some(l=>l.id===lot.id));
   assert.equal(lot.grams,before-grams);
   assert.equal(source().cooking,grams);assert.equal(s.today.used,grams);assert.equal(s.today.waste,0);
   deny(s,'handMeal','unbox','backload','finishHaul','sleep');
   s=drive(s,'auto',[15,24,60][all.size%3]);
   assert.equal(s.money,cash);assert.equal(source().paid,0);
   assert(endHaul(s));deny(s,'backload','finishHaul','handMeal','compressor','transferHay');
   send(s,'unbox');s=resume(s);deny(s,'unbox');send(s,'handMeal');
   const r=s.today.outside;
   assert.equal(source().cooking,0);assert.equal(source().paid,grams);
   assert.equal(s.money,cash+r.earned+offer.fee);assert.equal(s.today.income,r.earned);
   assert.equal(s.today.flows.freight,offer.fee);assert.equal(s.today.items,r.cost);
   assert.equal(s.today.scores.length,0);assert(!s.today.job);assert(!s.today.route);assert(!s.takeaway);
   assert.equal(s.reviews[0].trace.grams,grams);assert.equal(s.deliveries[id].count,1);
   assert(s.today.contacts.some(a=>a.id===depot(id).who));assert(validSave(s));
   assert(action(s,{op:'lunchOrder',id}));deny(s,'handMeal','unbox','finishHaul');
   send(s,'open');assert(validSave(s));assert.equal(s.ticket.id,0);
   send(s,'end');assert.equal(s.summary.income,r.earned);assert.deepEqual(resume(s).summary.outside,r);
   send(s,'morning');assert(!s.today.outside);assert(validSave(s));
  }
 }
 assert.equal(all.size,12);
});
test('short ventilation keeps long drives warm and crisp. Discarding a sent meal consumes stock and fuel without income',()=>{
 const a=drive(prepare(4,'lodge')),b=drive(prepare(4,'lodge'),'shut'),c=drive(prepare(4,'lodge'),'always');
 const hot=s=>s.today.route;
 assert(hot(a).grade[0]>hot(b).grade[0]);assert(hot(a).grade[0]>hot(c).grade[0]);
 assert(hot(a).condition>hot(b).condition);assert(hot(a).temperature>hot(c).temperature);
 const fuel=a.fuel;send(a,'abortHaul');deny(a,'handMeal','finishHaul');
 assert.equal(a.today.waste,180);assert.equal(a.today.income,0);assert.equal(a.fuel,fuel);assert(validSave(a));
});
test('enforce real stock, bookings and time windows, including an attempted second patty and an unsafe sandwich',()=>{
 const s=createSave();
 for(const id of ['rock','__proto__','',null,123])assert(action(s,{op:'lunchOrder',id}));
 for(const v of [{minute:933},{fuel:mealOffer('cream').need-.01},{hygiene:10},{condition:2}]){
  assert(action({...s,...v},{op:'lunchOrder',id:'cream'}));
 }
 const request=draft(s,'jo');assert.equal(action(s,{op:'invite',...request}),'');
 const lot=s.lots.find(l=>l.id===request.lot);lot.grams=280;s.menu=[lot.id];s.stock.sesame=1;
 assert(action(s,{op:'lunchOrder',id:'cream'}));s.stock.sesame++;
 send(s,'lunchOrder','cream');assert(validSave(s));
 const drop={op:'drop',lot:lot.id,style:'house',i:0};
 assert.equal(action(s,drop),'');assert(action(s,{...drop,i:1}));
 send(s,'add','sesame');assert.equal(action(s,{op:'lift',i:0}),'');send(s,'add','american');send(s,'add','mustard');send(s,'add','pickle');send(s,'close');
 assert.match(action(s,{op:'deliver'}),/没熟/);
 tick(s,361);assert.equal(s.state,'ranch');assert(!s.takeaway);assert.equal(s.today.waste,140);assert(validSave(s));
 send(s,'open');assert(s.ticket.letter);assert(validSave(s));
});
test('reject receipt edits, diverted hot consignments, unfinished boxes, forged grades and changed prices',()=>{
 const s=prepare(),r=s.today.route;
 for(const changes of [{hot:false},{stops:['apple']},{step:3},{cargo:2},{vent:1},{steam:-1},{temperature:78}])
  assert(!validSave({...s,today:{...s.today,route:{...r,...changes}}}));
 for(const changes of [{site:'apple'},{lot:'stale'},{opened:true},{box:{...s.takeaway.box,stack:[]}}])
  assert(!validSave({...s,takeaway:{...s.takeaway,...changes}}));
 assert(!validSave({...s,takeaway:undefined}));
 const arrival=drive(s);arrival.today.route.grade[0]=4;assert(!validSave(arrival));
 const k=createSave();send(k,'lunchOrder','cream');k.ticket.price=300;assert(!validSave(k));
});
test('independent lunch remains available after regular freight and cannot erase its receipt',()=>{
 const s=createSave();
 send(s,'startHaul','cream');const r=s.today.route;send(s,'transferHay');
 for(let i=0;i<4;i++)haulStep(s,r.x,r.z,0,0,.5);
 haulStep(s,r.x,23,0,0,.1);
 const d=depot('cream');haulStep(s,d.x,d.bay,1.5,0,.1);
 send(s,'transferHay');for(let i=0;i<4;i++)haulStep(s,d.x,d.bay,1.5,0,.5);
 send(s,'finishHaul');const {freight}=s.today;
 const order=drive(prepare(1,'cream',s));send(order,'unbox');send(order,'handMeal');
 assert.deepEqual(resume(order).today.freight,freight);
 assert.equal(order.today.flows.freight,order.today.outside.fee+freight.pay);
});
