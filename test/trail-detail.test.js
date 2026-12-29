import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'meshoptimizer';
import * as T from 'three';
import {registerTrailModel,trailDetail} from '../public/render/trail-detail.js';

async function actor(name){
 const bytes=await readFile(new URL('../public/models/'+name+'.glb',import.meta.url));
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const parsed=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const rig={},mesh=[];
 parsed.scene.traverse(o=>{
  if(o.isMesh){mesh.push(o);o.geometry.computeBoundingBox()}
  else if(o.name)rig[o.name]=o;
 });
 return {rig,root:parsed.scene,mesh};
}
function inspect(root){
 root.updateMatrixWorld(true);
 const box=new T.Box3();
 let tris=0,draws=0;
 root.traverseVisible(o=>{
  if(!o.isMesh)return;
  const g=o.geometry;
  if(!g.boundingBox)g.computeBoundingBox();
  box.union(g.boundingBox.clone().applyMatrix4(o.matrixWorld));
  tris+=g.index.count/3;draws++;
 });
 return {box,tris,draws};
}
test('horse, dog and rancher keep their rig, silhouette and colours while switching range meshes',async()=>{
 for(const name of ['horse','sheepdog','rancher']){
  const a=await actor(name),near=inspect(a.root);
  registerTrailModel(name,(await actor(name+'-range')).root);
  trailDetail(a,name,16,11);
  const far=inspect(a.root);
  assert(a.mesh.every(o=>!o.visible));assert(far.tris<near.tris*.41);
  assert(far.draws<near.draws*.68);
  for(const key of ['min','max'])assert(far.box[key].distanceTo(near.box[key])<.085);
  a.root.traverseVisible(o=>{if(o.isMesh)assert(o.geometry.getAttribute('color'))});
  a.root.userData.fitting=7;
  for(const m of a.mesh)m.material.color.setRGB(.1,.3,.4);
  trailDetail(a,name,10,11);
  a.root.traverseVisible(o=>{if(o.isMesh)assert(Math.abs(o.geometry.getAttribute('color').getX(0)-.1)<.001)});
  trailDetail(a,name,1,11);
  assert.equal(inspect(a.root).tris,near.tris);assert(a.mesh.every(o=>o.visible));
  console.log(name,near.draws,'→',far.draws,'draw calls',near.tris,'→',far.tris,'triangles');
 }
});
