import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,tick,action} from '../public/core/life.js';
import {makeAnimal} from '../public/core/herd.js';
import {highlands,nextGrazing} from '../public/core/country.js';
import {readSave,validSave} from '../public/core/save.js';
import {herdReport} from '../public/core/pasture.js';
import {agenda} from '../public/ui/field.js';
import {herdPlan} from '../public/ui/pasture.js';
import {enter,advance,newRoom,command,intent,view} from '../public/core/coop.js';
import {sample,applySample} from '../public/core/sync.js';

const run=(s,op,id)=>assert.equal(action(s,{op,id}),'',op);
const wait=(s,sec)=>{while(sec>0){tick(s,Math.min(52,sec));assert(validSave(s));sec-=52}};
const gate=s=>{run(s,'droving','home');wait(s,95);run(s,'stable')};
test('empty home slopes: a released herd finds the next pasture and drinks before coming home',()=>{
 const s=createSave();s.grass=[0,0];s.weather='heat';
 run(s,'turnout');run(s,'unlatch');wait(s,140);
 const h=herdReport(s);
 assert.equal(h.ate,4);assert.equal(h.drank,4);assert.equal(h.fresh,4);
 gate(s);assert.equal(s.today.pasture.cropped[0],21.9);
 assert.equal(s.today.pasture.full,true);assert.equal(s.feedStock,38);assert.equal(s.waterTank,10);
});
test('a full herd rides from an empty pen to snow line, waters and gets back through the hinge in the rain',()=>{
 let s=createSave();s.grass=[0,0];s.owns.field=true;s.weather='rain';s.herd[0].pregnant=0;
 while(s.herd.length<16)s.herd.push(makeAnimal(s.nextTag++,'angus','牛',10,364));
 run(s,'turnout');run(s,'saddle');run(s,'unlatch');run(s,'droving','summit');
 wait(s,82);s=readSave(JSON.stringify(s));wait(s,180);
 assert.equal(herdReport(s).ate,16);assert.equal(herdReport(s).drank,16);
 assert(s.outing.herd.every(v=>v.field===highlands[4].field));assert.equal(s.outing.cropped[4],96.3);
 run(s,'droving','home');wait(s,245);run(s,'stable');
 assert.equal(s.today.pasture.full,true);assert.equal(s.today.pasture.bonus,16*18);
});
test('roll out the shared hay net on site, debit by animal only and keep a partial return resumable',()=>{
 let s=createSave();s.grass=[0,0];s.range.forEach(f=>f.left=0);s.feedStock=1;s.farm.hay=1;
 run(s,'turnout');assert.ok(action(s,{op:'hayNet'}));run(s,'unlatch');
 run(s,'droving','willow');wait(s,78);run(s,'hayNet');wait(s,26);
 s=readSave(JSON.stringify(s));assert.equal(s.outing.hayFed,2);assert.equal(s.feedStock,0);assert.equal(s.farm.hay,0);
 assert.equal(herdReport(s).fresh,0);assert.equal(herdReport(s).ate,2);gate(s);
 assert(!s.today.pasture.full);run(s,'chore','hay');run(s,'turnout','resume');run(s,'unlatch');
 run(s,'droving','willow');wait(s,76);run(s,'hayNet');wait(s,35);gate(s);
 assert(s.today.pasture.full);assert.equal(s.today.pasture.hayFed,4);assert.equal(s.today.pasture.fresh,0);
 assert.equal(s.today.fed,4);assert.equal(s.feedStock,34);assert.equal(s.today.hayUsed,1);
 assert(!s.herd.some(c=>c.rangeDays));assert(validSave(s));
});
test('two riders split in different directions. A late sample includes both accounts even without intermediate frames',()=>{
 const m=newRoom(9);
 for(let i=0;i<2;i++){enter(m,i,'小熊'+i);command(m,i,{op:'ready',value:true})}
 advance(m,3.01);
 function go(seat,op,id){assert.equal(command(m,seat,intent(view(m,seat),{op,id})),'')}
 go(0,'turnout');go(0,'unlatch');go(0,'droving','willow');go(1,'droving','oats');
 const baseline=structuredClone(view(m,1));
 for(let k=0;k<35;k++)advance(m,5);
 const peer=applySample(baseline,JSON.parse(JSON.stringify(sample(m))));
 assert(peer);assert.deepEqual(peer.game.range,m.game.range);assert.deepEqual(peer.game.outing.cropped,[12.4,9.5,0,0,0,0,0]);
 assert.equal(herdReport(peer.game).drank,4);assert.equal(herdReport(peer.game).fresh,4);
});
test('remaining forage is measured to one decimal per group. A 5-unit remainder cannot feed a lone adult',()=>{
 const s=createSave();
 s.grass=[4,3.6];s.range.forEach(f=>f.left=0);
 s.range[0].left=5;s.range[1].left=6.2;s.range[2].left=21.9;
 run(s,'turnout');
 const p=s.outing,r=p.riders[0];
 const h=herdReport(s,0);
 assert.equal(h.need,21.9);assert.equal(h.smallest,3.3);
 // A whole group should take the slightly longer one-stop trip.
 assert.equal(nextGrazing(s,r,h).id,'mesa');
 p.herd.forEach(v=>v.leader=1);p.herd[0].leader=0;
 const adult=herdReport(s,0);
 assert.equal(adult.smallest,6.2);
 assert.equal(nextGrazing(s,r,adult,highlands[0]).id,'oats');
 s.range[1].left=s.range[2].left=0;
 assert.equal(nextGrazing(s,r,adult,highlands[0]),null);
});
test('on a bare day a rancher can feed in the valley and steer right to a water source without visiting the barn',()=>{
 const s=createSave();s.grass=[0,0];s.range.forEach(f=>f.left=0);
 run(s,'turnout');run(s,'unlatch','willow');wait(s,74);
 run(s,'hayNet');wait(s,26);
 assert.equal(action(s,{op:'droving',id:'willow',task:'pool'}),'');wait(s,52);
 const h=herdReport(s);
 assert.equal(h.need,0);assert.equal(h.drank,4);assert.equal(h.ate,4);
 assert.equal(s.waterTank,10);assert.equal(s.feedStock,34);gate(s);
 assert(s.today.pasture.full);assert.equal(s.today.pasture.hayFed,4);
});

test('after a partial return show only outstanding rations, a usable field or a water trip',()=>{
 const s=createSave(713);s.grass=[0,0];s.range.forEach(f=>f.left=0);
 s.feedStock=2;s.farm.hay=0;
 run(s,'turnout');run(s,'unlatch','willow');wait(s,87);
 run(s,'hayNet');wait(s,23);gate(s);
 assert.equal(s.today.pasture.ate,2);
 assert.match(agenda(s)[2],/先收草/);
 s.range[3].left=56;
 assert.match(agenda(s)[2],/2 头.*冷杉谷/);
 assert.match(herdPlan(s),/冷杉谷/);
 s.herd.forEach(c=>{c.fed=true;c.water=92});
 assert.notEqual(agenda(s)[1],'继续放牧');
 s.herd[0].water=62;
 assert.match(agenda(s)[2],/1 头.*白石溪/);
 s.minute=1231;
 assert.doesNotMatch(herdPlan(s),/白石溪/);
});
