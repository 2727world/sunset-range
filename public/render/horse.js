import * as T from 'three';
import {clamp} from '../core/catalog.js';
import {saddleHeight} from '../core/horse.js';
import {node} from './food.js';
import {blob} from './assets.js';

const pi=Math.PI,tau=pi*2;
const mix=(a,b,t)=>a+t*(b-a);
const X=new T.Vector3(1,0,0);
const stride=([x,y])=>Math.atan2(-y,x);
function limb(rig,front,side){
 const top=rig[(front?'Shoulder':'Haunch')+side],knee=rig[(front?'Carpal':'Hock')+side],ankle=rig[(front?'FrontFoot':'BackFoot')+side];
 const u=knee.position,v=ankle.position,a=Math.hypot(u.y,u.z),b=Math.hypot(v.y,v.z);
 const length=-u.y-v.y,lead=u.z+v.z;
 const a0=stride([-u.y,u.z]),b0=stride([-v.y,v.z]);
 const bend=front?1:-1;
 return (t,amplitude,bob,reach,canter)=>{
  if(amplitude<.002){top.rotation.x=knee.rotation.x=ankle.rotation.x=0;return}
  const support=.58-canter*.245;
  const swing=clamp((t-support)/(1-support),0,1),air=Math.sin(swing*pi);
  const z=lead+reach*(t<support?1-2*t/support:-Math.cos(pi*swing));
  const down=length-bob-air*(front?.143+.099*canter:.129+.046*canter)*amplitude;
  const d=clamp(Math.hypot(z,down),a-b+.0001,a+b-.00002);
  const alpha=Math.atan2(-z,down);
  const first=alpha-bend*Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1));
  const second=alpha+bend*Math.acos(clamp((b*b+d*d-a*a)/(2*b*d),-1,1));
  top.rotation.x=(first-a0)*amplitude;
  knee.rotation.x=(second-b0)*amplitude-top.rotation.x;
  ankle.rotation.x=-(top.rotation.x+knee.rotation.x)+air*(.28+.53*canter)*amplitude;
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
   c.set(0,-.091,.01);root.worldToLocal(hand.localToWorld(c));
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
function seatHuman(actor,up,side,bob,canter,phase,t){
 const rig=actor.rig,hip=rig.Rancher;
 hip.position.z=-.065*up;
 hip.rotation.x=up*(.033+.062*canter+.021*Math.sin(phase*tau));
 const slope=hip.rotation.x;
 hip.position.y+=up*(.705-bob+.018*Math.sin(phase*tau*2)+.014*canter);
 const lift=Math.sin(up*pi);
 hip.rotation.z+=side*lift*.186;
 hip.rotation.y+=side*lift*.23;
 for(const key of ['L','R']){
  const d=key==='L'?-1:1;
  const thigh=rig['Thigh'+key],shin=rig['Shin'+key];
  thigh.position.x=d*(.094+.053*up);
  thigh.rotation.z=d*(.81*up+.65*lift*(d!==side?1:0));
  if(up>0){
   thigh.rotation.x=mix(thigh.rotation.x,-.61+.054*Math.sin(phase*tau*2)-slope,up);
   shin.quaternion.copy(thigh.quaternion).invert().multiply(new T.Quaternion().setFromAxisAngle(X,.041*up-slope));
   shin.rotation.x+=lift*.67;
   rig['Arm'+key].rotation.x=mix(rig['Arm'+key].rotation.x,-.32-.09*canter,up);
   rig['Arm'+key].rotation.z=mix(rig['Arm'+key].rotation.z,-d*.172,up);
   rig['Elbow'+key].rotation.x=mix(rig['Elbow'+key].rotation.x,-1.089-.08*Math.sin(phase*tau),up);
   rig['Elbow'+key].rotation.z=-d*up*.199;
   rig['Hand'+key].rotation.x-=up*.098;
  }else rig['Elbow'+key].rotation.z=0;
 }
}
const hues=[0xc58548,0xa2a09b,0x49302b,0xa55131];
export function stockHorse(scene,asset,index){
 const root=node(scene),model=asset.clone(),rig={};root.add(model);
 const mats=new Map();
 model.traverse(o=>{
  if(!o.isMesh&&o.name)rig[o.name]=o;
  if(o.isMesh&&o.material.name==='sorrel'&&index){
   if(!mats.has(o.material)){
    const m=o.material.clone();m.color.set(hues[index]);mats.set(o.material,m);
   }
   o.material=mats.get(o.material);
  }
 });
 blob(root,0,.015,0,1.92,3.64,.68);
 const hooves=[],lines=[];
 for(const key of ['L','R']){
  for(const front of [true,false])hooves.push(limb(rig,front,key));
  lines.push(reins(root,rig,key==='L'?-1:1,key));
 }
 const foot=new T.Vector3();
 let phase=.18*index,gait=0,canter=0,turn=0,prev=0;
 return {root,rig,step(p,h,actor,dt,t,show,motion,pose){
  root.visible=!!h&&show;
  if(!h)return;
  pose(root,h);
  const up=saddleHeight(p,h),speed=h.speed;
  const f=motion?1-Math.exp(-dt*10.8):1;
  const angular=h.angle-prev;prev=h.angle;
  turn+=(clamp(Math.atan2(Math.sin(angular),Math.cos(angular))/Math.max(.01,dt),-1,1)-turn)*f;
  gait+=(clamp(speed/1.36,0,1)-gait)*f;
  canter+=(clamp((speed-4.15)/3.75,0,1)-canter)*f;
  const trot=clamp((speed-1.86)*.55,0,1);
  const pace=speed<1.86?.71+speed*.334:1.44+.121*(speed-1.86);
  phase=(phase+dt*pace*gait)%1;
  const stride=phase*tau;
  const lift=.038+.024*canter;
  const bob=gait*(lift-.014*Math.cos(stride*2)-.023*canter*Math.cos(stride));
  // A cantering horse banks inward around the barrels. The saddle and
  // stirrups follow the same tilt, with a shorter stance on the inside.
  const lean=motion?turn*(.021*trot+.106*canter):0;
  root.rotation.z-=lean;
  rig.Mustang.position.y=-bob;
  const reach=gait*(.234+.101*trot+.071*canter);
  const off=.26+.24*trot;
  const beats=[0,off+.135*canter,.5-.285*canter,.5+off-.171*canter];
  for(const [i,poseLeg] of hooves.entries())poseLeg((phase+beats[i])%1,gait,bob+lean*(i>=2?.18:-.18),reach,canter);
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
   rig['Stirrup'+key].rotation.x=(1-up)*gait*.24*Math.sin(stride+sign);
  }
  rig.LowerLip.rotation.x=.018+.027*Math.sin(t*1.797);
  rig.Switch.rotation.x=.12+.48*canter+.058*gait*Math.cos(stride);
  rig.Switch.rotation.z=(.167+.098*gait)*Math.sin(t*2.95+index)+.311*turn;
  if(up>0){
   const settle=clamp(up*2-1,0,1);
   actor.root.position.lerp(root.position,settle);
   actor.root.rotation.order='YXZ';
   actor.root.rotation.x=root.rotation.x*up;actor.root.rotation.z=root.rotation.z*up;
  }else{
   actor.root.rotation.x=0;actor.root.rotation.z=0;
  }
  seatHuman(actor,up,h.side,bob,canter,phase,t);
  for(const key of ['L','R']){
   const ring=rig['Stirrup'+key],d=key==='L'?-1:1;
   foot.set(0,-.509,.086);ring.parent.worldToLocal(actor.rig['Shin'+key].localToWorld(foot));
   const f=clamp((up-.73)*4,0,1);
   ring.position.x=mix(.43*d,foot.x+.01*d,f);
   ring.position.y=mix(-.459,foot.y+.189,f);
   ring.position.z=mix(.139,foot.z+.013,f);
  }
  if(root.visible)for(const update of lines)update(actor.rig,up,t);
 }};
}
