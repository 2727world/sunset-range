import * as T from 'three';
import {makeHuman,batchStatic} from './assets.js';
import {node,box,disc} from './food.js';
import {custom,nextDrop,returning} from '../core/freight.js';
import {roadY,direction} from '../core/highway.js';
import {clamp} from '../core/catalog.js';

const up=new T.Vector3(0,1,0);
const iron=0x324044,yellow=0xda831d,steel=0x899597;
function beam(root,width,tint){
 const m=box(root,0,0,0,width,1,width,tint);
 const axis=new T.Vector3();
 return (a,b,start=0,end=1)=>{
  axis.subVectors(b,a);
  m.position.copy(a).lerp(b,(start+end)*.5);
  m.scale.y=axis.length()*(end-start);
  m.quaternion.setFromUnitVectors(up,axis.normalize());
 };
}
// A bolt-on bed hoist. Both telescoping tubes, cylinder and short cable
// follow the active crate, including when loading the opposite direction.
export function palletHoist(truck){
 const boom=node(truck),column=node(boom),head=node(boom),sling=node(boom);
 box(column,0,.039,0,.212,.083,.249,iron);
 disc(column,0,.142,0,.095,.116,steel,12);
 disc(column,0,.415,0,.063,.549,yellow,12);
 disc(column,0,.61,0,.054,.341,iron,12);
 const hinge=disc(column,0,.782,0,.094,.18,iron,12);hinge.rotation.x=Math.PI/2;
 const swivel=disc(head,0,0,0,.098,.181,yellow,16);swivel.rotation.x=Math.PI/2;
 box(sling,0,.105,0,.188,.128,.154,yellow,.02);
 for(const k of [-1,1]){
  box(sling,0,.054,k*.217,.749,.045,.061,iron);
  box(sling,k*.224,.041,0,.087,.041,.59,steel);
  for(const a of [-1,1]){
   box(sling,k*.373,-.063,a*.22,.044,.267,.068,yellow);
   box(sling,k*.354,-.192,a*.22,.083,.035,.071,iron);
  }
 }
 batchStatic(column,{all:true});batchStatic(sling,{all:true});
 const tube=beam(boom,.126,yellow),extension=beam(boom,.091,iron),end=beam(boom,.062,steel);
 const plunger=beam(boom,.047,iron),rod=beam(boom,.034,steel),wire=beam(boom,.015,iron);
 const crown=new T.Vector3(),base=new T.Vector3(),lug=new T.Vector3();
 const close=()=>{boom.visible=false};
 close();
 return {close,lift(p,side){
  boom.visible=true;column.position.set(side*.862,1.291,-.642);
  crown.copy(column.position);crown.y+=.782;
  base.copy(column.position);base.y+=.324;
  sling.position.copy(p);sling.position.y+=.214;
  head.position.copy(sling.position);head.position.y=Math.max(2.741,head.position.y+.45);
  head.rotation.y=column.rotation.y=Math.atan2(crown.z-head.position.z,head.position.x-crown.x);
  tube(crown,head.position,0,.469);extension(crown,head.position,.436,.786);end(crown,head.position,.752);
  lug.copy(crown).lerp(head.position,.431);
  plunger(base,lug,0,.639);rod(base,lug,.618);
  wire(head.position,sling.position);
 }};
}
// Only the closest dock needs a fully rigged receiver. Reuse it across
// stops, pin both feet to the deck and keep the worker off the road.
export function receiver(scene,asset){
 let clerk,at=null,seen=0;
 return (r,t,dt)=>{
  const site=custom(r)&&!returning(r)&&r.step>=2?nextDrop(r):null;
  const nearby=site&&Math.hypot(site.x-r.x,site.bay-r.z)<46;
  if(!nearby){
   if(clerk)clerk.root.visible=false;
   at=null;return;
  }
  const d=direction(site.east),unit=site.landmark==='grain'||['cattle','horses'].includes(site.landmark);
  if(!clerk){
   clerk=makeHuman(asset,3,true);scene.add(clerk.root);
   const board=node(clerk.rig.HandL,0,-.041,.049);
   board.rotation.set(1.27,-.1,.076);
   box(board,0,0,0,.221,.294,.019,0x743719,.006);
   box(board,0,-.011,-.01,.201,.251,.005,0xf1dbaf);
   box(board,0,.124,-.017,.102,.035,.021,steel,.007);
   for(let j=0;j<6;j++)box(board,-.027,.074-.028*j,-.016,.119,.006,.004,iron);
   batchStatic(board,{all:true});
  }
  const {root,rig}=clerk;
  if(site!==at){
   at=site;
   seen=0;
   const i=site.code.charCodeAt(0)+Number(site.code.at(-1));
   clerk.wear({face:i%8,hat:site.kind==='chill'?1:i%3,coat:(i+1)%4});
   clerk.cycle=null;
  }
  root.visible=true;
  const gap=Math.hypot(site.x-r.x,site.bay-r.z);
  if(gap<20)seen+=dt;
  const near=clamp(1-(gap-4)/9,0,1);
  const x=site.x+d*(unit?-.654:1.21),z=site.z+d*(unit?9.478:9.771),y=roadY(site.x)+(unit?.351:.409);
  root.position.set(x,y,z);
  root.rotation.y=Math.atan2(r.x-x,r.z-z);
  const write=!!r.busy||near>.85&&r.parked;
  clerk.travel(t+3,dt,()=>y,false,0,true,write?.91:.1);
  const wave=seen&&clamp((2.43-seen)*2,0,1)*clamp(seen*3,0,1);
  rig.ArmL.rotation.x-=.668;
  rig.ElbowL.rotation.x-=.66;
  rig.ElbowL.rotation.y=.362;
  rig.ArmR.rotation.z+=wave*.942;
  rig.ArmR.rotation.x-=wave*.761+(write?.604:0);
  rig.ElbowR.rotation.x-=wave*(1.72+.23*Math.sin(t*9))+(write?.668:0);
  rig.ElbowR.rotation.y=write?-.717:0;
  rig.HandR.rotation.z=wave*.657*Math.sin(t*8.89);
  if(write)rig.HandR.rotation.x+=.38*Math.cos(t*9.22);
 };
}
