import * as T from 'three';
import {clamp} from '../core/catalog.js';
import {heightAt} from '../core/range.js';
import {ridePose} from './saddle.js';
import {node} from './food.js';
import {blob} from './assets.js';

const pi=Math.PI,tau=pi*2;
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0);
const stride=([x,y])=>Math.atan2(-y,x);
export function hoofIK(rig,front,side){
 const top=rig[(front?'Shoulder':'Haunch')+side],knee=rig[(front?'Carpal':'Hock')+side],ankle=rig[(front?'FrontFoot':'BackFoot')+side];
 const u=knee.position,v=ankle.position,a=Math.hypot(u.y,u.z),b=Math.hypot(v.y,v.z);
 const length=-u.y-v.y,lead=u.z+v.z;
 const a0=stride([-u.y,u.z]),b0=stride([-v.y,v.z]);
 const bend=front?1:-1;
 const origin=top.position.clone(),limit=(a+b-.00002)**2;
 const contact=new T.Vector3(),sole=new T.Vector3(),normal=new T.Vector3();
 const plane=new T.Quaternion(),swing=new T.Quaternion(),inverse=new T.Quaternion();
 return (t,amplitude,reach,canter,support)=>{
  // Project the centre of the iron onto the *local* contour, including
  // shoulder roll and banking. A standing horse still has four contacts.
  const phase=clamp((t-support)/(1-support),0,1),air=Math.sin(phase*pi);
  const travel=reach*(t<support?1-2*t/support:-Math.cos(pi*phase));
  const z=lead+travel*.77;
  const parent=top.parent;
  top.position.copy(origin);top.position.z+=travel*.23;
  const floor=origin.y-length;
  contact.set(origin.x,floor-.181,top.position.z+z+.073).applyMatrix4(parent.matrixWorld);
  const {x:cx,z:cz}=contact;
  normal.set(heightAt(cx-.07,cz)-heightAt(cx+.07,cz),.14,
   heightAt(cx,cz-.07)-heightAt(cx,cz+.07)).normalize();
  parent.getWorldQuaternion(inverse).invert();
  normal.applyQuaternion(inverse);
  plane.setFromUnitVectors(Y,normal);
  plane.multiply(swing.setFromAxisAngle(X,air*(.28+.53*canter)*amplitude));
  sole.set(0,-.181,.073).applyQuaternion(plane);
  contact.set(origin.x+sole.x,floor+sole.y,top.position.z+z+sole.z).applyMatrix4(parent.matrixWorld);
  const lift=air*(front?.168+.106*canter:.151+.066*canter)*amplitude;
  // Moving the shoulder blade provides extra reach during extension.
  // Keep both lower leg segments rigid rather than scaling their bones.
  const dy=heightAt(contact.x,contact.z)+.0016-contact.y;
  const elements=parent.matrixWorld.elements;
  const correction=dy/(normal.y/(normal.x*elements[1]+normal.y*elements[5]+normal.z*elements[9]));
  const down=Math.min(length-correction-lift,Math.sqrt(Math.max(.04,limit-z*z)));
  top.position.y=floor+correction+lift+down;
  const d=clamp(Math.hypot(z,down),a-b+.0001,a+b-.00002);
  const alpha=Math.atan2(-z,down);
  const first=alpha-bend*Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
  const second=alpha+bend*Math.acos(clamp((b*b+d*d-a*a)/(2*b*d),-1,1));
  top.rotation.x=first-a0;
  knee.rotation.x=second-b0-top.rotation.x;
  ankle.quaternion.setFromAxisAngle(X,b0-second).multiply(plane);
 };
}
// Both straps end at the actual bit and hand bones. Rebuild only the small
// position buffers while walking to avoid allocating tube geometries per frame.
function reins(root,rig,dir,side){
 const n=20,geo=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array((n+1)*6),3);
 points.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',points);
 const idx=[];
 for(let i=0;i<n*2;i+=2)idx.push(i,i+1,i+2,i+1,i+3,i+2);
 geo.setIndex(idx);
 const m=new T.Mesh(geo,new T.MeshStandardMaterial({color:0x542916,side:T.DoubleSide,roughness:.59}));
 m.frustumCulled=false;m.castShadow=true;root.add(m);
 const a=new T.Vector3(),b=a.clone(),c=a.clone(),q=a.clone();
 return (rider,up,t)=>{
  const bit=rig['Bit'+side],hand=rider['Hand'+side];
  a.set(0,-.025,-.032);root.worldToLocal(bit.localToWorld(a));
  b.set(.043*dir,1.68,.221);
  if(up>.04){
   c.set(-dir*.018,-.077,.018);root.worldToLocal(hand.localToWorld(c));
   b.lerp(c,up);
  }
  for(let i=0;i<=n;i++){
   const f=i/n,pull=Math.sin(f*pi);
   q.lerpVectors(a,b,f);q.x+=dir*pull*(.132+.032*Math.sin(t*2.49));
   q.y-=pull*(.173-.079*up+.014*Math.sin(t*4));
   points.setXYZ(i*2,q.x,q.y+.009,q.z);points.setXYZ(i*2+1,q.x,q.y-.009,q.z);
  }
  points.needsUpdate=true;geo.computeVertexNormals();
 };
}
const hues=[0xc58548,0xa2a09b,0x49302b,0xa55131];
export function stockHorse(scene,asset,index){
 const root=node(scene),model=asset.clone(),rig={};root.add(model);
 const mats=new Map();
 model.traverse(o=>{
  if(!o.isMesh&&o.name)rig[o.name]=o;
  if(o.isMesh&&o.material.name==='sorrel'&&index){
   if(!mats.has(o.material)){
    const m=o.material.clone();m.onBeforeCompile=o.material.onBeforeCompile;m.customProgramCacheKey=o.material.customProgramCacheKey;m.color.set(hues[index]);mats.set(o.material,m);
   }
   o.material=mats.get(o.material);
  }
 });
 blob(root,0,.015,0,1.92,3.64,.68);
 const hooves=[],lines=[];
 for(const key of ['L','R']){
  for(const front of [true,false])hooves.push(hoofIK(rig,front,key));
  lines.push(reins(root,rig,key==='L'?-1:1,key));
 }
 let phase=.18*index,gait=0,canter=0,turn=0,prev=0,x,z,direction=1;
 return {root,rig,step(p,h,actor,dt,t,show,motion,pose){
  root.visible=!!h&&show;
  if(!h)return;
  pose(root,h);
  const speed=h.speed;
  const f=motion?1-Math.exp(-dt*10.8):1;
  const angular=h.angle-prev;prev=h.angle;
  turn+=(clamp(Math.atan2(Math.sin(angular),Math.cos(angular))/Math.max(.01,dt),-1,1)-turn)*f;
  gait+=(clamp(speed/1.36,0,1)-gait)*f;
  canter+=(clamp((speed-4.15)/3.75,0,1)-canter)*f;
  const trot=clamp((speed-1.86)*.55,0,1);
  const dot=(h.x-x)*Math.sin(h.angle)+(h.z-z)*Math.cos(h.angle);x=h.x;z=h.z;
  if(Math.abs(dot)>.0001)direction=Math.sign(dot);
  const pace=(1+.152*speed)*Math.min(1,gait*3);
  phase=(phase+dt*pace)%1;
  const stride=phase*tau;
  const lift=.038+.024*canter;
  const bob=gait*(lift-.014*Math.cos(stride*2)-.023*canter*Math.cos(stride));
  // A cantering horse banks inward around the barrels. The saddle and
  // stirrups follow the same tilt, with a shorter stance on the inside.
  const lean=motion?turn*(.021*trot+.106*canter):0;
  root.rotation.z-=lean;
  rig.Mustang.position.y=-bob;
  const support=.576-.229*trot-.131*canter;
  const reach=direction*Math.min(.447,.52*gait,pace?speed*support*.5/pace:0);
  const off=.26+.24*trot;
  const beats=[0,off+.135*canter,.5-.285*canter,.5+off-.171*canter];
  rig.Mustang.updateWorldMatrix(true,false);
  for(const [i,poseLeg] of hooves.entries())poseLeg((phase+beats[i])%1,gait,reach,canter,support);
  const look=motion?Math.sin(t*.837+index*1.93):0;
  rig.Crest.rotation.y=turn*.141+(1-gait)*.079*look;
  rig.Crest.rotation.x=.039+gait*(.068*Math.cos(stride)+.114*canter)+.048*look*(1-gait);
  rig.Poll.rotation.x=.066+gait*(.101*Math.sin(stride)+.058*canter)+.043*look;
  rig.Poll.rotation.y=.151*look*(1-gait)+.056*turn;
  const blink=motion&&Math.cos(t*1.671+index*2)>.9962;
  for(const key of ['L','R']){
   const sign=key==='L'?-1:1;
   rig['Hood'+key].visible=blink;
   rig['Listen'+key].rotation.z=sign*(.064+.107*look);
   rig['Listen'+key].rotation.x=.189*gait+.228*Math.sin(t*.982+sign*.99)*Math.pow(Math.cos(t*.78+sign),6);
  }
  rig.LowerLip.rotation.x=.018+.027*Math.sin(t*1.797);
  rig.Switch.rotation.x=.12+.48*canter+.058*gait*Math.cos(stride);
  rig.Switch.rotation.z=(.167+.098*gait)*Math.sin(t*2.95+index)+.311*turn;
  const up=ridePose(rig,h,actor,p,phase,gait,canter);
  if(root.visible)for(const update of lines)update(actor.rig,up,t);
 }};
}
