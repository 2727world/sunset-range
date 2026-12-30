import {speakingPose} from '../voice.js';
import * as T from 'three';
import {people,clamp} from '../core/catalog.js';
import {approach,lineUp,diningRoom,toBooth,crossingTime,walkOver} from '../core/diner.js';
import {floorAt} from '../core/sight.js';
import {makeHuman,batchStatic} from './assets.js';
import {bendLeg,footprint} from './feet.js';
import {mat,node,disc,box,oval,rim} from './food.js';

const roster=Object.keys(people),lerp=(x,y,k)=>x+(y-x)*k;
function dinner(){
 const g=node(),cream=mat(0xffecd4,.26),blue=mat(0x206563,.35);
 disc(g,0,.007,0,.123,.014,cream);
 rim(g,0,.014,0,.119,.006,cream);
 rim(g,0,.019,0,.11,.0019,blue);
 // A paper-wrapped parcel keeps the order warm on the booth table.
 box(g,0,.052,0,.144,.071,.134,0xf4d4aa,.024);
 oval(g,0,.084,0,.069,.021,.065,0xf4d4aa);
 box(g,0,.063,0,.044,.083,.136,0xc53d22,.008);
 for(const j of [-1,1])box(g,j*.015,.105,0,.002,.001,.115,cream);
 disc(g,0,.106,0,.017,.0016,cream,18);
 const cup=node(g,.481,0,0),x=0;
 disc(cup,x,.005,0,.054,.009,blue);
 disc(cup,x,.069,0,.04,.122,cream);
 for(const y of [.042,.103])rim(cup,x,y,0,.04,.0018,blue,24);
 rim(cup,x,.131,0,.039,.003,cream,28);
 disc(cup,x,.129,0,.036,.002,mat(0x2e1a11,.17));
 rim(cup,x,.074,-.044,.026,.005,cream,24).rotation.set(0,Math.PI/2,0);
 return batchStatic(g);
}

