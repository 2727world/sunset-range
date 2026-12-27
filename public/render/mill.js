import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {node,mat,mesh,box,rim,lathe,disc,oval} from './food.js';
import {batchStatic,blob,tex} from './assets.js';
import {mince,extrusion} from './mince.js';
import {millPlan,teeth,layout} from '../core/handwork.js';
import {roll,clamp} from '../core/catalog.js';

const tau=2*Math.PI;
const steel=mat(0xb2bcba,.27,.82),chrome=mat(0xebe8e1,.16,.91),iron=mat(0x262623,.48,.51);
const cherry=mat(0x9f2119,.27,.43),edge=mat(0x5c130e,.42,.47),brass=mat(0xc98a40,.28,.72);
const cream=mat(0xf2d6a0,.36,.15);
function face(p,x,y,z,r,h,m,n=42){
 const o=disc(p,x,y,z,r,h,m,n);o.rotation.x=Math.PI/2;return o;
}
function band(p,x,y,z,r,t,m){
 const o=rim(p,x,y,z,r,t,m);o.rotation.x=0;return o;
}
const bucketX=-.14;
const spindle=new T.Vector3(1.164,1.082,.658);
const knob=.565,rest=.317;
const origin=spindle.clone().add(new T.Vector3(Math.cos(rest)*knob,Math.sin(rest)*knob,.502));
function wheel(root){
 const fly=node(root,spindle.x,spindle.y,spindle.z);
 const red=node(fly);
 band(red,0,0,0,.567,.064,cherry);band(red,0,0,.052,.567,.012,brass);
 for(let i=0;i<5;i++){
  const spoke=node(red);spoke.rotation.z=tau*i/5;
  box(spoke,.31,0,0,.515,.08,.071,cherry,.028);
  box(spoke,.302,0,.025,.468,.045,.032,edge,.014);
  face(spoke,.565,0,.042,.046,.062,steel);
  face(spoke,.565,0,.08,.028,.023,brass,6);
 }
 face(red,0,0,0,.151,.177,cherry);band(red,0,0,.068,.14,.018,edge);
 face(red,0,0,.126,.093,.104,chrome);face(red,0,0,.19,.066,.036,iron,6);
 face(red,.565,0,.061,.103,.187,cherry);
 face(red,.565,0,.239,.048,.305,chrome);
 const handle=node(red,.565,0,.202);handle.rotation.x=Math.PI/2;
 const wood=new T.MeshStandardMaterial({map:tex('wood_table'),roughness:.29,color:0xc48c53});
 lathe(handle,[[0,.031],[.019,.083],[.068,.087],[.125,.073],[.233,.067],[.438,.098],[.476,.086],[.487,.058],[.49,0]],wood,36);
 for(const [y,r] of [[.018,.082],[.038,.085],[.426,.096],[.446,.096]])rim(handle,0,y,0,r,.009,brass);
 disc(handle,0,.491,0,.039,.01,chrome);
 batchStatic(red,{all:true});return fly;
}
function casing(root,label){
 const body=node(root);
 for(const x of [-.625,1.314])for(const z of [-.665,.237]){
  disc(body,x,.062,z,.124,.124,iron);
  disc(body,x,.119,z,.143,.062,chrome);
 }
 box(body,.299,.198,-.218,2.249,.192,1.346,cherry,.081);
 box(body,.299,.145,-.218,2.261,.039,1.35,edge,.015);
 box(body,.299,.279,-.218,2.15,.049,1.27,brass,.02);
 box(body,.27,.772,-.253,1.84,1.124,1.123,cherry,.176);
 box(body,.42,1.13,-.247,1.56,.666,1.068,cherry,.19);
 for(let i=0;i<6;i++){
  box(body,.51+i*.069,.597,.317,.036,.334,.029,edge,.012);
  box(body,.514+i*.069,.597,.332,.013,.314,.017,iron,.007);
 }
 for(const x of [-.515,1.064])for(const y of [.399,1.183]){
  face(body,x,y,.306,.046,.046,chrome,8);box(body,x,y,.331,.049,.009,.005,iron);
 }
 label(body,.45,1.342,.302,.461,.147,'Nº 12','#f6d699','#6e1611');
 face(body,spindle.x,spindle.y,.126,.318,.852,cherry);
 for(let i=0;i<6;i++)band(body,spindle.x,spindle.y,.269+.052*i,.288,.022,edge);
 face(body,spindle.x,spindle.y,.554,.229,.067,chrome);
 face(body,spindle.x,spindle.y,.616,.117,.151,brass);
 // Reinforced horizontal barrel and threaded retaining nut.
 const tube=node(body,bucketX,1.132,0);
 face(tube,0,0,.192,.373,1.093,steel);
 face(tube,0,0,.461,.441,.125,iron);
 face(tube,0,0,.678,.413,.361,steel);
 for(let i=0;i<5;i++)band(tube,0,0,.53+.048*i,.422,.023,chrome);
 face(tube,0,0,.817,.448,.128,steel);
 band(tube,0,0,.884,.391,.039,chrome);
 for(let i=0;i<10;i++){
  const lug=node(tube);lug.rotation.z=tau*i/10;
  box(lug,.445,0,.807,.084,.118,.163,chrome,.022);
 }
 face(tube,0,0,.88,.37,.05,iron);face(tube,0,0,.907,.355,.024,steel);
 band(tube,0,0,.92,.352,.009,chrome);
 face(tube,0,0,.93,.049,.046,chrome,6);
 disc(tube,0,.435,0,.267,.65,steel);
 for(const y of [.361,.614])rim(tube,0,y,0,.269,.027,chrome);
 const funnel=node(tube,0,.56,0);
 lathe(funnel,[[0,.241],[.113,.262],[.146,.3],[.357,.725],[.499,.739],[.52,.719],[.496,.701],[.38,.698],[.159,.25],[.139,.22],[0,.204]],steel);
 disc(funnel,0,.134,0,.227,.019,iron);
 rim(funnel,0,.508,0,.726,.023,chrome);
 rim(funnel,0,.38,0,.724,.011,chrome);
 band(body,-.14,.482,.344,.149,.019,brass);
 face(body,-.14,.482,.345,.138,.025,edge);
 label(body,-.14,.482,.365,.233,.087,'SR','#ffe5b0','#832119');
 batchStatic(body,{all:true});
 blob(root,.297,.003,-.164,3.07,2.17,.57);
}

