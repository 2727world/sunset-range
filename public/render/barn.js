import * as T from 'three';
import {batchStatic,makeHuman,makeCow,blob} from './assets.js';
import {box,node,oval,disc,rim} from './food.js';
import {timberBarn,fork,barrow,straw} from './shed.js';
import {barnReport,litter,fixtures,barnBounds} from '../core/barn.js';
import {roll,clamp} from '../core/catalog.js';
import {followAngle} from '../core/steering.js';
import {growth} from './herd-detail.js';
import {coat} from './care.js';

const pi=Math.PI,base=new T.Plane(new T.Vector3(0,1,0),0);
const up=new T.Vector3(0,1,0),point=new T.Vector3(),hand=new T.Vector3();
const ease=t=>{const r=clamp(t,0,1);return r*r*(3-2*r)};
const mix=(a,b,t)=>a+(b-a)*t;
function marker(scene,r,color){
 const g=new T.RingGeometry(r-.035,r,56);
 const o=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:.78,depthWrite:false,toneMapped:false}));
 scene.add(o);o.rotation.x=-pi/2;return o;
}
function beddingModel(scene,i){
 const root=node(scene),dirty=node(root),fresh=node(root),soil=blob(root,0,.018,0,1.77,1.59,.61);
 oval(dirty,0,.071,0,.607,.166,.476,0x65411f,14);
 for(let j=0;j<43;j++){
  const a=j*1.781+i,d=roll(i+j*29),x=Math.sin(a)*d*.576,z=Math.cos(a)*d*.476;
  oval(dirty,x,.143*(1-d)+.058,z,.09+.11*roll(j*7),.06+roll(j*3)*.086,.13,[0x482b1a,0x674423,0x442c21,0x80562b][j%4],7);
 }
 straw(dirty,105,1.62,.08,1.12,i+5,true);
 straw(dirty,64,1.09,.145,.8,i+3,true).position.y=.117;
 oval(fresh,0,.022,0,.627,.068,.532,0xc8993e,12);
 straw(fresh,264,1.6,.12,1.26,i+1);
 batchStatic(dirty,{all:true});batchStatic(fresh,{all:true});
 return {root,dirty,fresh,soil};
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
function animalPlaces(){
 return [[-6.24,1.46],[6.24,-.97],[6.24,1.46],[-6.24,-.97],[-6.27,3.79],[6.26,3.79]];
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
  this.bundle=straw(s,225,.86,.392,.61);
  this.pile=node(s);
  for(let i=0;i<21;i++)oval(this.pile,(roll(i*7)-.5)*.45,.08*roll(i+21),(roll(i+64)-.5)*.34,.116,.07,.088,i%2?0x825328:0x4e2e1c,8);
  straw(this.pile,51,.51,.167,.41,3,true);
  batchStatic(this.pile,{all:true});this.scatter=fragments(s);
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
 herd(s,r,p,progress){
  const slots=animalPlaces();
  for(let i=0;i<slots.length;i++){
   const c=s.herd[i];let cow=this.cows[i];
   const key=c&&c.id+'/'+c.breed;
   if(cow&&key!==cow.key){cow.dispose();this.scene.remove(cow.ox);this.cows[i]=cow=null}
   if(!c)continue;
   if(!cow){
    this.cows[i]=cow=makeCow(this.assets.cattle,c);
    coat(cow);cow.key=key;this.scene.add(cow.ox);
   }
   const [x,z]=slots[i],t=this.t;
   growth(cow,c);
   cow.ox.position.set(x,.064,z);cow.ox.rotation.y=-Math.sign(x)*pi/2+.065*Math.cos(t*.58+i);
   const drink=p?.op==='fillTrough'&&progress>.33;
   cow.update(t,0,drink||Math.sin(t*.617+i*1.416)>.18);
   cow.rig.Head.rotation.y+=Math.sin(t*.42+i)*.077;
  }
  const f=this.barn,q=p?.op==='pumpWell'?Math.sin(progress*pi)**1.5:0,level=s.waterTank/24;
  f.dust.value=this.t;f.arm.rotation.x=q*.87-.08;
  f.float.position.y=.263+.483*level;f.float.scale.y=.023+.95*level;
  f.basin.position.y=.535-.269*r.thirst/Math.max(1,s.herd.length)+.008*Math.sin(this.t*3.46);
  f.stream.visible=p?.op==='fillTrough'&&progress>.19&&progress<.96;f.pumpFlow.visible=q>.42;
  f.stream.scale.x=f.stream.scale.z=.048+.016*Math.sin(this.t*18);
 }
 player(i){
  let h=this.people[i];
  if(!h){
   this.people[i]=h=makeHuman(this.assets.rancher,i,true);this.scene.add(h.root);
  }
  return h;
 }
 act(u,h,r,p,t,dt,initial){
  const {rig,root}=h;
  const forked=p?.op==='fork',lift=ease((t-.39)*1.89),dip=Math.sin(Math.min(1,t*1.52)*pi);
  const tip=p?.op==='tipCart',fresh=p?.op==='bedStall',bundle=p?.op==='takeStraw';
  const pump=p?.op==='pumpWell',turn=p?.op==='fillTrough',press=Math.sin(pi*t);
  const carried=r.straw>0,haul=r.cart>0;
  const b=this.bar;
  // Keep the wheel in front of the handles. Wheelbarrow follows the
  // worker along the aisle, then rolls up to the lip to tip the load.
  b.root.visible=r.next==='fork'||r.next==='tipCart';
  const push=r.next==='tipCart'||tip;
  // Roll around the actor instead of interpolating straight through their
  // legs when they turn. At an edge park on the first free side of the aisle.
  const dir=tip?pi:push?u.angle:u.angle-2.04;
  const radius=push?1.27:1.32;
  let desired=dir;
  for(let j=0;j<31;j++){
   const a=dir+(j%2?-1:1)*Math.ceil(j/2)*pi/15;
   const x=u.x+Math.sin(a)*radius,z=u.z+Math.cos(a)*radius;
   if(Math.abs(x)<4.26&&z>=-2.16&&z<4.17){desired=a;break}
  }
  b.angle=initial||b.angle==null?desired:followAngle(b.angle,desired,dt,push?16:9.1);
  let target=barnBounds(u.x+Math.sin(b.angle)*radius,u.z+Math.cos(b.angle)*radius);
  if(Math.hypot(target.x-u.x,target.z-u.z)<1.084){
   b.angle=desired;target={x:u.x+Math.sin(desired)*radius,z:u.z+Math.cos(desired)*radius};
  }
  b.root.position.set(target.x,0,target.z);
  b.root.rotation.y=push?b.angle:b.angle+pi;
  b.bin.rotation.x=tip?1.082*ease(t*1.57)*ease((1-t)*4):push?.157:.045;
  b.load.visible=haul;
  b.load.scale.y=(.38+.89*r.cart/(r.n||1))*(tip?1-ease((t-.52)*3):1);
  this.tool.visible=forked||!carried&&r.next==='fork'&&!p;
  this.bundle.visible=carried||bundle&&t>.48;
  this.pile.visible=forked&&lift>.024;
  const bend=forked?dip*.49:tip?.36*press:pump?.12*press:bundle||fresh||turn?.36*press:0;
  h.update(this.t,u.speed/2.9,p?.58:0,false,true,p?.74:0);
  rig.Rancher.rotation.x=bend;
  rig.ThighR.rotation.x-=bend;rig.ThighL.rotation.x-=bend;
  rig.Rancher.position.z=-.55*bend;
  if(push&&!p){
   rig.ArmR.rotation.x=rig.ArmL.rotation.x=-.318;
   rig.ElbowL.rotation.x=rig.ElbowR.rotation.x=-.23;
  }
  if(p||this.tool.visible||carried){
   rig.ArmR.rotation.x=pump?-1.51+.98*press:forked?-.53-.29*dip-.48*lift:tip||turn?-.66-.49*press:carried?-.61:-.25;
   rig.ElbowR.rotation.x=forked?-.27-.66*lift:pump?-.34:carried?-.85:-.37;
   rig.ArmL.rotation.x=carried?-.64:forked?-.51-.43*lift:bundle||tip||turn?-.73-.46*press:rig.ArmL.rotation.x;
   rig.ElbowL.rotation.x=carried?-.81:forked?-.55-.41*lift:bundle||tip?-.66:rig.ElbowL.rotation.x;
  }
  root.updateMatrixWorld(true);
  rig.HandR.getWorldPosition(hand);
  const forward=Math.sin(u.angle),across=Math.cos(u.angle);
  const tool=this.tool;
  if(tool.visible){
   if(forked){
    const depth=.1+.9*ease(t*2.44)-lift*.46;
    const reach=.22+.45*lift;
    tool.position.set(mix(hand.x+forward*reach,p.x,depth)+across*.145,.063+.14*(1-dip)*(1-lift)+.82*lift,mix(hand.z+across*reach,p.z,depth)-forward*.145);
   }else tool.position.set(hand.x+forward*.47,.19,hand.z+across*.47);
   const direction=point.copy(hand).sub(tool.position).normalize();
   tool.quaternion.setFromUnitVectors(up,direction);
   tool.rotateY(u.angle);
   if(this.pile.visible){
    const arc=ease((t-.65)*2.86);
    this.pile.position.lerpVectors(tool.position,b.root.position,arc);
    this.pile.position.y+=.093+.766*Math.sin(arc*pi)+.56*arc;
   }
  }
  if(this.bundle.visible){
   const q=fresh?ease((t-.25)*1.46):0;
   this.bundle.position.set(mix(u.x+.45*forward,p?.x??0,q),.947-q*.82,mix(u.z+.45*across,p?.z??0,q));
   this.bundle.rotation.set(q*1.26,u.angle,.06*Math.cos(this.t*6));
   this.bundle.scale.setScalar(.92-q*.61);
  }
  this.scatter((forked||fresh||tip)?p:null,t,u.motion);
 }
 step(s,u,net,dt,aspect,motion,initial){
  this.t+=dt;u.motion=motion;
  const r=barnReport(s),beds=litter(s);
  const p=u.action||u.near,t=u.progress;
  for(let i=0;i<this.beds.length;i++){
   const model=this.beds[i],q=beds[i];
   model.root.visible=!!q;
   if(!q)continue;
   model.root.position.set(q.x,0,q.z);model.root.rotation.y=i*1.23;
   model.dirty.visible=q.op==='fork';
   model.fresh.visible=q.op==='done'||p?.i===i&&q.op==='bedStall'&&t>.22;
   if(model.dirty.visible)model.dirty.scale.y=p?.i===i?1-.94*ease((t-.2)*1.74):1;
   if(model.fresh.visible)model.fresh.scale.setScalar(q.op==='done'?1:ease((t-.19)*1.44));
   model.soil.material.opacity=model.dirty.visible?.6:model.fresh.visible?.35:.13;
  }
  const dusk=s.minute>1100||s.minute<370;
  this.light.intensity=dusk?.65:s.weather==='rain'?1.7:3.86;
  this.fill.intensity=dusk?1.12:1.43;
  this.herd(s,r,p,t);
  const seat=net?.seat||0;
  for(let i=0;i<4;i++){
   const other=net?.players[i],pose=other?.spot==='shed'&&other.pose;
   if(i!==seat&&!pose){if(this.people[i])this.people[i].root.visible=false;continue}
   const h=this.player(i);h.root.visible=true;
   if(i===seat){
    h.root.position.set(u.x,0,u.z);h.root.rotation.y=u.angle;
    this.act(u,h,r,p,t,dt,initial);
   }else{
    const [x,z,angle,pace]=pose;
    const v=barnBounds(x,z);
    h.root.position.lerp(point.set(v.x,0,v.z),initial?1:1-Math.exp(-13*dt));
    h.root.rotation.y=followAngle(h.root.rotation.y,angle,dt);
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
