import * as T from 'three';
import {node} from './food.js';
import {hayfield,vegetablePatch} from './plots.js';
import {tractor} from './tractor.js';
import {plotX,plotZ,gardenAt} from '../core/farm.js';
import {followAngle} from '../core/steering.js';

const {PI}=Math;
function seat(h,t,x,z,yaw){
 h.update(t,0,0,true);h.root.visible=true;
 h.root.position.set(x,.912,z);h.root.rotation.y=yaw;
 h.root.translateZ(-.413);
 h.dress();h.rig.Face.rotation.x=.108;
 for(const side of ['L','R']){
  h.rig['Arm'+side].rotation.x=-.912;
  h.rig['Elbow'+side].rotation.x=-.664;
  h.rig['Shin'+side].rotation.x=1.414;
 }
}
export class Farmland{
 constructor(w){
  this.world=w;this.parent=node(w.scene);
  this.field=hayfield(this.parent,w.atm.U);
  this.garden=vegetablePatch(this.parent);
  this.rigs=[];this.drivers=new Set();
 }
 step(s,u,dt,net,motion){
  const w=this.world,cam=w.camera,t=w.clock;
  const driving=u?.kind==='tractor',plot=u?.kind==='garden';
  for(const h of this.drivers){
   if(h!==w.player&&!w.partners.has(w.people.indexOf(h)))h.root.visible=false;
  }
  this.drivers.clear();
  // Allow the camera frustum to cull individual plots. Hiding the whole
  // farm at a fixed x position also hid remote drivers across the road.
  if(plot)u.portrait=cam.aspect<.79;
  this.field(s.farm);this.garden(s,t,u);
  const local=net?.seat||0;
  let seen=false;
  for(const rig of this.rigs)if(rig)rig.root.visible=false;
  for(let i=0;i<4;i++){
   const mine=i===local,p=net?.players[i],h=w.people[i];
   if(!h||(mine?!driving:p?.spot!=='tractor'||!p.pose))continue;
   seen=true;
   const rig=this.rigs[i]??=tractor(this.parent);
   const x=mine?u.x:p.pose[0],z=mine?u.z:p.pose[1],angle=mine?PI+u.yaw:p.pose[2];
   rig.drive(x,z,angle,mine?u.speed:p.pose[3]*2.3,mine?u.turn:0,mine?u.low:true,mine?u.hit:false,dt,t,motion);
   if(mine||Math.hypot(x-w.person.x,z-w.person.z)>1.1){seat(h,t,x,z,angle);this.drivers.add(h)}
   else rig.root.visible=false;
  }
  if(!seen){
   const rig=this.rigs[0]??=tractor(this.parent);
   rig.drive(plotX(0),3.47,PI,0,0,false,false,dt,t,false);
  }
  if(!u)return;
  const a=cam.aspect,focus=new T.Vector3();
  if(plot){
   w.player.root.visible=false;
   if(u.hands){
    const [x,z]=gardenAt(u.i),phone=a<.79;
    focus.set(x,.41,z);
    const d=phone?Math.max(3.27,1.86/a):Math.max(2.92,2.98/a);
    cam.position.set(x+(phone?d*.474:0),.41+d*(phone?.881:.827),z+(phone?0:d*.563));
   }else if(a<.82){
    // Put the long axis of the plot along the phone rather than shrinking
    // the six planting beds into a thin strip across the screen.
    const d=Math.max(12.94,5.438/a);
    focus.set(20.81,.25,7.996);cam.position.set(focus.x+d*.289,d*.957+.25,focus.z);
   }else{
    const distance=Math.max(6.91,9.13/a);
    focus.set(20.24,.25,8.32);
    cam.position.set(focus.x,distance*.836+.28,focus.z+distance*.548);
   }
  }else if(u.wide){
   const distance=Math.max(17.4,10.22/a);
   focus.set(24.454,0,-5.193);
   cam.position.set(focus.x,distance*.972,focus.z+distance*.236);
  }else{
   const heading=u.follow=motion?followAngle(u.follow,u.yaw,dt,11):u.yaw;
   const ahead=new T.Vector3(-Math.sin(heading),0,-Math.cos(heading));
   const scale=Math.max(1,.69/a);
   const pos=new T.Vector3(u.x,.24,u.z);
   const high=u.showBundle>=0;
   focus.copy(pos).addScaledVector(ahead,high?.563:2.19);
   cam.position.copy(pos).addScaledVector(ahead,-(high?2.82:3.74)*scale);
   cam.position.y=(high?3.97:4.28)*scale;
   if(high){
    const bale=this.balePoint(s,u.showBundle);
    focus.lerp(bale,.48);
   }
  }
  cam.lookAt(focus);cam.updateMatrixWorld();
  w.light(s.minute,s.weather,t);
 }
 balePoint(s,i){
  return new T.Vector3(plotX(i),.94,plotZ(s.farm.rows[i].end));
 }
}
