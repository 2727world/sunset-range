import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {byStock} from '../public/core/prep.js';
import {supply} from '../public/core/herd.js';
import {knifePlan,millPlan,teeth} from '../public/core/handwork.js';
import {finishKnife,finishMill} from './hand-recipe.js';

function check(s,a){
 assert.equal(action(s,a),'',JSON.stringify(a));assert(validSave(s));
}
function reject(s,a){
 const before=structuredClone(s);
 assert(action(s,a));assert.deepEqual(s,before);
}
function prep(grams){
 const s=createSave(123);
 check(s,{op:'trim',task:'whole',id:s.cuts[0].id,recipe:byStock(s.cuts[0]),value:true,grams});
 return s;
}
test('cut sizes affect output quality, while the same meat is charged exactly once',()=>{
 const a=prep(1400),b=structuredClone(a);
 for(const step of finishKnife(a))check(a,step);
 for(const step of finishKnife(b)){
  const p=knifePlan(b.prep);step.value=p.done%2?p.min:p.max;
  check(b,step);
 }
 const [l,r]=[a.prep.lot,b.prep.lot];
 assert.equal(l.even,100);assert(l.quality>r.quality&&l.tender>r.tender);
 assert.equal(l.rate,r.rate);assert.deepEqual(a.cuts,b.cuts);assert.equal(supply(a).total,supply(b).total);
});
test('resume after every cut, scoop, quarter turn and regrind at all load thresholds',()=>{
 for(const g of [90,359,361,500,501,1120,1121,1401,2200,2801,6700,8400]){
  const s=prep(g),mass=supply(s).total,t=s.minute;
  const step=a=>{
   check(s,a);
   const loaded=readSave(JSON.stringify(s));
   assert.deepEqual(loaded.prep,s.prep);
   Object.assign(s,loaded);
   const w=s.prep;
   if(w.step==='milling'){
    const p=millPlan(w);
    assert.equal(p.milled+p.inHopper+p.remaining,g);
    assert.equal(s.today.made,0);
   }
   assert.equal(supply(s).total,mass);
   reject(s,a);
  };
  for(const a of finishKnife(s))step(a);
  step({op:'mill',value:4,i:2});
  const initial=millPlan(s.prep);
  let count=0;
  for(const a of finishMill(s)){step(a);if(a.op==='crank')count++}
  assert.equal(count,initial.total*teeth);
  assert.equal(s.prep.step,'ground');assert.equal(s.today.made,g);assert.equal(s.prep.lot.passes,2);
  assert.equal(s.minute-t,5+Math.ceil(g/1400)+4+2*Math.ceil(g/650));
 }
});
test('wrong batch, skipping a cut, overfeeding or cranking an empty hopper are atomic failures',()=>{
 const s=prep(1563),w=s.prep,id=w.lot.id;
 const a=finishKnife(s).next().value;
 for(const changed of [{i:1},{id:'wrong'},{value:0},{value:500},{value:22.8},{task:'z'}])reject(s,{...a,...changed});
 reject(s,{op:'mill',i:1,value:6});
 for(const a of finishKnife(s))check(s,a);
 check(s,{op:'mill',i:1,value:6});
 reject(s,{op:'mill',i:1,value:6});reject(s,{op:'loadHopper',id,i:1});
 for(const i of [-1,0,1.6,5,NaN])reject(s,{op:'crank',i,id});
 check(s,{op:'crank',id,i:4});reject(s,{op:'crank',id,i:5});
 check(s,{op:'loadHopper',id,i:1});reject(s,{op:'crank',id:'wrong',i:5});
 assert(!validSave({...s,prep:{...w,knife:{x:[-1],z:[]}}}));
 for(const data of [{turns:3},{mesh:2},{feeds:0},{passes:3},{turns:8},{turns:'6'}]){
  assert(!validSave({...s,prep:{...w,crank:{...w.crank,...data}}}));
 }
});
test('an already-cut tray from 0.3 may be fed without consuming fresh meat a second time',()=>{
 const s=prep(280);s.prep.step='cut';delete s.prep.knife;
 const save=readSave(JSON.stringify(s));
 check(save,{op:'mill',value:7,i:1});
 for(const a of finishMill(save))check(save,a);
 assert.equal(save.today.made,280);assert.deepEqual(save.cuts,s.cuts);
});
