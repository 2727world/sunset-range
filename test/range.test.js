import test from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {makeAnimal,tend} from '../public/core/herd.js';
import {validSave,readSave} from '../public/core/save.js';
import {herdReport,grounds,bondGoal,assignment,photoQuote} from '../public/core/pasture.js';
import {creek,mouth,hinge} from '../public/core/range.js';

const run=(s,op,args={})=>assert.equal(action(s,{op,...args}),'',op);
const reject=(s,op,args={})=>{
 const before=structuredClone(s);
 assert.ok(action(s,{op,...args}),op);assert.deepEqual(s,before);
};
function go(s,key,seconds=36){
 const {x,z}=grounds[key];run(s,'lead',{x,z,id:'guide'});tick(s,seconds);assert.ok(validSave(s));
}
test('a latched pen has a real exit, a slowly swinging gate and a river bank',()=>{
 const s=createSave();run(s,'turnout');const p=s.outing;
 reject(s,'lead',{x:0,z:0});tick(s,4);
 assert(p.herd.every(v=>v.z>mouth));reject(s,'stable');run(s,'unlatch');reject(s,'unlatch');
 run(s,'lead',{x:-34,z:-27,id:'guide'});
 tick(s,1);assert(p.herd.every(v=>v.z>mouth));
 for(let j=0;j<600;j++){
  const pos=[...p.herd,...p.riders.filter(Boolean),p.dog],last=pos.map(v=>v.z);
  tick(s,.05);
  for(const [i,v] of pos.entries()){
   if((v.z-mouth)*(last[i]-mouth)<0)assert(Math.abs(v.x)<hinge);
   assert(v.x<=creek(v.z));
  }
 }
 assert.equal(herdReport(s).out,4);
});
test('free ranging goes to food, the creek and shade without a single waypoint in all weathers',()=>{
 for(const weather of ['clear','wind','rain','heat','frost']){
  const s=createSave();s.weather=weather;s.owns.field=true;s.herd[0].pregnant=0;
  while(s.herd.length<16)s.herd.push(makeAnimal(s.nextTag++,'angus','小牛'));
  run(s,'turnout');run(s,'unlatch');tick(s,93);
  assert.equal(herdReport(s).ate,16,weather);assert.equal(herdReport(s).drank,16,weather);
  assert.equal(s.feedStock,38);assert.equal(s.waterTank,10);assert.equal(s.today.fed,16);
  assert(s.grass[0]<85&&s.grass[1]<72);
  go(s,'gate',50);assert.equal(herdReport(s).inside,16);run(s,'stable');assert(s.today.pasture.full);
 }
});
test('a meal at home is a walk outside, with no extra grass, food, bond or flavour farming',()=>{
 let s=createSave();
 for(const c of s.herd)assert.equal(tend(s,c,'feed','mix'),'');
 const before=structuredClone(s),food=()=>s.herd.map(c=>[c.food,c.grass,c.feed]);
 for(let i=0;i<2;i++){
  run(s,'turnout');assert.ok(s.outing.walk);run(s,'unlatch');
  go(s,'east');s=readSave(JSON.stringify(s));go(s,'shade');go(s,'spring');go(s,'gate');run(s,'stable');
  assert.deepEqual(food(),before.herd.map(c=>[c.food,c.grass,c.feed]));
  assert.deepEqual(s.grass,before.grass);assert.equal(s.feedStock,before.feedStock);
  assert.equal(s.today.ramble.walked,i?0:4);assert(!s.today.pasture);
  assert.equal(s.today.ramble.fresh,0);
 }
 assert(s.herd.every(c=>c.walked&&c.shade));assert(s.totals.bonds<=4);
});
test('taking one animal on a stroll does not use the daily pasture or take a calf that still needs milk',()=>{
 const s=createSave();s.herd.push(makeAnimal(s.nextTag++,'angus','小牛',1,58));
 reject(s,'turnout',{tag:105});run(s,'turnout',{tag:102});assert.equal(s.outing.herd.length,1);
 run(s,'unlatch');go(s,'west');go(s,'gate');run(s,'stable');assert(!s.today.pasture);
 assert(!s.herd[1].fed&&s.herd[1].walked);
 run(s,'turnout');assert.equal(s.outing.herd.length,4);assert(!s.outing.walk);
});
test('a handler can send the dog round the back of a parked animal without teleporting it',()=>{
 const s=createSave();run(s,'turnout');run(s,'unlatch');go(s,'east');
 run(s,'stayCow',{tag:104});go(s,'spring');
 const v=s.outing.herd.at(-1),r=s.outing.riders[0];assert(v.parked);
 const distance=()=>Math.hypot(v.x-r.x,v.z-r.z);
 const initial=distance();run(s,'fetch');reject(s,'fetch');tick(s,.2);assert.equal(distance(),initial);
 const reload=readSave(JSON.stringify(s));assert.equal(reload.outing.dog.tag,104);
 tick(s,17);assert(distance()<5);assert(!v.missed&&!v.parked);assert(s.outing.dog.bark>0);
 assert(validSave(s));s.outing.herd[1].bond=bondGoal+1;assert(!validSave(s));
});
test('the newspaper pays once, at a valid scene, including a return from an in-progress save',()=>{
 let s=createSave();assert.equal(assignment(s).id,'graze');run(s,'turnout');
 reject(s,'picture',{tag:101});run(s,'unlatch');go(s,'west',22);
 const model=s.outing.herd.find(v=>!photoQuote(s,0,v.id).error);
 assert.ok(model);const args={tag:model.id};
 run(s,'picture',args);const pay=s.today.picture.pay;
 assert.equal(s.money,540+pay);s=readSave(JSON.stringify(s));
 reject(s,'picture',args);go(s,'gate');run(s,'stable');run(s,'sleep');
 assert.equal(s.summary.flows.press,pay);assert.equal(s.summary.profit,pay-s.summary.fees);assert(validSave(s));
});
test('an old in-flight herd keeps grass, tags and its meal on the bigger range',()=>{
 const s=createSave();run(s,'turnout');run(s,'unlatch');go(s,'west');
 const p=s.outing;for(const k of ['v','dog','walk','opened'])delete p[k];
 Object.assign(p.riders[0],{x:-7,z:-2,tx:-7,tz:-2});
 for(const v of p.herd){v.x=-7;v.z=-2}
 const t=readSave(JSON.stringify(s));assert.equal(t.outing.v,2);assert.deepEqual(s.grass,t.grass);
 go(t,'spring');go(t,'gate');run(t,'stable');assert(t.today.pasture.full);
 assert.equal(t.today.fed,4);assert.deepEqual(t.grass,s.grass);
});
