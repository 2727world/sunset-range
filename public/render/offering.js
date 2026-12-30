import * as T from 'three';
import {batchStatic} from './assets.js';
import {glove} from './gloves.js';
import {clamp,roll} from '../core/catalog.js';
import {box,cable,disc,lathe,mat,node,oval,rim} from './food.js';

export function nursingBottle(parent){
 const grip=node(parent);
 const shell=node(grip);
 const pearl=new T.MeshPhysicalMaterial({color:0xfff6de,roughness:.25,transparent:true,opacity:.26,depthWrite:false});
 lathe(shell,[[-.386,0],[-.385,.071],[-.378,.089],[-.359,.094],[-.16,.094],[-.137,.088],[-.107,.055],[-.086,.057]],pearl,32);
 const red=mat(0xb63119,.41);
 for(let i=0;i<4;i++)rim(shell,0,-.108+i*.009,0,.061,.007,red,30);
 lathe(shell,[[-.078,.054],[-.057,.043],[-.042,.024],[-.021,.018],[-.009,.018],[0,.012],[.002,0]],mat(0xe28a57,.52),30);
 for(let i=0;i<9;i++){
  box(shell,.095,-.348+i*.023,0,.004,.0031,i%2?.019:.036,0x3a6865);
 }
 rim(shell,0,-.369,0,.09,.006,red);
 const milk=disc(grip,0,-.252,0,.089,.21,mat(0xffedbf,.37));
 return {grip,set(fill){
  const h=.014+.198*fill;
  milk.scale.y=h;milk.position.y=-.374+.5*h;
 }};
}
function fodder(parent){
 const pail=node(parent),shell=node(pail);
 const enamel=mat(0x277067,.29,.28),steel=mat(0xaca999,.36,.74),cream=mat(0xffdea0,.55);
 lathe(shell,[[-.213,0],[-.211,.155],[-.201,.189],[-.065,.231],[-.021,.244],[0,.245],[.003,.238],[-.018,.233],[-.188,.18],[-.193,0]],enamel);
 rim(shell,0,.002,0,.242,.009,steel);
 for(const y of [-.068,-.083])rim(shell,0,y,0,.232+(y+.068)*.32,.0036,cream);
 rim(shell,0,-.194,0,.191,.007,steel);
 for(const sign of [-1,1]){
  box(shell,.233*sign,-.045,0,.017,.059,.052,steel,.006);
  oval(shell,.245*sign,-.041,0,.012,.015,.014,steel);
 }
 cable(shell,[[.255,-.035,0],[.247,-.086,.114],[.177,-.126,.209],[0,-.164,.241],[-.177,-.126,.209],[-.247,-.086,.114],[-.255,-.035,0]],.0048,steel);
 cable(shell,[[-.082,-.16,.239],[0,-.164,.241],[.082,-.16,.239]],.014,mat(0x64311c,.76));
 batchStatic(shell,{all:true});
 const heap=node(pail);
 const base=oval(heap,0,-.021,0,.224,.072,.224,new T.MeshStandardMaterial({color:0xa2733b,roughness:.94}),24);
 const grain=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),mat(0xffffff,.83),690);
 grain.receiveShadow=true;heap.add(grain);
 let key;
 const dummy=new T.Object3D(),col=new T.Color();
 function refill(kind){
  if(kind===key)return;
  key=kind;
  const green=kind==='pasture',mix=kind==='mix';
  base.material.color.setHex(green?0x527b27:kind==='grain'?0xaf6a27:0x9f7c38);
  for(let i=0;i<grain.count;i++){
   const a=i*2.399,r=.211*Math.sqrt(roll(i*8.325)),h=1-r/.211;
   const stalk=green||kind==='hay'||mix&&i%3===1;
   dummy.position.set(r*Math.cos(a),.011+.045*h+.016*roll(i+83),r*Math.sin(a));
   dummy.rotation.set((roll(i*4)-.5)*.94,i*2.044,roll(i+34)*2);
   const size=.77+.65*roll(i*19+4);
   if(stalk)dummy.scale.set(.006*size,.006*size,.032*size);
   else dummy.scale.set(.011*size,.008*size,.014*size);
   dummy.updateMatrix();grain.setMatrixAt(i,dummy.matrix);
   col.setHex(stalk?green?0x8cba3c:0xe3bc58:i%3?0xdb9a38:0x915229).multiplyScalar(.53+.83*roll(i*5));
   grain.setColorAt(i,col);
  }
  grain.instanceMatrix.needsUpdate=grain.instanceColor.needsUpdate=true;
  grain.computeBoundingSphere();
 }
 return {pail,set(fill,kind){
  refill(kind);
  heap.visible=fill>.018;
  heap.position.y=-.161*(1-fill)-.021;
  heap.scale.set(.79+.21*fill,.46+.54*fill,.79+.21*fill);
 }};
}

