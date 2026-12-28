import * as T from 'three';
import {plantAt} from '../core/farm.js';
import {clamp,roll} from '../core/catalog.js';
import {box,node,disc,oval,mat,rim} from './food.js';
import {tex,batchStatic,blob} from './assets.js';

const pi=Math.PI;
function fruit(g,kind){
 const r=node(g);
 if(kind==='tomato'){
  oval(r,0,0,0,.111,.101,.116,mat(0xde3717,.36),14);
  for(let i=0;i<5;i++){
   const v=node(r,0,.091,0);v.rotation.y=i*1.256;
   oval(v,0,0,.037,.018,.011,.046,0x477e38,6);
  }
 }else if(kind==='lettuce'){
  for(let k=0;k<9;k++){
   const v=node(r);v.rotation.y=k*2.51;
   oval(v,0,.017,k*.009,.097,.115,.054,k%2?0x76ad47:0x9ec952,8).rotation.x=k*.103;
  }
 }else if(kind==='onion'){
  oval(r,0,0,0,.112,.125,.117,0x88374f,13);
  for(let i=0;i<3;i++)disc(r,0,.142,0,.011,.16,0x598433,7).rotation.z=(i-1)*.23;
 }else{
  oval(r,0,0,0,.109,.089,.14,0xad6e34,11);
  for(let i=0;i<6;i++)oval(r,Math.sin(i*2.4)*.066,.065,.08*Math.cos(i*2.4),.012,.011,.014,0x704223,6);
 }
 batchStatic(r,{all:true});return r;
}
function crate(g){
 const c=node(g),wood=new T.MeshStandardMaterial({map:tex('wood_table'),color:0xffd09e,roughness:.84});
 box(c,0,0,0,1.04,.046,.624,wood);
 for(const q of [-1,1]){
  for(const v of [-1,1])box(c,v*.483,.117,q*.261,.052,.292,.058,wood);
  for(let j=0;j<3;j++){
   box(c,0,.056+j*.087,q*.31,1.069,.073,.027,wood);
   box(c,q*.52,.056+j*.087,0,.027,.073,.607,wood);
  }
 }
 batchStatic(c,{all:true});blob(c,0,-.024,0,1.57,1.019,.54);return c;
}
function scoop(parent){
 const g=node(parent),metal=mat(0xc5c3b5,.4,.66);
 oval(g,0,.037,.08,.146,.038,.219,metal);
 for(const q of [-1,1])oval(g,q*.118,.069,.08,.041,.056,.161,metal).rotation.z=q*-.36;
 disc(g,0,.185,-.22,.032,.48,0x714021,12).rotation.x=-1.13;
 disc(g,0,.264,-.402,.045,.094,0x1d514f,12).rotation.x=-1.13;
 batchStatic(g,{all:true});return g;
}
function pouch(parent){
 const g=node(parent);
 box(g,0,0,0,.246,.296,.104,0xd8ad67,.019);
 box(g,0,.119,0,.272,.049,.114,0x215848,.007);
 box(g,0,-.116,0,.239,.041,.118,0x25563f,.008);
 disc(g,0,0,.058,.085,.014,0xf0e0b6).rotation.x=pi*.5;
 for(let i=0;i<3;i++)oval(g,(i-1)*.024,0,.073,.023,.057,.013,0x386b41,7).rotation.z=.76*(1-i);
 batchStatic(g,{all:true});return g;
}
export function gardeningTools(parent,can){
 const g=node(parent),shovel=scoop(g),seeds=pouch(g),basket=crate(g);
 const fruitTypes=Object.fromEntries(['tomato','lettuce','fries','onion'].map(kind=>{
  const v=fruit(g,kind),stack=Array.from({length:6},()=>v.clone());basket.add(...stack);
  return [kind,{v,stack}];
 }));
 const marker=rim(g,0,0,0,.296,.015,new T.MeshBasicMaterial({color:0xffdb79,toneMapped:false}));
 const debris=Array.from({length:18},(_,i)=>oval(g,0,0,0,.019,.021,.024,0x6d421e,7));
 const kernel=mat(0xf4d679),dirt=mat(0x543821);
 const marks=Array.from({length:6},(_,i)=>{
  const {x,z}=plantAt(i),site=node(g,x,.016,z);
  const wet=oval(site,0,0,0,.414,.016,.41,0x48321f,14);
  const mound=node(site);
  for(let j=0;j<19;j++){
   const a=j*2.409,rr=.045+roll(j*3)*.284;
   oval(mound,rr*Math.cos(a),.028,rr*Math.sin(a),.053,.032,.046,j%3?0x54361b:0x392c19,6);
  }
  batchStatic(mound,{all:true});
  const seed=node(site);
  for(let j=0;j<4;j++)oval(seed,.059*Math.cos(j*1.571),.026,.061*Math.sin(j*1.571),.018,.012,.036,kernel,9).rotation.y=j;
  const shoot=node(site);
  for(const q of [-1,1])oval(shoot,q*.043,.054,0,.028,.092,.039,q>0?0x81a62e:0x67932c,9).rotation.z=-q*.65;
  return {wet,mound,seed,shoot};
 });
 return (s,t,u,frames)=>{
  const h=u?.kind==='garden'&&u.hands;
  g.visible=!!h;
  if(!h)return false;
  const a=h.a,op=a.op,b=frames[a.i],kind=h.crop;
  const i=h.target??0,{x,z}=plantAt(i);
  const pack=op==='pickCrop',wet=op==='waterBed',sprinkle=op==='compost',seed=op==='plant';
  const q=h.level,pulse=Math.sin(q*pi);
  const mask=s.farm.beds[a.i].hands?.mask||0;
  const mobile=u.portrait;
  g.position.set(b.x,.257,b.z);
  marker.position.set(x,.051,z);
  marker.scale.setScalar(.966+.064*Math.sin(t*4.8));
  marker.visible=!(mask&(1<<i));
  basket.visible=pack;
  basket.rotation.y=mobile?pi/2:0;
  basket.position.set(mobile?-1.58:0,-.22,mobile?0:-1.331);
  for(const [id,v] of Object.entries(fruitTypes)){
   v.v.visible=pack&&id===kind&&q>.041;
   for(const [j,o] of v.stack.entries()){
    o.visible=pack&&id===kind&&!!(mask&(1<<j));
    o.position.set((j%3-1)*.279,.139,(Math.floor(j/3)-.5)*.246);o.rotation.y=j;
   }
  }
  if(pack){
   const fly=clamp((q-.54)/.46,0,1),o=fruitTypes[kind].v;
   const tx=basket.position.x+(mobile?0:(i%3-1)*.27),tz=basket.position.z+(mobile?(i%3-1)*.27:0);
   o.position.set(x+(tx-x)*fly,(kind==='tomato'?.54:.169)+.47*pulse,z+(tz-z)*fly);
   o.rotation.set(q*3.91,i+q*2.2,q*1.14);
  }
  for(const [j,m] of marks.entries()){
   const worked=!!(mask&(1<<j)),here=i===j?q:0;
   m.wet.visible=seed||wet&&(worked||here>.04)||pack&&worked;
   const k=wet?(worked?.99:here):seed?.43:.47;
   m.wet.scale.set(.39*k,.017,.371*k);
   m.mound.visible=sprinkle&&(worked||here>.46);
   m.seed.visible=seed&&!worked;m.shoot.visible=seed&&worked;
  }
  const aimX=b.x+x,aimZ=b.z+z;
  seeds.visible=seed;
  seeds.position.set(x+.197,.561-.095*pulse,z-.21);
  seeds.rotation.set(-.41,.1,.57+pulse*.67);
  shovel.visible=sprinkle;
  shovel.position.set(x+.194,.445-pulse*.15,z-.23);shovel.rotation.set(.407+pulse*.77,.08,-.28);
  for(const [j,o] of debris.entries()){
   const f=(t*2.7+j/18)%1;
   o.visible=(sprinkle||seed||pack)&&q>.014&&q<.92;
   o.material=seed?kernel:dirt;
   const dr=(seed?.089:.231)*f,spread=j*2.417;
   o.position.set(x+dr*Math.cos(spread),pack?.05+.25*Math.sin(pi*f):.042+.425*(1-f*f),z+dr*Math.sin(spread));
  }
  can.p.visible=wet;
  if(wet){
   can.p.position.set(aimX-.515,1.101,aimZ-.036);
   can.p.rotation.set(.41+pulse*.733,1.57,0,'YXZ');
   can.drops.forEach((drop,j)=>{
    const v=(t*3.9+j/14)%1;drop.visible=q>.021;
    drop.position.set(.146*Math.sin(j*8.64)*v,.24-.32*v,.578+.69*v);
   });
  }
  return true;
 };
}
