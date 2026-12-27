import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const rigs={
 cattle:'Ox Head Neck ForeL ForeR RearL RearR EarL EarR HornL HornR Forelock Tail Udder Hump Mandible BlinkL BlinkR KneeL KneeR HockL HockR Shag',
 diner:'Kitchen RoadSign Sign Booths Counter Diner DoorL DoorR Chime CoffeeStation FrontTrim',
 ranch:'Barn Cabin Mill Rotor Troughs Hay',
 rancher:'Rancher Face Hat Cap Apron HairLong Crown SideLocks Fringe Beard Stache Frames Studs Bandana Freckles Bun BlinkL BlinkR BrowL BrowR Smile Frown ArmL ArmR ElbowL ElbowR HandL HandR ThighL ThighR ShinL ShinR',
 truck:'Truck WheelFL WheelFR WheelBL WheelBR'
};
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
for(const [asset,names] of Object.entries(rigs)){
 test('packed '+asset+' decodes with live pivots and finite geometry',async()=>{
  const data=await readFile(new URL('../public/models/'+asset+'.glb',import.meta.url));
  const {scene,parser}=await loader.parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  assert.ok(parser.json.extensionsRequired.includes('EXT_meshopt_compression'));
  scene.updateMatrixWorld(true);
  for(const key of names.split(' ')){
   const part=scene.getObjectByName(key);
   assert.ok(part&&!part.isMesh&&part.children.length,'missing pivot '+key);
   const box=new Box3().setFromObject(part,true);
   assert(!box.isEmpty()&&[...box.min,...box.max].every(Number.isFinite),key);
  }
  if(asset==='rancher'){
   const face=scene.getObjectByName('Face');
   const skin=face.getObjectByName('Face_skin');
   assert.ok(skin.geometry.getAttribute('color'),'retain cheek/eye contour shading');
   for(const k of ['Smile','Frown','BrowL','BrowR','BlinkL','BlinkR','Frames','Hat','Cap']){
    assert.equal(scene.getObjectByName(k).parent,face,k+' follows the head');
   }
   const size=new Box3().setFromObject(scene,true);
   assert.ok(size.min.y>-.04&&size.min.y<.05&&size.max.y>1.8&&size.max.y<2);
   for(const side of ['L','R']){
    const hand=scene.getObjectByName('Hand'+side);
    assert.equal(hand.parent.name,'Elbow'+side);
    assert.equal(hand.parent.parent.name,'Arm'+side);
   }
  }
  if(asset==='cattle'){
   const head=scene.getObjectByName('Head');
   for(const side of ['L','R']){
    const horn=head.getObjectByName('Horn'+side);
    assert.deepEqual(horn.children.map(m=>m.material.name),['horn']);
   }
   for(const part of ['eye','pupil','milk']){
    const mesh=head.getObjectByName('Head_'+part);
    assert.equal(mesh.parent.name,'Head');
    const box=new Box3().setFromObject(mesh,true);
    assert(box.min.x<-.17&&box.max.x>.17&&box.min.z>.27,'both sides of '+part+' must remain visible on polled cattle');
   }
   assert.equal(scene.getObjectByName('Ox_hide').parent.name,'Ox');
  }
 });
}

test('both expanded pens have sixteen distinct unobstructed positions',async()=>{
 const {grazingSpot,blocked}=await import('../public/render/world.js');
 for(const field of [0,1]){
  const spots=[];
  for(let j=0;j<16;j++){
   const [x,z]=grazingSpot(field,j,true);
   assert(!blocked(x,z,.68),'blocked position '+[field,j,x,z]);
   assert(spots.every(([u,v])=>Math.hypot(x-u,z-v)>1.7));
   spots.push([x,z]);
  }
 }
});
