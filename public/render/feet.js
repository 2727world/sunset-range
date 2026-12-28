import * as T from 'three';
import {clamp} from '../core/catalog.js';

// Only for a stationary stance. Keep the boot on the same patch of ground
// while the shoulders move. Hip, knee and ankle keep their authored lengths.
export function plantFeet({root,rig},ground=null,spread=.11){
 if(!rig.BootL)return;
 const waist=rig.Rancher;
 root.updateWorldMatrix(true,false);waist.updateWorldMatrix(true,false);
 const frame=waist.getWorldQuaternion(new T.Quaternion()).invert();
 const yaw=root.getWorldQuaternion(new T.Quaternion());
 const point=(x,z)=>{
  const p=new T.Vector3(x,.125,z).applyMatrix4(root.matrixWorld);
  if(ground)p.y=ground(p.x,p.z)+.125;
  return p;
 };
 for(const side of ['L','R']){
  const sign=side==='R'?1:-1;
  const thigh=rig['Thigh'+side],shin=rig['Shin'+side],boot=rig['Boot'+side];
  const x=sign*spread,z=spread>.115?sign*.044:0;
  const target=point(x,z);
  const facing=yaw.clone();
  if(ground){
   const pitch=Math.atan2(point(x,z-.075).y-point(x,z+.185).y,.26);
   const tilt=Math.atan2(point(x+.07,z).y-point(x-.07,z).y,.14);
   const up=new T.Vector3(0,1,0).applyEuler(new T.Euler(pitch,0,tilt,'YXZ'));
   const off=up.multiplyScalar(.125);
   target.add(off.applyQuaternion(yaw));target.y-=.125;
   facing.multiply(new T.Quaternion().setFromEuler(new T.Euler(pitch,0,tilt,'YXZ')));
  }
  bendLeg(thigh,shin,boot,waist,frame,yaw,target,facing,sign);
 }
}

export function bendLeg(thigh,shin,boot,waist,frame,yaw,target,facing,sign,pole){
 const dir=waist.worldToLocal(target).sub(thigh.position);
 const a=shin.position.length(),b=boot.position.length();
 const d=clamp(dir.length(),.12,a+b-.00005),along=(d*d+a*a-b*b)/(2*d);
 dir.normalize();
 const bend=(pole??new T.Vector3(sign*.128,0,1)).applyQuaternion(yaw).applyQuaternion(frame);
 bend.addScaledVector(dir,-dir.dot(bend)).normalize();
 const top=dir.clone().multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
 const bottom=dir.multiplyScalar(d).sub(top);
 thigh.quaternion.setFromUnitVectors(shin.position.clone().normalize(),top.normalize());
 bottom.applyQuaternion(thigh.quaternion.clone().invert());
 shin.quaternion.setFromUnitVectors(boot.position.clone().normalize(),bottom.normalize());
 boot.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert().multiply(frame).multiply(facing);
}

