import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave,tick} from '../public/core/life.js';
import {highlands,growthTonight} from '../public/core/country.js';
import {dist} from '../public/core/range.js';
import {manifold,pressure,pumpReach,running} from '../public/core/irrigation.js';
import {readSave,validSave} from '../public/core/save.js';

test('rotating pressure manifold always has two working outlets and starts unsolved',()=>{
 const layouts=new Set();
 for(let seed=1;seed<50;seed++){
  const s=createSave(seed);
  for(const f of highlands){
   const b=manifold(s,f);layouts.add(b.solution.join('/'));
   assert(!pressure(b).ready);b.pipes=b.solution;assert(pressure(b).ready);
  }
 }
 assert.equal(layouts.size,12);
});
test('all seven mills are reachable. A split flow survives reload, ignores stale turns and feeds the next three nights',()=>{
 for(const f of highlands){
  let s=createSave(617);
  const cmd=(op,data={})=>assert.equal(action(s,{op,...data}),'',op);
  const use={op:'windmill',task:'turn',id:f.id,i:0,value:0};
  cmd('turnout');cmd('unlatch');cmd('saddle');
  assert(action(s,use));
  cmd('droving',{id:f.id,task:'pump'});
  tick(s,120);tick(s,110);
  assert(dist(s.outing.riders[0],f.wind)<pumpReach,f.title);
  assert(action(s,{...use,task:'open'}));
  assert.equal(action(s,use),'');assert(action(s,use));assert(validSave(s));
  s=readSave(JSON.stringify(s));
  for(let i=0;i<9;i++){
   let b=manifold(s,f);
   for(let j=0;j<3&&b.pipes[i]!==b.solution[i];j++){
    cmd('windmill',{...use,i,value:b.turns});b=manifold(s,f);
   }
  }
  assert(pressure(manifold(s,f)).ready);
  const day=growthTonight(s,f);
  const prime={...use,value:manifold(s,f).turns,task:'open'};
  assert.equal(action(s,prime),'');assert(action(s,prime));
  assert.equal(growthTonight(s,f),day+12);
  assert.equal(s.today.contacts[0].id,f.neighbor);assert(validSave(s));
  cmd('abandonTrail');
  for(let i=1;i<=3;i++){
   cmd('sleep');assert(validSave(s));cmd('morning');
   assert.equal(running(s,f),i<3);assert(validSave(s));
  }
 }
});
