import * as T from 'three';
import {clamp} from '../core/catalog.js';
import {heightAt} from '../core/range.js';
import {saddleTime} from '../core/horse.js';
import {bendLeg} from './feet.js';
import {reach} from './reach.js';

const {sin,cos,PI}=Math,keys=['L','R'];
const mix=(a,b,f)=>a+(b-a)*f;
function smooth(t,a,b){
 const q=clamp((t-a)/(b-a),0,1);return q*q*(3-2*q);
}
const vector=(x,y,z)=>new T.Vector3(x,y,z);
const angle=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'));
// The outside boot travels behind the cantle and *over* the bedroll.
// A smooth track in saddle coordinates works for either flank and in reverse.
const over=new T.CatmullRomCurve3([
 vector(.801,.125,-.296),vector(.839,.469,-.527),vector(.791,1.041,-.732),
 vector(.534,1.581,-.823),vector(.083,1.866,-.838),
 vector(-.513,1.813,-.696),vector(-.611,1.317,-.377),vector(-.504,.997,.005)
]);
// The loaded iron moves out from the horse by the width of the rider's
// boot. A separate length of double leather joins it to the saddle skirt.
const hangers=new WeakMap();
const leather=new T.MeshStandardMaterial({color:0x552d1a,roughness:.62});
const strap=new T.BoxGeometry(.066,1,.021),vertical=vector(0,1,0);
function hanger(ring,sign){
 let line=hangers.get(ring);
 if(!line){
  line=new T.Mesh(strap,leather);
  line.castShadow=line.receiveShadow=true;
  ring.parent.add(line);hangers.set(ring,line);
 }
 const a=vector(.397*sign,-.23,.168);
 const b=vector(-.01*sign,.051,0).applyQuaternion(ring.quaternion).add(ring.position);
 line.position.lerpVectors(a,b,.5);line.scale.y=a.distanceTo(b)+.009;
 line.quaternion.setFromUnitVectors(vertical,a.sub(b).normalize());
}
function footrest(ring,boot,sign,t,free){
 // Centre the leather tread directly below the rubber forefoot lugs.
 ring.rotation.set(free,0,0);
 ring.position.set(.43*sign,-.459,.139);
 if(!t)return hanger(ring,sign);
 const at=ring.parent.worldToLocal(boot.localToWorld(vector(0,-.108,.106)));
 const q=ring.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(boot.getWorldQuaternion(new T.Quaternion()));
 at.sub(vector(-sign*.01,-.165,-.013).applyQuaternion(q));
 ring.quaternion.slerp(q,t);ring.position.lerp(at,t);
 hanger(ring,sign);
}
// All attachment points live in the Mustang frame, so bobbing and banking
// cannot separate the rider, stirrups and reins on sloping ground.
export function ridePose(mount,h,actor,p,phase,gait,canter){
 const {Mustang:body}=mount,rig=actor.rig,hip=rig.Rancher,root=actor.root;
 const riding=h.mode==='ride',rise=clamp((p.time-h.at)/saddleTime,0,1);
 const f=riding?1:h.mode==='up'?rise:h.mode==='down'?1-rise:0;
 const wave=phase*2*PI;
 if(!f){
  for(const [i,key] of keys.entries()){
   const sign=i?1:-1;
   footrest(mount['Stirrup'+key],null,sign,0,gait*.24*sin(wave+sign));
  }
  return 0;
 }
 const d=h.side,seat=smooth(f,.619,.86),pivot=smooth(f,0,.249);
 const push=smooth(f,.304,.613),arc=smooth(f,.525,.894);
 const turn=pivot*(1-smooth(f,.376,.817));
 const step=smooth(f,.046,.37),start=1-step;
 const tilt=smooth(f,.019,.296)*(1-smooth(f,.644,.972));
 const foot=vector(0,0,0);
 if(!riding){
  foot.set(h.footX??h.x+d*1.09*cos(h.angle),0,h.footZ??h.z-d*1.09*sin(h.angle));
  foot.y=heightAt(foot.x,foot.z);
  body.worldToLocal(foot);
  // A previous version could save before the horse had turned sideways.
  if(foot.x*d<.69||Math.abs(foot.z)>.47)foot.set(d*1.054,0,0);
 }
 const x=mix(foot.x,d*.742,step)*(1-arc)-d*.308*smooth(f,.453,.636)*(1-arc);
 const z=mix(mix(foot.z,-.172,step),-.057,arc);
 const centre=mix(foot.y+.884,.872,step)+.842*push-.086*seat+.009*gait*seat*(1+sin(2*wave));
 const slope=.362*tilt+seat*(.049+.086*canter+.022*gait*sin(wave));
 const heading=-d*1.478*turn;
 const bank=d*(.056*tilt+.063*sin(PI*arc));
 // Turn about the hips. The boots remain independent targets.
 root.quaternion.copy(body.getWorldQuaternion(new T.Quaternion()));
 root.position.copy(body.localToWorld(vector(x,0,z)));
 hip.rotation.set(slope,heading,bank,'YXZ');
 hip.position.set(0,centre,0).sub(vector(0,.897*hip.scale.y,0).applyQuaternion(hip.quaternion));
 actor.shadow.visible=f<.3;
 hip.updateWorldMatrix(true,false);
 const frame=hip.getWorldQuaternion(new T.Quaternion()).invert();
 const yaw=root.getWorldQuaternion(new T.Quaternion());
 const far=clamp((f-.297)/.692,0,1),sweep=sin(PI*far);
 const farFoot=over.getPoint(far);
 for(const [i,key] of keys.entries()){
  const sign=i?1:-1,first=sign===d;
  const thigh=rig['Thigh'+key],shin=rig['Shin'+key],boot=rig['Boot'+key];
  thigh.position.x=sign*(.094+.053*push);
  const target=vector(foot.x+.094*sign,foot.y+.126,foot.z);
  let pitch=0,roll=0,point=0,pole;
  if(first){
   const inIron=smooth(f,.09,.351);
   const lift=sin(inIron*PI);
   target.lerp(vector(d*.504,.997,.005),inIron);
   target.x+=lift*d*.074;target.y+=lift*.129;target.z+=lift*.124;
   pitch=-.096*inIron-.25*lift;point=-d*.772*lift;
   pole=vector(sign*mix(.14,2.22,push),.044,1);
  }else{
   target.lerp(vector(d*farFoot.x,farFoot.y+foot.y*start,farFoot.z),smooth(f,.061,.287));
   pitch=-.096*far+1.08*sweep;
   roll=sign*.926*sweep;point=heading*.37;
   const above=smooth(f,.437,.62)*(1-smooth(f,.766,.903));
   pole=vector(sign*mix(.132,2.22,arc)*(1-above),above*2.36,1-.83*above);
  }
  const facing=yaw.clone().multiply(angle(pitch,point,roll));
  bendLeg(thigh,shin,boot,hip,frame,yaw,body.localToWorld(target),facing,sign,pole);
  const grip=first?smooth(f,.245,.353):smooth(f,.896,.99);
  footrest(mount['Stirrup'+key],boot,sign,grip,0);
  const hold=smooth(f,.033,.25),draw=smooth(f,.632,.984);
  const hand=rig['Hand'+key];
  const near=hip.worldToLocal(body.localToWorld(vector(d*(.182+.277*(1-smooth(f,.171,.298))),1.667,first?.228:-.217)));
  const gripAt=near.lerp(hip.worldToLocal(body.localToWorld(
   vector(sign*.139,1.853+.017*gait*sin(wave),.421+.057*canter))),draw);
  const neutral=hip.worldToLocal(hand.getWorldPosition(new T.Vector3()));
  const rotation=frame.clone().multiply(yaw).multiply(angle(-.46-.721*draw,heading*.46,sign*.15));
  const palm=vector(-sign*.018,-.077,.018).applyQuaternion(rotation);
  const wrist=neutral.lerp(gripAt.sub(palm),hold);
  reach(rig,key,wrist.x,wrist.y,wrist.z,rotation);
 }
 rig.Face.rotation.x+=.116*tilt;
 return smooth(f,.682,.969);
}
