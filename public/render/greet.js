import * as T from 'three';
import {clamp} from '../core/catalog.js';
import {heightAt,dist} from '../core/range.js';
import {greeting,strokes,stature} from '../core/greet.js';
import {reach} from './reach.js';
const pi=Math.PI;
export function resetReach(actor){
 if(!actor.reaching)return;
 actor.reaching=false;actor.palm=0;
 for(const part of ['ArmR','ArmL','ElbowR','ElbowL','ThighR','ThighL'])actor.rig[part].rotation.set(0,0,0);
 actor.rig.Rancher.rotation.x=0;actor.rig.Rancher.position.z=0;
}
export function meet(renderer,s,seat,t,dt){
 const p=s.outing;
 renderer.greetAim=null;
 for(const [i,r] of p.riders.entries())if(r?.hello){
  const {h,c,v,ready,gap}=greeting(s,i);
  const actor=renderer.riders[i],cow=renderer.cows.get(v.id),ox=cow.rig;
  const ha=actor.rig,hip=ha.Rancher,size=stature(c);
  actor.reaching=true;
  const wait=p.time-h.since,pet=p.time-h.last;
  actor.palm=(actor.palm||0)+(Number(ready)-(actor.palm||0))*(1-Math.exp(-dt*8.3));
  const close=actor.palm,small=clamp((.95-size)*2.7,0,1),bend=clamp(1-gap*.56,0,1)*small;
  const relax=h.n>=strokes,stroke=h.n&&pet<.67?Math.sin(pet*pi/.67):0;
  const tilt=relax?Math.sin(t*2.4)*.076:0;
  const bow=.041+.034*Math.sin(t*1.73)+.087*stroke-.075*small+.078*(size-1)+tilt;
  if(close>.01){
   ox.Head.rotation.y*=1-.815*close;
   ox.Head.rotation.x+=(bow-ox.Head.rotation.x)*close;
   ox.Head.rotation.z=close*(.055+stroke*.125+tilt);
   ox.Head.position.y+=(1.271-.45*bow-ox.Head.position.y)*close;
   ox.Neck.rotation.x=ox.Head.rotation.x*.93;
   for(const side of ['L','R']){
    if(stroke>.25||relax&&Math.sin(t*2.3)<-.3){
     ox['Blink'+side].visible=true;ox['Blink'+side].scale.y=1;
    }
    ox['Ear'+side].rotation.z+=(side==='L'?1:-1)*(.151*close+stroke*.174);
   }
  }
  // Lower the hips for a calf, keeping the boots planted with bent knees.
  const flex=.66*bend;
  hip.position.y=-.78*(1-Math.cos(flex));
  hip.rotation.x=.069+.14*bend;
  hip.position.z=-.075*bend;
  ha.Face.rotation.x=.065+.26*bend+.04*Math.sin(t*2);
  ha.Face.rotation.y=-.037;
  for(const side of ['L','R']){
   ha['Thigh'+side].rotation.x=-flex-hip.rotation.x;
   ha['Shin'+side].rotation.x=2*flex;
  }
  const brow=ox.Head.localToWorld(new T.Vector3(-.064+.052*stroke,.216-.043*stroke,.408+.128*stroke));
  if(i===seat)renderer.greetAim=brow.clone();
  const hand=hip.worldToLocal(brow);
  const wave=.072*Math.sin(wait*6.4);
  reach(ha,'R',.254+(hand.x-.254)*close,(1.24+wave)*(1-close)+hand.y*close,.479*(1-close)+hand.z*close);
  reach(ha,'L',-.29,1.019,.304+.04*Math.sin(t*2.36));
 }
}
function frameSide(p,r,v){
 const mx=(v.x+r.x)/2,mz=(v.z+r.z)/2;
 let best=Infinity,bearing=r.angle+pi*.52;
 const nearby=p.herd.filter(c=>c!==v);
 for(const rider of p.riders)if(rider){
  if(rider!==r)nearby.push(rider);
  if(rider.horse)nearby.push(rider.horse);
 }
 for(const offset of [.51,.585,.43,-.49,-.61,.721,-.726,.32]){
  const angle=r.angle+pi*offset,s=Math.sin(angle),c=Math.cos(angle);
  let penalty=Math.abs(offset-.51)*.47;
  for(const b of nearby){
   const depth=(b.x-mx)*s+(b.z-mz)*c;
   if(depth<-.35||depth>5.8)continue;
   penalty+=Math.max(0,2.19-Math.abs((b.x-mx)*c-(b.z-mz)*s))*(depth>0?1.6:.38);
  }
  if(penalty<best){best=penalty;bearing=angle}
 }
 return bearing;
}
export function greetView(renderer,p,r,aspect){
 const v=p.herd.find(o=>o.id===r.hello.tag),cam=renderer.camera;
 const a=renderer.riders[p.riders.indexOf(r)].root.position,b=renderer.cows.get(v.id).ox.position;
 const portrait=aspect<.92,gap=dist(a,b);
 const target=new T.Vector3().lerpVectors(a,b,.38);
 target.y+=1.046*Math.min(1,.4+.67*renderer.cows.get(v.id).ox.scale.y);
 if(renderer.browTime!==r.hello.since){
  renderer.browTime=r.hello.since;renderer.viewHand=frameSide(p,r,v);
 }
 const direction=renderer.viewHand+(renderer.pan||0);
 const radius=Math.max(portrait?2.02/aspect:3.65,(gap*.62+1.01)/(Math.min(aspect,1.39)*(portrait?.467:.38)));
 const x=target.x+Math.sin(direction)*radius,z=target.z+Math.cos(direction)*radius;
 const h=target.y+.19*radius+.027*radius*Math.max(0,gap-2)+(renderer.tilt||0)*2;
 cam.position.set(x,Math.max(heightAt(x,z)+.5,h),z);
 cam.fov=portrait?49:39;
 cam.lookAt(target);
}
