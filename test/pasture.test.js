import {feedHerd,waterHerd} from './chores.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,tick} from '../public/core/life.js';
import {grounds,herdReport,releaseHerd} from '../public/core/pasture.js';
import {validSave,readSave} from '../public/core/save.js';
import {makeAnimal,metrics} from '../public/core/herd.js';

const start=(s,crew=[0])=>{
 assert.equal(action(s,{op:'turnout'},0,crew),'');
 assert.equal(action(s,{op:'unlatch'}),'');
 for(const i of crew)assert.equal(action(s,{op:'roam'},i),'');
};
function lead(s,where,seat=0,dt=32){
 const {x,z}=grounds[where];assert.equal(action(s,{op:'lead',id:'guide',x,z},seat),'');
 tick(s,dt);assert(validSave(s));
}
test('the loop consumes real grass and water, saves mid-journey and earns a single daily return',()=>{
 let s=createSave();const baseline=s.herd.map(c=>metrics(c).flavor);
 start(s);assert(action(s,{op:'open'}));assert(action(s,{op:'stable'}));
 lead(s,'west');assert.equal(herdReport(s).ate,4);
 assert(s.grass[1]<72&&s.grass[0]===85);assert(action(s,{op:'stable'}));
 s=readSave(JSON.stringify(s));lead(s,'spring');lead(s,'gate');
 assert.equal(action(s,{op:'stable'}),'');assert(s.today.pasture.full);
 assert(s.herd.every((c,i)=>c.fed&&c.water===100&&c.trust>30&&c.walked&&metrics(c).flavor>baseline[i]));
 assert.equal(s.waterTank,10);assert.equal(s.feedStock,38);
 assert(action(s,{op:'stable'}));assert(action(s,{op:'turnout'}));assert.equal(s.totals.outings,1);
 const g=s.grass[1];action(s,{op:'sleep'});assert(validSave(s));assert(s.grass[1]>g);
 assert(s.summary.pasture.full);action(s,{op:'morning'});assert(!s.today.pasture);
});
test('a dry west pasture can be rotated. An interrupted outing never duplicates feed',()=>{
 const s=createSave();s.grass[1]=1;start(s);lead(s,'west');assert(!herdReport(s).ate);
 lead(s,'east');assert.equal(herdReport(s).ate,4);assert.equal(s.today.fed,4);
 assert.equal(action(s,{op:'abandonTrail'}),'');assert(validSave(s));assert(!s.today.pasture.full);
 assert(!s.totals.outings);assert(action(s,{op:'turnout'}));assert(action(s,{op:'cow',tag:'all',task:'feed',value:'mix'}));
});
test('four herders may split the herd, leave safely, gather with a whistle and finish the route',()=>{
 const s=createSave();start(s,[0,1,2,3]);
 for(let i=0;i<4;i++)assert.equal(herdReport(s,i).total,1);
 lead(s,'west',0,0);lead(s,'east',1,0);lead(s,'spring',2,32);
 assert.equal(herdReport(s).ate,2);assert.equal(herdReport(s).drank,1);
 releaseHerd(s,2,0);assert(!s.outing.riders[2]);assert(validSave(s));
 assert.equal(action(s,{op:'roundUp'},0),'');lead(s,'east',0,42);lead(s,'spring',0,37);lead(s,'gate');
 assert.equal(action(s,{op:'stable'}),'');assert(s.today.pasture.full);
});
test('young calves, sick cows, milk feeding, checkup and saved movement validation',()=>{
 const s=createSave();s.herd.push(makeAnimal(105,'brahman','小角',.7,43));s.nextTag++;
 s.herd[1].health=39;start(s);assert.equal(herdReport(s).total,3);
 assert(action(s,{op:'lead',x:700,z:-8}));
 const empty=structuredClone(s);empty.outing.riders[1]=empty.outing.riders[0];empty.outing.riders[0]=null;
 empty.outing.herd.forEach(v=>v.leader=1);assert(!validSave(empty));
 const bad=structuredClone(s);bad.outing.herd[1].leader=3;assert(!validSave(bad));
 bad.outing.herd[1].leader=0;bad.outing.herd[1].x=700;assert(!validSave(bad));
 action(s,{op:'abandonTrail'});assert(!s.today.pasture);
 assert.equal(action(s,{op:'cow',tag:105,task:'check'}),'');
 assert(action(s,{op:'cow',tag:'all',task:'check'}));
 for(let i=0;i<3;i++)assert.equal(action(s,{op:'cow',tag:105,task:'offer',value:'hay',i}),'');
 assert.equal(s.feedStock,37);assert.equal(s.herd.at(-1).food,100);
});
test('full herd can always reach water and return to the gate in a rainstorm',()=>{
 const s=createSave();s.weather='rain';s.owns.field=true;s.herd[0].pregnant=0;
 while(s.herd.length<16)s.herd.push(makeAnimal(s.nextTag++,'angus','牧牛'));
 start(s);lead(s,'east',0,41);lead(s,'west',0,39);lead(s,'spring',0,40);
 action(s,{op:'whistle'});lead(s,'gate',0,32);
 assert.equal(herdReport(s).inside,16);assert.equal(action(s,{op:'stable'}),'');assert(s.today.pasture.full);
});
test('running in the rain can lose a calf. The whistle recovers it even at the boundary',()=>{
 const s=createSave();s.weather='rain';start(s);
 action(s,{op:'lead',x:13.45,z:-10.8,run:true});tick(s,6);
 assert.equal(herdReport(s).lost,1);
 assert.equal(action(s,{op:'whistle'}),'');assert(action(s,{op:'whistle'}));
 tick(s,25);assert.equal(herdReport(s).lost,0);assert.equal(herdReport(s).walking,0);
 assert(s.outing.herd.every(v=>Math.hypot(13.45-v.x,-10.8-v.z)<4));
 assert.equal(action(s,{op:'waitHerd'}),'');assert(s.outing.riders[0].rest);
 lead(s,'east');assert.equal(herdReport(s).ate,4);
});

