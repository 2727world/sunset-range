import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Box3,Vector3} from 'three';
import {blocked,hitsTruck,pickup} from '../public/core/navigation.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';

const rigs={
 wildlife:'Fawn Fox Hare Drake FawnHead FawnEarL FawnKneeForeL FoxTail FoxKneeRearR HareRearL HareEarL DrakeWingL DrakeFootR DrakeHead',
 horse:'Mustang Switch Poll HoodL HoodR ListenL ListenR Crest BitL BitR LowerLip ShoulderL ShoulderR HaunchL HaunchR CarpalL CarpalR HockL HockR FrontFootL FrontFootR BackFootL BackFootR StockSaddle StirrupL StirrupR',
 sheepdog:'Collie Ruff Skull Jaw MaskL MaskR PrickL PrickR ShoulderL ShoulderR HipL HipR WristL WristR HeelL HeelR BrushTail',
 cattle:'Ox Head Neck ForeL ForeR RearL RearR EarL EarR HornL HornR Forelock Tail Udder Hump Mandible BlinkL BlinkR KneeL KneeR HockL HockR Shag',
 diner:'Kitchen RoadSign Sign Booths Counter Diner DoorL DoorR Chime CoffeeStation FrontTrim',
 ranch:'Barn Cabin Mill Rotor Troughs Hay',
 rancher:'Rancher Face Hat Cap Apron HairLong Crown SideLocks Fringe Beard Stache Frames Studs Bandana Freckles Bun BlinkL BlinkR BrowL BrowR Smile Frown ArmL ArmR ElbowL ElbowR HandL HandR ThighL ThighR ShinL ShinR BootL BootR',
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
  if(['ranch','diner','truck'].includes(asset)){
   // Audit the shipped meshes, not a second copy of the footprint table.
   // The floor, porch stairs, hanging wires and animated door leaves have
   // their own clearance tests. Coordinates are in metres after glTF decode.
   const v=new Vector3(),t=pickup(0,0,0);
   let checked=0;
   scene.traverse(o=>{
    if(!o.isMesh||o.parent.name.startsWith('Door'))return;
    const pos=o.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
     v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
     if(asset==='truck')assert(hitsTruck(t,v.x,v.z,.012));
     else{
      if(v.y<(asset==='diner'?.169:o.parent.name==='Cabin'?.384:.146)||v.y>2.204)continue;
      if(!blocked(v.x,v.z,.015))assert.fail(o.name+' outside collider '+v.toArray().join(','));
     }
     checked++;
    }
   });
   assert(checked>5000);
  }
  if(asset==='wildlife'){
   for(const id of ['Hare','Drake','Fox','Fawn']){
    const head=scene.getObjectByName(id+'Head');
    for(const mat of ['pupil','catchLight']){
     const eyes=scene.getObjectByName(id+'Head_'+mat);
     assert.equal(eyes?.parent,head,id+' '+mat);
     const box=new Box3().setFromObject(eyes,true);
     assert(box.min.x<-.03&&box.max.x>.03,'both eyes must follow the skull, including when feeding');
    }
   }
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

test('distant herd shares its growth, coat and pivots, returning the full face at close range',async()=>{
 const {detail,loadSilhouette,growth}=await import('../public/render/herd-detail.js');
 async function read(name){
  const file=await readFile(new URL('../public/models/'+name+'.glb',import.meta.url));
  return (await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')).scene;
 }
 const ox=await read('cattle'),rig={};
 ox.traverse(o=>{if(o.name&&!o.isMesh)rig[o.name]=o});
 const c={breed:'charolais',age:5,sex:'F',kg:150,fat:7},cow={animal:c,ox,rig};
 growth(cow,c);const small=ox.scale.x;
 assert(!rig.HornL.visible&&!rig.Udder.visible&&rig.Head.scale.y>1);
 c.age=9.1;c.kg=356;c.fat=12;growth(cow,c);
 assert(ox.scale.x>small&&rig.HornL.visible&&!rig.Udder.visible&&rig.Head.scale.y===1);
 c.age=14.1;growth(cow,c);assert(rig.Udder.visible);
 detail(cow,26);assert(!cow.far,'network fallback');
 loadSilhouette(await read('cattle-far'));
 function load(){
  let draws=0,tris=0;
  ox.traverseVisible(o=>{if(o.isMesh){draws++;tris+=o.geometry.index.count/3}});
  return {draws,tris};
 }
 const near=load();detail(cow,26);const far=load();
 assert(far.draws<near.draws*.53&&far.tris<near.tris*.34);
 assert(ox.getObjectByName('Ox_hide').visible&&!ox.getObjectByName('Head_nose').visible);
 assert(cow.layers.low.some(o=>o.parent===rig.Head));
 const layer=cow.layers;
 detail(cow,11*ox.scale.y);assert(cow.far);
 detail(cow,2);assert(!cow.far);assert.deepEqual(load(),near);
 detail(cow,11*ox.scale.y);assert(!cow.far);
 detail(cow,19);assert.equal(cow.layers,layer);
});

test('the nine bundled straw rolls have full local coordinates, valid strand normals and distance culling',async()=>{
 const {packedRolls}=await import('../public/render/hay.js');
 const {Group}=await import('three');
 const bin=await readFile(new URL('../public/models/ranch.glb',import.meta.url));
 const {scene}=await loader.parseAsync(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.byteLength),'');
 const field=new Group(),step=packedRolls(field,scene);
 let n=0;
 scene.getObjectByName('Hay').traverse(o=>{
  const v=o.geometry?.getAttribute('spool');if(!v)return;
  for(let i=0;i<v.count;i++){
   assert.ok(Math.abs(v.getZ(i))<=1.002&&Math.hypot(v.getX(i),v.getY(i))<1.04);
   n++;
  }
 });
 assert.ok(n>3000);
 assert.deepEqual(field.children.map(v=>v.count),[7,2]);
 const normals=field.children[0].geometry.getAttribute('normal');
 for(let i=0;i<normals.count;i++)assert.ok(Math.abs(new Vector3().fromBufferAttribute(normals,i).length()-1)<.0001);
 step({x:-14,z:-3},true);assert.deepEqual(field.children.map(x=>x.visible),[false,true]);
 step({x:2,z:7},false);assert.ok(field.children.every(v=>!v.visible));
});
