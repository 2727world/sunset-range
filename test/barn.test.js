import {test} from 'node:test';
import assert from 'node:assert/strict';
import {barnReport,litter,barnTargets,barnBounds,workSpot,inReach,distanceTo} from '../public/core/barn.js';
import {action,createSave} from '../public/core/life.js';
import {validSave,readSave} from '../public/core/save.js';
import {newRoom,enter,command,advance,view,intent} from '../public/core/coop.js';
import {cleanBarn,barnInput,pump} from './chores.js';

function reject(s,a){
 const before=structuredClone(s);assert.ok(action(s,a));assert.deepEqual(s,before);
}
const work=(s,a)=>{assert.equal(action(s,a),'');assert(validSave(s))};
test('a fork, a wheelbarrow, compost and fresh bedding survive each individual save and reload',()=>{
 const s=createSave(),start=s.barn;
 reject(s,{op:'chore',id:'muck'});
 const one=barnInput(s);
 reject(s,{...one,x:4.37,z:3.85});
 reject(s,{...one,i:-1});
 reject(s,{...one,op:'bedStall'});
 work(s,one);reject(s,one);
 assert(s.barn>start&&s.barn<100);
 assert.equal(barnReport(s).cart,1);
 const frozen=readSave(JSON.stringify(s));
 assert.deepEqual(barnTargets(s),barnTargets(frozen));
 work(frozen,barnInput(frozen,'tipCart'));
 assert.equal(barnReport(frozen).cart,0);
 assert.equal(frozen.farm.compost,1);
 assert(!barnTargets(frozen).some(p=>p.op==='takeStraw'));
 cleanBarn(frozen,a=>{
  work(frozen,a);const loaded=readSave(JSON.stringify(frozen));
  assert.deepEqual(barnReport(loaded),barnReport(frozen));
  reject(frozen,a);
 });
 assert(frozen.today.mucked);assert.equal(frozen.farm.compost,3);
 assert.equal(frozen.barn,100);assert.equal(frozen.totals.barns,1);
 assert(!barnTargets(frozen).some(p=>p.op==='fork'||p.op==='takeStraw'||p.op==='bedStall'));
 const day=litter(frozen).map(p=>p.x);
 work(frozen,{op:'sleep'});work(frozen,{op:'morning'});
 assert.notDeepEqual(litter(frozen).map(p=>p.x),day);assert.equal(barnReport(frozen).cleared,0);
});
test('every pen layout can be cleaned, even if the compost bin is full',()=>{
 for(let seed=3;seed<213;seed++){
  const s=createSave(seed);s.barn=(seed*9)%100;s.farm.compost=seed%13;
  const stock=s.farm.compost;
  cleanBarn(s,a=>assert.equal(action(s,a),''));
  assert.equal(s.barn,100);assert.equal(s.farm.compost,Math.min(12,stock+2));assert(validSave(s));
  for(const v of [{n:18},{cleared:255},{tipped:17},{straw:-1},{laid:-1},{base:NaN}]){
   const saved=structuredClone(s);Object.assign(saved.today.bedding,v);assert(!validSave(saved));
  }
 }
});
test('the pump stops at the tank capacity and the trough uses only the water the herd actually drinks',()=>{
 const s=createSave();
 reject(s,{op:'chore',id:'pump'});
 s.waterTank=0;
 assert(!barnTargets(s).some(p=>p.op==='fillTrough'));
 work(s,barnInput(s,'pumpWell'));assert.equal(s.waterTank,4);
 s.herd[0].water=100;
 const valve=barnInput(s,'fillTrough');
 work(s,valve);assert.equal(s.waterTank,1);
 assert(s.herd.every(c=>c.water===100));reject(s,valve);
 const handle=barnInput(s,'pumpWell');
 pump(s,a=>work(s,a));assert.equal(s.waterTank,24);reject(s,handle);
});
test('two helpers can clear different patches at once, with one shared cart and no duplicate compost or water',()=>{
 const m=newRoom(71);
 for(let seat=0;seat<2;seat++)enter(m,seat,'农场'+seat);
 for(let seat=0;seat<2;seat++)assert.equal(command(m,seat,{op:'ready',value:true}),'');
 advance(m,3);
 const s=m.game,planned=(i,op,n=0)=>intent(view(m,i),barnInput(s,op,n));
 const first=planned(0,'fork'),same=planned(1,'fork'),second=planned(1,'fork',1);
 assert.equal(command(m,0,first),'');assert(command(m,1,same));
 assert.equal(command(m,1,second),'');
 const empty=planned(0,'tipCart'),duplicate=planned(1,'tipCart');
 assert.equal(command(m,0,empty),'');assert(command(m,1,duplicate));
 const tap=planned(0,'fillTrough'),extra=planned(1,'fillTrough');
 assert.equal(command(m,0,tap),'');assert(command(m,1,extra));
 cleanBarn(s,a=>assert.equal(command(m,1,intent(view(m,1),a)),''));
 assert.equal(s.farm.compost,3);assert.equal(s.barn,100);assert.equal(s.waterTank,6);
 assert(validSave(view(m,0).game));
});

