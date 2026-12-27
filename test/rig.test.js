import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {growth,loadSilhouette,detail} from '../public/render/herd-detail.js';
import {coat} from '../public/render/care.js';

async function rig(name){
 const file=await readFile(new URL('../public/models/'+name+'.glb',import.meta.url));
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const {scene}=await loader.parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
 const parts={};
 scene.traverse(o=>{if(!o.isMesh&&o.name)parts[o.name]=o});
 return {ox:scene,rig:parts};
}

test('packed cattle keep brushing masks and growth across both viewing distances',async()=>{
 const [cow,far]=await Promise.all([rig('cattle'),rig('cattle-far')]);
 const animal=cow.animal={age:19,kg:537,fat:23,sex:'F',id:135,breed:'highland'};
 growth(cow,animal);coat(cow);loadSilhouette(far.ox);
 assert.equal(cow.rig.HornL.visible,true);assert.equal(cow.rig.Udder.visible,true);
 const hide=cow.rig.Ox.getObjectByName('Ox_hide');
 assert.ok(hide&&cow.rig.Mantle.children.length);
 cow.coatU.cleaned.value.set(.41,.06,.23);
 detail(cow,32);assert.equal(cow.far,true);
 assert.ok(hide.visible);
 assert.ok(cow.layers.low.length>0);
 for(const obj of cow.layers.low)assert.ok(obj.visible&&obj.parent);
 detail(cow,1.3);assert.equal(cow.far,false);
 assert.ok(cow.rig.Mantle.children.every(m=>m.visible));
 assert.equal(cow.coatU.cleaned.value.x,.41);
 const adultScale=cow.ox.scale.y;
 growth(cow,{...animal,kg:130,age:3});
 assert.ok(cow.ox.scale.y<adultScale);
 assert.equal(cow.rig.HornL.visible,false);assert.equal(cow.rig.Udder.visible,false);
 cow.disposeHide();
});

test('the packed rancher keeps separate layers for work clothes and guest reactions',async()=>{
 const {rig:parts}=await rig('rancher');
 for(const name of ['Vest','FieldKit','Apron','BreastPockets','ShopPatch','Rangefinder']){
  assert.equal(parts[name].parent,parts.Rancher,name);
 }
 for(const name of ['BlinkL','BlinkR','BrowL','BrowR','GazeL','GazeR','Hat'])assert.equal(parts[name].parent,parts.Face,name);
 assert.equal(parts.Plume.parent,parts.Hat);
 assert.equal(parts.Garage.parent,parts.ShopPatch);
 assert.equal(parts.Clinic.parent,parts.ShopPatch);
});

test('the 3 to 10 mm grinder dies fit the retaining ring without intersecting the axle or each other',async()=>{
 const {dieLayout}=await import('../public/render/mill.js');
 let prev=Infinity;
 for(let size=3;size<=10;size++){
  const {holes,radius}=dieLayout(size);
  assert(holes.length<=prev);prev=holes.length;
  const edge=radius*1.076;
  for(let i=0;i<holes.length;i++){
   const [x,y]=holes[i];const r=Math.hypot(x,y);
   assert(r+edge<.342&&r-edge>.047);
   for(const [a,b] of holes.slice(0,i))assert(Math.hypot(a-x,b-y)>2*edge);
  }
 }
});
