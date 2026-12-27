import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture} from './recipe.js';
import {operate,judge,cheeseStatus,houseOrder} from '../public/core/kitchen.js';
import {heatStep,turn} from '../public/core/fire.js';
import {burgerMeat} from '../public/render/food.js';
import {Group} from 'three';

const setup=(qty=1)=>{
 const s=fixture(),k=s.k;
 const t=s.ticket={...s.ticket,style:'house',cheese:'american',patties:qty,veg:['pickle'],sauces:['mustard'],sides:[]};
 const action=(op,i=0,id)=>assert.equal(operate(s,{op,i,id,style:t.style,lot:t.lot}),'',op);
 action('add',0,t.bun);action('drop');
 if(qty>1)action('drop',1);
 return {s,k,t,action};
};
test('early cheese persists through repeated turns, pan transfer, plating, undo and service',()=>{
 const {s,k,t,action:a}=setup(),before=s.stock.american;
 a('season',0,t.cheese);
 heatStep(k,9);
 const p=k.pans[0],progress=p.melt;assert(progress>0);
 assert.deepEqual(cheeseStatus(k,t.cheese),{plated:0,pans:1});
 a('flip');assert.equal(p.melt,progress);assert.equal(p.cheese,t.cheese);
 assert.equal(operate(s,{op:'transfer',i:0,to:1}),'');heatStep(k,9);a('flip',1);assert(p.melt>=progress);
 a('lift',1);assert.deepEqual(cheeseStatus(k,t.cheese),{plated:1,pans:0});
 a('undo');assert.equal(k.pans[1].cheese,t.cheese);
 assert(operate(s,{op:'season',id:t.cheese,i:1}));
 a('lift',1);a('add',0,'pickle');a('add',0,'mustard');a('close');
 assert.equal(houseOrder(k).cheese,t.cheese);
 const r=judge(s);
 assert(r.accepted);assert(!r.notes.some(n=>/芝士/.test(n)),JSON.stringify(r));
 assert.equal(s.stock.american,before-1);assert.equal(p.melt,1);
});
test('orders count plated slices only, including a mixed hot and cold double',()=>{
 const {s,k,t,action:a}=setup(2);
 a('season',1,t.cheese);heatStep(k,9);a('flip');a('flip',1);heatStep(k,9);
 a('lift');a('close');
 assert.deepEqual(cheeseStatus(k,t.cheese),{plated:0,pans:1});
 assert.match(judge(s).notes.join(),/少了.*美式芝士 × 2/);
 a('undo');a('add',0,t.cheese);a('lift',1);
 const layer=k.stack.find(x=>x.type===t.cheese);
 heatStep(k,1.7);assert(layer.melt>0);
 a('close');assert.deepEqual(cheeseStatus(k,t.cheese),{plated:2,pans:0});
 assert(!judge(s).notes.some(n=>/芝士/.test(n)));
});
test('covered heat accelerates melt, cold rest never reverses it',()=>{
 const {k,action:a}=setup();a('season',0,'swiss');
 const k2=structuredClone(k);a('lid');
 heatStep(k,.9);heatStep(k2,.9);assert(k.pans[0].melt>k2.pans[0].melt);
 const value=k.pans[0].melt;
 a('lift');heatStep(k,70);assert(k.stack[1].melt>=value);
});
test('rendered cheese is continuous through a flip and has a matching half in cutaway',()=>{
 const {k,action:a}=setup();a('season',0,'american');const p=k.pans[0];
 const group=new Group(),model=burgerMeat(group,p.serial);
 model.update(p);
 const cheese=group.getObjectByName('Cheese_american');assert(cheese);
 assert.equal(cheese.morphTargetInfluences[1],0);
 turn(p);p.melt=.75;model.update(p,.5);
 assert.equal(group.getObjectByName('Cheese_american'),cheese);
 assert(cheese.parent.visible&&cheese.parent.position.y>model.spin.position.y+model.spin.scale.x);
 assert(cheese.morphTargetInfluences[1]>.25);model.free();
 for(const face of [0,1]){
  const half=burgerMeat(group,p.serial,true);half.update({...p,face});
  const geo=group.getObjectByName('Cheese_american').geometry;
  for(const p of [geo.attributes.position,...geo.morphAttributes.position]){
   for(let i=0;i<p.count;i++)assert((face?1:-1)*p.getZ(i)>=0);
  }
  half.free();
 }
});

test('the kitchen close-up follows the patty through plating and undo, but respects new manual views',async()=>{
 const {followPatty}=await import('../public/ui/counter.js');
 const {k,action:a}=setup(),u={i:0,inspect:0};
 a('season',0,'american');followPatty(k,u);
 a('lift');followPatty(k,u);assert.equal(u.inspect,4);
 a('undo');followPatty(k,u);assert.equal(u.inspect,0);
 assert.equal(operate({k},{op:'transfer',i:0,to:2}),'');followPatty(k,u);assert.equal(u.inspect,2);
 u.inspect=-1;followPatty(k,u);a('lift',2);followPatty(k,u);
 assert.equal(u.inspect,-1);assert.equal(k.stack.at(-1).cheese,'american');
});
