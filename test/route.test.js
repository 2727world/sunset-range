import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,tick} from '../public/core/life.js';
import {validSave} from '../public/core/save.js';
import {haulStep,targetOf,distance} from '../public/core/route.js';

test('Delivery pays once, on the right road and only when parked',()=>{
 const s=createSave(),cmd=op=>action(s,{op}),cash=s.money;
 assert.equal(cmd('startHaul'),'');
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
