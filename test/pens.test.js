import test from 'node:test';
import assert from 'node:assert/strict';
import {penSlot,penStep,resetPen} from '../public/core/pens.js';
import {cowFits,cowsTouch,hitsCow,walkerRadius,walkStep,safePoint,restartTruck} from '../public/core/navigation.js';
import {Range} from '../public/render/world.js';
import {Vector3} from 'three';

function stock(field,n,size=1.16){
 return Array.from({length:n},(_,i)=>({
  c:{field,id:101+i,health:95,trust:25+i*4},crowded:n>8,size,home:penSlot(field,i,n>8)
 }));
}
test('new slots, adult growth, moving heads and the handler fit in either enclosure through a whole grazing cycle',()=>{
 const truck=restartTruck();
 for(const field of [0,1])for(const n of [4,8,12,16]){
  const cows=stock(field,n);
  let bodies=resetPen(cows,true);
  const area=field?-27.86:-15.85;
  let p=safePoint(area,1.14,truck,bodies);
  for(let i=0;i<421;i++){
   if(i===40||i===115){
    for(const [j,c] of cows.entries())c.size=i===115?1.16:.57+j*.03;
    bodies=resetPen(cows,false);
    p=safePoint(p.x,p.z,truck,bodies);
   }
   walkStep(p,.212*Math.cos(i*.031),.25*Math.sin(i*.044),truck,bodies);
   for(const c of cows)penStep(c,i*.079,.079,p,truck,bodies);
   if(i%10)continue;
   for(const [j,b] of bodies.entries()){
    assert(cowFits(b,truck),'pen '+field+' cow '+j+' at '+i);
    assert(!hitsCow(b,p.x,p.z,walkerRadius),'player');
    for(let k=0;k<j;k++)assert(!cowsTouch(b,bodies[k]),'cow '+j+' overlaps '+k);
   }
  }
 }
});
test('a trusting cow can walk over to sniff the player, then leave enough space to turn away',()=>{
 const [cow]=stock(0,1,.88);cow.c.trust=79;
 const bodies=resetPen([cow],true),body=cow.body;
 const p={x:body.x+3.02*body.sn,z:body.z+3.02*body.cs};
 const start={...body};
 for(let i=0;i<72;i++)penStep(cow,i/30,1/30,p,null,bodies);
 assert(Math.hypot(start.x-body.x,start.z-body.z)>.55);
 assert(!hitsCow(body,p.x,p.z,walkerRadius));
});
test('a feeding portrait never writes its position or heading to the live grazing herd',()=>{
 const cows=stock(0,8);
 const bodies=resetPen(cows,true);
 const before=structuredClone(bodies);
 const w={people:[],player:{root:{}},cows:new Map(cows.map((c,i)=>[i,c]))};
 for(const c of cows)c.ox={position:new Vector3(c.body.x,0,c.body.z)};
 for(const c of cows)Range.prototype.portrait.call(w,c,true);
 assert.deepEqual(bodies,before);
});