// Use observed displacement, not a wall clock. Changing speed, pushing
// against a wall and stepping backwards no longer reset the animation.
const sides=['L','R'];
const {sin,cos,PI}=Math;
const smooth=t=>t*t*(3-2*t);
export function stepCycle(actor,dt){
 const {position:p,rotation:yaw}=actor.root;
 const g=actor.cycle??={x:p.x,z:p.z,phase:.16,pace:0,u:0,v:1};
 const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz);
 g.x=p.x;g.z=p.z;
 const hop=dt<=0||d>.52+dt*7;
 const speed=hop?0:Math.min(6.2,d/dt);
 g.pace=hop?0:g.pace+(speed-g.pace)*(1-Math.exp(-dt*(speed>.05?18:28)));
 if(g.pace<.011)g.pace=0;
 if(speed>.07){
  const c=cos(yaw.y),s=sin(yaw.y);
  g.u=(c*dx-s*dz)/d;g.v=(c*dz+s*dx)/d;
 }
 const pace=g.pace,run=smooth(clamp((pace-2.19)/2.04,0,1));
 g.support=.613-.256*run;
 // A contact travels backwards relative to the hip by exactly the
 // distance covered during support. Increase cadence before overreach.
 const hz=pace?Math.max(.88+.361*pace,pace*g.support/.714):0;
 g.reach=hz?.5*pace*g.support/hz:0;
 g.phase=(g.phase+dt*hz)%1;
 g.run=run;g.lift=Math.min(1,pace/1.52)*(.108+.147*run);
 g.power=Math.min(1.45,pace/3.08);
 g.swing=g.power*cos((g.phase-.015)*2*PI)*(.49+.51*Math.abs(g.v))*(g.v<-.12?-1:1);
 return g;
}
// Sample the actual footprint, including the thick heel and raised toe.
// On a stair the two boots can stand on different treads. On a hillside
// the sole rotates with the local tangent rather than a step discontinuity.
const sole=[[-.099,.124],[.011,.124],[.069,.108],[.196,.108],[.219,.096]];
export function footprint(root,ground,x,z,roll,stepped){
 const a=root.rotation.y,s=sin(a),c=cos(a),p=root.position,k=root.scale;
 const X=p.x+c*x*k.x+s*z*k.z,Z=p.z-s*x*k.x+c*z*k.z;
 const at=(u,w)=>ground?ground(X+c*u*k.x+s*w*k.z,Z-s*u*k.x+c*w*k.z):p.y;
 const pitch=roll+(stepped?0:Math.atan2(at(0,-.095)-at(0,.218),.313*k.z));
 const tilt=stepped?0:Math.atan2(at(.085,0)-at(-.085,0),.17*k.x);
 const rot=new T.Euler(pitch,0,tilt,'YXZ');
 const facing=new T.Quaternion().setFromEuler(rot);
 const cp=cos(pitch),sp=sin(pitch),ct=cos(tilt),st=sin(tilt);
 let y=-Infinity,top=-Infinity,drop=0;
 for(const [along,h] of sole){
  const f=along*cp-h*sp;
  for(const side of [-.086,.086]){
   const u=ct*side-st*(-h*cp-along*sp);
   const lower=(ct*(h*cp+along*sp)-st*side)*k.y;
   const base=at(u,f);
   top=Math.max(top,base);drop=Math.max(drop,lower);
   y=Math.max(y,base+lower);
  }
 }
 if(stepped){
  // A toe can overhang the next lower tread while its centre is still
  // over the upper one. Use the whole heel-to-toe envelope at a lip.
  const back=Math.min(-.099*cp-.125*sp,-.097*cp+.087*sp);
  const front=Math.max(.219*cp-.096*sp,.219*cp-.035*sp,.076*cp+.081*sp);
  for(const side of [-.09,0,.09])top=Math.max(top,at(side,back),at(side,front));
  y=Math.max(y,top+drop);
 }
 y=Math.max(y,at(0,0)+.101*k.y);
 const target=new T.Vector3(X,y+.0016,Z);
 facing.premultiply(new T.Quaternion().setFromAxisAngle(up,a));
 return {target,facing};
}
const up=new T.Vector3(0,1,0);
export function walkFeet(actor,ground,stepped=false){
 if(!actor.rig.BootL)return;
 const {rig,root,cycle:g}=actor;
 const hip=rig.Rancher;
 const yaw=root.getWorldQuaternion(new T.Quaternion());
 const frame=hip.getWorldQuaternion(new T.Quaternion()).invert();
 const plans=[];
 root.updateWorldMatrix(true,false);
 hip.position.y=0;hip.updateWorldMatrix(false,false);
 let cap=Infinity;
 for(let i=0;i<2;i++){
  const key=sides[i],sign=i?1:-1;
  const thigh=rig['Thigh'+key],shin=rig['Shin'+key],boot=rig['Boot'+key];
  const t=(g.phase+i*.5)%1,stance=Math.min(1,t/g.support),air=Math.max(0,(t-g.support)/(1-g.support));
  const arc=sin(air*PI);
  const swing=(air?-cos(air*PI):1-2*stance);
  const a=g.reach*swing;
  const offset=g.u*a;
  const x=sign*(.098+Math.max(-.018,Math.min(.237,offset*sign)));
  const z=g.v*a;
  const push=smooth(clamp((stance-.646)/.354,0,1));
  const heel=.33+.225*g.run;
  const rock=g.v*Math.min(1,g.pace/1.55)*(air?
   heel*cos(air*PI)+(.137-heel)*Math.min(0,cos(air*PI))+.249*sin(air*2*PI):
   push*heel-.137*smooth(Math.max(0,1-stance*4.7)));
  const {target,facing}=footprint(root,ground,x,z,rock,stepped);
  target.y+=arc*g.lift*root.scale.y;
  const origin=thigh.getWorldPosition(new T.Vector3());
  const horiz=((target.x-origin.x)**2+(target.z-origin.z)**2)/(root.scale.x*root.scale.z);
  const reach=shin.position.length()+boot.position.length()-.0011;
  const maxRise=Math.sqrt(Math.max(.04,reach*reach-horiz))*Math.min(1,hip.scale.y);
  cap=Math.min(cap,(target.y-origin.y)/root.scale.y+maxRise);
  plans.push({thigh,shin,boot,target,facing,sign});
 }
 // Lower the pelvis just enough to reach the supporting foot without
 // stretching the shin. During a run both feet may briefly leave the ground.
 const bounce=-.015+g.run*.075*(1-Math.abs(sin(2*PI*g.phase)));
 hip.position.y=Math.min(cap,bounce);
 hip.updateWorldMatrix(false,false);
 for(const {thigh,shin,boot,target,facing,sign} of plans)
  bendLeg(thigh,shin,boot,hip,frame,yaw,target,facing,sign);
}
