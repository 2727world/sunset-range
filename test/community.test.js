import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,currentEvent,tick} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {guestLine} from '../public/core/neighbors.js';
import {locals,addresses,communityWork,meetAtDiner,goodNeighbor} from '../public/core/community.js';
import {grazingNote,progressAt} from '../public/core/lease.js';
import {calmState,lostNotice,rescuePay,searchGuide} from '../public/core/stray.js';
import {dist} from '../public/core/range.js';
import {herdReport} from '../public/core/pasture.js';
import {enter,advance,newRoom,command,intent,view} from '../public/core/coop.js';
import {sample,applySample} from '../public/core/sync.js';

const run=(s,op,data={})=>assert.equal(action(s,{op,...data}),'',op);
function start(s,ride=true){
 run(s,'turnout');if(ride)run(s,'saddle');
 run(s,'unlatch');run(s,'droving',{id:grazingNote(s).id});
}
test('each of the seven first week notices rotates. Only grazing and returning the herd can collect',()=>{
 const s=createSave();
 assert.equal(new Set(Array.from({length:7},(_,i)=>grazingNote({...s,day:i+1}).id)).size,7);
 const g=grazingNote(s);assert.equal(g.who,'jo');
 start(s);tick(s,86);
 assert.equal(progressAt(s),4);assert.equal(s.money,540);
 run(s,'droving',{id:'home'});tick(s,60);run(s,'stable');
 assert.equal(s.today.grazing.done,true);assert.equal(s.today.flows.range,g.pay);
 assert.equal(s.money,540+g.pay);assert.equal(s.totals.leases,1);assert(!goodNeighbor(s,'jo'));
 assert.deepEqual(guestLine(s,2),['sam','jo']);
 assert.match(meetAtDiner(s,'jo'),/啃/);
 run(s,'turnout',{id:'walk'});run(s,'abandonTrail');
 assert.equal(s.money,540+g.pay);
 run(s,'sleep');
 assert(s.summary.logs.some(v=>v.includes('白杨湾')));assert(validSave(s));
});
test('a handful of grass on the other slope, or leaving by the rescue wagon, never pays the lease',()=>{
 const s=createSave();
 start(s);tick(s,86);run(s,'abandonTrail');
 assert.equal(s.money,540);assert(!s.today.grazing.done);
 const alt=createSave();start(alt);run(alt,'droving',{id:'oats'});tick(alt,120);
 run(alt,'droving',{id:'home'});tick(alt,110);run(alt,'stable');
 assert(alt.today.pasture.full);assert.equal(alt.today.pasture.cleared,0);assert.equal(alt.money,540);
});
test('residents remember a shared day, have a street address and only give one return favour per morning',()=>{
 for(const id of addresses){
  const s=createSave();const visit={op:'visit',id,task:'share'};
  assert(locals[id].shop);assert(meetAtDiner(s,id));
  assert(action(s,visit));communityWork(s,id,'delivery');communityWork(s,id,'calf');
  assert.equal(s.village[id].work,1);assert.equal(s.today.contacts.length,1);
  assert(action(s,visit));s.regulars[id]={visits:1};
  assert(goodNeighbor(s,id));assert.equal(action(s,visit),'');assert(action(s,visit));assert(validSave(s),id);
 }
 const s=createSave();run(s,'visit',{id:'mae',task:'invite'});
 assert(action(s,{op:'visit',id:'tom',task:'invite'}));
 assert.deepEqual(guestLine(s,3),['sam','mae','jo']);
 s.day=3;
 for(const id of ['jo','mae','tom']){s.regulars[id]={visits:1};communityWork(s,id,'lease')}
 assert.equal(currentEvent(s).title,'七号街夜市');assert(validSave(s));
 s.today.contacts.push({id:'jo',reason:'lease'});assert(!validSave(s));
});
test('follow the visible dog trail on foot, pause to call twice and walk the calf to its mother, with save/resume',()=>{
 let s=createSave();
 start(s,false);assert(action(s,{op:'searchCalf'}));tick(s,55);
 run(s,'searchCalf');let p=s.outing;
 assert.equal(lostNotice(s).name,'榛子');
 assert(action(s,{op:'throwDisc'}));assert(action(s,{op:'soothe',i:0}));
 for(let k=0;k<170&&p.seek.mode==='trail';k++){
  const {x,z}=searchGuide(p);
  run(s,'lead',{x,z});tick(s,.4);
 }
 assert.equal(p.seek.mode,'calm');assert(validSave(s));
 const {x,z}=searchGuide(p);run(s,'lead',{x,z});tick(s,9);
 assert(calmState(p).ready);
 run(s,'soothe',{i:0});assert(action(s,{op:'soothe',i:1}));
 s=readSave(JSON.stringify(s));p=s.outing;tick(s,2);
 assert(action(s,{op:'soothe',i:0}));run(s,'soothe',{i:1});
 assert(action(s,{op:'reunite'}));run(s,'showDam');
 tick(s,32);assert(dist(p.seek.calf,p.seek.dam)<4.85);
 run(s,'reunite');assert(validSave(s));assert(action(s,{op:'reunite'}));
 assert.equal(herdReport(s).drank,4);assert.equal(herdReport(s).fresh,4);
 assert.equal(s.money,540+rescuePay);assert.match(meetAtDiner(s,'tom'),/麦粒/);
 run(s,'droving',{id:'home'});tick(s,76);run(s,'stable');assert(validSave(s));
 assert.equal(s.money,540+rescuePay+s.today.grazing.pay);
 assert.deepEqual(guestLine(s,3),['sam','tom','jo']);
});
test('a search is a shared dog job. Another rider cannot cancel it or replay the start packet',()=>{
 const m=newRoom(9);
 for(let i=0;i<2;i++){enter(m,i,'小熊'+i);command(m,i,{op:'ready',value:true})}
 advance(m,3.01);
 const go=(seat,op,id)=>assert.equal(command(m,seat,intent(view(m,seat),{op,id})),'');
 go(0,'turnout');go(0,'unlatch');go(0,'droving','willow');go(1,'droving','willow');
 for(let i=0;i<14;i++)advance(m,5);
 const a=intent(view(m,1),{op:'searchCalf'});
 assert.equal(command(m,1,a),'');assert(command(m,1,a));
 assert(command(m,0,intent(view(m,0),{op:'searchCalf'})));
 const prev=structuredClone(view(m,0));advance(m,1.6);
 const peer=applySample(prev,JSON.parse(JSON.stringify(sample(m))));
 assert.deepEqual(peer.game.outing.seek,m.game.outing.seek);
 const bad=structuredClone(m.game);
 bad.outing.seek.trail[3].x=-385;assert(!validSave(bad));
 go(1,'searchCalf');assert(!m.game.outing.seek);
});

