import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action} from '../public/core/life.js';
import {herdReport,grounds,trailTick} from '../public/core/pasture.js';
import {trailClick} from '../public/ui/pasture.js';

test('the gate and a selected pasture work before the first WebGL frame',()=>{
 const game=createSave(417),sent=[];
 const app={game,scene:'pasture',stage:{},resetKeys(){},toast(){},do(a){sent.push(a);return action(game,a)}};
 assert.equal(action(game,{op:'turnout'}),'');
 assert.equal(trailClick(app,'unlatch'),'');
 assert.equal(trailClick(app,'way','east'),'');
 trailClick(app,'trailView');
 assert.equal(sent[1].x,grounds.east.x);
 assert.equal(sent[1].z,grounds.east.z);
 assert.equal(app.stage.meadow,undefined);
 trailTick(game,31);
 assert.equal(herdReport(game).fresh,4);
 trailClick(app,'greet');
 assert(game.outing.riders[0].hello);
 trailClick(app,'greet');
 app.stage.meadow={pan:.8,tilt:.4};
 assert.equal(trailClick(app,'way','spring'),'');
 assert.deepEqual(app.stage.meadow,{pan:0,tilt:0});
});
