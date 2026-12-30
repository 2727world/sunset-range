import {makeWorker} from './staff.js';
import {nursingBottle} from './offering.js';
import {mitts} from './workhands.js';
import {staffLine} from '../core/staff.js';
import {appearance} from '../core/wardrobe.js';
import * as T from 'three';
import {makeHuman,makeCow} from './assets.js';
import {barnAct} from './barn-actions.js';
import {box,node} from './food.js';
import {beddingModel,armful,mound} from './bedding.js';
import {timberBarn,fork,barrow} from './shed.js';
import {stallHerd,drinkingNow,barnReport,litter,barnBounds,barnTargets,teammateJob,roomForHelper} from '../core/barn.js';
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
 herd(s,r,p,progress,dt,initial,stroke){
  const slots=animalPlaces,serving=p?.op==='fillTrough';
  const group=drinkingNow(s);
  const wait=!initial&&!serving&&this.cows.some(c=>c?.sip>this.t);
  const guests=stallHerd(s,initial?[]:this.occupants||[],wait?[]:group,slots.length);
  const bottle=s.today.hands?.luz?.goal;
  if(bottle?.op==='milk'){
   // Use the nursing stall closest to the milk crate. Preserve the
   // displaced cow in its original row whenever the calf was visible.
   const at=guests.findIndex(c=>c?.id===bottle.tag);
   if(at>=0)[guests[0],guests[at]]=[guests[at],guests[0]];
   else guests[0]=s.herd.find(c=>c.id===bottle.tag);
  }
  this.occupants=guests.map(c=>c?.id);
  for(let i=0;i<slots.length;i++){
   const c=guests[i];let cow=this.cows[i];
   const key=c&&c.id+'/'+c.breed;
   if(cow&&key!==cow.key){cow.dispose();this.scene.remove(cow.ox);this.cows[i]=cow=null}
   if(!c)continue;
   if(!cow){
    this.cows[i]=cow=makeCow(this.assets.cattle,c);
    coat(cow);cow.key=key;this.scene.add(cow.ox);
   }
   const [side,z]=slots[i],t=this.t;
   cow.animal=c;growth(cow,c);
   if(initial)cow.sip=0;
   if(serving&&progress>.34&&group.includes(c))cow.sip=t+2.25+.75*roll(c.id);
   const drink=(cow.sip||0)>t;
   const interest=drink||Math.sin(t*.617+i*1.416)>.14;
   const k=initial?1:1-Math.exp(-dt*4.7);
   cow.duck=(cow.duck||0)+(Number(interest)-(cow.duck||0))*k;
   cow.drink=(cow.drink||0)+(Number(drink)-(cow.drink||0))*k;
   cow.update(t,0,interest);
   const nursing=bottle?.op==='milk'&&c.id===bottle.tag,rig=cow.rig;
   if(nursing){cow.duck=1;cow.drink=.29}
   const {angle,forward}=stallContact(cow,cow.drink);
   const bow=mix(.054+.048*Math.sin(t*1.51+i),angle,cow.duck)+.009*Math.sin(t*5.61+i);
   const turn=Math.asin(clamp((cow.drink-.29)*.562/forward,-.59,.59));
   // The shoulder turns in the bay, while the rear hooves stay by the divider.
   cow.ox.rotation.y=side*(-pi/2+turn);
   cow.ox.position.set(side*(4.921+Math.cos(turn)*forward),.061,z+.044);
   rig.Head.rotation.set(bow,(1-cow.duck)*.187*Math.cos(t*.54+i),.018*Math.sin(t+i),'YXZ');
   rig.Neck.rotation.x=.916*bow;rig.Head.position.y=1.271-.51*bow;rig.Head.position.z=.908+.11*bow;
  }
  this.barn.dust.value=this.t;
  this.barn.step(s,r,p,progress,this.t,dt,initial,stroke);
 }
 player(i){
  let h=this.people[i];
  if(!h){
   this.people[i]=h=makeHuman(this.assets.rancher,i,true);this.scene.add(h.root);
  }
  return h;
 }
 // Animate coworkers from the same disposable position packets as walking.
 // Only one trolley carries the shared inventory. A second simultaneous
 // scoop uses a separate empty tray till the host confirms both patches.
 colleagues(s,u,net,dt,initial){
  const v=s.today.hands?.luz;
  const visible=net||v?barnTargets(s):[],seat=net?.seat||0;
  const others=[],positions=[u];
  for(let i=0;i<4;i++){
   if(i===seat)continue;
   const person=net?.players[i],pose=person?.spot==='shed'&&person.pose;
   if(!pose){
    const h=this.people[i];
    if(h){h.root.visible=false;if(h.tools)h.tools.group.visible=false;h.at=null}
    continue;
   }
   const h=this.player(i),[x,z,angle,pace]=pose;
   h.wear(appearance(s,i));
   const op=teammateJob(visible,pose);
   // Smooth motion without interpolating the hand past a moving grip.
   const k=initial||!h.at||op?1:1-Math.exp(-14*dt);
   h.at={x:mix(h.at?.x??x,x,k),z:mix(h.at?.z??z,z,k),angle:h.at&&!op?followAngle(h.at.angle,angle,dt):angle,speed:pace*2.9,motion:u.motion};
   const spot=roomForHelper(h.at,positions);positions.push(spot);
   const p=spot.x===h.at.x&&spot.z===h.at.z?op:null;
   h.blend=p?mix(h.blend||0,pose[6],Math.min(1,dt*23)):0;
   others.push({h,i,p,t:h.blend,a:{...h.at,...spot},name:person.name});
  }
  if(v){
   const h=this.nurse??=makeWorker(this.assets.rancher,'luz');
   if(!h.root.parent)this.scene.add(h.root);
   const g=v.goal,busy=!v.paused&&g&&g.left<g.total;
   const spot=roomForHelper(v,positions);
   const here=busy&&spot.x===v.x&&spot.z===v.z;
   const p=here?visible.find(q=>q.op===g.op&&q.i===g.i):null;
   const t=busy?1-g.left/g.total:0;
   const k=initial||!h.at||here?1:1-Math.exp(-dt*17);
   const angle=!initial&&h.at&&!p?followAngle(h.at.angle,v.angle,dt,10):v.angle;
   h.at={x:mix(h.at?.x??spot.x,spot.x,k),z:mix(h.at?.z??spot.z,spot.z,k),angle,speed:0,motion:u.motion};
   const a={...h.at,...roomForHelper(h.at,positions)};
   others.push({h,a,p,t,i:4,nursing:here&&g.op==='milk',name:'露西 · '+staffLine(s,'luz')});
  }else if(this.nurse){
   const h=this.nurse;h.root.visible=false;h.at=null;
   if(h.tools)h.tools.group.visible=false;
  }
  if(this.bottle)this.bottle.grip.visible=false;
  return others;
 }
 coworker(worker,r,dt,initial,beds,cart){
  const {h,p,a,t}=worker;
  h.root.visible=true;
  if(p){
   if(!h.tools){
    const group=node(this.scene);
    h.tools={group,bar:barrow(group),tool:this.tool.clone(),pile:this.pile.clone(),bundle:this.bundle.clone(),
     barn:this.barn,scatter:fragments(group)};
    group.add(h.tools.tool,h.tools.pile,h.tools.bundle);
   }
   const m=h.tools;m.t=this.t;
   const start=initial||!m.group.visible;
   m.group.visible=true;
   barnAct(m,a,h,cart?r:{...r,cart:0,next:'done'},p,t,dt,start,beds);
   if(p.op!=='fork'&&!cart)m.bar.root.visible=false;
   if(p.op!=='takeStraw'&&p.op!=='bedStall')m.bundle.visible=false;
  }else{
   if(h.tools)h.tools.group.visible=false;
   h.root.position.set(a.x,0,a.z);h.root.rotation.y=a.angle;
   h.mitts?.reset();h.rig.Rancher.rotation.x=h.rig.Rancher.position.z=0;
   h.travel(this.t,dt,null,false,worker.nursing?.78:0,true,worker.nursing?.88:0);
   if(worker.nursing&&this.cows[0]){
    const bottle=this.bottle??=nursingBottle(this.scene);
    const nozzle=bottle.grip,head=this.cows[0].rig.Head;
    nozzle.visible=true;
    head.localToWorld(nozzle.position.set(0,-.218,.78));
    nozzle.rotation.set(0,0,pi/2+.59);
    bottle.set(1-t);
    h.mitts??=mitts(h);
    h.rig.Rancher.rotation.x+=.541;h.rig.Rancher.position.z=-.46;
    h.mitts.grip('L',nozzle,0,-.29,-.079,'y');
    h.mitts.grip('R',nozzle,0,-.18,.079,'y');
   }
  }
 }
 step(s,u,net,dt,aspect,motion,initial){
  this.t+=dt;u.motion=motion;
  const r=barnReport(s),beds=litter(s);
  const p=u.action||(u.aligned===false?null:u.near),t=u.progress;
  const others=this.others=this.colleagues(s,u,net,dt,initial);
  const jobs=[{p,t},...others].filter(job=>job.p);
  for(let i=0;i<this.beds.length;i++){
   const model=this.beds[i],q=beds[i];
   model.root.visible=!!q;
   if(!q)continue;
   model.root.position.set(q.x,0,q.z);model.root.rotation.y=i*1.23;
   model.dirty.visible=q.op==='fork';
   const job=jobs.find(w=>w.p.i===i),amount=job?.t||0;
   model.fresh.visible=q.op==='done'||q.op==='bedStall'&&amount>.41;
   if(model.dirty.visible){
    const lift=ease((amount-.27)*2.15);
    model.dirty.scale.set(1-.86*lift,1-.99*lift,1-.81*lift);
   }
   if(model.fresh.visible)model.fresh.scale.setScalar(q.op==='done'?1:ease((amount-.419)*1.97));
   model.soil.material.opacity=model.dirty.visible?.6:model.fresh.visible?.35:.13;
  }
  const dusk=s.minute>1100||s.minute<370;
  this.light.intensity=dusk?.65:s.weather==='rain'?1.7:3.86;
  this.fill.intensity=dusk?1.12:1.43;
  const fill=jobs.find(w=>w.p.op==='fillTrough'),pump=jobs.find(w=>w.p.op==='pumpWell');
  this.herd(s,r,fill?.p,fill?.t||0,dt,initial,pump?.t||0);
  const h=this.player(net?.seat||0);h.wear(appearance(s,net?.seat||0));h.root.visible=true;
  if(h.tools)h.tools.group.visible=false;
  const owner=jobs.find(w=>w.p.op==='tipCart')||jobs.find(w=>w.p.op==='fork');
  const remote=!!owner?.h;
  const busy=others.map(o=>o.a);
  barnAct(this,u,h,remote?{...r,cart:0,next:'done'}:r,p,t,dt,initial,others.length?[...beds,...busy]:beds);
  if(remote&&p?.op!=='fork')this.bar.root.visible=false;
  if(r.straw===0&&others.some(o=>o.p?.op==='takeStraw'))this.bundle.visible=false;
  for(const other of others)this.coworker(other,r,dt,initial,[...beds,u,...busy.filter(v=>v!==other.a)],other===owner);
  this.rosette.visible=!!net;this.rosette.position.set(u.x,.045,u.z);
  this.pt.visible=!!p;
  if(p){
   this.pt.position.set(p.x,.064,p.i!=null?p.z:p.z+.58);this.pt.scale.setScalar(1+.058*Math.sin(this.t*4.7));
   this.pt.material.color.set(t>0?0x9ff5c0:0xffe49b);
  }
  this.wp.visible=!!u.goal;if(u.goal)this.wp.position.set(u.goal.x,.048,u.goal.z);
  const camera=this.camera,small=aspect<1;
  const pullback=(small?Math.min(1.62,.83/aspect):aspect>1.97?.94:1);
  const weight=small?.94:.69,lean=p?.i!=null?.37:.15;
  const side=p?.op==='tipCart'?2.56:p?.op==='pumpWell'?-2.3:p?.op==='fillTrough'?1.64:0;
  const x=u.x*weight+((p?.x??u.x)-u.x)*lean;
  const z=u.z-(small?.43:.95)+((p?.z??u.z)-u.z)*.37;
  const k=initial||!motion?1:1-Math.exp(-5.8*dt);
  camera.aspect=aspect;camera.fov=small?61:51;
  this.scene.fog.density=mix(this.scene.fog.density,u.wide?(small?.011:.018):.027,k);
  if(u.wide){
   // Fit the near row of patches as well as all four fixtures. In portrait
   // mode keeping the follow target at the worker's feet hides half the barn.
   const span=Math.max(10.84,2.38+4.26/(aspect*Math.tan(camera.fov*pi/360)));
   camera.position.lerp(point.set(0,.764*span+.48,.645*span+.19),k);
   this.aim.lerp(point.set(0,.48,.19),k);
  }else{
   camera.position.lerp(point.set(x+.24+side,3.59*pullback+.29,z+4.98*pullback),k);
   this.aim.lerp(point.set(x,.66,z),k);
  }
  camera.lookAt(this.aim);
  camera.updateProjectionMatrix();camera.updateMatrixWorld();
 }
}