test('personal imports return companions’ animals without losing grazing progress',()=>{
 const s=createSave();start(s,[0,2,3]);lead(s,'west',3);
 const r=readSave(JSON.stringify(s));
 assert.equal(herdReport(r,0).total,4);assert.equal(herdReport(r).ate,1);
 assert.equal(r.outing.riders.filter(Boolean).length,1);
 assert(action(r,{op:'splitHerd'}));
 lead(r,'east');lead(r,'spring');lead(r,'gate');assert.equal(action(r,{op:'stable'}),'');
 assert(r.today.pasture.full);assert.equal(r.today.fed,4);
});

test('hold one animal in clover, feed the rest elsewhere, reload and whistle to water',()=>{
 let s=createSave();start(s);lead(s,'west',0,16.1);
 const c=s.outing.herd[0],x=c.x,z=c.z;
 assert.equal(action(s,{op:'stayCow',tag:c.id}),'');
 s=readSave(JSON.stringify(s));
 lead(s,'east',0,30);
 const held=s.outing.herd[0];
 assert(held.parked&&held.waiting&&!held.missed);
 assert.equal(held.x,x);assert.equal(held.z,z);assert.equal(held.field,1);
 assert(s.outing.herd.slice(1).some(o=>o.field===0));
 lead(s,'spring',0,28);assert.equal(herdReport(s).drank,3);
 assert.equal(action(s,{op:'whistle'}),'');tick(s,30);
 assert.equal(herdReport(s).drank,4);assert(!held.parked);
 lead(s,'gate');assert.equal(action(s,{op:'stable'}),'');assert(s.today.pasture.full);
});

test('day three calf is named in the checklist after adults come home and costs exactly one milk ration',async()=>{
 const {herdPlan,dailyNote}=await import('../public/ui/pasture.js');
 const {agenda}=await import('../public/ui/field.js');
 const s=createSave(5);
 const run=(op,options={})=>assert.equal(action(s,{op,...options}),'',op);
 for(let i=0;i<2;i++){
  feedHerd(s,a=>run(a.op,a),'mix');waterHerd(s,a=>run(a.op,a));for(const c of s.herd)run('cow',{task:'brush',tag:c.id});
  run('sleep');run('morning');
 }
 const calf=s.herd.at(-1);
 assert.equal(s.day,3);assert.equal(calf.age,0);
 start(s);
 lead(s,'west',0,32);lead(s,'spring',0,32);lead(s,'gate',0,32);run('stable');
 assert.equal(s.today.pasture.count,4);assert.equal(s.herd.length,5);
 assert.equal(dailyNote(calf),'待喂奶');assert.match(agenda(s)[2],/105/);
 assert.match(herdPlan(s),/饲喂 4\/5/);assert.match(herdPlan(s),/cowSelect\/105/);
 const food=s.feedStock,water=s.waterTank;
 feedHerd(s,a=>run(a.op,a));assert.equal(dailyNote(calf),'待补水');
 waterHerd(s,a=>run(a.op,a));assert.equal(dailyNote(calf),'已照料');
 assert.equal(s.feedStock,food-1);assert.equal(s.waterTank,water-1);
 assert.match(herdPlan(s),/饲喂 5\/5/);assert(validSave(s));
});
