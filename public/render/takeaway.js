import * as T from 'three';
import {box,node,mat,disc,rim} from './food.js';
import {batchStatic,blob,tex,makeHuman,radialMap} from './assets.js';
import {carpentry} from './carpentry.js';
import {ServiceCounter} from './pass.js';
import {transferTime} from '../core/route.js';
import {roadY,direction} from '../core/highway.js';
import {depot} from '../core/freight.js';
import {people,clamp} from '../core/catalog.js';

const red=0xa83420,cream=0xffe2b3,ink=0x233c34,brass=0xd59736;
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function foodCarrier(parent){
 const bag=node(parent,0,.883,-1.457);
 box(bag,0,.208,0,.774,.422,.552,red,.059);
 box(bag,0,.037,0,.791,.073,.569,ink,.031);
 box(bag,0,.362,0,.797,.033,.562,cream,.012);
 box(bag,0,.425,0,.807,.111,.582,0xc64729,.044);
 for(const i of [-1,1]){
  box(bag,i*.273,.223,0,.047,.428,.566,ink,.017);
  box(bag,i*.273,.485,0,.048,.033,.531,ink,.015);
  box(bag,i*.273,.563,0,.032,.217,.04,ink,.012).rotation.z=i*.55;
  for(const j of [-1,1]){
   box(bag,i*.273,.192,j*.285,.081,.108,.033,brass,.009);
   box(bag,i*.273,.197,j*.291,.065,.071,.033,ink,.006);
  }
 }
 box(bag,0,.647,0,.511,.051,.063,ink,.022);
 const b=carpentry(bag);
 b.lettering(0,.214,-.282,.458,.155,'RANGE  07',red,'#fff2cc');
 b.finish();
 batchStatic(bag,{all:true});
 const flap=node(bag,.121,.48,-.179);
 box(flap,0,.006,.054,.151,.019,.115,0xfbc174,.012);
 for(let i=-1;i<=1;i++)box(bag,.121+.044*i,.479,-.123,.026,.009,.064,ink,.004);
 bag.visible=false;
 return r=>{
  bag.visible=!!r?.hot&&r.cargo>0;
  if(!bag.visible)return;
  flap.rotation.x=r.vent?-1.39:0;
  bag.position.y=.883+(r.busy?ease(1-r.busy/transferTime)*.84:0);
 };
}
function worktable(root){
 const oak=new T.MeshStandardMaterial({color:0xd39859,map:tex('oak_wood_planks'),roughness:.78});
 const wood=node(root,0,0,.654);
 for(let i=0;i<5;i++)box(wood,0,.927,(i-2)*.156,1.664,.061,.154,oak,.005);
 for(const i of [-1,1]){
  box(wood,0,.847,.293*i,1.578,.146,.048,0x71462b);
  box(wood,i*.637,.343,0,.092,.096,.71,ink);
  for(const j of [-1,1]){
   box(wood,i*.677,.462,j*.267,.081,.912,.081,ink);
   box(wood,i*.642,.847,j*.32,.032,.032,.022,brass,.008);
  }
 }
 // Enamel flask, spare napkins and a little screw-top salt cellar.
 disc(wood,.688,1.09,-.174,.066,.241,ink);
 rim(wood,.688,1.201,-.174,.064,.006,cream);
 disc(wood,.688,1.22,-.174,.048,.057,0xc29448);
 disc(wood,.688,1.253,-.174,.047,.01,ink);
 for(let i=0;i<4;i++)box(wood,.594,.968+i*.007,.084,.207,.006,.239,i%2?cream:0xf1c184,.002).rotation.y=-.057*i;
 disc(wood,-.706,1.025,-.172,.039,.131,0xf0dfc0);
 disc(wood,-.706,1.103,-.172,.041,.026,mat(0x966b3d,.3,.5));
 for(const x of [-.012,0,.012])disc(wood,-.706+x,1.1164,-.172,.003,.001,ink,8);
 blob(wood,0,.008,0,2.57,1.7,.59);
 blob(wood,.664,.959,-.163,.463,.361,.86);
 blob(wood,-.71,.959,-.174,.19,.22,.8);
 batchStatic(wood,{all:true});
}
function paperBox(root){
 const paper=0xe6b776;
 const base=node(root),w=.357,h=.218;
 box(base,0,.007,0,w,.012,w,cream,.005);
 for(const i of [-1,1]){
  box(base,i*w*.5,.037,0,.009,.068,w,paper,.002);
  box(base,0,.037,i*w*.5,w,.068,.009,paper,.002);
  box(base,0,.043,i*.184,w*.78,.031,.004,red);
  for(let n=-3;n<4;n++)box(base,.036*n,.033,i*.187,.017,.016,.002,cream);
 }
 const lid=node(base,-w*.5,.07,0);
 box(lid,w/2,h,0,w+.013,.012,w+.013,paper,.006);
 for(const i of [-1,1]){
  box(lid,w/2,h*.5,.182*i,w,.216,.01,paper,.004);
  box(lid,w/2,h*.5,.189*i,.25,.057,.004,red);
  box(lid,w/2,h*.5,.192*i,.091,.058,.003,cream);
  box(lid,w/2+i*w*.5,h*.5,0,.011,.217,w,paper,.004);
  box(lid,w/2+i*w*.5,h+.006,0,.031,.003,w,cream);
 }
 box(lid,w,.014,0,.019,.045,.096,red,.006);
 const tag=node(lid,w/2,h+.007,0);
 tag.rotation.x=-Math.PI*.5;
 const b=carpentry(tag);b.lettering(0,0,0,.29,.121,'SUNSET  /  07',red,'#ffefd2',0,true);b.finish();
 for(const i of [-1,1]){
  box(lid,w*.5,h+.006,i*.118,.023,.004,.116,red);
  for(let j=-1;j<=1;j++)disc(lid,w/2+j*.024,h+.007,i*.114,.005,.002,ink,10);
 }
 batchStatic(lid,{all:true});
 blob(base,0,.003,0,.65,.64,.67);
 return lid;
}
// A dock exists at every destination. The shot and the driving scene
// share the same actor, coordinates, light, platform and backdrop.
export class LunchTable{
 constructor(world){
  this.world=world;
  const root=this.root=node(world.scene);
  this.human=makeHuman(world.assets.rancher,0);root.add(this.human.root);
  worktable(root);
  const parcel=this.parcel=node(root);
  this.lid=paperBox(parcel);
  this.counter=new ServiceCounter(parcel,true);
  this.counter.lamp.position.set(.37,.51,.46);
  this.steam=Array.from({length:13},()=>{
   const v=new T.Sprite(new T.SpriteMaterial({map:radialMap(),transparent:true,depthWrite:false,color:0xfff7dc,opacity:0}));
   parcel.add(v);return v;
  });
  this.key=null;root.visible=false;
 }
 clear(){
  this.root.visible=false;this.key=null;
  this.counter.set(null);
 }
 update(s,dt,motion,hand,aspect){
  const a=s.takeaway,r=s.today.route,site=depot(a.site),w=this.world;
  const gap=Math.hypot(r.x-site.x,r.z-site.bay);
  const close=!!hand;
  this.root.visible=gap<59||close;
  if(!this.root.visible)return;
  const actor=this.human,who=Object.keys(people).indexOf(site.who);
  if(a!==this.key){
   this.key=a;this.seen=0;this.reveal=a.opened?1:0;
   actor.wear({face:who,hat:0,coat:who%4});
   this.root.position.set(site.x,roadY(site.x)+(site.road?.405:.349),site.z+direction(site.east)*(site.road?10.71:10.36));
   this.root.rotation.y=site.east?Math.PI:0;
   this.root.updateMatrixWorld(true);
  }
  if(gap<27)this.seen+=dt;
  const t=motion?w.clock:0,f=hand?.slide||0;
  this.reveal=a.opened?motion?Math.min(1,this.reveal+dt*1.65):1:0;
  const open=ease(this.reveal),reach=ease((f-.25)/.74);
  const wave=motion&&!close?ease(this.seen*2.1)*ease((4-this.seen)*1.55):0;
  actor.root.position.set(.014,0,.04);
  actor.update(t,0,0,false,true,.17+open*.9);
  const rig=actor.rig;
  rig.Face.rotation.x+=reach*.094+(hand?.sent?.042*Math.sin(hand.time*10):0);
  if([0,2,6].includes(who))rig.Face.rotation.x-=.084;
  // The hinge opens to the customer's left. Keep that hand near the
  // chest while the other wrist clears the table and reaches for the tray.
  const elbow=(1-actor.root.scale.y)*2.6;
  rig.ArmL.rotation.x=.175+.17*open;
  rig.ElbowL.rotation.x=-2.105-.24*open;
  rig.ArmL.rotation.z=-.12;
  rig.ElbowL.rotation.y=.173;
  rig.HandL.rotation.x=-.231-.098*open;
  rig.ArmR.rotation.z=.122+.814*wave+.219*reach;
  rig.ArmR.rotation.x=.056-.76*wave-.215*reach;
  rig.ElbowR.rotation.x=-1.54-elbow-.95*wave+.36*reach;
  rig.HandR.rotation.x=-.147-.241*reach;
  rig.HandR.rotation.z=wave*.523*Math.sin(t*9);
  rig.ElbowR.rotation.y=-.05*reach;
  this.parcel.visible=close;
  if(!close)return;
  this.counter.set(a.box);
  const side=!!a.box.sides.length;
  const x=side?-.09:.037;
  this.parcel.position.set(x,.962,.827-.364*f);
  this.counter.tray.position.set(0,.013,0);
  this.counter.tray.scale.setScalar(.294);
  this.counter.lamp.intensity=.29+.24*open;
  this.lid.rotation.z=1.817*open;
  this.steam.forEach((v,i)=>{
   const u=(i*.37+t*.61)%1;
   v.visible=motion&&open>.44&&r.temperature>50;
   if(!v.visible)return;
   v.position.set(.077*Math.sin(i*1.72+t*1.21)+.074*u,.138+u*.329,.076*Math.cos(i*3.78+u*2.6));
   v.scale.set(.064+.1*u,.093+.171*u,1);
   v.material.opacity=.102*Math.sin(u*Math.PI)*open;
  });
  const cam=w.camera,portrait=aspect<.96;
  const target=new T.Vector3(0,1.266-.071*open,.415);
  const distance=portrait?2.157:1.86;
  cam.position.set(.211,1.62+.11*open,distance);
  cam.fov=portrait?Math.min(84,Math.max(54,2*Math.atan(.565/((distance-.92)*aspect))*180/Math.PI)):53;
  this.root.localToWorld(cam.position);this.root.localToWorld(target);
  cam.lookAt(target);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  w.scene.environmentIntensity=.61;
  w.lamp.position.set(-.513,2.027,1.742);this.root.localToWorld(w.lamp.position);w.lamp.intensity=7.6;
  w.renderer.toneMappingExposure=1.087;
 }
}
