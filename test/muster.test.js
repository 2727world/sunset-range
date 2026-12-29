import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {highlands} from '../public/core/country.js';
import {dist} from '../public/core/range.js';
import {herdReport} from '../public/core/pasture.js';
import {validMuster,emblemCount,homeSafe,penned,quietCount,musterTick,roundPay} from '../public/core/muster.js';
import {rail,fenceAt} from '../public/core/pressure.js';
import {enter,advance,leave,newRoom,command,intent,view} from '../public/core/coop.js';
import {sample,applySample} from '../public/core/sync.js';
const run=(s,op='muster',task,id)=>assert.equal(action(s,{op,task,id}),'',[op,task,id].join(' '));
function field(s,f){
 run(s,'turnout');run(s,'unlatch');
 const r=s.outing.riders[0];
 Object.assign(r,{x:f.x,z:f.z,tx:f.x,tz:f.z});run(s,'muster','start',f.id);
}
function gather(s,hz,full=false){
 const p=s.outing,m=p.muster,h=m.hands[0],dt=1/hz;
 for(let i=0;i<70*hz&&!homeSafe(m);i++){
  if(h.mode==='down'&&penned(m)<m.herd.length)run(s,'muster','flank');
  if(full)tick(s,dt);else{p.time+=dt;musterTick(p,dt)}
  if(i%6)continue;
  assert(validMuster(s));
  assert(Math.abs(h.x)<rail&&h.z<rail&&h.z>fenceAt(m,h.x));
  for(const v of m.herd){
   if(v.slot<0)assert(v.z>=fenceAt(m,v.x));
   if(v.slot>=0)assert(v.z< -5.8);
   assert(dist(v,h)>1.12);
   for(const u of m.herd)if(u!==v)assert(dist(v,u)>2.17);
  }
 }
 assert(homeSafe(m),m.field+' '+s.day+' '+hz+' Hz');
 assert.equal(penned(m),m.herd.length);
}
test('all seven gate positions handle three to five animals, shoulder traps and both short and long frames',()=>{
 for(const day of [0,7,17])for(const f of highlands)for(const hz of [20,60]){
  const s=createSave(day*99+903);s.day=day+1;field(s,f);
  gather(s,hz);run(s,'muster','close');assert(validSave(s));
 }
});
test('real grazing continues behind the yard, only one job pays, and a mid-cast resume keeps the arc',()=>{
 let s=createSave(553);
 const pay=s.money;
 assert(action(s,{op:'muster',id:'willow',task:'start'}));
 run(s,'turnout');run(s,'unlatch',null,'willow');
 assert(action(s,{op:'muster',id:'willow',task:'start'}));
 tick(s,47);
 run(s,'muster','start','willow');
 assert(action(s,{op:'muster',task:'close'}));
 assert(action(s,{op:'droving',id:'home'}));
 assert(action(s,{op:'fetch'}));
 const m=s.outing.muster;
 tick(s,1.8);assert.equal(penned(m),0);assert.equal(s.money,pay);
 run(s,'muster','flank');tick(s,.05);
 const raw=JSON.stringify(s);
 s=readSave(raw);assert.deepEqual(s.outing.muster,m);
 const broken=readSave(raw);broken.outing.muster.hands[0].arc=[{x:18,z:-6}];assert(!validSave(broken));
 gather(s,20,true);
 const amount=roundPay(s,s.outing.muster);assert(amount>=27);
 run(s,'muster','close');assert.equal(s.money,pay+amount);assert.equal(emblemCount(s),1);
 assert(action(s,{op:'muster',task:'close'}));assert(validSave(s));
 assert(s.today.contacts.some(v=>v.id==='jo'&&v.reason==='muster'));
 // The slow calf may need several more seconds to walk to the far bank.
 assert(herdReport(s).drank>=1);assert.equal(herdReport(s).fresh,4);
 tick(s,12);assert.equal(herdReport(s).drank,4);
 run(s,'muster','start','willow');gather(s,20,true);run(s,'muster','close');
 assert.equal(s.money,pay+amount);assert(validSave(s));
 run(s,'droving',null,'home');tick(s,95);run(s,'stable');
 assert.equal(s.today.pasture.cropped[0],21.9);assert(s.today.pasture.full);assert(validSave(s));
});
test('moving on the shoulder turns the cow, pressure is released by standing down and a close bark leaves a mark',()=>{
 const s=createSave(724);field(s,highlands[0]);
 const p=s.outing,m=p.muster,h=m.hands[0],v=m.herd[1];
 const pressure=(x,z)=>assert.equal(action(s,{op:'lead',id:'pressure',x,z}),'');
 assert(action(s,{op:'lead',id:'pressure',x:100,z:3}));
 pressure(v.x-1.44,v.z+1.66);tick(s,1.13);
 assert(v.dx>.1);assert(v.dz<-.16);
 pressure(v.x,v.z+1.3);tick(s,.37);
 run(s,'muster','bark');assert(action(s,{op:'muster',task:'bark'}));tick(s,.83);
 assert(quietCount(m)<m.herd.length);
 run(s,'muster','down');assert.equal(h.mode,'down');tick(s,3.5);assert(v.fear<.05);
 run(s,'muster','leave');assert(!p.muster);assert(!s.today.penned);assert(validSave(s));
 assert(action(s,{op:'lead',id:'pressure',x:0,z:1}));
});
test('a partner works the flank, packet loss does not lose the herd and the dog changes hands on disconnect',()=>{
 const m=newRoom(313);
 for(let i=0;i<2;i++){enter(m,i,'牧手'+i);command(m,i,{op:'ready',value:true})}
 advance(m,3.1);
 function go(j,a){assert.equal(command(m,j,intent(view(m,j),a)),'')}
 go(0,{op:'turnout'});go(0,{op:'unlatch',id:'willow'});go(1,{op:'droving',id:'willow'});
 advance(m,75);
 for(const i of [1,0])go(i,{op:'muster',task:'start',id:'willow'});
 go(1,{op:'muster',task:'flank',i:2});
 const old=structuredClone(view(m,0));
 go(0,{op:'lead',id:'pressure',x:-6,z:7,move:true});
 for(let i=0;i<20;i++)advance(m,.05);
 const v=applySample(old,JSON.parse(JSON.stringify(sample(m))));
 assert(v);assert.deepEqual(v.game.outing.muster,m.game.outing.muster);
 const stale=intent(v,{op:'lead',id:'pressure',x:2,z:7,move:true});
 const cash=m.game.money;leave(m,1);
 assert.equal(m.game.outing.muster.lead,0);assert.equal(m.game.outing.dog.seat,0);assert(validSave(m.game));
 assert(command(m,0,stale));
 gather(m.game,20,true);go(0,{op:'muster',task:'close'});
 assert(m.game.money>cash);assert(validSave(m.game));
});
