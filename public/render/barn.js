import * as T from 'three';
import {makeHuman,makeCow} from './assets.js';
import {barnAct} from './barn-actions.js';
import {box,node} from './food.js';
import {beddingModel,armful,mound} from './bedding.js';
import {timberBarn,fork,barrow} from './shed.js';
import {barnReport,litter,barnBounds} from '../core/barn.js';
import {roll,clamp} from '../core/catalog.js';
import {followAngle} from '../core/steering.js';
import {growth} from './herd-detail.js';
import {coat} from './care.js';

const pi=Math.PI,base=new T.Plane(new T.Vector3(0,1,0),0);
const point=new T.Vector3();
const ease=t=>{const r=clamp(t,0,1);return r*r*(3-2*r)};
const mix=(a,b,t)=>a+(b-a)*t;
function marker(scene,r,color){
 const g=new T.RingGeometry(r-.035,r,56);
 const o=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:.78,depthWrite:false,toneMapped:false}));
 scene.add(o);o.rotation.x=-pi/2;return o;
}
function fragments(scene){
 const pieces=[];
 for(let i=0;i<34;i++){
  const piece=box(scene,0,0,0,.16+roll(i)*.076,.018,.025,i%3?0xe8b969:0xb57933);
  piece.castShadow=false;piece.visible=false;pieces.push(piece);
 }
 return (p,t,motion)=>{
  pieces.forEach((piece,i)=>{
   const q=t*1.76-roll(i+73)*.76;
   piece.visible=!!motion&&!!p&&q>0&&q<1;
   if(!piece.visible)return;
   const d=roll(i+5)*q*.94,a=roll(i+12)*6.28;
   piece.position.set(p.x+d*Math.sin(a),.06+Math.sin(q*pi)*(.19+.56*roll(i+33)),p.z+d*Math.cos(a));
   piece.rotation.set(q*4.5,i+q*4.2,q*9.32);
  });
 };
}
// Crop to six adjacent stalls, always centred on the open stanchions.
const animalPlaces=[[-1,1.41],[1,-.97],[1,1.41],[-1,-.97],[-1,3.79],[1,3.79]];
// Evaluate the actual glTF muzzle pivot. A calf and a full grown animal
// need different neck angles to meet the same water surface.
export function stallContact(cow,drink){
 const {rig,ox}=cow;
 const sy=rig.Head.scale.y,sz=rig.Head.scale.z;
 const y=ox.scale.y*rig.Ox.scale.y;
 const surface=(.423+drink*.067-.061)/y;
 let lo=.04,hi=1.03;
 for(let j=0;j<10;j++){
  const a=.5*(lo+hi);
  const tip=1.271-.51*a-.248*sy*Math.cos(a)-.795*sz*Math.sin(a);
  if(tip>surface)lo=a;else hi=a;
 }
 const angle=(lo+hi)*.5;
 const forward=.908+.11*angle+(.795*sz*Math.cos(angle)-.248*sy*Math.sin(angle));
 return {angle,forward:forward*ox.scale.z};
}
export class Barn{
 constructor(assets,env){
  this.assets=assets;this.t=0;this.scene=new T.Scene();this.camera=new T.PerspectiveCamera(51,1,.061,83);
  const s=this.scene;
  s.background=new T.Color(0xc0e6fc);s.environment=env.texture;s.environmentIntensity=.39;
  s.fog=new T.FogExp2(0xffedc7,.028);
  this.light=new T.DirectionalLight(0xffdfaa,3.64);const sun=this.light;
  sun.position.set(-6.4,9,-4.8);sun.castShadow=true;
  const sh=sun.shadow;sh.mapSize.set(1536,1536);sh.bias=-.00026;sh.normalBias=.022;
  Object.assign(sh.camera,{left:-10,right:10,top:9,bottom:-9,near:.1,far:31});sh.camera.updateProjectionMatrix();
  this.fill=new T.HemisphereLight(0xcce5ff,0xffb274,1.33);
  s.add(sun,sun.target,this.fill);
  this.barn=timberBarn(s);this.ray=new T.Raycaster();
  this.people=[];this.cows=[];this.beds=Array.from({length:6},(_,i)=>beddingModel(s,i));
  this.pt=marker(s,.715,0xffe49b);this.wp=marker(s,.27,0xffeba9);
  this.bar=barrow(s);this.tool=fork(s);
  this.bundle=armful(s);
  this.pile=node(s);
  mound(this.pile,.219,.157,.115,6,true,121);
  this.scatter=fragments(s);
  this.rosette=marker(s,.39,0xa6eee0);
  this.aim=new T.Vector3();this.framed=false;
 }
 hit(x,y){
  this.ray.setFromCamera({x,y},this.camera);
  const v=this.ray.ray.intersectPlane(base,point);
  return v?barnBounds(v.x,v.z):null;
 }
 place(x,y,z){
  point.set(x,y,z).project(this.camera);
  return {x:.5+.5*point.x,y:.5-.5*point.y};
 }
 herd(s,r,p,progress,dt,initial){
  const slots=animalPlaces;
  for(let i=0;i<slots.length;i++){
   const c=s.herd[i];let cow=this.cows[i];
   const key=c&&c.id+'/'+c.breed;
   if(cow&&key!==cow.key){cow.dispose();this.scene.remove(cow.ox);this.cows[i]=cow=null}
   if(!c)continue;
   if(!cow){
    this.cows[i]=cow=makeCow(this.assets.cattle,c);
    coat(cow);cow.key=key;this.scene.add(cow.ox);
   }
   const [side,z]=slots[i],t=this.t;
   growth(cow,c);
   if(p?.op==='fillTrough'&&progress>.34&&c.water<90) cow.sip=t+2.25+.75*roll(c.id);
   const drink=(cow.sip||0)>t;
   const interest=drink||Math.sin(t*.617+i*1.416)>.14;
   const k=initial?1:1-Math.exp(-dt*4.7);
   cow.duck=(cow.duck||0)+(Number(interest)-(cow.duck||0))*k;
   cow.drink=(cow.drink||0)+(Number(drink)-(cow.drink||0))*k;
   cow.update(t,0,interest);
   const {angle,forward}=stallContact(cow,cow.drink),rig=cow.rig;
   const bow=mix(.054+.048*Math.sin(t*1.51+i),angle,cow.duck)+.009*Math.sin(t*5.61+i);
   const turn=Math.asin(clamp((cow.drink-.29)*.562/forward,-.59,.59));
   // The shoulder turns in the bay, while the rear hooves stay by the divider.
   cow.ox.rotation.y=side*(-pi/2+turn);
   cow.ox.position.set(side*(4.921+Math.cos(turn)*forward),.061,z+.044);
   rig.Head.rotation.set(bow,(1-cow.duck)*.187*Math.cos(t*.54+i),.018*Math.sin(t+i),'YXZ');
   rig.Neck.rotation.x=.916*bow;rig.Head.position.y=1.271-.51*bow;rig.Head.position.z=.908+.11*bow;
  }
  this.barn.dust.value=this.t;
  this.barn.step(s,r,p,progress,this.t,dt,initial);
 }
 player(i){
  let h=this.people[i];
  if(!h){
   this.people[i]=h=makeHuman(this.assets.rancher,i,true);this.scene.add(h.root);
  }
  return h;
 }
 step(s,u,net,dt,aspect,motion,initial){
  this.t+=dt;u.motion=motion;
  const r=barnReport(s),beds=litter(s);
  const p=u.action||(u.aligned===false?null:u.near),t=u.progress;
  for(let i=0;i<this.beds.length;i++){
   const model=this.beds[i],q=beds[i];
   model.root.visible=!!q;
   if(!q)continue;
   model.root.position.set(q.x,0,q.z);model.root.rotation.y=i*1.23;
   model.dirty.visible=q.op==='fork';
   model.fresh.visible=q.op==='done'||p?.i===i&&q.op==='bedStall'&&t>.22;
   if(model.dirty.visible){
    const lift=p?.i===i?ease((t-.27)*2.15):0;
    model.dirty.scale.set(1-.86*lift,1-.99*lift,1-.81*lift);
   }
   if(model.fresh.visible)model.fresh.scale.setScalar(q.op==='done'?1:ease((t-.419)*1.97));
   model.soil.material.opacity=model.dirty.visible?.6:model.fresh.visible?.35:.13;
  }
  const dusk=s.minute>1100||s.minute<370;
  this.light.intensity=dusk?.65:s.weather==='rain'?1.7:3.86;
  this.fill.intensity=dusk?1.12:1.43;
  this.herd(s,r,p,t,dt,initial);
  const seat=net?.seat||0;
  for(let i=0;i<4;i++){
   const other=net?.players[i],pose=other?.spot==='shed'&&other.pose;
   if(i!==seat&&!pose){if(this.people[i])this.people[i].root.visible=false;continue}
   const h=this.player(i);h.root.visible=true;
   if(i===seat){
    h.root.position.set(u.x,0,u.z);h.root.rotation.y=u.angle;
    barnAct(this,u,h,r,p,t,dt,initial,beds);
   }else{
    const [x,z,angle,pace]=pose;
    const v=barnBounds(x,z);
    h.root.position.lerp(point.set(v.x,0,v.z),initial?1:1-Math.exp(-13*dt));
    h.root.rotation.y=followAngle(h.root.rotation.y,angle,dt);
    h.mitts?.reset();h.rig.Rancher.rotation.x=h.rig.Rancher.position.z=0;
    h.update(this.t,pace,0);
   }
  }
  this.rosette.visible=!!net;this.rosette.position.set(u.x,.045,u.z);
  this.pt.visible=!!p;
  if(p){
   this.pt.position.set(p.x,.064,p.i!=null?p.z:p.z+.58);this.pt.scale.setScalar(1+.058*Math.sin(this.t*4.7));
   this.pt.material.color.set(t>0?0x9ff5c0:0xffe49b);
  }
  this.wp.visible=!!u.goal;if(u.goal)this.wp.position.set(u.goal.x,.048,u.goal.z);
  const camera=this.camera,small=aspect<1,zoom=u.wide?1.34:1;
  const pullback=zoom*(small?Math.min(1.62,.83/aspect):aspect>1.97?.94:1);
  const weight=small?.94:.69,lean=p?.i!=null?.37:.15;
  const side=p?.op==='tipCart'?2.56:p?.op==='pumpWell'?-2.3:p?.op==='fillTrough'?1.64:0;
  const x=u.x*weight+((p?.x??u.x)-u.x)*lean;
  const z=u.z-(small?.43:.95)+((p?.z??u.z)-u.z)*.37;
  const k=initial||!motion?1:1-Math.exp(-5.8*dt);
  camera.position.lerp(point.set(x+.24+side,3.59*pullback+.29,z+4.98*pullback),k);
  this.aim.lerp(point.set(x,.66,z),k);
  camera.aspect=aspect;camera.fov=small?61:51;camera.lookAt(this.aim);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
}
