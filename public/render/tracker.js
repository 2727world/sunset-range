import * as T from 'three';
import {blob,makeCow,batchStatic} from './assets.js';
import {coat} from './care.js';
import {detail} from './herd-detail.js';
import {node,oval,cable,rim,mat} from './food.js';
import {lostNotice} from '../core/stray.js';
import {dist,heightAt} from '../core/range.js';
import {roll,clamp} from '../core/catalog.js';

function hayBag(){
 const root=node(),burlap=mat(0x6b5d36,.93),twine=mat(0x365a49,.9);
 blob(root,0,.04,0,3.3,2.46,.83);
 oval(root,0,.101,0,1.38,.128,.93,burlap);
 const hay=node(root),straw=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),435);
 const m=new T.Object3D();
 hay.add(straw);
 for(let j=0;j<435;j++){
  const a=roll(68*j)*6.283,r=Math.sqrt(roll(63*j+1));
  const y=.36*(1.-r*r)+.14*roll(17*j);
  m.position.set(r*1.16*Math.cos(a),y+.09,r*.709*Math.sin(a));m.rotation.set(j%8,.37*j,j*.025);
  m.scale.set(.51,.029,.053);m.updateMatrix();straw.setMatrixAt(j,m.matrix);
  straw.setColorAt(j,new T.Color().setHSL(.109+.041*roll(j*21),.71,.34+.33*roll(j*43)));
 }
 for(let d=0;d<2;d++)for(let j=-5;j<=5;j++){
  const r=j*.154,h=Math.sqrt(1-r*r),points=[];
  for(let k=0;k<=8;k++){
   const u=(k-4)*h/4;
   points.push([(d?r:u)*1.27,.166+.41*(1.-r*r-u*u),(d?u:r)*.816]);
  }
  cable(hay,points,.013,twine,10,5);
 }
 batchStatic(hay,{all:true});return {root,hay};
}
function track(){
 const root=node();
 blob(root,0,.024,0,1.56,2.87,.78);
 for(let j=0;j<5;j++){
  const sign=j%2?1:-1;
  for(const d of [-1,1]){
   const half=oval(root,sign*.126+d*.056,.032,(j-2)*.38,.053,.024,.129,0x6c4621,8);
   half.rotation.y=-d*.14;
  }
 }
 batchStatic(root,{all:true});
 const ring=rim(root,0,.094,0,.674,.021,new T.MeshBasicMaterial({color:0xffcb69,toneMapped:false}),22);
 return {root,ring};
}
export function tracking(stage,U,contour){
 const objects={},signs=[],nets=[];
 U.nSign={value:0};U.signAt={value:Array.from({length:11},()=>new T.Vector3())};
 function guest(s,p,key,pose,dt,snap){
  const v=p.seek[key],little=key==='calf',note=lostNotice(s);
  let model=objects[key];
  if(model&&model.animal.breed!==note.breed){model.dispose();model.ox.removeFromParent();model=null}
  if(!model){
   const c={id:little?721:713,breed:note.breed,age:little?3:42,sex:'F',kg:little?119:534,fat:little?9:18,clean:89};
   model=objects[key]=makeCow(stage.assets.cattle,c);
   coat(model);stage.scene.add(model.ox);model.t=0;snap=true;
  }
  const cow=model.ox;
  if(snap||!cow.visible||dist(cow.position,v)>5){
   cow.position.set(v.x,0,v.z);cow.rotation.y=v.angle;
  }
  cow.visible=true;pose(cow,v);
  model.t+=dt*(v.speed>.15?Math.max(1,v.speed*(little?.941:.53)):1);
  const q=p.seek,wary=q.mode==='calm',together=q.mode==='home',speed=Math.min(1.58,v.speed*.62);
  model.update(model.t,speed,false,true);
  const {Head,Neck,EarL,EarR,Mandible}=model.rig;
  const answer=little&&q.heard?clamp(1.-(p.time-q.last)*.85):0;
  const moo=Math.max(answer,together?Math.max(0,1.-(p.time-q.at)*.51):0);
  Head.rotation.x=.074+.059*Math.sin(model.t*1.57)-(wary?.11:0)-.19*moo;
  Head.rotation.y=.17*Math.sin(model.t*(wary?2.56:1.65))+.07*Math.sin(model.t*1.55);
  Head.rotation.z=.14*answer;
  Neck.rotation.x=Head.rotation.x*.81;
  EarL.rotation.z+=.59*moo;EarR.rotation.z-=.59*moo;
  Mandible.rotation.x+=moo*.216;
  detail(model,stage.camera.position.distanceTo(cow.position));
 }
 return (s,dt,pose,t,reset)=>{
  const p=s.outing,q=p.seek;U.nSign.value=0;
  for(const [i,rider] of p.riders.entries()){
   const v=rider?.hay;
   if(!v){if(nets[i])nets[i].root.visible=false;continue}
   if(!nets[i]){nets[i]=hayBag();stage.scene.add(nets[i].root)}
   const {root,hay}=nets[i];
   root.visible=true;root.position.set(v.x,heightAt(v.x,v.z),v.z);
   contour(root,v.x,v.z,0);
   const group=p.herd.filter(h=>h.leader===i);
   hay.scale.y=.18+.82*group.filter(h=>!h.ate).length/Math.max(1,group.length);
   U.signAt.value[U.nSign.value++].set(v.x,v.z,1.54);
  }
  if(!q){
   for(const m of Object.values(objects))m.ox.visible=false;
   for(const m of signs)m.root.visible=false;
   return;
  }
  guest(s,p,'dam',pose,dt,reset);guest(s,p,'calf',pose,dt,reset);
  for(let j=0;j<7;j++){
   if(!signs[j]){signs[j]=track();stage.scene.add(signs[j].root)}
   const {root,ring}=signs[j],v=q.trail[j],next=q.trail[j+1];
   root.visible=q.mode==='trail'&&j<=q.step;
   if(!root.visible)continue;
   root.position.set(v.x,heightAt(v.x,v.z)+.037,v.z);
   root.rotation.y=Math.atan2(next.x-v.x,next.z-v.z);
   contour(root,v.x,v.z,root.rotation.y);
   ring.visible=j===Math.max(0,q.step-1);
   ring.scale.setScalar(1.03+.13*Math.sin(t*5.3));
   U.signAt.value[U.nSign.value++].set(v.x,v.z,1.17);
  }
  if(q.mode==='trail'&&p.dog.speed>.7){
   stage.dog.rig.Ruff.rotation.x+=.49+.14*Math.sin(t*9.);
   stage.dog.rig.Skull.rotation.y=.36*Math.sin(t*5.4);
  }
 };
}