// Lower the hips onto the actual seat, plant the soles under the table
// and preserve both leg lengths across all eight builds.
export function sitAtBooth(h,v,t){
 const {root,rig}=h,k=v.sit,sy=root.scale.y;
 const hip=rig.Rancher;
 h.update(t,0,0,true);
 hip.scale.y=1;
 hip.position.y=lerp(-.018,(.652+.115*sy-.153)/sy-.897,k);
 const yaw=root.getWorldQuaternion(new T.Quaternion());
 const frame=hip.getWorldQuaternion(new T.Quaternion()).invert();
 for(const side of ['L','R']){
  const dir=side==='R'?1:-1;
  const pitch=k*(.59+(1-sy)*2.81+dir*.029+.48*(root.scale.z-1));
  const foot=footprint(root,null,dir*.113,k*(.439+dir*.009)/root.scale.z,pitch,true);
  bendLeg(rig['Thigh'+side],rig['Shin'+side],rig['Boot'+side],hip,frame,yaw,foot.target,foot.facing,dir);
  const reach=.026*Math.sin(t*1.17+dir)*v.slide;
  rig['Arm'+side].rotation.set(lerp(-.139,-.723+1.12*(root.scale.z-1)+reach,k),0,dir*(.045+.154*k));
  rig['Elbow'+side].rotation.x=lerp(-.177,-.979-1.47*(root.scale.z-1)-reach,k);
 }
 rig.Face.rotation.x+=.171+.084*Math.sin(t*1.11);
 rig.Face.rotation.y+=.109*Math.sin(.6*t);
}
function atCounter(h,v,t,s,animate){
 const {rig}=h,k=v.stop;
 if(s.review&&h.served==null)h.served=t;
 const reaction=h.served==null?-1:t-h.served;
 const glance=animate&&reaction>=0?Math.exp(-1.57*(reaction-.63)**2):0;
 h.travel(t,v.snap?0:v.dt,floorAt,true,0,!s.review||s.review.accepted,glance);
 rig.Face.rotation.x+=k*.044+v.nod*.17;
 rig.ElbowL.rotation.x-=k*.408+v.nod*.159;
 rig.ElbowR.rotation.x-=k*.56;
 // The hand rises on approach and is back below shoulder height before
 // the counter. Keep wrists clear of the pencil, plates and service bell.
 const hi=v.wave;
 if(hi>0){
  rig.ArmR.rotation.x=lerp(rig.ArmR.rotation.x,-1.05,hi);
  rig.ArmR.rotation.z=lerp(rig.ArmR.rotation.z,.63,hi);
  rig.ElbowR.rotation.x=lerp(rig.ElbowR.rotation.x,-1.937,hi);
  rig.ElbowR.rotation.z=lerp(0,.11+.158*Math.sin(t*12),hi);
  rig.HandR.rotation.z=.24*hi*Math.cos(t*12);
 }else rig.HandR.rotation.z=0;
 if(animate&&reaction>1){
  const q=reaction-1,reply=Math.sin(q*7.78)*Math.exp(-q*1.65);
  if(s.review.accepted)rig.Face.rotation.x+=reply*.189;
  else rig.Face.rotation.y+=reply*.347;
 }
}
function place(h,v){
 h.root.position.set(v.x,floorAt(v.x,v.z),v.z);
 h.root.rotation.y=v.yaw;
}
function assign(w,s,t){
 const current=s.ticket?.person||s.review?.person;
 const key=s.state==='open'?[s.day,s.today.scores.length-Number(!!s.review),current].join('/'):'';
 if(w.guestKey===key)return;
 w.guestKey=key;
 const old=new Map(w.guests.map(h=>[h.id,h]));
 w.guests=diningRoom(s).map(info=>{
  const h=old.get(info.id)||makeHuman(w.assets.rancher,roster.indexOf(info.id));
  const moving=info.kind!==h.kind;
  if(!h.root.parent)w.scene.add(h.root);
  if(moving){h.opener=undefined;h.time=t;h.served=null;h.cycle=null;h.rig.HandR.rotation.z=0}
  Object.assign(h,info);
  old.delete(info.id);return h;
 });
 for(const h of old.values()){h.root.removeFromParent();h.dispose()}
 if(w.meals)for(const meal of w.meals)meal.visible=false;
}
export function visitors(w,s,dt,animate){
 const t=w.clock;
 assign(w,s,t);
 const walking=[];
 w.crossing=null;
 if(animate&&s.awaitGuest&&w.guests[0]?.first&&!s.review){
  const first=w.guests[0],truck=w.truck?.position;
  if(first.opener===undefined)first.opener=!truck||Math.abs(truck.x)>5.94||truck.z<18;
  if(first.opener&&t-first.time<crossingTime)w.crossing=walkOver(false,t-first.time);
 }
 for(const h of w.guests){
  const freeze=!animate||s.review,stamp=animate?t:0;
  if(w.crossing){
   place(h,walkOver(h.kind==='queue',t-h.time));h.travel(stamp,dt,floorAt,true);
   h.walkingOver=true;continue;
  }
  const age=freeze?10:t-h.time-(w.guests[0].opener&&h.first?crossingTime:0);
  if(h.walkingOver){h.cycle=null;h.walkingOver=false}
  const snap=!!freeze&&!h.settled;
  h.settled=!!freeze;
  if(h.kind==='till'){
   const v=approach(h.first,age);place(h,v);
   atCounter(h,{...v,dt,snap},stamp,s,animate);
   speakingPose(h,h.id,stamp);
  }else if(h.kind==='queue'){
   const v=lineUp(h.first,age);place(h,v);
   h.travel(stamp,snap?0:dt,floorAt,true);
   const k=clamp((age-3.31)*3.4,0,1);
   h.rig.Face.rotation.x+=k*(-.081+.076*Math.cos(stamp*1.73));
   h.rig.Face.rotation.y+=k*Math.sin(stamp*.62)*.253;
   h.rig.ElbowL.rotation.x-=.69*k;
  }else{
   const v=toBooth(h.slot,h.justLeft?age:10);place(h,v);
   if(!v.sit)h.travel(stamp,dt,floorAt,true);
   else sitAtBooth(h,v,stamp+h.slot);
   if(v.slide>.91){
    if(!w.meals){
     const item=dinner();
     w.meals=Array.from({length:4},(_,i)=>{
      const group=i?item.clone():item;
      const side=i%2?1:-1;
      group.position.set(side*5.643,.982,i<2?3.089:3.411);
      group.rotation.y=side>0?0:Math.PI;group.visible=false;
      group.children.find(o=>o.isGroup).position.z=side*(i<2?-.121:.121);
      w.scene.add(group);return group;
     });
    }
    w.meals[h.slot].visible=true;
   }
  }
  if(h.kind!=='booth')walking.push(h.root.position);
 }
 return walking;
}
