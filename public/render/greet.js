import * as T from 'three';
import {clamp} from '../core/catalog.js';
import {nature} from '../core/friend.js';
import {heightAt,dist} from '../core/range.js';
import {greeting,strokes,stature} from '../core/greet.js';
import {portraitCast,clearPortrait,handSide} from './portrait.js';
import {plantFeet} from './feet.js';
import {reach} from './reach.js';
const pi=Math.PI;
export function resetReach(actor){
 if(!actor.reaching)return;
 actor.reaching=false;actor.palm=0;actor.rig.Rancher.position.x=0;
 for(const part of ['ArmR','ArmL','ElbowR','ElbowL','ThighR','ThighL','HandR','HandL'])actor.rig[part].rotation.set(0,0,0);
 actor.rig.Rancher.rotation.x=0;actor.rig.Rancher.position.z=0;
}
export function meet(renderer,s,seat,t,dt){
 const p=s.outing;
 renderer.greetAim=renderer.petPoints=null;
 for(const [i,r] of p.riders.entries())if(r?.hello){
  const {h,c,v,ready,gap}=greeting(s,i);
  const actor=renderer.riders[i],cow=renderer.cows.get(v.id),ox=cow.rig;
  const ha=actor.rig,hip=ha.Rancher,size=stature(c);
  actor.reaching=true;
  const wait=p.time-h.since,pet=p.time-h.last;
  actor.palm=(actor.palm||0)+(Number(ready)-(actor.palm||0))*(1-Math.exp(-dt*8.3));
  const close=actor.palm,small=clamp((.95-size)*2.7,0,1),bend=clamp(1-gap*.56,0,1)*small;
  const relax=h.n>=strokes,stroke=h.n&&pet<.67?Math.sin(pet*pi/.67):0;
  const profile=nature(c),affection=!!h.found&&relax;
  const spot=h.spot??profile.spot,correct=spot===profile.spot;
  const tilt=relax?Math.sin(t*2.4)*(affection?.113:.063):0;
  const ask=[.18,.035,-.108][profile.spot];
  const nod=ask*(1-.44*stroke)+(correct?.066:0)*stroke;
  const bow=.088+.034*Math.sin(t*1.73)+.027*stroke-.075*small+.078*(size-1)+tilt+nod;
  if(close>.01){
   ox.Head.rotation.y=ox.Head.rotation.y*(1-close)-.241*close;
   ox.Head.rotation.x+=(bow-ox.Head.rotation.x)*close;
   ox.Head.rotation.z=close*(.038+stroke*(correct?.173:.076)+tilt);
   ox.Head.position.y+=(1.271-.45*bow-ox.Head.position.y)*close;
   // Measure in the handler’s frame. Hill pitch moves a tall animal's
   // muzzle forward, and banking across the slope moves it sideways.
   const inFront=(x,y,z)=>actor.root.worldToLocal(ox.Head.localToWorld(new T.Vector3(x,y,z)));
   const high=clamp(inFront(0,.304,.341).y-1.51,0,.39)*close;
   ox.Head.rotation.x+=high*.86;
   ox.Head.position.y-=high*.45;
   const snout=inFront(0,-.204,.714);
   const side=.229+.183*size-.46*clamp(snout.z-.22,0,.56);
   ox.Head.rotation.y-=clamp((side-snout.x)/(.671*size),-.214,.488)*close;
   ox.Neck.rotation.x=ox.Head.rotation.x*.93;
   for(const side of ['L','R']){
    if(stroke>(correct?.11:.42)||relax&&Math.sin(t*2.3)<(affection?.48:-.3)){
     ox['Blink'+side].visible=true;ox['Blink'+side].scale.y=1;
    }
    ox['Ear'+side].rotation.z+=(side==='L'?1:-1)*(.151*close+stroke*.174+.083*Number(affection)*Math.cos(7*t));
   }
  }
  // Lower the hips for a calf, keeping the boots planted with bent knees.
  const flex=.86*bend;
  hip.rotation.y=-.061*close;hip.position.x=-.018*close;
  ha.Face.rotation.x=.065+.26*bend+.04*Math.sin(t*2);
  ha.Face.rotation.y=.19*close;
  // Points along the forehead contour, in local coordinates of the moving
  // head joint. Raising the head, walking on a slope and growing up move
  // the touch targets and the hand by the same transformation.
  const zones=[
   [-.071,.304,.341,.47],[-.066,.226,.439,.94],[-.041,.025,.542,1.064]
  ];
  if(c.breed==='highland')for(const v of zones){v[1]+=.024;v[2]+=.042}
  const world=([x,y,z])=>ox.Head.localToWorld(new T.Vector3(x,y,z));
  const [x,y,z,a]=zones[spot];
  const d=.031*stroke;
  const skin=world([x+.047*stroke,y-d*Math.sin(a),z+d*Math.cos(a)]);
  if(i===seat){
   renderer.greetAim=skin;renderer.petPoints=zones.map(world);
  }
  const palm=ox.Head.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromRotationMatrix(
   new T.Matrix4().makeBasis(new T.Vector3(0,Math.cos(a),Math.sin(a)),new T.Vector3(0,-Math.sin(a),Math.cos(a)),new T.Vector3(1,0,0))));
  // Aim the centre of the inner palm, keeping the fingertips tangent to
  // the fur. Solve the wrist rather than forcing the elbow through it.
  const wrist=skin.clone().sub(new T.Vector3(-.032,-.064,.016).applyQuaternion(palm));
  const wave=.072*Math.sin(wait*6.4);
  let lean=.047+.112*bend;
  const limit=ha.ElbowR.position.length()+ha.HandR.position.length()-.004;
  let hand;
  for(let adjust=0;adjust<4;adjust++){
   hip.rotation.x=lean;
   hip.position.z=-.897*Math.sin(lean);hip.position.y=.897*(1-Math.cos(lean))-.78*(1-Math.cos(flex))-.036;
   hand=hip.worldToLocal(wrist.clone());
   const lack=hand.distanceTo(ha.ArmR.position)-limit;
   if(lack<.001||lean>=.46)break;
   lean=Math.min(.46,lean+2.12*lack*close);
  }
  // Transfer weight onto the leading foot instead of stretching a bone.
  // Knees compensate for this shift; the boots stay on their footprints.
  const shift=hand.clone().sub(ha.ArmR.position);
  const extra=clamp(shift.length()-limit,0,.226)*close;
  if(extra>.0001){
   shift.normalize().applyQuaternion(hip.quaternion).multiplyScalar(extra);
   hip.position.x+=shift.x;hip.position.z+=shift.z;
   hip.position.y+=Math.min(shift.y,0)-extra*extra*.66;
   hand=hip.worldToLocal(wrist.clone());
  }
  plantFeet(actor,heightAt,.126);
  const angle=hip.getWorldQuaternion(new T.Quaternion()).invert().multiply(palm);
  const rotation=new T.Quaternion().slerp(angle,close);
  reach(ha,'R',.254+(hand.x-.254)*close,(1.24+wave)*(1-close)+hand.y*close,.479*(1-close)+hand.z*close,rotation);
  reach(ha,'L',-.29,.896,.134+.04*Math.sin(t*2.36));
 }
}
export function greetView(renderer,p,r,aspect){
 const v=p.herd.find(o=>o.id===r.hello.tag),cam=renderer.camera;
 const a=renderer.riders[p.riders.indexOf(r)].root.position,b=renderer.cows.get(v.id).ox.position;
 const portrait=aspect<.92,gap=dist(a,b);
 const actor=renderer.riders[p.riders.indexOf(r)];
 const size=renderer.cows.get(v.id).ox.scale.y,close=actor.palm||0;
 const target=new T.Vector3().lerpVectors(a,b,portrait?.317:.38);
 target.y+=1.046*Math.min(1,.4+.67*size);
 if(renderer.petPoints)target.lerp(renderer.petPoints[1],.46*close);
 const full=Math.max(portrait?2.02/aspect:3.65,(gap*.62+1.01)/(Math.min(aspect,1.39)*(portrait?.467:.38)));
 const tight=portrait?Math.max(2.72,1.948/aspect):Math.max(2.91,3.19*size);
 const radius=full*(1-close)+close*tight;
 const cast=portraitCast(renderer,v.id,actor);
 if(renderer.browTime!==r.hello.since||renderer.greetTag!==v.id||!renderer.ready){
  renderer.greetTag=v.id;renderer.browTime=r.hello.since;
  renderer.viewHand=handSide(cast,r,target,tight);
 }
 const direction=renderer.viewHand+(renderer.pan||0);
 const x=target.x+Math.sin(direction)*radius,z=target.z+Math.cos(direction)*radius;
 const h=target.y+.19*radius+.027*radius*Math.max(0,gap-2)+(renderer.tilt||0)*2;
 cam.position.set(x,Math.max(heightAt(x,z)+.5,h),z);
 cam.fov=portrait?49:39;
 cam.lookAt(target);
 clearPortrait(renderer,cast,target);
}
