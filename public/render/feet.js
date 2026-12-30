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
 const g=actor.cycle??={x:p.x,z:p.z,yaw:yaw.y,phase:.16,pace:0,u:0,v:1,turn:0,plants:[]};
 const dx=p.x-g.x,dz=p.z-g.z,d=Math.hypot(dx,dz);
 const turn=Math.atan2(sin(yaw.y-g.yaw),cos(yaw.y-g.yaw));
 g.x=p.x;g.z=p.z;g.yaw=yaw.y;
 const hop=dt<=0||d>.52+dt*7||Math.abs(turn)>1.64;
 if(hop){g.plants=[];g.shoes=null;g.stop=null;g.travelling=false}
 const speed=hop?0:Math.min(6.2,d/dt);
 const spin=hop?0:clamp(turn/dt,-3.8,3.8);
 // Place the travelling boot first, then gather the supporting one.
 // A sudden stop must not advance a running stride into a walking pose
 // with the rear foot still pinned behind the hip.
 if(speed>.065||Math.abs(spin)>.12){g.stop=null;g.travelling=true}
 else if(!hop&&g.travelling&&g.shoes?.length===2){
  g.stop={shoes:g.shoes,first:g.shoes[0].height>g.shoes[1].height?0:1,time:0};
  g.travelling=false;g.plants=[];
 }
 if(g.stop&&(g.stop.time+=dt)>.34)g.stop=null;
 g.turn=hop?0:g.turn+(spin-g.turn)*(1-Math.exp(-dt*17));
 g.pace=hop?0:g.pace+(speed-g.pace)*(1-Math.exp(-dt*(speed>.05?16:22)));
 if(g.pace<.011)g.pace=0;
 if(speed>.07){
  const c=cos(yaw.y),s=sin(yaw.y);
  const u=(c*dx-s*dz)/d,v=(c*dz+s*dx)/d;
  const a=g.pace<.14?1:1-Math.exp(-dt*21);
  g.u+=(u-g.u)*a;g.v+=(v-g.v)*a;
 }
 const pace=g.pace,forward=clamp((g.v+.12)*1.08,0,1);
 const lateral=Math.abs(g.u);
 // Slower walks have two double-support intervals. Cover higher speeds
 // by spending less time on the ground, not by taking six steps a second.
 const run=smooth(clamp((pace-2.08)/2.12,0,1))*(.49+.51*forward);
 const pivot=clamp(Math.abs(g.turn)/2.34,0,1)*(1-smooth(clamp(pace/.84,0,1)));
 const hz=pace||pivot>.022?Math.max(.74+.274*Math.min(3.12,pace)+.176*Math.max(0,pace-3.12),
  .71+.67*pivot)+lateral*.142:0;
 g.support=pace?Math.min(.595-.22*run,2*(.304+.018*run-.042*lateral)*hz/pace):.59;
 g.reach=hz?.5*pace*g.support/hz:0;
 // Each half cycle begins on heel contact, including when a running
 // stride would cross phase zero on a low frame rate display.
 const previous=g.phase;
 g.phase=(previous+dt*hz)%1;
 g.contact=(!hop&&(speed>.08||Math.abs(spin)>.64)&&Math.floor(previous*2)!==Math.floor(g.phase*2))?
  (g.phase<.5?'L':'R'):null;
 // Only a small fraction of the stride reaches eye height. Reading the
 // boot phase rather than the clock keeps the horizon still at a wall.
 const weight=Math.min(1,pace/1.43);
 const bob=-cos(g.phase*4*PI-.41)*weight*(.011+.009*run);
 g.bob=hop?0:(g.bob||0)+(bob-(g.bob||0))*(1-Math.exp(-dt*27));
 g.run=run;g.pivot=pivot;
 g.lift=Math.min(1,pace/1.3)*(.047+run*(.079+.082*forward))+.052*pivot;
 g.power=Math.min(1.29,pace/2.6);
 g.swing=cos((g.phase+.25-g.support*.5)*2*PI)*g.power*g.v;
 return g;
}