test('one street invitation and return gift per farm survive concurrent neighbours and reconnection',()=>{
 const m=newRoom(472);
 for(let i=0;i<4;i++)assert.equal(enter(m,i,'同伴'+i),'');
 const msg=(seat,op,data)=>intent(view(m,seat),{op,...data});
 for(let i=0;i<4;i++)assert.equal(command(m,i,msg(i,'ready',{value:true})),'');
 advance(m,3.1);
 const s=m.game;
 const visits=['jo','mae','ray','ben'].map((id,i)=>msg(i,'visit',{id,task:'invite'}));
 assert.equal(command(m,3,visits[3]),'');
 for(let i=0;i<3;i++)assert(command(m,i,visits[i]));
 assert.equal(s.today.invited,'ben');
 assert.equal(command(m,1,msg(1,'spot',{id:'town'})),'');
 assert.equal(command(m,1,{op:'pose',value:[-24.1,35.8,3.14,1]}),'');
 assert.equal(view(m,0).players[1].pose[1],35.8);
 for(const id of ['ben','tom']){communityWork(s,id,'delivery');s.regulars[id]={visits:1}}
 const first=msg(2,'visit',{id:'ben',task:'share'}),other=msg(1,'visit',{id:'tom',task:'share'});
 const fuel=s.fuel,hay=s.feedStock;
 assert.equal(command(m,2,first),'');assert(command(m,1,other));assert(command(m,2,first));
 assert.equal(s.fuel,Math.min(fuel+8,60));assert.equal(s.feedStock,hay);
 assert.equal(readSave(JSON.stringify(s)).today.shared,'ben');
 run(s,'open');assert.equal(s.today.line[1],'ben');
});
