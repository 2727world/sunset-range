import {test} from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {lunchOffer} from '../public/core/picnic.js';
import {grounds,trailTick} from '../public/core/pasture.js';
import {newRoom,enter,command,advance,view,intent,leave} from '../public/core/coop.js';
import {sample,applySample,event,applyEvent} from '../public/core/sync.js';
const send=(s,op,id)=>assert.equal(action(s,{op,id}),'',op);
function arrive(s){
 send(s,'turnout');assert(action(s,{op:'picnic'}));send(s,'unlatch');
 const {x,z}=grounds.shade;
 assert.equal(action(s,{op:'lead',x,z,id:'guide'}),'');
 trailTick(s,25);send(s,'picnic');assert(validSave(s));
}
test('the lunchbox consumes actual garden stock at harvest cost exactly once, even if eaten at home',()=>{
 const s=createSave(),cash=s.money;s.hunger=10;s.fatigue=70;
 s.farm.produce.tomato.push(0,3);s.farm.produce.lettuce.push(38);
 const deal=lunchOffer(s,'garden');
 assert.equal(deal.cost,1.88);assert.equal(deal.boost,17);
 s.stock.whole=0;
 assert(action(s,{op:'packLunch',id:'garden'}));assert.equal(s.stock.tomato,8);
 s.stock.whole=8;send(s,'packLunch','garden');
 assert.equal(s.money,cash);assert.equal(s.today.items,1.88);
 assert.deepEqual(s.farm.produce.tomato,[3]);assert.equal(s.stock.whole,7);
 assert(action(s,{op:'packLunch',id:'ranch'}));send(s,'unpack');
 assert(s.hunger>52&&s.fatigue<55);
 assert(action(s,{op:'unpack'}));assert(validSave(s));
});
test('tea costs nothing, sitting requires the ridge, and stopping a sip or bite preserves the contents across saves',()=>{
 let s=createSave();s.hunger=5;s.fatigue=65;
 send(s,'packLunch','ranch');arrive(s);
 assert(action(s,{op:'lead',x:1,z:1}));assert(action(s,{op:'saddle'}));
 send(s,'enjoy','sip');const fatigue=s.fatigue;trailTick(s,1);send(s,'picnic');
 assert(!s.today.tea);assert.equal(s.fatigue,fatigue);
 send(s,'picnic');send(s,'enjoy','sip');trailTick(s,4);
 assert.equal(s.fatigue,fatigue-18);assert(s.today.tea);
 send(s,'enjoy','sip');trailTick(s,5);assert.equal(s.fatigue,fatigue-18);
 send(s,'enjoy','bite');trailTick(s,2);
 s=readSave(JSON.stringify(s));assert(!s.today.lunch.eaten);
 trailTick(s,3);assert(s.today.lunch.eaten);assert(s.hunger>70);
 assert(action(s,{op:'enjoy',id:'bite'}));assert(validSave(s));
 for(const patch of [{since:-1},{kind:'sip'},{kind:'bite',at:s.outing.time},{kind:'bad',at:0}]){
  const copy=structuredClone(s);Object.assign(copy.outing.riders[0].picnic,patch);
  assert(!validSave(copy));
 }
 send(s,'picnic');send(s,'abandonTrail');send(s,'sleep');
 assert(!s.today.tea&&!s.today.lunch);assert(validSave(s));
});
test('four players can picnic together, interrupt a meal by leaving and share one reliable food reward',()=>{
 const m=newRoom(910);
 const request=(i,op,args)=>intent(view(m,i),{op,...args});
 const run=(i,op,args)=>assert.equal(command(m,i,request(i,op,args)),'',op);
 for(let i=0;i<4;i++)enter(m,i,'客人'+i);
 for(let i=0;i<4;i++)run(i,'ready',{value:true});
 advance(m,3);const s=m.game;
 const old=request(2,'packLunch',{id:'garden'});
 run(0,'packLunch',{id:'ranch'});assert(command(m,2,old));assert.equal(s.stock.egg,7);
 run(0,'turnout');run(1,'unlatch');
 for(let i=0;i<4;i++)run(i,'lead',{id:'guide',x:-22.8+i*2.23,z:-23});
 advance(m,25);
 for(let i=0;i<4;i++)run(i,'picnic');
 run(3,'enjoy',{id:'bite'});
 assert(command(m,0,request(0,'enjoy',{id:'bite'})));
 leave(m,3);run(2,'enjoy',{id:'bite'});
 run(0,'enjoy',{id:'sip'});run(1,'enjoy',{id:'sip'});
 const json=v=>JSON.parse(JSON.stringify(v));
 let remote=json(view(m,1));
 advance(m,1.1);remote=applySample(remote,json(sample(m)));assert(remote);
 advance(m,3);remote=applyEvent(remote,json(event(m,1,remote.revision)));
 assert(remote.game.today.tea);assert(!remote.game.today.lunch.eaten);
 advance(m,.7);remote=applyEvent(remote,json(event(m,1,remote.revision)));
 assert(remote.game.today.lunch.eaten);
 assert.deepEqual(remote.game,json(m.game));
});
