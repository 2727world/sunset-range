import test from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave} from '../public/core/life.js';
import {appearance,threads,earned,goalProgress} from '../public/core/wardrobe.js';
import {newRoom,enter,command,advance,view,intent,isView} from '../public/core/coop.js';
import {validSave} from '../public/core/save.js';

const change=(id,i=5,style=1)=>({op:'wear',id,i,style});
test('old progress unlocks clothing directly, without a fee or a lost minute',()=>{
 const s=createSave();
 assert.equal(s.outfits,undefined);
 assert.deepEqual(appearance(s),{face:0,coat:0,hat:0});
 assert.deepEqual(earned(s),[]);
 Object.assign(s.totals,{barns:1,outings:1,picked:11,own:8,catches:6});
 s.regulars.ben={visits:2,best:91};
 assert.deepEqual(earned(s),[4,5,7,10,11]);
 assert.equal(goalProgress(s,6).amount,11);
 assert.ok(action(s,change(6)));
 s.totals.picked++;
 const state=structuredClone(s);
 assert.equal(action(s,change(6)), '');
 assert.equal(validSave(JSON.parse(JSON.stringify(s))),true);
 assert.deepEqual(appearance(s),{face:5,coat:6,hat:1});
 const {outfits,...rest}=s;assert.deepEqual(rest,state);
 const before=structuredClone(s);
 for(const a of [change(8),change(9),change(1.4),change(-1),change(0,-1),change(0,0,3),change(threads.length),change('0'),change(0,8),change(1,1,null)]){
  assert.ok(action(s,a));assert.deepEqual(s,before);
 }
 for(const outfits of [null,[],{},[...s.outfits,{}],[{face:100},...s.outfits.slice(1)],s.outfits.map(v=>({...v,coat:9}))])
  assert.equal(validSave({...s,outfits}),false);
 for(const keepsakes of [[2],[7,7],['5'],[99],{},null])assert.equal(validSave({...s,keepsakes}),false);
});
test('a fresh start keeps earned keepsakes, but cannot carry financial benefits',()=>{
 const s=createSave();
 s.totals.barns=1;s.totals.outings=5;s.totals.own=3;
 assert.equal(action(s,change(4)), '');
 s.state='report';s.failed=true;s.money=-1000;
 assert.equal(action(s,{op:'restart'}),'');
 assert.equal(s.money,createSave().money);assert.deepEqual(s.totals,createSave().totals);
 assert.deepEqual(earned(s),[4,5]);assert.deepEqual(appearance(s),{face:5,coat:4,hat:1});
 assert.ok(validSave(s));
});
test('a team shares progress, not outfits. A spoofed seat or stale wardrobe cannot change another player',()=>{
 const m=newRoom();
 for(let i=0;i<4;i++)assert.equal(enter(m,i,'牧手'+i),'');
 for(let i=0;i<4;i++)assert.equal(command(m,i,{op:'ready',value:true}),'');
 advance(m,3);const s=m.game;
 const send=(i,a)=>intent(view(m,i),{...a,seat:0});
 const old=send(2,change(1));
 assert.ok(command(m,2,send(2,change(5))));
 s.totals.barns=1;
 const bulk=[0,1,2,3].map(i=>send(i,change(5,i+1,i%3)));
 for(const i of [3,0,2,1])assert.equal(command(m,i,bulk[i]),'');
 assert.ok(command(m,2,old));
 for(let i=0;i<4;i++){
  assert.deepEqual(appearance(s,i),{coat:5,face:i+1,hat:i%3});
  assert.ok(isView(JSON.parse(JSON.stringify(view(m,i)))));
 }
});
