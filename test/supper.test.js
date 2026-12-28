import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {supperPlan,makeAnimal} from '../public/core/herd.js';
import {readSave,validSave} from '../public/core/save.js';
import {assignment,herdReport} from '../public/core/pasture.js';
import {feedHerd} from './chores.js';
import {herdPlan} from '../public/ui/pasture.js';

const run=(s,a)=>assert.equal(action(s,a),'',JSON.stringify(a));
function fails(s,a){
 const before=structuredClone(s);assert(action(s,a));assert.deepEqual(before,s);
}
test('day care has no free group shortcuts or a bowl of free pasture even over old inputs',()=>{
 const s=createSave();
 for(const task of ['feed','groom','check','walk','water','brush'])fails(s,{op:'cow',tag:'all',task,value:'pasture'});
 for(const task of ['feed','groom','walk','water'])fails(s,{op:'cow',tag:101,task,value:'hay'});
 fails(s,{op:'cow',tag:101,task:'offer',value:'pasture',i:0});
 fails(s,{op:'silo',value:true});
 const html=herdPlan(s);assert.match(html,/开门放牧/);assert.doesNotMatch(html,/all\//);
 assert.match(html,/省 4 份干草/);
 feedHerd(s,a=>run(s,a));
 assert(s.herd.every(c=>c.fed&&c.checked));
 assert.match(herdPlan(s),/带群散步/);
 run(s,{op:'turnout',id:'walk'});
 assert(s.outing.walk);assert.equal(assignment(s).id,'dog');
 const grass=s.grass.slice();
 run(s,{op:'unlatch'});for(let i=0;i<900;i++)tick(s,.1);
 assert.deepEqual(s.grass,grass);assert.equal(herdReport(s).fresh,0);
});
test('supper uses remaining dry feed in order of need, never earlier meals, milk or tomorrow’s forage',()=>{
 const s=createSave();s.owns.silo=true;s.farm.hay=1;s.feedStock=1;
 const baby=makeAnimal(s.nextTag++,'aka','豆丁',.2,41);
 s.herd.push(baby);s.herd[0].food=87;s.herd[2].food=20;s.herd[1].food=12;
 s.herd[3].fed=true;
 const f=supperPlan(s);assert(f.enabled);assert.equal(f.stock,1);assert.equal(f.home,1);assert.equal(f.missing,1);
 assert.deepEqual(f.candidates.map(c=>c.id),[102,103,101]);
 run(s,{op:'sleep'});assert(validSave(s));
 assert.equal(s.farm.hay,0);assert.equal(s.feedStock,0);
 assert.equal(s.summary.supper,2);assert.equal(s.summary.hayUsed,1);
 assert.equal(s.herd[1].trust,29);assert.equal(s.herd[2].trust,29);
 assert(s.summary.logs.some(x=>x.includes('饲喂机缺料')));
 assert.equal(baby.food,2);assert.equal(s.herd[0].food,40);
 run(s,{op:'morning'});assert(s.herd.every(c=>!c.fed));
 assert.equal(assignment(s).id,'water');
 assert(validSave(readSave(JSON.stringify(s))));
});
test('a switched-off feeder stays off after reload, and fresh pasture never charges the silo twice',()=>{
 let s=createSave();
 run(s,{op:'upgrade',id:'silo'});run(s,{op:'silo',value:false});
 s=readSave(JSON.stringify(s));const stock=s.feedStock;
 run(s,{op:'sleep'});run(s,{op:'morning'});
 assert(!supperPlan(s).enabled);assert.equal(s.feedStock,stock);
 run(s,{op:'silo',value:true});
 for(let i=0;i<3;i++)run(s,{op:'cow',tag:101,task:'offer',i,value:'hay'});
 run(s,{op:'turnout'});run(s,{op:'unlatch'});
 for(let i=0;i<1800;i++)tick(s,.1);
 assert.equal(herdReport(s).fresh,3);assert.equal(herdReport(s).ate,4);
 run(s,{op:'abandonTrail'});assert.equal(s.herd[0].rangeDays,undefined);
 assert(s.herd.slice(1).every(c=>c.rangeDays===1));
 run(s,{op:'sleep'});assert.equal(s.summary.supper,undefined);
 assert.equal(s.feedStock,stock-1);assert.equal(s.summary.fed,4);
});
