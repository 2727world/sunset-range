import test from 'node:test';
import assert from 'node:assert/strict';
import {Group} from 'three';
import {mince,extrusion} from '../public/render/mince.js';
import {dieLayout} from '../public/render/mill.js';

test('ground beef remains inside the sloped steel bowl for every plate and regrind',()=>{
 const root=mince(null,0,.145,0,false,true),mesh=root.children.at(-1);
 const levels=new Set();
 for(let mm=3;mm<=10;mm++)for(const pass of [1,2]){
  const h=root.amount(mm,1,1.064,19,pass),g=mesh.geometry;
  assert.ok(h>0&&h<.58);
  const pos=g.attributes.position;
  levels.add(g);
  for(let i=0;i<pos.count;i++){
   const r=Math.hypot(pos.getX(i),pos.getZ(i))*root.scale.x;
   const y=root.position.y+pos.getY(i)*root.scale.y;
   const inner=y<.254?.495+(y-.13)*1.3145:.658+(y-.254)*.3636;
   assert.ok(y>=.145&&r<=inner,'protruding strand at '+mm+' mm, pass '+pass);
  }
 }
 assert.equal(levels.size,3);
 root.amount(6,0);assert.ok(!root.visible);
 root.amount(6,.125);assert.ok(root.visible);assert.equal(root.scale.x,.5);
 root.amount(6,1,1,9);const lean=mesh.material.userData.fat.value;
 root.amount(6,1,1,32);assert.ok(mesh.material.userData.fat.value>lean);
});
test('outlet tracks each aperture and wheel travel, releasing on gravity without runaway growth',()=>{
 for(const size of [4,6,8]){
  const {holes,radius}=dieLayout(size),root=new Group();
  const spin=extrusion(root,holes),skin=root.children[0],geo=skin.geometry;
  const frame=(dial,on=true,key='B-1')=>spin(dial,size,.24,on,1/60,radius,23,1,key);
  frame(0);assert.ok(!skin.visible);
  frame(.24);assert.ok(skin.visible);
  const xyz=geo.attributes.position.array,stride=xyz.length/(holes.length*2);
  for(const [i,[x,y]] of holes.entries()){
   assert.ok(Math.abs(xyz[i*stride]-x)<1e-6&&Math.abs(xyz[i*stride+1]-y)<1e-6);
   assert.equal(xyz[i*stride+2],0);
  }
  for(let n=0;n<94;n++)frame(.24);
  const idle=xyz.slice(),v=geo.attributes.position.version;
  frame(.24);assert.deepEqual(xyz,idle);assert.equal(geo.attributes.position.version,v);
  for(let n=1;n<=36;n++)frame(.24+n*.052);
  assert.ok(geo.drawRange.count===geo.index.count,'there are falling and attached fibres');
  for(let n=1;n<=90;n++)frame(2.112,false);
  assert.equal(skin.visible,false);assert.equal(skin.geometry,geo);
  assert.ok(xyz.every(Number.isFinite)&&geo.attributes.normal.array.every(Number.isFinite));
  frame(0,true,'B-2');assert.ok(!skin.visible);
  frame(.1,true,'B-2');assert.ok(skin.visible);
  frame(0,true,'B-3');assert.ok(!skin.visible);
 }
});