// Keep the perforations and the simulation on the same coordinates. The
// plate remains fixed to the casing while only the flywheel turns.
export function dieLayout(size){
 const rings=size<=4?5:size<=7?4:3;
 const holes=[];
 for(let j=1;j<=rings;j++){
  const radius=.086+(j-1)*(.211/(rings-1));
  const count=j*6;
  for(let h=0;h<count;h++){
   const a=h*tau/count+j*.183;
   holes.push([radius*Math.cos(a),radius*Math.sin(a)]);
  }
 }
 return {holes,rings,radius:.008+.00264*size};
}
function outlet(root){
 const layouts=new Map();
 let current=0,active;
 const temp=new T.Object3D();
 return (dial,size,height,running,dt,fat,passes,key)=>{
  if(current!==size){
   if(active)active.mount.visible=false;
   const {holes,rings,radius}=dieLayout(size);
   if(!layouts.has(rings)){
    const mount=node(root,bucketX,1.132,.927);
    const ports=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,16),iron,holes.length);
    const ringsMesh=new T.InstancedMesh(new T.TorusGeometry(1,.076,5,15),chrome,holes.length);
    mount.add(ports,ringsMesh);
    layouts.set(rings,{mount,ports,ringsMesh,run:extrusion(mount,holes)});
   }
   active=layouts.get(rings);active.mount.visible=true;active.radius=radius;current=size;
   for(const [i,[x,y]] of holes.entries()){
    temp.position.set(x,y,-.004);temp.rotation.x=Math.PI/2;
    temp.scale.set(radius,.011,radius);temp.updateMatrix();active.ports.setMatrixAt(i,temp.matrix);
    temp.position.z=.001;temp.rotation.x=0;temp.scale.setScalar(radius);temp.updateMatrix();active.ringsMesh.setMatrixAt(i,temp.matrix);
   }
   for(const part of [active.ports,active.ringsMesh]){
    part.instanceMatrix.needsUpdate=true;part.computeBoundingSphere();
   }
  }
  active.run(dial,size,height,running,dt,active.radius,fat,passes,key);
 };
}
function cubes(parent,rawCut,n=18){
 const materials=[15,23,35,21].map((f,i)=>rawCut(f,4+i*1.43));
 const geo=new RoundedBoxGeometry(.266,.223,.237,3,.042);
 const blocks=[];
 for(let i=0;i<n;i++){
  const obj=mesh(parent,geo,materials[i%4]);
  obj.rotation.set(.12*(roll(i*15)-.5),.31*(roll(i*8)-.5),.08*(roll(i*4)-.5));
  const k=.83+roll(i*11)*.25;
  obj.scale.set(k,1.04*k,k);blocks.push(obj);
 }
 return blocks;
}
function bowl(root){
 const cup=node(root,bucketX,0,1.248);
 lathe(cup,[[0,.465],[.055,.487],[.09,.492],[.141,.568],[.247,.681],[.394,.739],[.408,.714],[.254,.658],[.13,.495],[.115,0]],steel);
 rim(cup,0,.398,0,.735,.024,chrome);
 rim(cup,0,.075,0,.489,.016,iron);
 for(const sign of [-1,1])box(cup,sign*.751,.379,0,.149,.045,.456,chrome,.018);
 blob(cup,0,.002,0,1.91,1.73,.63);
 return mince(cup,0,.145,0,false,true);
}
export class HandMill{
 constructor(root,{label,rawCut,platter}){
  casing(root,label);
  this.fly=wheel(root);
  this.bowl=bowl(root);
  this.strands=outlet(root);
  const tray=platter(root,-1.441,0,.782,1.022,1.577);
  tray.rotation.y=.098;
  this.pieces=cubes(tray,rawCut,24);
  this.again=mince(tray,0,.139,0,true);
  this.hopper=node(root,bucketX,1.994,.014);
  this.chunks=cubes(this.hopper,rawCut,9);
  this.ground=mince(this.hopper,0,-.062,0,true);
  this.scoop=node(root,-1.441,.32,.782);
  const tool=node(this.scoop);
  const pan=platter(tool,0,0,0,.67,.537);pan.children.at(-1).visible=false;
  box(tool,-.536,.08,0,.537,.068,.137,chrome,.033);
  box(tool,-.828,.08,0,.46,.117,.15,iron,.044);
  this.pick=cubes(tool,rawCut,4);
  this.pick.forEach((o,i)=>o.position.set(i%2*.26-.13,.225,Math.floor(i/2)*.22-.11));
  this.loose=mince(tool,0,.128,0,true);
  this.dial=0;this.flow=0;this.feedAt=2;this.last='';this.root=root;
 }
 anchors(){
  return {wheel:spindle.clone().setZ(1.16),handle:this.fly.localToWorld(new T.Vector3(knob,0,.502)).sub(this.root.position),
   radius:knob,origin,sweep:this.sweep,tray:new T.Vector3(-1.44,.314,.782),mouth:new T.Vector3(bucketX,2.222,.018)};
 }
 step(w,u,dt,motion,finish=false){
  const p=millPlan(w),round=finish?w.lot.passes??1:p.pass,fine=round>1;
  const fat=w.lot.fat,perPass=p.scoops*teeth;
  const mark=w.lot.id+'-'+p.feeds;
  // The last detent removes w.crank from the saved tray. Keep the actual
  // handwheel angle while the camera lingers instead of replaying every turn.
  if(!finish&&mark!==this.last){
   this.feedAt=this.last&&motion&&p.feeds?0:1;
   this.dial=p.turns;this.flow=p.turns;this.last=mark;
  }
  this.feedAt+=dt;
  const feeding=this.feedAt<.43;
  const target=finish?p.scoops*(w.lot.passes??1)*teeth:Math.max(p.turns,u.wind?.feed===mark?u.wind.dial:0);
  this.dial=motion?Math.min(this.dial+dt*12.5,target):target;
  if(!motion||Math.abs(target-this.dial)<.001)this.dial=target;
  const dial=this.dial,theta=-dial*tau/teeth+rest;
  this.fly.rotation.z=theta;
  const empty=!finish&&!p.loaded;
  const loss=clamp((dial-p.capacity+teeth)/teeth,0,1);
  this.sweep=loss;
  const progress=Math.max(0,dial-(round-1)*perPass);
  this.flow=motion?this.flow+(dial-this.flow)*(1-Math.exp(-dt*14)):dial;
  const display=clamp((this.flow-(round-1)*perPass)/perPass,0,1);
  const size=finish?w.lot.grind:w.crank?.mesh??u.mill;
  const height=this.bowl.amount(size,display,1.064,fat,round);
  this.strands(progress,size,height,!finish&&p.loaded,dt,fat,round,w.lot.id+'-'+round);
  const weight=finish?0:p.remaining/w.lot.grams;
  const {cols,rows}=layout(w);
  this.again.amount(size,fine?weight:0,.806,fat);
  this.pieces.forEach((o,i)=>{
   o.visible=!fine&&i<Math.ceil(weight*cols*rows);
   const h=Math.floor(i/12),j=i%12;
   o.position.set((j%3-1)*.287+(roll(i*8)-.5)*.07,.201+.187*h+.029*roll(i*19),(Math.floor(j/3)-1.5)*.302+(roll(69*i)-.5)*.116);
   o.rotation.set((roll(i*21)-.5)*.53,i*1.122,(roll(i*23)-.5)*.43);
  });
  this.scoop.visible=!finish&&(!!u.scoop||feeding);
  const f=clamp(this.feedAt/.38,0,1);
  if(this.scoop.visible){
   if(u.scoop)this.scoop.position.copy(u.scoop);
   else this.scoop.position.set(-1.37+f*1.176,.44+f*1.93+Math.sin(f*Math.PI)*.64,.822-.645*f);
   this.scoop.rotation.z=u.scoop?-.11:-(clamp((f-.6)/.4,0,1)*1.16);
   for(const o of this.pick)o.visible=!fine;
   this.loose.amount(size,fine?1:0,.424,fat);
  }
  this.hopper.visible=!finish&&!empty&&(!feeding||f>.77);
  this.hopper.position.y=1.993-.201*loss+(feeding?(1-f)*1.68:0);
  this.hopper.rotation.y=-dial*.42;
  this.ground.amount(size,fine?1-loss:0,.75,fat);
  this.chunks.forEach((o,i)=>{
   const a=2.391*i,r=Math.sqrt(i)*.166*(1-.42*loss);
   o.visible=!fine&&i<Math.ceil((1-loss)*9);
   o.position.set(Math.sin(a)*r,.162+roll(i*5)*.095,Math.cos(a)*r);
   o.rotation.y=i*.74;o.rotation.z=i*.91;
  });
  this.root.updateMatrixWorld();
 }
}
