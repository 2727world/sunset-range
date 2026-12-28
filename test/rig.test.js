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

test('packed arms meet all moving grips, the fork clears the floor and the tipped tray clears the compost lip',async()=>{
 const T=await import('three');
 const {fixtures,standAt}=await import('../public/core/barn.js');
 const {barnAct}=await import('../public/render/barn-actions.js');
 const {cartFrame,fork}=await import('../public/render/shed.js');
 const {waterHandles}=await import('../public/render/well.js');
 const {armful}=await import('../public/render/bedding.js');
 const {ox:root,rig:parts}=await rig('rancher');
 const scene=new T.Scene();scene.add(root);
 const add=()=>{const g=new T.Group();scene.add(g);return g};
 const model={t:5.7,bar:cartFrame(scene),tool:fork(scene),pile:add(),bundle:armful(scene),barn:waterHandles(scene),scatter(){}};
 const h={root,rig:parts,update(){
  parts.Rancher.position.y=0;
  for(const id of ['ThighL','ThighR','ShinL','ShinR'])parts[id].rotation.x=0;
 }};
 const point=new T.Vector3();
 const check=(obj,read)=>{
  obj.updateWorldMatrix(true,true);
  obj.traverseVisible(o=>{
   if(!o.isMesh)return;
   const pos=o.geometry.attributes.position;
   for(let i=0;i<pos.count;i++)read(point.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld));
  });
 };
 let floor=Infinity,clearance=Infinity;
 for(const op of ['fork','bedStall','pumpWell','fillTrough','takeStraw','tipCart']){
  const p=fixtures[op]||{x:-2,z:1.4,i:0,op};
  for(const angle of p.i==null?[Math.PI]:[Math.PI,.5,1.26,-.42]){
   const pt=p.i==null?standAt(p):{x:p.x-Math.sin(angle)*1.032,z:p.z-Math.cos(angle)*1.032};
   const u={...pt,angle,speed:0,motion:true};
   for(let j=0;j<=64;j++){
    const t=j/64;
    const r={n:4,laid:0,cart:op==='tipCart'?4:0,straw:op==='bedStall'?4:0,next:op};
    model.barn.pose(op,t);
    barnAct(model,u,h,r,p,t,1/60,true,[]);
    assert(h.gripGap<.002,op+' @ '+t+' residual '+h.gripGap);
    if(op!=='bedStall'||j<16)for(const id of ['L','R'])assert(h.mitts.hands[id].visible);
    if(op==='fork'&&angle===Math.PI)check(model.tool,v=>{floor=Math.min(floor,v.y)});
    if(op==='tipCart'){
     model.bar.load.visible=false;
     check(model.bar.bin,v=>{
      if(v.y<.441&&Math.abs(v.x-p.x)<.82)clearance=Math.min(clearance,v.z-(p.z+.54));
     });
    }
   }
  }
 }
 assert(floor>.003&&floor<.05,'scoop height '+floor);
 assert(clearance>.01&&clearance<.07,'compost lip '+clearance);
});

test('embroidery follows the packed back panel and stays below the shoulder yoke',async()=>{
 const {seam}=await import('../public/render/embroidery.js');
 const {rig:{Vest}}=await rig('rancher');
 const shape=seam(Vest);
 assert.equal(seam(Vest.clone()),shape);
 const pos=shape.getAttribute('position'),uv=shape.getAttribute('uv');
 assert.ok(pos.count>100);
 let width=0,height=0;
 for(let i=0;i<pos.count;i++){
  assert.ok(pos.getZ(i)<-.078);
  if((uv.getX(i)-.5)**2+(uv.getY(i)-.5)**2>.25)continue;
  const x=pos.getX(i),y=pos.getY(i);
  assert.ok(y<.061&&y>-.164&&Math.abs(x)<.112);
  width=Math.max(Math.abs(x),width);height=Math.max(Math.abs(y+.052),height);
 }
 assert.ok(width>.081&&height>.086);
});

test('the actual soles stay planted throughout a turn and a crouch on flat ground and hillside',async()=>{
 const T=await import('three');
 const {heightAt}=await import('../public/core/range.js');
 const {plantFeet}=await import('../public/render/feet.js');
 const {ox:root,rig:parts}=await rig('rancher');
 for(let i=0;i<160;i++){
  const x=Math.cos(i*2)*13-14,z=Math.sin(i*4)*16-11;
  const slope=i%2===1,ground=slope?heightAt:()=>0;
  root.position.set(x,ground(x,z),z);root.rotation.y=i*1.93;
  const bend=.048+(i%8)*.051,flex=(i%5)*.18;
  const hip=parts.Rancher;hip.rotation.set(bend,-.19,0);hip.scale.y=.998+(.004*(i%13)/12);
  hip.position.z=-.897*Math.sin(bend);hip.position.y=.897*(1-Math.cos(bend))-.78*(1-Math.cos(flex))-.036;
  plantFeet({root,rig:parts},slope?ground:null,.126);root.updateMatrixWorld();
  for(const id of ['BootL','BootR']){
   const obj=parts[id];let min=1;
   const point=new T.Vector3();
   obj.traverse(o=>{
    if(!o.isMesh)return;
    const a=o.geometry.attributes.position;
    for(let k=0;k<a.count;k++){
     point.fromBufferAttribute(a,k).applyMatrix4(o.matrixWorld);
     min=Math.min(min,point.y-ground(point.x,point.z));
    }
   });
   assert(min>=-.001&&min<.004,id+' at '+x+','+z+' clearance '+min);
  }
 }
});
