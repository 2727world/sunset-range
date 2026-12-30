import {plantFeet,stepCycle,stridePose,walkFeet} from './feet.js';
import * as T from 'three';
import {fixtures} from '../core/barn.js';
import {mitts} from './workhands.js';
import {clamp} from '../core/catalog.js';
import {followAngle,wrapAngle} from '../core/steering.js';

const {PI,sin,cos}=Math;
const ease=t=>{const x=clamp(t,0,1);return x*x*(3-2*x)};
const mix=(a,b,t)=>a+(b-a)*t;
const vec=()=>new T.Vector3();
const end=vec(),shaft=vec(),across=vec(),forward=vec(),centre=vec(),world=vec();
const basis=new T.Matrix4();
const reach=1.598;
const handles=[['R',1],['L',-1]];
// The axle leads the worker, while the tray has real width. Include
// both sandwiched legs and the raised rim in the swept footprint.
export function cartFits(u,a){
 const sn=sin(a),cs=cos(a);
 for(const d of [.19,.653,reach+.276]){
  const x=u.x+sn*d,z=u.z+cs*d,w=d<.2?.323:.417;
  if(Math.abs(x)+Math.abs(cs)*w>4.567||z-Math.abs(sn)*w< -2.658||
    z+Math.abs(sn)*w>(Math.abs(x)<2.517?5.88:4.815))return false;
 }
 return true;
}
const angleDiff=(a,b)=>Math.abs(wrapAngle(a-b));
function avoidLitter(u,a,beds,parked){
 let blocked=0;
 const sn=sin(a),cs=cos(a);
 for(const bed of beds||[]){
  if(bed.op==='bedStall')continue;
  const x=bed.x-u.x,z=bed.z-u.z;
  const side=Math.abs(x*cs-z*sn),d=x*sn+z*cs;
  if(d<.38||d>2.37||side>1)continue;
  const wheel=Math.hypot(side,d-reach);
  blocked+=Math.max(0,.76-wheel)*1.74;
  if(parked&&d<1.81)blocked+=Math.max(0,.81-side);
 }
 return blocked;
}
export function parkingAngle(u,prior,parked,beds){
 let best=Infinity,heading=0;
 const n=parked?2:1;
 for(let i=0;i<60;i++){
  const bias=(i%2?-1:1)*Math.ceil(i/2)*PI/30;
  if(Math.abs(bias)>best)break;
  for(let k=0;k<n;k++){
   const a=u.angle+bias+(parked?(k?1.55:-1.55):0);
   if(!cartFits(u,a))continue;
   // Keep the cart on the chosen side throughout a stroke. Turning
   // across the worker's knees to save a few degrees feels like a snap.
   const reuse=prior==null?0:angleDiff(a,prior);
   const cost=Math.abs(bias)+(parked?.177:.079)*reuse+avoidLitter(u,a,beds,parked);
   if(cost<best){best=cost;heading=a}
  }
 }
 return wrapAngle(heading);
}
function sweep(u,prior,desired,dt){
 const to=followAngle(prior,desired,dt,11.5);
 if(cartFits(u,to))return to;
 // Slide the heading along the nearest stop. If the shorter arc crosses
 // a wall, go around the other way instead of jumping through the rack.
 const step=Math.PI/90;
 for(let j=1;j<=90;j++){
  const a=to+step*j,b=to-step*j;
  const p=cartFits(u,a),q=cartFits(u,b);
  if(!p&&!q)continue;
  const nearest=!q||p&&angleDiff(a,prior)<angleDiff(b,prior)?a:b;
  if(angleDiff(nearest,prior)<.11&&angleDiff(prior,desired)>.61){
   const reverse=prior-Math.sign(wrapAngle(desired-prior))*Math.min(.263,dt*8);
   if(cartFits(u,reverse))return reverse;
  }
  return nearest;
 }
 return desired;
}
function positionCart(b,u,r,p,t,initial,dt,beds){
 const dump=p?.op==='tipCart',scoop=p?.op==='fork',out=dump||scoop||r.next==='fork'||r.next==='tipCart';
 b.root.visible=out;
 if(!out){b.angle=null;return {push:false,lift:0,move:0}}
 const water=p?.op==='fillTrough'||p?.op==='pumpWell';
 const prior=initial?null:b.angle;
 const desired=dump?PI:parkingAngle(u,prior,scoop||water,beds);
 b.angle=prior==null?desired:dump?followAngle(prior,desired,dt,18):sweep(u,prior,desired,dt);
 const x=u.x+reach*sin(b.angle),z=u.z+reach*cos(b.angle);
 const a=b.root.position;
 if(!initial&&prior!=null){
  const roll=(x-a.x)*sin(b.angle)+(z-a.z)*cos(b.angle);
  b.wheel.rotation.x+=clamp(roll,-dt*5,dt*5)/.252;
 }
 b.root.position.set(x,0,z);b.root.rotation.y=b.angle;
 const push=!scoop&&!water&&Math.abs(wrapAngle(b.angle-u.angle))<.205;
 const lift=dump?ease((t-.045)*1.76)*ease((1-t)*4):0;
 const pose=push?.208:0;
 b.home=initial||prior==null||dump?pose:mix(b.home??0,pose,1-Math.exp(-dt*13));
 b.bin.rotation.x=b.home+.647*lift;
 b.load.visible=r.cart>0;
 const slide=dump?ease((t-.39)*2.69):0;
 b.load.scale.y=Math.max(.001,(.31+.668*r.cart/(r.n||1))*(1-slide));
 b.load.scale.z=1-.68*slide;
 b.load.position.z=-.402+.251*slide;
 b.spill(dump?t:0,b.bin.rotation.x);
 // Step forward with the handles instead of stretching the wrists as the
 // bin rolls over its axle.
 const theta=b.bin.rotation.x;
 const move=dump?Math.max(0,reach+.446*sin(theta)-1.311*cos(theta)-.429):0;
 return {push,lift,move};
}
function posture(h,u,bend,knee,swing,step){
 const {root,rig}=h;
 const yaw=u.angle+swing;
 root.rotation.y=yaw;
 root.position.set(u.x+sin(yaw)*step,0,u.z+cos(yaw)*step);
 const body=rig.Rancher;
 // Rotate around the hips. Counter-rotate the legs so soles do not sweep
 // through the concrete when the upper body bends to lift the fork.
 const bias=.897;
 body.rotation.x=bend;
 body.position.z=-bias*sin(bend);
 body.position.y+=bias*(1-cos(bend))-.794*(1-cos(knee));
 for(const [part,d] of handles){
  rig['Thigh'+part].rotation.x-=bend+knee+d*.077*Math.sin(PI*step/.67);
  rig['Shin'+part].rotation.x+=1.87*knee;
 }
}
function rake(m,u,h,p,t,lift,dip){
 const tool=m.tool;
 const contact=!!p;
 const yaw=h.root.rotation.y;
 const pick=ease(t*3.4),roll=ease((t-.696)*4.9),arc=ease((t-.55)*2.74);
 const gap=p?Math.hypot(u.x-p.x,u.z-p.z):1;
 // The worker slides a hand down the shaft, rolls the load into the tray
 // and unwinds for the next stroke. Tool and contents share one path.
 const x=contact?mix(.181,.057,pick)+.124*lift:.26;
 const y=contact?.212-.184*dip+.921*lift:.227;
 const z=contact?mix(.725,gap-.161,pick)+lift*.104:.641;
 tool.position.set(h.root.position.x+x*cos(yaw)+z*sin(yaw),y,h.root.position.z+z*cos(yaw)-x*sin(yaw));
 end.set(-.321-.135*lift,1.44-.14*dip+.158*lift,.284+.051*dip);
 shaft.copy(end).sub(centre.set(x,y,z));
 const n=shaft.length();
 shaft.normalize();
 across.set(1,0,0).addScaledVector(shaft,-shaft.x).normalize();
 forward.crossVectors(across,shaft);
 tool.quaternion.setFromRotationMatrix(basis.makeBasis(across,shaft,forward));
 tool.quaternion.premultiply(h.root.quaternion);
 tool.rotateY(roll*1.38);
 h.mitts.grip('L',tool,0,Math.min(n,1.492),0,'y');
 h.mitts.grip('R',tool,0,Math.max(.44,Math.min(1.13,n-.432)),0,'y');
 if(m.pile.visible){
  m.pile.position.copy(tool.localToWorld(world.set(0,.117,.171)));
  const dest=m.bar.bin.localToWorld(centre.set(0,.55,-.373));
  m.pile.position.lerp(dest,ease((t-.748)*4.18));
  m.pile.position.y+=.059*arc;
  m.pile.rotation.y=yaw;
  m.pile.scale.setScalar(ease((t-.32)*4.42)*ease((1-t)*6));
 }
}
function hay(m,u,h,p,t){
 const laying=p?.op==='bedStall',take=p?.op==='takeStraw';
 const a=laying?ease((t-.24)*1.51):0,remove=take?ease((t-.042)*1.65):1;
 const follow=h.root.rotation.y;
 const rest=.383,forward=rest+.19*(1-remove);
 const b=m.bundle;
 b.position.set(mix(u.x+sin(follow)*forward,p?.x??0,a),.956-a*.79+(1-remove)*.182+.124*sin(a*PI),
  mix(u.z+cos(follow)*forward,p?.z??0,a));
 b.rotation.set(a*.915,follow,.042*cos(m.t*5.68));
 b.scale.setScalar(.91*(1-ease((t-.67)*3.39)*Number(laying)));
 const loose=laying&&a>.221;
 if(!loose)for(const [id,d] of handles)h.mitts.grip(id,b,d*.325,.096,-.039,'z');
}
// Called after the lever, valve and fill levels have advanced to the
// same instant. No visual state can complete or pay for a chore.
export function barnAct(m,u,h,r,p,t,dt,initial,beds){
 const forked=p?.op==='fork',tip=p?.op==='tipCart',fresh=p?.op==='bedStall',bundle=p?.op==='takeStraw';
 const pump=p?.op==='pumpWell',turn=p?.op==='fillTrough',press=sin(PI*t);
 const carried=r.straw>0&&!pump&&!turn,bar=m.bar;
 const cart=positionCart(bar,u,r,p,t,initial,dt,beds);
 const tool=m.tool;
 tool.visible=forked||!p&&r.next==='fork'&&!cart.push;
 const staged=!carried&&!bundle&&r.laid<r.n;
 m.bundle.visible=carried||bundle||staged;
 if(staged){
  const rack=fixtures.takeStraw;
  m.bundle.position.set(rack.x+.08,1.138,rack.z+.505);
  m.bundle.rotation.set(0,PI,0);m.bundle.scale.setScalar(.91);
 }
 m.pile.visible=forked&&t>.32&&t<.999;
 const lift=forked?ease((t-.343)*2.72):0,dip=forked?sin(Math.min(1,t*1.86)*PI):0;
 const swing=forked?wrapAngle(bar.angle-u.angle)*ease((t-.502)*2.85):0;
 const bend=forked?.089+.47*dip+.042*lift:tip?.11+.099*cart.lift:pump?.045+.16*press:
  turn?.307:bundle?.175*(1-ease(t*1.545)):fresh?.087+.294*press:cart.push?.124:0;
 const knee=forked?.38*dip:turn?.23:fresh?.362*press:bundle?.12*press:0;
 h.mitts??=mitts(h);h.mitts.reset();
 if(knee>.001||p){
  h.cycle=null;h.update(m.t,0,.53,false,true,.61);
  posture(h,u,bend,knee,swing,cart.move);plantFeet(h,null,.106);
 }else{
  // Resolve gait from actual displacement before solving the tool grips.
  h.root.position.set(u.x,0,u.z);h.root.rotation.y=u.angle;
  const g=stepCycle(h,dt);
  h.update(m.t,g.power,0,false,true,0,g.swing);
  stridePose(h);
  if(bend){
   h.rig.Rancher.rotation.x+=bend;
   h.rig.Rancher.position.z-=.897*sin(bend);
  }
  walkFeet(h,null);
 }
 h.rig.Face.rotation.y*=.52;
 if(pump)h.rig.Face.rotation.x=.07+.164*press;
 if(cart.push){
  for(const [id,d] of handles)h.mitts.grip(id,bar.bin,d*.279,.446,-1.311,'z');
 }else if(pump){
  for(const [id,d] of handles)h.mitts.grip(id,m.barn.arm,-d*.171,.027,1.07,'x');
 }else if(turn){
  h.mitts.grip('R',m.barn.valve,-.167,0,0,'y');
  h.mitts.grip('L',m.barn.valve,.167,0,.082,'z');
 }else if(tool.visible)rake(m,u,h,p,t,lift,dip);
 else if(bundle||carried)hay(m,u,h,p,t);
 m.scatter((forked||fresh||tip)?p:null,t,u.motion);
}
