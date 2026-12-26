import * as T from 'three';
import {node,mat,box,disc,rim} from './food.js';
import {canvasMap,batchStatic,tex} from './assets.js';
import {targetOf} from '../core/route.js';
import {roll} from '../core/catalog.js';
function bales(g,x,y,z,stack){
 const hay=new T.MeshStandardMaterial({color:0xffcc5b,map:tex('worn_planks'),roughness:.974,bumpMap:tex('worn_planks_n'),bumpScale:.023});
 const cord=mat(0xa87336,.789);
 for(let k=0;k<stack;k++){
   const a=node(g,x+(k%2-.5)*.74,y+.221+Math.floor(k/4)*.443,z+(Math.floor(k/2)%2-.5)*.722);
   a.rotation.y=Math.sin(k)*.04;
   box(a,0,0,0,.728,.435,.709,hay,.07);
   for(const side of [-.174,.174])box(a,side,0,0,.027,.449,.721,cord,.012);
   for(let j=0;j<27;j++){
    const v=box(a,(roll(j+74)-.5)*.61,.223,(roll(j*43)-.5)*.64,.016,.008,.123,mat(j%2?0xe1bc5a:0xc59630,.93));
    v.rotation.y=j*1.56;
   }
 }
}
export function buildHaul(scene,truck){
 const load=node(truck);bales(load,0,.871,-1.394,8);batchStatic(load,{all:true});
 const barn=node(scene);
 for(const sign of [-1,1]){
   const site=node(barn,sign===1?44:-49,0,27.77);
   const brick=new T.MeshStandardMaterial({map:tex('red_brick'),normalMap:tex('red_brick_n'),color:0xffd5a5,roughness:.87});
   box(site,0,.352,1.79,7.6,.7,4.88,brick,.02);
   const wood=new T.MeshStandardMaterial({color:0xb5713c,map:tex('oak_wood_planks')});
   for(const q of [-1,1]){
    box(site,q*3.37,2.14,.03,.22,3.86,.21,wood);
    box(site,q*3.37,2.14,3.85,.22,3.86,.21,wood);
    box(site,q*3.36,.452,-1.86,.245,.906,.244,0xcf651d,.013);
    box(site,q*3.36,.67,-1.86,.251,.136,.251,0xffe0a6);
   }
   box(site,0,4.07,1.8,8.16,.226,5.23,0x632d1d);
   box(site,0,3.39,0,5.67,1.21,.177,0x1a473a);
   const texSign=canvasMap(768,192,c=>{
     c.fillStyle='#164239';c.fillRect(0,0,768,192);c.strokeStyle='#ffe2ad';c.lineWidth=6;c.strokeRect(10,10,748,172);
     c.font='80px Bevan, serif';c.fillStyle='#ffdda5';c.textAlign='center';c.fillText('FEED & SEED',384,122,719);
   });
   const signMesh=new T.Mesh(new T.PlaneGeometry(5.578,1.21),new T.MeshStandardMaterial({map:texSign}));
   signMesh.position.set(0,3.39,-.096);signMesh.rotation.y=Math.PI;site.add(signMesh);
   for(let j=-1;j<=1;j++)bales(site,j*1.72,.718,1.2,j?12:5);
 }
 batchStatic(barn,{all:true});
 const marker=node(scene);
 const material=new T.MeshBasicMaterial({color:0xffb638,transparent:true,opacity:.92,depthWrite:false,toneMapped:false});
 rim(marker,0,.05,0,3.28,.061,material,64);
 const flag=node(marker,0,2.88,0);
 box(flag,0,.05,0,.51,.51,.51,material,.044).rotation.z=.785;
 return {update(r,t){
   load.visible=marker.visible=!!r;
   if(!r)return;
   const [x,z]=targetOf(r);
   marker.position.set(x,.052,z);
   flag.rotation.y=t*1.68;flag.position.y=2.894+Math.sin(t*3)*.114;
 }};
}
