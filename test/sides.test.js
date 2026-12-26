import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSave,action,tick} from '../public/core/life.js';
import {cupLevel,sideTaste,sideRequests,sideText} from '../public/core/sides.js';
import {readSave,validSave} from '../public/core/save.js';

function open(){
 const s=createSave();assert.equal(action(s,{op:'open'}),'');
 const act=(op,a={})=>assert.equal(action(s,{op,...a}),'',op);
 return {s,k:s.k,act,wait:dt=>tick(s,dt)};
}
test('manual fryer loads once, loses heat, browns, drains, re-fries, seasons and serves',()=>{
 const {s,k,act,wait}=open();
 act('side',{id:'fries',cut:'classic'});wait(9);
 assert.equal(k.fryer.crust,0);assert.equal(s.stock.fries,7);assert(action(s,{op:'takeSide'}));
 const oil=k.oil.temp;act('lower');assert(k.oil.temp<oil);wait(6);
 assert(action(s,{op:'sprinkle'}));act('shake');assert(k.fryer.even<.1);wait(4);
 act('raise');const {crust,oil:grease}=k.fryer;
 wait(1.7);assert.equal(k.fryer.crust,crust);assert(k.fryer.oil<grease*.22);
 act('lower');wait(3);act('raise');act('shake');act('sprinkle');assert(action(s,{op:'lower'}));
 act('takeSide');assert.equal(s.stock.fries,7);
 const fries=k.sides[0],want={cut:'classic',salt:1,crisp:false};
 assert(fries.crust>crust);assert.equal(fries.turns,2);
 assert.equal(sideTaste(fries,want,k.time).penalty,0);
 assert(sideTaste(fries,{...want,salt:0,cut:'wedge'},k.time+80).penalty>8);
 assert(validSave(s));assert(action(s,{op:'takeSide'}));
});
test('different cuts, oil temperature, excess time and clumping matter',()=>{
 const fry=(cut,value,n)=>{
  const {k,act,wait}=open();act('oil',{value});wait(10);
  act('side',{id:'fries',cut});act('lower');wait(n);act('raise');return k.fryer;
 };
 assert(fry('thin',180,10).crust>fry('wedge',180,10).crust);
 assert(fry('classic',155,12).crust<fry('classic',195,12).crust);
 assert(sideTaste(fry('wedge',155,3),null,0).penalty>=8);
 assert(sideTaste(fry('thin',195,24),null,0).penalty>=11);
});
test('two independent machines, changing foam, topping up, automatic shutoff and spilled drink',()=>{
 const {act,wait,s,k}=open();act('side',{id:'rings'});act('lower');
 act('side',{id:'cola',size:'large'});act('ice',{value:2});
 assert(!k.sides.length&&action(s,{op:'cap'}));act('pour',{value:true});wait(3.35);
 assert(action(s,{op:'ice',value:0}));assert(action(s,{op:'cap'}));
 const c=k.cup,amount=c.liquid;act('pour',{value:false});const foam=c.foam;
 wait(1.4);assert.equal(c.liquid,amount);assert(c.foam<foam*.3);
 act('pour',{value:true});wait(.28);act('pour',{value:false});wait(.32);act('cap');
 assert(k.fryer.seconds>5&&cupLevel(c)>.85&&cupLevel(c)<1);assert.equal(s.stock.cola,7);
 assert.equal(sideTaste(k.sides[0],{size:'large',ice:2},k.time).penalty,0);
 act('side',{id:'orange'});act('pour',{value:true});wait(40);
 assert(!k.cup.running&&k.cup.spill>.3&&cupLevel(k.cup)<=1.001);act('cap');
 assert(sideTaste(k.sides[1],{size:'regular',ice:1},k.time).penalty>=10);
 assert(validSave(s));
});
test('the old pantry, mid-fry saves and interrupted taps resume without producing free sides',()=>{
 const {s,k,act,wait}=open();
 delete s.stock.orange;delete s.stock.tea;delete k.oil;
 k.fryer={type:'fries',seconds:10,crust:.58};
 const a=readSave(JSON.stringify(s));
 assert.equal(a.stock.orange,6);assert.equal(a.k.fryer.crust,.58);assert(a.k.fryer.down);
 act('side',{id:'cola'});act('pour',{value:true});wait(.5);
 const b=readSave(JSON.stringify(s));assert(!b.k.cup.running);assert.equal(b.k.cup.liquid,k.cup.liquid);
 b.k.cup.liquid=7;assert(!validSave(b));
 const t={extras:sideRequests(['cola','fries'],3,true)};
 assert.match(sideText(t,'cola'),/中杯 · 正常冰/);assert.match(sideText(t,'fries'),/直切 · 薄盐/);
});

test('empty cup slides between taps with one reservation, and a soft pour makes less foam',()=>{
 const {s,k,act,wait}=open();
 act('side',{id:'cola'});act('ice',{value:3});
 const serial=k.cup.serial,spent=k.spent;
 for(const id of ['orange','lemon','tea','cola','lemon'])act('slideCup',{id,serial});
 assert.equal(k.cup.ice,3);assert.equal(k.cup.serial,serial);
 assert.equal(k.spent,spent);assert.equal(s.stock.lemon,7);assert.equal(s.stock.cola,8);
 s.stock.tea=0;assert(action(s,{op:'slideCup',id:'tea'}));
 assert.equal(s.stock.lemon,7);assert.equal(k.cup.type,'lemon');
 const start=structuredClone(s);
 act('pour',{value:true,light:true,serial});wait(1.2);
 assert.equal(action(start,{op:'pour',value:true,serial}),'');tick(start,1.2);
 assert(k.cup.liquid<start.k.cup.liquid*.34);assert(k.cup.foam<start.k.cup.foam*.22);
 act('pour',{value:false});assert(action(s,{op:'slideCup',id:'orange',serial}));
 act('pour',{value:true});wait(1.84);act('pour',{value:false});act('cap');
 act('side',{id:'orange'});assert(action(s,{op:'binCup',serial}));
 assert(k.cup);assert.equal(k.sides[0].type,'lemon');assert(validSave(s));
});
test('a stale removal confirmation never discards the next portion',()=>{
 const {s,k,act}=open();
 act('side',{id:'salad'});act('side',{id:'salad'});
 const request={i:0,serial:k.sides[0].serial};act('removeSide',request);
 assert(action(s,{op:'removeSide',...request}));assert.equal(k.sides.length,1);
 act('side',{id:'fries'});const serial=k.fryer.serial;
 act('binSide',{serial});act('side',{id:'corn'});
 assert(action(s,{op:'binSide',serial}));assert.equal(k.fryer.type,'corn');
});
