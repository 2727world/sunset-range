import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {trailTick} from '../public/core/pasture.js';
import {grounds,dist} from '../public/core/range.js';
import {nearby,cutInfo} from '../public/core/stockwork.js';
import {validSave,readSave} from '../public/core/save.js';
import {command,newRoom,intent,enter,advance,view} from '../public/core/coop.js';

const send=(s,op,o={})=>assert.equal(action(s,{op,...o}),'');
const walkTo=(s,x,z)=>send(s,'lead',{x,z,id:'guide'});
const leadFromBehind=s=>{
 const p=s.outing,r=p.riders[0],q=cutInfo(p,r);
 const {x,z}=q.arrived&&q.d>2.43?r:q.behind;
 send(s,'lead',{x,z});trailTick(s,.81);
};
function outside(seed,place){
 const s=createSave(seed);s.day=seed%70+1;
 send(s,'turnout');assert(action(s,{op:'cutCow'}));
 send(s,'saddle');trailTick(s,3);
 assert(action(s,{op:'cutCow'}));send(s,'unlatch');
 const {x,z}=grounds[place]||{x:0,z:11};
 walkTo(s,x,z);trailTick(s,place==='start'?7:24);
 return s;
}
test('gentle stock work is possible from either meadow, the spring, the trees or just outside the gate',()=>{
 for(let seed=0;seed<60;seed++)for(const place of ['start','west','east','shade','spring']){
  const s=outside(seed,place),tag=nearby(s,0).id;
  const r=s.outing.riders[0],c=s.herd.find(v=>v.id===tag);
  const trust=c.trust,calm=c.calm;
  send(s,'cutCow',{tag});assert(validSave(s));
  for(let i=0;r.cut&&i<35;i++)leadFromBehind(s);
  assert(!r.cut,place+':'+seed);
  assert.deepEqual(s.today.herded,[tag]);assert.equal(s.totals.herded,1);
  assert.equal(c.trust,Math.min(100,trust+9));assert.equal(c.calm,Math.min(100,calm+8));
  assert(action(s,{op:'cutCow',tag}));assert(validSave(s));
 }
});
test('the rider can walk away, save and resume, change plans with a whistle or dismount without a penalty',()=>{
 for(const op of ['saddle','whistle','roam','waitHerd','cutCow','fetch']){
  let s=outside(23,'west');
  const tag=nearby(s,0).id;
  send(s,'cutCow',{tag});leadFromBehind(s);
  s=readSave(JSON.stringify(s));assert.equal(s.outing.riders[0].cut.tag,tag);
  for(const v of [{tag:-1},{spot:-1},{still:1e6},{angle:NaN}]){
   const bad=structuredClone(s);Object.assign(bad.outing.riders[0].cut,v);assert(!validSave(bad));
  }
  send(s,op);assert(!s.outing.riders[0].cut);assert(!s.today.herded);assert(validSave(s));
 }
});
test('partners ride to different flower patches, only the assigned animal is driven, gathering cancels both tasks',()=>{
 const m=newRoom(8),run=(i,op,q={})=>assert.equal(command(m,i,intent(view(m,i),{op,...q})),'');
 for(let i=0;i<2;i++)enter(m,i,'牛仔'+i);
 for(let i=0;i<2;i++)command(m,i,{op:'ready',value:true});
 advance(m,3);run(0,'turnout');run(0,'saddle');run(1,'saddle');advance(m,4);run(0,'unlatch');
 for(let i=0;i<2;i++)run(i,'lead',{id:'guide',x:-19+i,z:-4});
 for(let i=0;i<30;i++)advance(m,1);
 const p=m.game.outing;
 const a=nearby(m.game,0),b=nearby(m.game,1);
 assert.notEqual(a.id,b.id);
 assert(command(m,1,intent(view(m,1),{op:'cutCow',tag:a.id})));
 run(0,'cutCow',{tag:a.id});run(1,'cutCow',{tag:b.id});
 const assigned=p.riders.slice(0,2).map(r=>cutInfo(p,r));
 assert(dist(assigned[0].dest,assigned[1].dest)>1);
 assert(validSave(m.game));
 run(1,'roundUp');assert(!p.riders.some(r=>r?.cut));assert(validSave(m.game));
});