// The torso node in the Blender rig pivots at the floor. Move its pivot
// to belt height before leaning, so a runner doesn't tip onto their toes.
export function stridePose({cycle:g,rig},act=0){
 const run=g.run,amount=Math.min(1,g.power);
 // Turn the hips into a lateral stride; keep the eyes looking down
 // the original sightline. The passing boots then use separate tracks.
 const yaw=.083*g.swing+g.u*amount*.548;
 const balance=sin((g.phase-.03)*PI*2)*(.021*amount+.012*g.pivot);
 const tilt=g.v*(.041*amount+.126*run);
 const lean=clamp(-g.u*amount*.099+g.turn*run*.028,-.137,.137);
 const torso=rig.Rancher;
 torso.rotation.set(tilt,yaw,lean+.014*g.swing,'YXZ');
 const belt=new T.Vector3(0,.897,0).applyQuaternion(torso.quaternion);
 torso.position.set(-belt.x-balance,0,-belt.z);
 rig.Face.rotation.x-=tilt*.78;
 rig.Face.rotation.z-=lean*.71;
 rig.Face.rotation.y+=clamp(.065*g.turn,-.215,.215)-yaw*.86;
 for(const side of sides){
  const q=side==='L'?1:-1;
  const arm=rig['Arm'+side],elbow=rig['Elbow'+side];
  const swing=q*g.swing;
  // Opposite arm forward, elbows tucked and relaxed. The hands clear
  // the belt and the front of the thigh even at full speed.
  arm.rotation.x=-.016+.158*run+swing*(.388+.11*run)-act*.64;
  arm.rotation.z=-q*(.021+.074*run+.038*Math.abs(swing))-.049*g.u*amount;
  arm.rotation.y=q*.09*run;
  elbow.rotation.x=-.225-.934*run+Math.min(0,swing)*.14-.69*act;
  rig['Hand'+side].rotation.x+=run*.142;
 }
}
// Sample the actual footprint, including the thick heel and raised toe.
// On a stair the two boots can stand on different treads. On a hillside
// the sole rotates with the local tangent rather than a step discontinuity.
const sole=[[-.099,.124],[.011,.124],[.069,.108],[.196,.108],[.219,.096]];
export function footprint(root,ground,x,z,roll,stepped,toe=0){
 const yaw=root.rotation.y,p=root.position,k=root.scale;
 const X=p.x+cos(yaw)*x*k.x+sin(yaw)*z*k.z,Z=p.z-sin(yaw)*x*k.x+cos(yaw)*z*k.z;
 const a=yaw+toe,s=sin(a),c=cos(a);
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
 g.shoes=[];
 root.updateWorldMatrix(true,false);
 hip.position.y=0;hip.updateWorldMatrix(false,false);
 let cap=Infinity;
 for(let i=0;i<2;i++){
  const key=sides[i],sign=i?1:-1;
  const thigh=rig['Thigh'+key],shin=rig['Shin'+key],boot=rig['Boot'+key];
  const t=(g.phase+i*.5)%1,stance=Math.min(1,t/g.support),air=Math.max(0,(t-g.support)/(1-g.support));
  // Continue moving backwards for an instant at toe-off. Lift the
  // trailing heel early, then lower the shin before the next heel strike.
  const arc=sin(air*PI),lift=arc*arc*(1+.87*cos(air*PI));
  const swing=air?2*smooth(air)-1-1.18*air*(1-air)*(1-2*air):1-2*stance;
  const a=g.reach*swing;
  const offset=g.u*a;
  const lateral=Math.abs(g.u)*Math.min(1,g.pace/1.6);
  const cross=g.u*Math.min(1,g.pace/1.6);
  const x=sign*(.104-.033*lateral+.021*g.pivot)+offset;
  const z=g.v*(a-.057*g.run)-sign*(g.turn*.022*swing+.126*cross);
  const push=smooth(clamp((stance-.615)/.385,0,1));
  const heel=.259+.359*g.run;
  let rock=g.v*Math.min(1,g.pace/1.45)*(air?
    heel*(1-smooth(clamp((air-.14)/.57,0,1)))+.107*sin(2*PI*air)-.11*smooth(air):
    push*heel-.11*smooth(clamp(1-stance*4.7,0,1)));
  // Anchor the sole in world space during contact. A changing heading
  // moves the pelvis over that boot instead of spinning both shoes.
  const origin=thigh.getWorldPosition(new T.Vector3());
  const pin=g.plants[i];
  let vx=x,vz=z;
  if(pin&&g.pace+g.pivot>.065){
   const dx=pin.x-root.position.x,dz=pin.z-root.position.z,a=root.rotation.y;
   const ox=(cos(a)*dx-sin(a)*dz)/root.scale.x,oz=(sin(a)*dx+cos(a)*dz)/root.scale.z;
   const w=(1-smooth(clamp(air/.33,0,1)))*Math.min(1,(g.pace+g.pivot)*2.35);
   vx=sign*clamp((x+(ox-x)*w)*sign,.084-.39*lateral,.414);
   vz=clamp(z+(oz-z)*w,-.424,.424);
  }
  let toe=cross*.93,raise=lift*g.lift;
  if(g.stop){
   const shoe=g.stop.shoes[i],begin=g.stop.first===i?0:.092;
   const t=clamp((g.stop.time-begin)/.193,0,1),w=1-smooth(t);
   vx=.104*sign+(shoe.x-.104*sign)*w;vz=shoe.z*w;
   raise=shoe.raise*w+Math.min(1,Math.hypot(shoe.z,shoe.x-sign*.104)*5)*.037*sin(PI*t);
   rock=shoe.rock*w;toe=shoe.toe*w;
  }
  const {target,facing}=footprint(root,ground,vx,vz,rock,stepped,toe);
  if(g.stop)g.plants[i]=null;
  else if(!air&&g.pace+g.pivot>.065)g.plants[i]={x:target.x,z:target.z};
  else if(air>=.33||g.pace+g.pivot<=.065)g.plants[i]=null;
  target.y+=raise*root.scale.y;
  g.shoes.push({x:vx,z:vz,rock,toe,raise,height:target.y});
  const horiz=((target.x-origin.x)**2+(target.z-origin.z)**2)/(root.scale.x*root.scale.z);
  const reach=shin.position.length()+boot.position.length()-.0011;
  const maxRise=Math.sqrt(Math.max(.04,reach*reach-horiz))*Math.min(1,hip.scale.y);
  cap=Math.min(cap,(target.y-origin.y)/root.scale.y+maxRise);
  plans.push({thigh,shin,boot,target,facing,sign,toe});
 }
 // Lower the pelvis just enough to reach the supporting foot without
 // stretching the shin. During a run both feet may briefly leave the ground.
 const low=cos((g.phase-g.support*.5)*4*PI);
 const bounce=-.012-g.run*(.015+.03*low);
 hip.position.y=Math.min(cap,bounce);
 hip.updateWorldMatrix(false,false);
 for(const {thigh,shin,boot,target,facing,sign,toe} of plans)
  bendLeg(thigh,shin,boot,hip,frame,yaw,target,facing,sign,
   new T.Vector3(sin(toe)+sign*.106,0,cos(toe)));
}
