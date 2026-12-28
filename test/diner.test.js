import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createSave,action} from '../public/core/life.js';
import {approach,lineUp,toBooth,diningRoom} from '../public/core/diner.js';
import {swingDoor,doorContact} from '../public/core/entrance.js';
import {blocked,walkerRadius} from '../public/core/navigation.js';
import {makeHuman} from '../public/render/assets.js';
import {sitAtBooth,visitors} from '../public/render/visitors.js';

test('the route from the street through the real door, till and four booth aisles stays clear at low and high frame rates',()=>{
 for(const hz of [8,15,30,60,144])for(const slot of [-1,0,1,2,3]){
  const first=slot===-1;let angle=0,opened=0,last=false;
  for(let j=0;j<8*hz;j++){
   const t=j/hz,people=[approach(first,t),lineUp(first,t)];
   if(!first)people.push(toBooth(slot,t));
   const a=swingDoor(angle,people,1/hz);angle=a.angle;
   if(a.open&&!last)opened++;last=a.open;
   people.forEach(({x,z,sit},i)=>{
    if(!sit)assert(!blocked(x,z),JSON.stringify({hz,t,x,z}));
    assert(!doorContact(x,z,walkerRadius,angle));
    for(const b of people.slice(i+1))assert(Math.hypot(x-b.x,z-b.z)>.95);
   });
  }
  assert.equal(angle,0);assert.equal(opened,1);
 }
});
test('seated regulars, the actual customer and the next ticket are always different people, even at a sold-out shift',()=>{
 const s=createSave();action(s,{op:'open'});
 assert.deepEqual(diningRoom(s).map(h=>h.id),['sam','jo']);
 s.today.line=['sam','jo','tom','ray','ben','lyn','ida','mae','jo','sam'];
 for(const person of s.today.line){
  s.ticket={person};const order=diningRoom(s);
  assert.equal(order[0].id,person);
  assert.equal(order.length,new Set(order.map(h=>h.id)).size);
  s.review={person,accepted:true,day:1};s.ticket=null;s.today.scores.push(90);s.reviews.unshift(s.review);s.today.good++;
  assert.deepEqual(diningRoom(s),order);
  s.review=null;
 }
});
test('packed guests slide onto the upholstery with room for knees, soles, arms, mugs and the person opposite',async()=>{
 const file=await readFile(new URL('../public/models/rancher.glb',import.meta.url));
 const model=(await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')).scene;
 const scene=new T.Scene(),p=new T.Vector3();
 const old=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},createRadialGradient:()=>({addColorStop(){}})})})};
 try{
  for(let i=0;i<8;i++){
   const h=makeHuman(model,i);scene.add(h.root);
   for(const t of [4.82,5.13,6.97]){
    const v=toBooth(0,t);
    h.root.position.set(v.x,.153,v.z);h.root.rotation.y=v.yaw;
    sitAtBooth(h,v,t);
    h.root.updateMatrixWorld(true);
    let sole=99,seat=99;
    h.root.traverseVisible(o=>{
     if(!o.isMesh||o===h.shadow)return;
     const a=o.geometry.attributes.position;
     for(let j=0;j<a.count;j++){
      p.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld);
      const {x,y,z}=p;
      sole=Math.min(sole,y-.153);
      if(x> -4.566)continue;
      if(z>3.249||y<1.399&&z<2.391)assert.fail([i,o.parent.name,t,x,y,z].join(' '));
      if(z<2.878&&y>.457)seat=Math.min(seat,y-.647);
      if(y<.46)assert(z>=2.846);
      if(z>2.84&&z<3.66){
       assert(y<.855||y>.981);
       if(y>1&&y<1.14)assert(Math.hypot(x+6.124,z-2.968)>.042);
      }
     }
    });
    assert(sole>=0&&sole<.006);assert(seat>=-.0005&&seat<.004);
   }
   h.root.removeFromParent();h.dispose();
  }
  const s=createSave(),w={guests:[],clock:0,scene,assets:{rancher:model}};
  action(s,{op:'open'});visitors(w,s,.03,false);
  const first=w.guests[0];const next=w.guests[1];
  assert(first.rig.HighwayCap.visible&&next.rig.Stethoscope.visible);
  const position=first.root.position.toArray();action(s,{op:'refuse'});
  for(let j=0;j<10;j++){
   w.clock+=.05;visitors(w,s,.05,true);assert.equal(w.guests[0],first);
   assert.equal(first.cycle.pace,0);assert.deepEqual(first.root.position.toArray(),position);
  }
  action(s,{op:'next'});visitors(w,s,.03,true);
  assert.equal(w.guests[0],next);assert.equal(first.root.parent,null);
 }finally{if(old)globalThis.document=old;else delete globalThis.document}
});

test('every miniature has finite positions, sits on the shelf and clears the next case through a full turn',async()=>{
 const {miniature}=await import('../public/render/curios.js');
 const {neighborsList}=await import('../public/core/neighbors.js');
 const old=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},fillText(){}})})};
 try{
  const p=new T.Vector3();
  for(const id of neighborsList){
   const root=miniature(id);root.updateMatrixWorld(true);
   let radius=0,low=Infinity,high=-Infinity,solids=0;
   root.traverse(o=>{
    if(!o.isMesh)return;
    if(!o.material.map)solids++;
    const {position,normal}=o.geometry.attributes;
    assert(normal.array.every(Number.isFinite));
    for(let i=0;i<position.count;i++){
     p.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);
     low=Math.min(low,p.y);high=Math.max(high,p.y);radius=Math.max(radius,Math.hypot(p.x,p.z));
    }
   });
   assert(low>=-.0001&&low<.003&&high<.347&&radius<.17,id);
   assert(solids>0&&solids<=2,id);
  }
 }finally{if(old)globalThis.document=old;else delete globalThis.document}
});