export class FeedingStation{
 constructor(scene){
  this.root=node(scene);
  this.bottle=nursingBottle(this.root);
  this.bowl=fodder(this.root);
  this.hold=glove(this.root,this.bowl.pail,this.bottle.grip);
  this.mouth=new T.Vector3();
  this.target=new T.Vector3();
  this.axis=new T.Vector3(0,1,0);this.tilt=new T.Vector3();
 }
 camera(w,u,cow,a,motion){
  const {ox,rig}=cow,r=this.root;
  w.player.root.visible=false;
  const raise=u.lifted,chewing=u.chew>0,done=u.done;
  cow.update(w.clock,0,false,true);
  ox.rotation.y=.13;
  const nibble=chewing?Math.sin(17*u.time):Math.sin(12*u.time)*u.contact;
  const tilt=motion?Math.sin(u.time*1.83)*.035:0;
  rig.Head.rotation.y=-.026+tilt*(1-raise);
  rig.Head.rotation.x=(u.milk?-.083:.012)+raise*(u.milk?-.044:.157)+tilt*.45-.041*u.chew;
  rig.Head.rotation.z=(done?.054:0)-.029*u.chew;
  rig.Neck.rotation.x=Math.max(0,rig.Head.rotation.x)*.75;
  rig.Head.position.y=1.268+u.chew*.024-(u.milk?.003:.028)*raise;
  rig.Mandible.rotation.x=.033+.029*nibble;
  rig.Mandible.position.x=.008*nibble;
  ox.updateMatrixWorld(true);
  const tip=this.mouth.set(0,-.34,.741);
  rig.Head.localToWorld(tip);
  ox.worldToLocal(tip);
  r.position.copy(ox.position);r.rotation.copy(ox.rotation);r.scale.copy(ox.scale);
  const fill=clamp(1-(u.bites+u.contact)/3,0,1);
  this.bottle.grip.visible=u.milk;this.bowl.pail.visible=!u.milk;
  const relax=1-raise;
  if(u.milk){
   const bottle=this.bottle.grip;
   bottle.position.copy(tip);bottle.position.y-=.197*relax;
   bottle.position.x+=.102*relax;bottle.position.z+=.168*relax;
   bottle.quaternion.setFromUnitVectors(this.axis,this.tilt.set(-.83+.51*relax,-.153+.954*relax,-.54).normalize());
   bottle.rotateY(raise*2.07);
   this.bottle.set(fill);
  }else{
   const {pail}=this.bowl;
   pail.position.copy(tip);
   pail.position.y+=-.019-.211*relax+(1-fill)*.122;
   pail.position.z+=.143+.099*relax;
   pail.position.x+=.127*relax;
   pail.rotation.set(.102+.189*relax,0,.018*nibble);
   this.bowl.set(fill,u.val);
  }
  this.hold(u.milk);
  const cam=w.camera;
  const wide=a>1.1,dist=wide?2.081:Math.max(2.04,1.584/a);
  const target=this.target.set(.035,wide?.963:.949,1.44);
  cam.position.set(target.x+dist*(wide?.518:.184),target.y+dist*.28,target.z+dist*(wide?.864:.965));
  ox.localToWorld(cam.position);ox.localToWorld(target);
  cam.lookAt(target);cam.updateMatrixWorld();
  for(const other of w.cows.values())if(other!==cow&&other.ox.position.distanceTo(cam.position)<1.9)other.ox.visible=false;
  return cam.position.distanceTo(target);
 }
}
