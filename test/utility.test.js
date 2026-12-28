import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave} from '../public/core/life.js';
import {taskAt,cleanCost} from '../public/core/utility.js';
import {maintain} from './chores.js';
import {validSave,readSave} from '../public/core/save.js';
import {newRoom,enter,command,advance,view,intent} from '../public/core/coop.js';

const run=(s,a)=>{assert.equal(action(s,a),'');assert(validSave(s))};
const reject=(s,a)=>{const b=structuredClone(s);assert(action(s,a));assert.deepEqual(s,b)};
test('dish racks always conserve plates and honour the twelve-minute wash, including just a prep board',()=>{
 for(let i=0;i<=22;i++){
  const s=createSave(i+1),time=s.minute,cash=s.money;
  s.dishes=i;s.hygiene=14;
  reject(s,{op:'chore',id:'wash'});
  reject(s,{op:'rinseRack',to:0});
  reject(s,{op:'lather',to:0,i:-1});
  let cleaned=0,water=0;
  maintain(s,a=>{
   const q=taskAt(s,'wash');run(s,a);
   if(a.op==='rinseRack'){cleaned+=q.units;water++}
   assert.equal(s.dishes+cleaned,i);
   assert.deepEqual(taskAt(readSave(JSON.stringify(s)),'wash'),taskAt(s,'wash'));
   reject(s,a);
  },'wash');
  assert.equal(water,Math.max(1,Math.min(3,Math.ceil(i/5))));
  assert.equal(s.hygiene,100);assert.equal(s.dishes,0);assert(s.today.clean);
  assert.equal(s.minute-time,12);assert.equal(s.money,cash);
  s.hygiene=91;
  reject(s,{op:'lather',to:0,i:0});
  maintain(s,a=>run(s,a),'wash');assert.equal(s.hygiene,100);
 }
});
test('char must be removed before tightening the bolts, a single parts charge occurs on completion',()=>{
 const s=createSave(),time=s.minute;
 reject(s,{op:'chore',id:'repair'});
 reject(s,{op:'torque',i:1});
 s.money=0;
 for(const i of [2,1,0]){
  const a={op:'scrapeGrid',i};run(s,a);reject(s,a);
 }
 run(s,{op:'torque',i:1});reject(s,{op:'torque',i:0});
 const t=readSave(JSON.stringify(s));t.money=cleanCost;
 run(t,{op:'torque',i:0});assert.equal(t.money,0);assert.equal(t.condition,100);
 assert.equal(t.today.flows.upkeep,-cleanCost);assert.equal(t.minute-time,28);
 reject(t,{op:'torque',i:0});
 for(const data of [{burn:7,bolts:3},{burn:1,bolts:1},{burn:8,bolts:0},null]){
  const q=structuredClone(s);q.today.service=data;assert(!validSave(q));
 }
 for(const data of [{first:0,pass:1,bits:0},{first:20,pass:0,bits:1},{first:0,pass:0,bits:16},false]){
  const q=structuredClone(s);q.today.washing=data;assert(!validSave(q));
 }
});
test('the sink and griddle allow simultaneous work on separate spots, racks and bolts charge once',()=>{
 const m=newRoom(514);
 for(let i=0;i<2;i++)enter(m,i,'同伴'+i);
 for(let i=0;i<2;i++)command(m,i,{op:'ready',value:true});
 advance(m,3);
 const s=m.game;s.dishes=12;
 function together(op,n){
  const requests=Array.from({length:n},(_,i)=>intent(view(m,i%2),{op,i,to:s.today.rinses||0}));
  requests.forEach((a,i)=>{assert.equal(command(m,i%2,a),'');assert(command(m,i%2,a))});
 }
 together('lather',3);together('scrapeGrid',3);
 together('rinseRack',1);together('torque',2);
 assert.equal(s.dishes,8);assert.equal(s.condition,100);
 together('lather',3);together('rinseRack',1);
 together('lather',3);together('rinseRack',1);
 assert.equal(s.dishes,0);assert.equal(s.money,540-cleanCost);
 assert(validSave(view(m,0).game));
});
