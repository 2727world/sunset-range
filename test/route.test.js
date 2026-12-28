import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {validSave,readSave} from '../public/core/save.js';
import {haulStep,targetOf,distance,atBay,freight,fuelNeeded,remaining,navigation} from '../public/core/route.js';

test('A pre-0.6 job still pays once at the original roadside depot',()=>{
 const s=createSave(),cmd=op=>action(s,{op}),cash=s.money;
 s.today.route={east:true,step:0,x:-12,z:10.8,elapsed:0,angle:0,start:s.minute};
 assert.ok(s.today.route.east);
 assert.ok(cmd('finishHaul'));assert.ok(cmd('sleep'));
 assert.equal(haulStep(s,-12,22,0,4,.1),'turn');
 assert.ok(validSave(s));
 const [x,z]=targetOf(s.today.route);
 assert.equal(haulStep(s,x,z,1,12,.1),'');
 assert.ok(distance(s.today.route)<1);assert.ok(cmd('finishHaul'));
 assert.equal(haulStep(s,x,z,1,0,.1),'park');
 assert.equal(cmd('finishHaul'),'');assert.equal(s.money,cash+96);
 assert.ok(cmd('finishHaul'));assert.ok(cmd('startHaul'));
 assert.ok(action(s,{op:'chore',id:'job'}));
 cmd('sleep');cmd('morning');cmd('startHaul');
 assert.equal(s.today.route.east,false);
 assert.equal(cmd('abortHaul'),'');
 assert.equal(s.today.job,false);
 assert.ok(validSave(s));
});

for(const east of [true,false]){
 test((east?'east':'west')+' haul requires loading, both handoffs and stopped wheels, even across reload',()=>{
  let s=createSave(),r;
  const cmd=op=>action(s,{op,id:east?'east':'west'});
  const cash=s.money;
  s.fuel=fuelNeeded(east)-.1;assert.ok(cmd('startHaul'));
  s.fuel=40;assert.equal(cmd('startHaul'),'');r=s.today.route;
  assert.equal(r.east,east);assert.ok(cmd('finishHaul'));
  const park=(x,z,speed=0)=>haulStep(s,x,z,0,speed,.1);
  const reload=()=>{s=readSave(JSON.stringify(s));r=s.today.route};
  const unload=()=>{
   assert.equal(cmd('transferHay'),'');assert.ok(cmd('transferHay'));assert.ok(cmd('finishHaul'));
   park(r.x,r.z);reload();
   let event;for(let i=0;i<20&&r.busy;i++)event=park(r.x,r.z);
   return event;
  };
  assert.equal(unload(),'loaded');assert.equal(r.cargo,8);
  assert.ok(cmd('transferHay'));assert.equal(park(...targetOf(r),4),'turn');
  assert.ok(remaining(r)>300);
  for(const stop of [1,2]){
   const [x,z]=targetOf(r);assert.equal(park(x,z,9),'');
   assert.ok(atBay(r));assert.ok(cmd('transferHay'));assert.ok(cmd('finishHaul'));
   park(x,z);assert.match(navigation(r).name,new RegExp(stop+'/2'));
   assert.equal(cmd('transferHay'),'');
   assert.equal(park(x,z,4),'retry');
   assert.equal(park(x,z+4),'');assert.ok(cmd('transferHay'));
   park(x,z);
   assert.equal(unload(),stop===1?'receipt':'park');assert.equal(r.cargo,8-stop*4);
   assert.equal(s.money,cash);
   reload();
  }
  const pay=freight(r).pay;
  assert.equal(cmd('finishHaul'),'');assert.equal(s.money,cash+pay);assert.equal(s.today.freight.pay,pay);
  assert.ok(cmd('finishHaul'));assert.ok(cmd('startHaul'));assert.ok(validSave(s));
  assert.equal(cmd('sleep'),'');assert.equal(cmd('morning'),'');assert.ok(!s.today.freight);
 });
}
test('driver bonus is bounded and a cancelled trip has no payout',()=>{
 const s=createSave(),cash=s.money;
 assert.equal(action(s,{op:'startHaul',id:'west'}),'');
 const r=s.today.route;
 assert.ok(validSave(s));r.step=2;r.cargo=8;
 for(let i=0;i<6;i++)haulStep(s,-157,0,-1,0,.1,5,true);
 assert.equal(r.bumps,3);assert.equal(r.metres,30);assert.equal(r.litres.toFixed(2),'0.42');
 r.elapsed=200;assert.equal(freight(r).pay,105);
 assert.equal(action(s,{op:'abortHaul'}),'');assert.equal(s.money,cash);assert.ok(!s.today.job);
});
test('invalid load, forged handoffs, locations and stages cannot resume',()=>{
 const s=createSave();action(s,{op:'startHaul'});
 for(const d of [{x:900},{z:-89},{v:3},{cargo:4},{bumps:4},{step:4},{busy:6},{step:-1},{litres:-3},{step:2,cargo:8,busy:1}]){
  const copy=structuredClone(s);Object.assign(copy.today.route,d);assert.ok(!validSave(copy),JSON.stringify(d));
 }
});
