import test from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {nature,keepsake} from '../public/core/friend.js';
import {greeting} from '../public/core/greet.js';
import {dist,grounds} from '../public/core/range.js';
import {trailTick,herdReport} from '../public/core/pasture.js';
import {validSave,readSave} from '../public/core/save.js';
import {newRoom,enter,intent,view,command,advance} from '../public/core/coop.js';
import {event,sample,applyEvent,applySample} from '../public/core/sync.js';
const act=(s,op,data={})=>assert.equal(action(s,{op,...data}),'',op);
const json=v=>JSON.parse(JSON.stringify(v));
const go=(s,tag)=>{
 act(s,'turnout',{tag});act(s,'unlatch');
 act(s,'lead',{id:'guide',x:0,z:9});trailTick(s,14);
};
test('individuals keep their habits across pen swaps, sorting and new mornings and still feed on the other slope',()=>{
 for(const day of [1,2,7]){
  const s=createSave(173);
  s.day=day;
  if(day>1){s.herd.reverse();s.herd.forEach(c=>{c.name='改名'+c.id;c.field=1-c.field})}
  act(s,'turnout');act(s,'unlatch');
  const cow=id=>s.outing.herd.find(v=>v.id===id);
  assert.equal(cow(101).prefer,1);assert.equal(cow(104).prefer,0);
  trailTick(s,16);
  assert(cow(102).drank||dist(cow(102),grounds.spring)<8);
  assert(!cow(102).ate);
  trailTick(s,55);
  assert.equal(cow(101).field,1);assert.equal(cow(102).field,0);
  assert.equal(herdReport(s).drank,4);
  assert(dist(cow(104),grounds.shade)<10);
 }
 const s=createSave();s.grass[1]=0;
 act(s,'turnout');act(s,'unlatch');trailTick(s,84);
 assert(s.outing.herd.every(v=>v.ate&&v.field===0));assert.equal(s.grass[1],0);
});
test('different strokes can find a favourite once a day without farming extra care or blocking ordinary affection',()=>{
 for(const tag of [101,102,103,104]){
  let s=createSave(111);
  go(s,tag);
  const animal=()=>s.herd.find(c=>c.id===tag),m=nature(animal());
  const meet=spot=>{
   act(s,'greet',{tag});trailTick(s,8);
   assert(greeting(s,0).ready);
   for(const bad of [-1,'0',null,3,NaN,1.1])assert(action(s,{op:'stroke',tag,i:0,value:bad}));
   for(let i=0;i<3;i++){
    act(s,'stroke',{tag,i,value:i===1?spot:(m.spot+1)%3});
    trailTick(s,.79);s=readSave(JSON.stringify(s));assert(s);
   }
   act(s,'greet',{tag});
  };
  meet((m.spot+1)%3);
  const trust=animal().trust;
  assert.deepEqual(s.today.petted,[tag]);assert.equal(animal().friend,undefined);
  meet(m.spot);meet(m.spot);
  assert.equal(animal().trust,trust);assert.equal(keepsake(animal()),'结绳');
  assert.deepEqual(animal().friend,{first:1,last:1,days:1});
  for(const key of ['last','first','days']){
   const bad=structuredClone(s);bad.herd.find(c=>c.id===tag).friend[key]=2;
   assert(!validSave(bad));
  }
  for(const day of [2,4,5,6,9,10]){
   act(s,'lead',{id:'guide',...grounds.gate});trailTick(s,31);
   act(s,'stable');s.day=day;s.today.petted=[];s.minute=480;
   go(s,tag);meet(m.spot);
   if(day===4)assert.equal(keepsake(animal()),'小铜铃');
  }
  assert.equal(keepsake(animal()),'四叶扣');
  assert.deepEqual(animal().friend,{first:1,last:10,days:7});
 }
});
test('the host checks the guest’s chosen spot and shares the earned keepsake even when a motion sample is lost',()=>{
 const room=newRoom(82);
 const doIt=(seat,op,args={})=>assert.equal(command(room,seat,intent(view(room,seat),{op,...args})),'',op);
 for(let i=0;i<2;i++)enter(room,i,'伙伴'+i);
 for(let i=0;i<2;i++)doIt(i,'ready',{value:true});
 advance(room,3);doIt(0,'turnout');doIt(1,'unlatch');
 for(let i=0;i<2;i++)doIt(i,'lead',{id:'guide',x:-17-i*4,z:-4});
 advance(room,26);
 const tag=102;
 doIt(1,'greet',{tag});advance(room,8);
 let v=json(view(room,0));
 assert(command(room,1,intent(view(room,1),{op:'stroke',tag,i:0,value:7})));
 for(let i=0;i<3;i++){
  const a=intent(view(room,1),{op:'stroke',i,value:2,tag});
  assert.equal(command(room,1,a),'');assert(command(room,1,a));
  v=applyEvent(v,json(event(room,0,v.revision)));
  advance(room,.9);if(i===2)v=applySample(v,json(sample(room)));
 }
 assert.equal(v.game.herd[1].friend?.days,1);
 assert.deepEqual(json(v.game),json(room.game));
});
