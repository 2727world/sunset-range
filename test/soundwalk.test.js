import test from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {validSave} from '../public/core/save.js';
import {soundSites,eligibleMic,marker,points,interval,encodeAim,pointScore,rateSample,sampleBonus} from '../public/core/soundwalk.js';
import {advance,view,enter,newRoom,command,intent,isView} from '../public/core/coop.js';
import {cook} from './recipe.js';

function trace(s,id,miss=0){
 return Array.from({length:points},(_,i)=>{
  const m=marker(s,id,(i+.5)*interval);
  return encodeAim(m.x,m.y,m.active&&m.part>=miss);
 }).join('');
}
test('all four locations reward tracking, short taps or a held centre cannot earn a clean take',()=>{
 const s=createSave();
 for(const id of soundSites){
  for(let day=1;day<=14;day++){
   s.day=day;
   const all=rateSample(s,id,trace(s,id)),few=rateSample(s,id,trace(s,id,1));
   assert.ok(all.done&&all.clean);assert.equal(all.caught,3);assert.equal(sampleBonus(all),8);
   assert.ok(few.done&&!few.clean);assert.equal(sampleBonus(few),5);
   assert.ok(!rateSample(s,id,trace(s,id,2)).done);
   assert.ok(!rateSample(s,id,encodeAim(0,0,true).repeat(points)).clean);
   assert.equal(pointScore(s,id,0,'..'),0);
   assert.ok(!rateSample(s,id,'fake'));
  }
 }
 assert.equal(eligibleMic(s,'barn'),'');
 s.herd.length=1;assert.ok(eligibleMic(s,'barn'));
});
test('host checks timing, serial number, trace and each crew member independently and shares the chosen mix',()=>{
 const m=newRoom(418);
 for(const i of [0,1])enter(m,i,'伙伴'+i);
 const doIt=(i,a)=>command(m,i,intent(view(m,i),a));
 for(const i of [0,1])assert.equal(doIt(i,{op:'ready',value:true}),'');
 advance(m,3);
 const s=m.game;
 const send=(i,id,task,value,serial=1)=>doIt(i,{op:'soundwalk',task,id,value,serial});
 assert.equal(send(1,'road','start'),'');assert.equal(send(0,'sky','start'),'');
 assert.ok(send(1,'road','finish',trace(s,'road')));
 assert.ok(send(1,'sky','finish',trace(s,'sky')));
 advance(m,12.3);
 assert.ok(send(1,'road','finish','fake'));
 assert.ok(send(1,'road','finish',trace(s,'road'),15));
 assert.equal(send(1,'road','finish',trace(s,'road')),'');
 assert.equal(s.today.recording.seat,1);assert.ok(send(1,'road','finish',trace(s,'road')));
 assert.equal(send(0,'sky','finish',trace(s,'sky',1)),'');
 assert.ok(send(1,'sky','mix'));assert.equal(send(0,'sky','mix'),'');
 assert.equal(s.today.recording.caught,2);assert.equal(5,sampleBonus(s.today.recording));
 assert.ok(isView(JSON.parse(JSON.stringify(view(m,1)))));
 assert.ok(validSave(s));
 for(const mutate of [v=>v.today.recording.clean=true,v=>v.today.mics[0].serial=-1,v=>v.today.samples.sky.caught=4,v=>v.today.recording.source='road']){
  const copy=structuredClone(s);mutate(copy);assert.ok(!validSave(copy));
 }
});
test('keep the original sound and pay once on a real first table, stop a take without a penalty',()=>{
 const s=createSave(19);
 const mic=(task,value,serial=1)=>action(s,{op:'soundwalk',task,id:'sky',serial,value});
 assert.equal(mic('start'),'');assert.equal(mic('cancel'),'');assert.ok(!s.today.samples);
 assert.equal(mic('start'),'');tick(s,12);
 assert.equal(mic('finish',trace(s,'sky'),2),'');assert.ok(validSave(s));
 assert.equal(action(s,{op:'air',id:'sam'}),'');
 assert.equal(action(s,{op:'open'}),'');
 cook({...s,ticket:{...s.ticket,veg:['pickle','lettuce']}},a=>action(s,a),n=>tick(s,n));
 assert.equal(action(s,{op:'deliver'}),'');
 assert.equal(s.review.air.extra,8);assert.equal(s.review.air.bonus,25);
 assert.equal(s.tapes.sam0.ambience,'sky');
 assert.equal(action(s,{op:'end'}),'');assert.ok(validSave(s));
 assert.equal(action(s,{op:'morning'}),'');assert.ok(!s.today.recording);assert.equal(s.tapes.sam0.ambience,'sky');
});
