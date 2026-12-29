import * as T from 'three';
import {makeCow,makeHuman,batchStatic} from './assets.js';
import {node,disc,box,rim} from './food.js';
import {carpentry} from './carpentry.js';
import {roadZ,roadY} from '../core/highway.js';
import {cattleGrid,crossingSeconds,openCrossing,gridGap} from '../core/crossing.js';
import {clamp} from '../core/catalog.js';
import {coat} from './care.js';

const pi=Math.PI,wood=0x71492e,warm=0xeca33d;
export function stockGate(parent,east){
 const x=cattleGrid(east),z=roadZ(x);
 const g=node(parent,x,roadY(x),z),b=carpentry(g);
 g.rotation.y=east?0:pi;
 for(const side of [-1,1]){
  for(const k of [-1,1]){
   const u=k*5.94;
   for(let j=0;j<=4;j++)b.post(u,1,side*(9.432+j*2.675),.27,2.013,.27,wood);
   for(const y of [.36,1.011,1.76])b.block(u,y,side*14.775,.121,.186,10.941,wood);
   b.post(u,2.013,side*9.432,.284,.145,.284,0xe6c18c);
   b.block(u,.042,side*3.637,.213,.036,7.076,0xeec17e);
  }
  // Stencilled double yield line stays behind the nearest animal.
  for(let j=0;j<4;j++)b.block(-7.169,.041,side*(.93+j*1.871),.36,.031,1.364,0xffedc2);
  b.post(-7.156,1.746,side*10.113,.143,3.678,.143,0x797068);
  b.block(-7.154,2.86,side*10.111,.083,1.618,2.381,0x704931);
  b.lettering(-7.21,3.221,side*10.09,2.35,.71,'CATTLE',warm,'#39271e',-pi/2);
  b.lettering(-7.21,2.488,side*10.09,2.35,.71,'XING',warm,'#39271e',-pi/2);
 }
 return b.finish();
}
function lamp(g,k){
 g.name='signal';
 disc(g,0,0,0,.251,.451,0x2d3336,16).rotation.z=pi/2;
 const face=disc(g,-.237,0,0,.206,.045,0xff9429,16);
 face.rotation.z=pi/2;
 face.material=new T.MeshBasicMaterial({color:0xf8a023,toneMapped:false});
 rim(g,-.272,0,0,.21,.028,0x202423,16).rotation.z=pi/2;
 return t=>face.material.color.setHex(Math.sin(t*9+k*pi)>0?0xffdf48:0x7b3019);
}

const file=[[-1.54,0],[1.534,.517],[-1.41,3.711],[1.51,4.26]];
export function traffic(scene,assets){
 const root=node(scene);root.visible=false;
 const stock=[],lights=[];
 let guide,wand;
 function make(){
  for(const [j,breed] of ['hereford','angus','charolais','simmental'].entries()){
   const animal={id:604+j,age:j<2?29:5,sex:'F',kg:[504,538,211,203][j],breed,fat:18,clean:87};
   const c=makeCow(assets.cattle,animal);
   coat(c);stock.push(c);root.add(c.ox);
  }
  guide=makeHuman(assets.rancher,0);
  root.add(guide.root);
  guide.root.position.set(-4.32,.006,8.556);guide.root.rotation.y=-pi*.72;
  wand=node(guide.rig.HandR);
  disc(wand,0,-.204,0,.041,.674,0x623620,9);
  disc(wand,0,-.557,0,.26,.072,0xe5d2ac,8).rotation.x=pi*.5;
  for(const k of [-1,1]){
   disc(wand,0,-.557,k*.038,.223,.018,0xae2d20,8).rotation.x=pi*.5;
   box(wand,0,-.557,k*.046,.28,.073,.016,0xf9eaca);
  }
  batchStatic(wand,{all:true});
  for(let i=0;i<2;i++)lights.push(lamp(node(root,-7.173,3.896,(i*2-1)*10.101),i));
 }
 return function update(r,t){
  const e=r?.cross;
  const active=e&&e.at!==crossingSeconds;
  const near=e&&Math.abs(gridGap(r))<85;
  if(!near){root.visible=false;return}
  if(!guide)make();
  const x=cattleGrid(r.east),side=e.wave===1?-1:1;
  root.visible=true;
  root.position.set(x,roadY(x)+.024,roadZ(x));root.rotation.y=r.east?0:pi;
  const crossing=openCrossing(r);
  for(let j=0;j<4;j++){
   const cow=stock[j],v=cow.ox;
   v.visible=j<=e.wave+1;
   if(!v.visible)continue;
   const [f,lag]=file[j];
   const progress=clamp((e.at??0)/crossingSeconds,0,1);
   const moving=progress>0&&progress<1;
   v.position.set(f+Math.sin(progress*7.68+j)*.382,0,side*(-11.714-lag+27.874*progress));
   v.rotation.y=(side===1?0:pi)+Math.sin(t*1.31+j)*.118;
   cow.update(t*(moving?1.56:1),moving?1.21:0,!moving);
  }
  guide.update(t);
  const rig=guide.rig;
  const hi=crossing?1:active?0:clamp(1-Math.max(0,-gridGap(r))/23,0,1);
  rig.ArmR.rotation.x-=hi*1.44;rig.ArmR.rotation.z+=hi*.568;
  rig.ElbowR.rotation.x-=hi*(1.202+(crossing?0:.473*Math.sin(t*9)));
  wand.visible=crossing;
  rig.Face.rotation.y+=.23*Math.cos(t*2.07);
  lights.forEach(f=>f(crossing?t:0));
  for(const v of root.children)if(v.name==='signal')v.visible=crossing;
 };
}
