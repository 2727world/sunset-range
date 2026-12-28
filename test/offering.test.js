import test from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {feedPlan} from '../public/core/herd.js';
import {animalCost,feedUnit,cents} from '../public/core/accounts.js';
import {feeder,offerStep} from '../public/core/offering.js';
import {newRoom,enter,advance,command,view,intent} from '../public/core/coop.js';
const bite=(i,value='mix',tag=101)=>({op:'cow',task:'offer',value,tag,i});

test('charge one ration, preserve the bowl across a save and never repeat a mouthful',()=>{
 const s=createSave(),old=animalCost(s.herd[0]);
 s.farm.hay=4;
 assert.deepEqual(feedPlan(s,s.herd[0],'mix'),{stock:1,home:1,milk:false,error:''});
 assert.equal(action(s,bite(0)),'');
 assert.equal(s.farm.hay,3);assert.equal(s.feedStock,37);
 const after=readSave(JSON.stringify(s));
 for(const attempt of [bite(0),bite(2),bite(1,'hay'),bite(1,'mix','all'),{op:'cow',task:'feed',tag:101,value:'mix'}]){
  assert.ok(action(after,attempt));assert.deepEqual(after,s);
 }
 for(const wrong of [null,{home:true,bites:4},{home:1,bites:2},{home:true,bites:0}]){
  const corrupt=structuredClone(s);corrupt.herd[0].manger=wrong;assert(!validSave(corrupt));
 }
 assert.equal(action(after,bite(1)),'');assert.equal(action(after,bite(2)),'');
 assert.ok(action(after,bite(2)));
 assert.equal(after.farm.hay,3);assert.equal(after.feedStock,37);
 assert.equal(animalCost(after.herd[0]),cents(old+feedUnit));
 assert.equal(after.today.fed,1);assert.equal(after.today.handFed,1);
 assert.ok(validSave(after));assert.equal(after.herd[0].trust,45);assert.equal(after.herd[0].calm,74);
 assert.equal(after.herd[0].manger,undefined);
});
test('a newborn uses one milk ration, never hay, and unattended bowls empty overnight',()=>{
 const s=createSave();s.farm.hay=6;
 for(let i=0;i<2;i++){
  assert.equal(action(s,{op:'sleep'}),'');assert.equal(action(s,{op:'morning'}),'');
 }
 const c=s.herd.find(c=>c.id===105),before=s.feedStock;
 assert.ok(c.age<3);assert.equal(feeder(c,'mix').val,'hay');
 s.feedStock=0;assert(action(s,bite(0,'hay',105)));s.feedStock=before;
 assert.equal(action(s,bite(0,'hay',105)),'');assert.equal(c.manger.bites,1);
 assert.equal(s.feedStock,before-1);assert.equal(s.farm.hay,6);
 assert.equal(action(s,{op:'sleep'}),'');assert.ok(!c.manger&&!c.fed);
});
test('the room rejects a replay, another player can finish the same ration',()=>{
 const m=newRoom(3);
 for(let i=0;i<2;i++){enter(m,i,'牧场主'+i);command(m,i,{op:'ready',value:true})}
 advance(m,4);
 const a=intent(view(m,0),bite(0));
 assert.equal(command(m,0,a),'');assert(command(m,1,a));
 assert.equal(command(m,1,intent(view(m,1),bite(1))),'');
 assert.equal(command(m,0,intent(view(m,0),bite(2))),'');
 assert.equal(m.game.today.handFed,1);assert.equal(m.game.feedStock,36);
});
test('a release and re-press between frames is remembered while waiting for the bite confirmation',()=>{
 const s=createSave(),c=s.herd[0],u=feeder(c,'mix');
 const heldUntilBite=()=>{
  for(let i=0;i<100;i++){
   const cmd=offerStep(u,c,1,.05);
   if(cmd)return cmd;
  }
  assert.fail('the next bite never began');
 };
 const first=heldUntilBite();
 assert(u.lower&&u.queued);
 u.lower=false;
 assert.equal(action(s,first),'');
 const second=heldUntilBite();
 assert.equal(second.i,1);
 assert.equal(action(s,second),'');
 for(let i=0;i<100;i++)assert.equal(offerStep(u,c,1,.05),undefined);
 assert.equal(u.bites,2);
});
test('drag just a little or hold too long: wait for a deliberate release before the next bite',()=>{
 for(const frameRate of [15,60]){
  const s=createSave(),c=s.herd[0],u=feeder(c,'mix');
  function move(pressure){
   for(let j=0;j<frameRate*4;j++){
    const cmd=offerStep(u,c,pressure,1/frameRate);
    if(cmd)assert.equal(action(s,cmd),'');
   }
  }
  move(.5);assert(!c.fed);
  for(let n=1;n<=3;n++){move(1);assert.equal(u.bites,n);move(0)}
  assert(u.done);assert.equal(s.today.handFed,1);
 }
});
test('mixed and grain rations work on a fallow ranch without secretly harvesting either slope',()=>{
 for(const id of ['mix','grain','hay']){
  const s=createSave();s.grass=[0,.7];const stock=s.feedStock;
  for(let j=0;j<3;j++)assert.equal(action(s,bite(j,id)),'');
  assert.equal(s.feedStock,stock-({mix:2,grain:3,hay:1})[id]);
  assert.deepEqual(s.grass,[0,.7]);assert(!s.herd[0].grazed);
 }
});
