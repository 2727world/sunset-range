import {cleanBarn} from './chores.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {action,createSave} from '../public/core/life.js';
import {readSave,validSave} from '../public/core/save.js';
import {cents,animalCost} from '../public/core/accounts.js';
import {plantOps,farmStart,nextHarvest,lanes,finished,yieldHay,bedReady} from '../public/core/farm.js';
import {newRoom,enter,advance,command,view,intent} from '../public/core/coop.js';
function apply(s,op,a={}){
 if(plantOps.has(op)){
  for(let to=0;to<6;to++)assert.equal(action(s,{op,...a,to}),'',op+JSON.stringify(a));
 }else assert.equal(action(s,{op,...a}),'',op+JSON.stringify(a));
 assert.ok(validSave(s));return s;
}
function reject(s,op,a={}){
 const before=structuredClone(s);assert.ok(action(s,{op,to:0,...a}));assert.deepEqual(s,before);
}
test('a partial swath survives overnight, a bale can only be stored once and hay replaces a purchased ration',()=>{
 let s=createSave(),c=s.herd[1];
 reject(s,'mow',{i:3,to:0});reject(s,'bale',{i:0,task:'keep'});
 for(let i=0;i<lanes;i++){
  apply(s,'mow',{i:0,to:i});
  reject(s,'mow',{i:0,to:i});
  if(i===3){
   s=readSave(JSON.stringify(s));apply(s,'sleep');apply(s,'morning');c=s.herd[1];
  }
 }
 const b=s.farm.rows[0];
 assert.equal(b.mask,finished);assert.equal(b.yield,6);
 apply(s,'bale',{i:0,task:'keep'});
 assert.equal(s.farm.hay,6);assert.equal(s.fuel,33.2);assert.equal(s.farm.rows[0].growth,0);
 reject(s,'bale',{i:0,task:'sell'});
 const basis=animalCost(c);
 s.feedStock=0;for(let i=0;i<3;i++)apply(s,'cow',{task:'offer',tag:c.id,value:'hay',i});
 assert.equal(s.farm.hay,5);assert.equal(s.feedStock,0);assert.equal(animalCost(c),basis);
 reject(s,'cow',{task:'feed',tag:c.id,value:'hay'});
});
test('weather, feed storage caps, sale and crop rotation have economic consequences',()=>{
 const s=createSave(),r=s.farm.rows;
 assert.equal(yieldHay(s,r[0]),6);assert.equal(yieldHay(s,r[1]),4);
 s.weather='rain';assert.equal(yieldHay(s,r[0]),4);
 reject(s,'waterBed',{i:3});
 for(let to=0;to<lanes;to++)apply(s,'mow',{i:0,to});
 s.farm.hay=60;reject(s,'bale',{i:0,task:'keep'});
 apply(s,'bale',{i:0,task:'sell'});assert.equal(s.today.flows.trade,2);
 const logs=[];nextHarvest(s,logs);assert.equal(r[0].growth,55);
 assert.ok(bedReady(s.farm.beds[3]));assert.ok(bedReady(s.farm.beds[1]));
 assert.ok(logs.some(msg=>msg.includes('新成熟')));
});
test('water and compost are finite, dry vegetables wait, homegrown produce is costed and reversible on the burger',()=>{
 const s=createSave(56);
 cleanBarn(s,a=>apply(s,a.op,a));reject(s,'chore',{id:'muck'});assert.equal(s.farm.compost,3);
 apply(s,'plant',{i:2,id:'lettuce'});assert.equal(s.today.flows.inventory,-1);
 apply(s,'compost',{i:2});reject(s,'compost',{i:2});assert.equal(s.farm.compost,2);
 nextHarvest(s,[]);assert(!bedReady(s.farm.beds[2]));
 apply(s,'waterBed',{i:2});reject(s,'waterBed',{i:2});assert.equal(s.waterTank,9);
 nextHarvest(s,[]);assert(bedReady(s.farm.beds[2]));
 apply(s,'pickCrop',{i:2,task:'store'});reject(s,'pickCrop',{i:2,task:'sell'});
 assert.equal(s.stock.lettuce,15);assert.equal(s.farm.produce.lettuce.reduce((a,b)=>a+b),100);
 apply(s,'practice');apply(s,'add',{id:'sesame'});
 const base=s.k.spent,box=s.farm.produce.lettuce.slice();
 apply(s,'add',{id:'lettuce'});assert.equal(cents(s.k.spent-base),box[0]/100);
 apply(s,'undo');assert.equal(s.k.spent,base);assert.deepEqual(s.farm.produce.lettuce,box);
});
test('potatoes feed the actual fryer and city sales explain their cost',()=>{
 const s=createSave();
 apply(s,'waterBed',{i:3});nextHarvest(s,[]);
 apply(s,'pickCrop',{i:3,task:'store'});assert.equal(s.stock.fries,16);
 apply(s,'pickCrop',{i:0,task:'sell'});assert.equal(s.today.tradeCost,2);assert.equal(s.today.flows.trade,4);
 apply(s,'practice');apply(s,'side',{id:'fries',cut:'classic'});
 assert.equal(s.k.spent,.38);assert.equal(s.farm.produce.fries.length,7);
});
test('independent rows can be cut concurrently but no one can double-harvest a bed',()=>{
 const m=newRoom(1);
 for(let i=0;i<2;i++)enter(m,i,'牧场主'+i);
 for(let i=0;i<2;i++)command(m,i,{op:'ready',value:true});advance(m,4);
 const a=intent(view(m,0),{op:'mow',i:0,to:0});
 const b=intent(view(m,1),{op:'mow',i:0,to:1});
 assert.equal(command(m,0,a),'');assert.equal(command(m,1,b),'');assert(command(m,1,a));
 assert.equal(m.game.fuel,33.8);
 const moves=Array.from({length:6},(_,to)=>intent(view(m,to%2),{op:'pickCrop',i:0,task:'store',to}));
 for(let i=0;i<5;i++)assert.equal(command(m,i%2,moves[i]),'');
 assert.equal(m.game.stock.tomato,8);
 const pkt=moves[5];
 assert.equal(command(m,1,pkt),'');assert(command(m,0,pkt));
 assert.equal(m.game.stock.tomato,15);
});
test('old saves gain plots exactly once and corrupt plot or crate data is rejected',()=>{
 const s=createSave();delete s.farm;
 const fresh=readSave(JSON.stringify(s));assert.deepEqual(fresh.farm,farmStart());
 const bad=fn=>{const copy=structuredClone(fresh);fn(copy.farm);assert(!validSave(copy))};
 bad(f=>f.rows[0].mask=-2);bad(f=>f.beds[0].crop='ghost');bad(f=>f.produce.fries=Array(14).fill(20));bad(f=>f.hay=63);
 apply(fresh,'pickCrop',{i:0,task:'store'});
 assert.equal(readSave(JSON.stringify(fresh)).farm.beds[0].crop,'');
});

