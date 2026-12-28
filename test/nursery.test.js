import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {validSave,readSave} from '../public/core/save.js';
import {breeding,geneticRange,makeAnimal,nursery,pregnancyNights,marketPrice,purchase,serviceFee,tend} from '../public/core/herd.js';
import {breeds} from '../public/core/catalog.js';
const night=s=>{for(const op of ['sleep','morning'])assert.equal(action(s,{op}),'')};
const book=(s,c)=>action(s,{op:'cow',tag:c.id,task:'mate',value:'wagyu'});
test('due date, family records and reserved calf space survive booking, duplicate input and loading',()=>{
 let s=createSave(),c=s.herd[0];
 assert.deepEqual(nursery(s),{reserved:1,vacant:3,limit:8});
 assert.equal(breeding(s,c).due,3);assert.ok(book(s,c));
 night(s);night(s);
 assert.equal(s.herd.at(-1).dam,c.id);assert.equal(s.herd.at(-1).born,s.day);
 assert.ok(breeding(s,c).ready);s.money=2800;
 const cash=s.money;
 assert.equal(book(s,c),'');assert.ok(book(s,c));assert.equal(s.money,cash-serviceFee);
 assert.equal(nursery(s).vacant,2);
 const date=s.day+pregnancyNights,[lo,hi]=geneticRange(c,'wagyu');
 while(s.day<date){
  assert.equal(breeding(s,c).due,date);
  night(s);assert.ok(validSave(s));s=readSave(JSON.stringify(s));c=s.herd[0];
 }
 const baby=s.herd.at(-1);
 assert.equal(baby.dam,c.id);assert.equal(baby.born,date);
 assert.equal(baby.parent,c.name+' × '+breeds.wagyu.name);
 assert.ok(baby.genes>=lo&&baby.genes<=hi);
 assert.equal(nursery(s).vacant,2);assert.equal(s.herd.length,6);
 assert.equal(tend(s,baby,'feed','mix'),'');assert.equal(baby.food,100);
});
test('booking criteria are identical in preview and authoritative mutation, including herd capacity',()=>{
 const s=createSave(),c=s.herd[2];
 for(const [key,val,ok] of [['age',16.99,17],['kg',409.9,410],['health',71,72],['calm',49,50]]){
  c[key]=val;const first=breeding(s,c).reason;
  assert.ok(first);assert.equal(book(s,c),first);c[key]=ok;
 }
 assert.ok(breeding(s,c).ready);
 s.money=47;assert.match(book(s,c),/现金/);
 s.money=1000;
 for(let j=0;j<3;j++)s.herd.push(makeAnimal(s.nextTag++,'angus','犊牛'));
 assert.match(book(s,c),/空栏/);assert.ok(purchase(s,'angus'));
 s.owns.field=true;assert.equal(book(s,c),'');
 assert.ok(validSave(s));
});
test('old 84-night pregnancy remains on schedule and malformed counters are refused',()=>{
 const s=createSave(),c=s.herd[0];c.pregnant=69;delete c.term;delete c.sire;
 night(s);assert.equal(breeding(s,c).due,70);assert.ok(validSave(s));
 for(const n of [-1,2.1,85]){c.pregnant=n;assert.equal(validSave(s),false)}
});
test('a heifer can be selected, bought and booked immediately without changing calf prices or filling reserved space',()=>{
 for(const seed of [2,42,726,1228]){
  const s=createSave(seed),price=marketPrice(s,'hereford','heifer'),cash=s.money;
  assert.equal(marketPrice(s,'hereford','calf'),marketPrice(s,'hereford'));
  assert.ok(price>marketPrice(s,'hereford'));
  const before=structuredClone(s);
  assert.ok(action(s,{op:'buy',id:'hereford',value:'invalid'}));
  assert.deepEqual(s,before);
  assert.equal(action(s,{op:'buy',id:'hereford',value:'heifer'}),'');
  const c=s.herd.at(-1);
  assert.ok(c.keep&&breeding(s,c).ready);assert.equal(c.sex,'F');
  assert.equal(s.money,cash-price);assert.equal(c.basis,price);
  assert.equal(book(s,c),'');assert.equal(c.pregnant,pregnancyNights);
  assert.equal(s.money,cash-price-serviceFee);assert.equal(nursery(s).vacant,1);
  assert.ok(validSave(s));
 }
});