test('every litter patch has a reachable stance with space to turn a loaded cart',async()=>{
 const {cartFits,parkingAngle}=await import('../public/render/barn-actions.js');
 for(let seed=3;seed<213;seed++){
  const s=createSave(seed);s.barn=(seed*9)%100;
  const beds=litter(s);
  for(const a of [-2.88,-1.57,-.33,0,.88,1.57,2.9]){
   for(const p of beds){
    const k=workSpot(p,{x:p.x+Math.sin(a)*7.4,z:p.z+Math.cos(a)*7.4});
    assert.deepEqual(barnBounds(k.x,k.z),k);
    assert(inReach(p,k));assert(Math.abs(distanceTo(k,p)-1.032)<.031);
    k.angle=Math.atan2(p.x-k.x,p.z-k.z);
    assert(cartFits(k,parkingAngle(k,null,true,beds)));
   }
   for(const side of [-1,1])for(const z of [-2.39,3.85]){
    const k={x:side*4.38,z,angle:a};
    assert(cartFits(k,parkingAngle(k,null,false,beds)));
   }
  }
 }
});

test('a teammate can see the working lever over disposable packets while only a guarded action spends water',async()=>{
 const {gesture,teammateJob,fixtures,standAt,roomForHelper}=await import('../public/core/barn.js');
 const {sample,applySample}=await import('../public/core/sync.js');
 const m=newRoom(71);
 for(let seat=0;seat<2;seat++)enter(m,seat,'牧星'+seat);
 for(let seat=0;seat<2;seat++)assert.equal(command(m,seat,{op:'ready',value:true}),'');
 advance(m,3);
 const station=fixtures.fillTrough,{x,z}=standAt(station);
 const move=value=>command(m,1,{op:'pose',value,indoor:true});
 const pose=[x,z,Math.PI,0,...gesture(station,.5163)];
 move(pose);assert(!m.players[1].pose);
 command(m,1,{op:'spot',id:'shed'});
 const prior=structuredClone(view(m,0));
 const water=m.game.waterTank;
 move(pose);
 const after=applySample(prior,JSON.parse(JSON.stringify(sample(m))));
 assert.equal(after.players[1].pose[6],.516);
 assert.equal(teammateJob(barnTargets(after.game),after.players[1].pose).op,'fillTrough');
 for(const bad of [[5,-2,.2],[5,3,.5],[0,6,.3],[3,-1,1.1],[3,0,-.01],[0,.5,0],[8,-1,1]]){
  move([x,z,Math.PI,0,...bad]);assert.deepEqual(m.players[1].pose,pose);
 }
 assert.equal(m.game.waterTank,water);
 assert.equal(m.players[1].work.care,0);
 const boots=[{x,z}];
 for(let seat=0;seat<3;seat++){
  const at=roomForHelper({x,z},boots);
  for(const other of boots)assert(distanceTo(other,at)>.74);
  boots.push(at);
 }
 const tap=intent(view(m,1),barnInput(m.game,'fillTrough'));
 assert.equal(command(m,1,tap),'');assert.equal(m.game.waterTank,water-4);
 assert.equal(teammateJob(barnTargets(m.game),pose),undefined);
 command(m,1,{op:'spot',id:'herd'});move(pose);assert(!m.players[1].pose);
});

test('putting the barn tools down never leaves the player inside the rail or well handle',async()=>{
 const {atBarn,toBarn,toWorkroom,barnBounds}=await import('../public/core/barn.js');
 const {blocked}=await import('../public/core/navigation.js');
 for(let x=-4.5;x<=4.5;x+=.071)for(let z=-2.5;z<=3.91;z+=.09){
  const a=barnBounds(x,z),p=toBarn(a);
  assert.ok(atBarn(p));assert.ok(!blocked(p.x,p.z));
  const b=toWorkroom(p);
  assert.ok(Math.abs(b.x-a.x)<.402&&Math.abs(b.z-a.z)<.646);
  const q=toBarn(b);
  assert.ok(Math.hypot(p.x-q.x,p.z-q.z)<.0001);
 }
});

test('the six stalls contain exactly the next one to four drinkers, even at sixteen head',async()=>{
 const {stallHerd,drinkingNow}=await import('../public/core/barn.js');
 const s={herd:Array.from({length:16},(_,i)=>({id:i+100,water:i<6?100:58})),waterTank:1};
 let seats=s.herd.slice(0,6).map(c=>c.id);
 for(const litres of [1,3,5,2,0]){
  s.waterTank=litres;
  const served=drinkingNow(s),line=stallHerd(s,seats,served);
  assert.equal(new Set(line).size,6);assert.equal(line.filter(v=>served.includes(v)).length,Math.min(litres,4));
  for(const v of served)v.water=100;
  seats=line.map(c=>c.id);
  assert.deepEqual(stallHerd(s,seats,[]),line);
 }
 assert.equal(s.herd.filter(c=>c.water<90).length,0);
});