test('six individual plants survive a reload and the last stroke debits the materials just once',()=>{
 let s=createSave();
 const seed={op:'plant',id:'lettuce',i:2};
 reject(s,'plant',{...seed,to:6});
 assert(action(s,seed));
 for(const to of [0,4,3])assert.equal(action(s,{...seed,to}),'');
 assert.equal(s.money,540);assert.equal(s.farm.beds[2].hands.mask,25);
 s=readSave(JSON.stringify(s));
 reject(s,'plant',{...seed,to:3});reject(s,'plant',{...seed,id:'tomato',to:1});
 for(const to of [2,5,1])assert.equal(action(s,{...seed,to}),'');
 assert.equal(s.money,539);assert(!s.farm.beds[2].hands);
 assert.equal(action(s,{op:'waterBed',to:2,i:2}),'');assert.equal(s.waterTank,10);
 assert.equal(action(s,{op:'resetBed',i:2}),'');assert.equal(s.waterTank,10);
 apply(s,'waterBed',{i:2});assert.equal(s.waterTank,9);
 const saved=structuredClone(s);
 saved.farm.beds[2].hands={op:'waterBed',key:'',mask:24};assert(!validSave(saved));
 const cut={op:'pickCrop',task:'store',i:0,to:0};
 assert.equal(action(s,cut),'');s.stock.tomato=34;
 reject(s,'pickCrop',{...cut,to:2});apply(s,'resetBed',{i:0});
 apply(s,'pickCrop',{task:'sell',i:0});assert.equal(s.stock.tomato,34);
});
