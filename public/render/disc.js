import * as T from 'three';
import {discAt} from '../core/disc.js';
import {heightAt,dist} from '../core/range.js';
import {clamp} from '../core/catalog.js';
import {node,mat,disc,rim} from './food.js';
import {blob} from './assets.js';

const pi=Math.PI;
function arcDot(scene,r){
 const root=node(scene),dot=new T.Mesh(new T.SphereGeometry(r,8,6),new T.MeshBasicMaterial({color:0xffde89,toneMapped:false}));
 root.add(dot);return root;
}
export function throwingDisc(scene){
 const root=node(scene),orange=mat(0xf1490a,.25,.04),stripe=mat(0xffedb3,.29);
 disc(root,0,0,0,.191,.022,orange,44);
 rim(root,0,-.004,0,.19,.023,orange);
 rim(root,0,.01,0,.152,.01,stripe);
 disc(root,0,.012,0,.072,.013,stripe);
 const hoop=rim(scene,0,0,0,.79,.041,new T.MeshBasicMaterial({color:0xffed8c,toneMapped:false}));
 const arc=Array.from({length:17},(_,i)=>arcDot(scene,.047+i*.002));
 const shadow=blob(scene,0,0,0,.62,.46,.44),point=new T.Vector3();
 return (p,actors,dog,seat,aim,lens)=>{
  const d=p.dog,f=d.disc,now=p.time;
  const aimHere=aim&&!lens&&!f;
  hoop.visible=!!aimHere;
  for(const [i,m] of arc.entries()){
   m.visible=!!aimHere;
   if(!m.visible)continue;
   const v=discAt(aim,(i+1)/18);m.position.set(v.x,v.y,v.z);
  }
  if(aimHere)hoop.position.set(aim.x,heightAt(aim.x,aim.z)+.14,aim.z);
  root.visible=!!(f||aimHere);shadow.visible=!!(f&&f.phase!=='return');
  if(!root.visible)return;
  const actor=actors[aimHere?seat:d.seat];
  const age=f?now-f.start:0,load=clamp(1-age/.41,0,1);
  if(load){
   const arm=actor.rig.ArmR;
   arm.rotation.z-=load*(.75+age*.3);
   arm.rotation.x-=load*(aimHere?.31:1.32);
   actor.rig.ElbowR.rotation.x-=load*(aimHere?.62:.14);
   actor.rig.Rancher.rotation.y+=load*(aimHere?.31:-.35);
  }
  if(aimHere){
   actor.rig.HandR.getWorldPosition(root.position);root.position.y-=.046;
   root.rotation.set(-.13,actor.root.rotation.y,.25);return;
  }
  const u=age/f.duration,v=discAt(f,u);
  root.position.set(v.x,v.y,v.z);
  shadow.position.set(v.x,heightAt(v.x,v.z)+.063,v.z);
  shadow.material.opacity=.41-.1*clamp(v.y-heightAt(v.x,v.z),0,2.8);
  root.rotation.set(.137*Math.sin(pi*u),age*18,.17*f.wind*Math.sin(u*pi));
  const reach=dist(d,v)<2.67;
  const flight=f.phase==='return'&&f.caught;
  const leap=flight?clamp(1-(now-f.picked)/.38,0,1):reach&&f.phase==='air'?clamp((u-.655)*5.14,0,1):0;
  dog.rig.Collie.position.y+=Math.sin(leap*pi*.59)*.51;
  dog.rig.Collie.rotation.x-=leap*.34;
  if(f.phase==='return'){
   // Hold the rim at the lower jaw, including the toss of the head.
   const lower=f.caught?0:clamp(1-(now-f.picked)*3.48,0,1);
   dog.rig.Ruff.rotation.x+=.66*lower;
   dog.rig.Jaw.rotation.x=.105;
   dog.rig.Jaw.localToWorld(point.set(0,.012,.227));
   const k=clamp((now-f.picked)*9,0,1);
   root.position.lerp(point,k);
   root.rotation.set(.14+.057*Math.sin(now*7.5),dog.root.rotation.y,.056*Math.cos(now*9));
  }else if(f.phase==='ground')root.rotation.set(0,f.angle,0);
 };
}
