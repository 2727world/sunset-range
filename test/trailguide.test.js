import test from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {guideKinds,jobInfo,suggestedJob} from '../public/core/trailguide.js';
import {highlands} from '../public/core/country.js';
import {station,porchPoint,nearPorch} from '../public/core/outposts.js';
import {validSave,readSave} from '../public/core/save.js';

function play(s,op,props={}){
 const error=action(s,{op,...props});
 assert.equal(error,'',op+' '+error);
}
test('jobs refer to the actual employer, not always the resident of the nearest cabin',()=>{
 const s=createSave(49);
 const before=JSON.stringify(s);
 for(const f of highlands){
  for(const k of guideKinds){
   const job=jobInfo(s,k,f.id);
   assert.ok(job.detail);
   if(k==='home')assert.ok(job.blocked);else assert.equal(job.act,'turnout');
  }
  assert.equal(jobInfo(s,'letter',f.id).who,f.neighbor);
 }
 assert.equal(suggestedJob(s),'lease');
 assert.equal(jobInfo(s,'calf').who,'tom');
 assert.equal(jobInfo(s,'lease').who,'jo');
 assert.equal(jobInfo(s,'calf').field,'willow');
 assert.equal(JSON.stringify(s),before);
 play(s,'turnout');
 for(const f of highlands){
  assert.equal(jobInfo(s,'wind',f.id).act,'rideMill/'+f.id);
  assert.equal(jobInfo(s,'pen',f.id).act,'routeTo/'+f.id);
  assert.equal(jobInfo(s,'camp',f.id).act,'routeTo/'+f.id);
 }
});
test('progress follows a real outward drive, visit, return and one payout, including a save midway',()=>{
 let s=createSave(55);
 const starting=s.money;
 play(s,'turnout');
 const info=k=>jobInfo(s,k,'willow');
 assert.equal(info('lease').act,'routeTo/willow');
 play(s,'unlatch',{id:'willow',task:'grass'});
 assert.equal(info('lease').act,'hurry');
 for(let i=0;i<160&&info('lease').act!=='returnGate';i++)tick(s,1);
 assert.equal(info('lease').act,'returnGate');
 assert.equal(info('pen').act,'penStart/willow');
 assert.equal(info('calf').act,'searchCalf');
 assert.equal(info('letter').act,'porch/willow');
 assert.equal(s.money,starting);
 assert(validSave(s));
 s=readSave(JSON.stringify(s));
 play(s,'droving',{id:'willow',task:'porch'});tick(s,18);
 assert.equal(info('letter').act,'talk/jo');
 play(s,'postNote',{id:'willow'});
 assert.ok(info('letter').done);
 assert.ok(action(s,{op:'postNote',id:'willow'}));
 play(s,'droving',{id:'home'});
 for(let i=0;i<155&&info('lease').act!=='stable';i++)tick(s,1);
 assert.equal(info('lease').act,'stable');
 assert.equal(info('home').act,'stable');
 play(s,'stable');
 assert.ok(info('lease').done);
 assert.equal(s.money,starting+s.today.grazing.pay);
 assert(validSave(s));
});
test('an outing on a full stomach does not promise a second grass fee; each cabin and pump is matched to its owner',()=>{
 const s=createSave(91);
 for(const c of s.herd)c.fed=true;
 assert.equal(jobInfo(s,'lease').blocked,true);
 assert.equal(jobInfo(s,'calf').act,'turnout/walk');
 play(s,'turnout',{id:'walk'});play(s,'unlatch');
 assert.equal(jobInfo(s,'camp').blocked,true);
 for(const f of highlands){
  const r=s.outing.riders[0];
  Object.assign(r,f.wind);
  assert.equal(jobInfo(s,'wind',f.id).act,'pumpBox/'+f.id);
  s.range[f.field-2].watered=s.day+2;
  assert.equal(jobInfo(s,'wind',f.id).done,true);
  Object.assign(r,porchPoint(station(f)));
  assert.equal(jobInfo(s,'letter',f.id).act,'talk/'+f.neighbor);
 }
});
test('a teammate cannot close the count or pull a searching dog into a second quest',()=>{
 const s=createSave(61);
 for(const a of [{op:'turnout'},{op:'unlatch',id:'willow'}])assert.equal(action(s,a,0,[0,1]),'');
 tick(s,63);
 play(s,'searchCalf');
 assert.equal(jobInfo(s,'calf').act,'trailTarget');
 assert.equal(jobInfo(s,'calf',null,1).blocked,true);
 assert.equal(jobInfo(s,'pen','willow').blocked,true);
 assert.equal(jobInfo(s,'lease').blocked,true);
 assert.equal(jobInfo(s,'camp','willow',1).blocked,true);
 play(s,'searchCalf');
 for(const r of s.outing.riders.filter(Boolean))Object.assign(r,{x:0,z:26});
 for(const v of s.outing.herd)Object.assign(v,{z:26,visited:true});
 assert.equal(jobInfo(s,'home').act,'stable');
 assert.equal(jobInfo(s,'home',null,1).blocked,true);
});

test('a radio detour keeps the grass allowance for the job, even after reloading en route to any of the seven porches',()=>{
 for(const [i,f] of highlands.entries()){
  let s=createSave(48);
  const before=s.range.map(v=>v.left),cash=s.money;
  play(s,'turnout');
  if(i%2){play(s,'saddle');tick(s,4)}
  play(s,'unlatch',{id:f.id,task:'visit'});
  tick(s,9);
  s=readSave(JSON.stringify(s));assert.ok(s);
  for(let j=0;j<275&&!nearPorch(station(f),s.outing.riders[0]);j++)tick(s,1);
  tick(s,18);
  assert.ok(nearPorch(station(f),s.outing.riders[0]),f.id);
  assert.ok(s.outing.herd.every(v=>!v.ate&&!v.munch),f.id);
  assert.deepEqual(s.range.map(v=>v.left),before);
  assert.equal(s.money,cash);
  assert.equal(jobInfo(s,'lease').act,'routeTo/willow');
  assert.ok(validSave(s));
  const bad=structuredClone(s);bad.outing.riders[0].drove='visit:nowhere';
  assert.equal(validSave(bad),false);
  play(s,'droving',{id:'willow',task:'grass'});
  for(let j=0;j<250&&!s.outing.herd.every(v=>v.ate&&v.drank);j++)tick(s,1);
  assert.ok(s.outing.herd.every(v=>v.ate&&v.drank&&v.field===2),f.id);
  play(s,'droving',{id:'home'});tick(s,75);
  play(s,'stable');
  assert.equal(s.today.grazing.done,true);
  assert.equal(s.money,cash+22);
  assert.ok(validSave(s));
 }
});
