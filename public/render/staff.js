import {toBarn} from '../core/barn.js';
import {free} from '../core/navigation.js';
import {floorAt} from '../core/sight.js';
import {followAngle} from '../core/steering.js';
import {makeHuman} from './assets.js';
import {applicants} from '../core/staff.js';
import {speakingPose} from '../voice.js';

// Use the same fitted glTF rig at the interview, on the trail and at work.
// The helper is not a player seat and never borrows a partner's outfit.
export function makeWorker(asset,id){
 const face=applicants[id].model;
 const h=makeHuman(asset,face,true);
 const [coat,hat]={luz:[5,1],cole:[4,0],pip:[7,2]}[id];
 h.wear({face,coat,hat});h.dress(id!=='pip');
 if(id==='pip'){h.rig.HairLong.visible=false;h.rig.Bun.visible=true}
 return h;
}
export function signal(h,t,k){
 const r=h.rig;
 r.ArmR.rotation.x-=k*.96;r.ArmR.rotation.z+=k*.715;
 r.ElbowR.rotation.x-=k*1.715;r.ElbowR.rotation.z+=k*(.11+Math.sin(t*10)*.158);
 r.HandR.rotation.z=k*.27*Math.sin(t*9);
}
export function interview(stage,s,id,dt){
 const rect=document.getElementById('applicantStage')?.getBoundingClientRect();
 if(!rect?.width||!rect.height)return;
 const w=stage.world,cam=stage.interviewCam??=w.camera.clone();
 const all=stage.applicants??={};
 const h=all[id]??=makeWorker(w.assets.rancher,id);
 if(!h.root.parent)w.scene.add(h.root);
 if(stage.lastTarget!=='hire/'+id)stage.greeting=0;
 stage.greeting+=dt;stage.lastTarget='hire/'+id;
 const t=stage.prefs.motion?stage.greeting:0;
 h.root.position.set(15.28,.385,-8.24);h.root.rotation.y=.114;
 h.root.visible=true;h.update(t);
 h.rig.Face.rotation.y-=.115;
 signal(h,t,Math.sin(Math.PI*Math.min(1,t/1.9))**2);
 speakingPose(h,id,t);
 // Isolate the cutaway from navigation. Preserve the exact heading,
 // manual look and shoulder distance the player had before the interview.
 const hidden=w.people.filter(a=>a?.root.visible);
 hidden.forEach(a=>a.root.visible=false);
 const cw=innerWidth,ch=innerHeight,d=1.83;
 const height=Math.max(.89*rect.height/rect.width,Math.min(1.65,1.33*rect.height/rect.width+.31));
 const target=.385+2.07-.5*height;
 cam.position.set(15.28,target+.12,-8.24+d);cam.lookAt(15.28,target,-8.24);
 cam.fov=Math.atan(height*ch/(2*d*rect.height))*360/Math.PI;
 cam.setViewOffset(cw,ch,cw/2-rect.x-rect.width/2,ch/2-rect.y-rect.height/2,cw,ch);
 cam.updateMatrixWorld();
 const pos=w.lamp.position.clone(),power=w.lamp.intensity,light=w.scene.environmentIntensity;
 w.home(s,t,cam.position,true);
 w.lamp.position.set(14.59,2.59,-6.93);w.lamp.intensity=6.76;
 w.renderer.toneMappingExposure=1.16;w.scene.environmentIntensity=.43;
 try{stage.film.render(w.scene,cam,{focus:d-.09,bloom:.054,off:stage.prefs.quality!=='high'})}
 finally{
  h.root.visible=false;hidden.forEach(a=>a.root.visible=true);
  w.lamp.position.copy(pos);w.lamp.intensity=power;w.scene.environmentIntensity=light;
 }
}

// Staff never add a solid body to a narrow door. They stand on the
// service side, yield to live walkers, then return to their actual task.
function station(id,v,s){
 if(id==='luz')return {...toBarn(v),angle:v.angle};
 if(id==='cole')return {x:-19.73,z:-4.49,angle:1.19};
 const busy=!v.paused&&v.mode!=='drinks'&&(s.dishes||s.hygiene<100);
 return {x:busy?3.42:4.51,z:-2.72,angle:busy?Math.PI:-1.37};
}
export function localHands(w,s,dt,t){
 const roster=w.workers??={};
 if(!s.today.hands&&!Object.keys(roster).length)return;
 const truck=w.truckBody(),nearest=[w.person,...w.partners.values()];
 for(const id of ['luz','cole','pip']){
  const v=s.today.hands?.[id];
  let h=roster[id];
  const q=v&&station(id,v,s);
  if(!q||s.state!=='ranch'&&id!=='pip'||Math.hypot(q.x-w.person.x,q.z-w.person.z)>34){
   if(h)h.root.visible=false;
   continue;
  }
  if(!h){
   roster[id]=h=makeWorker(w.assets.rancher,id);w.scene.add(h.root);
  }
  const valid=(x,z)=>nearest.every(p=>Math.hypot(x-p.x,z-p.z)>.773)&&free(x,z,truck,w.bodies,.347);
  if(!valid(q.x,q.z)){
   const side=w.person.x<q.x?1:-1;
   const offsets=id==='pip'?[[side,.01],[-side,.01],[side*1.92,.04],[-side*1.92,.04]]:
    [[.85,0],[-.85,0],[0,.85],[0,-.85],[1.14,.53],[-1.14,-.53]];
   const space=offsets.find(([x,z])=>valid(q.x+x,q.z+z));
   if(!space){h.root.visible=false;continue}
   q.x+=space[0];q.z+=space[1];
  }
  const r=h.root,p=r.position,k=!r.visible?1:1-Math.exp(-dt*12);
  const x=p.x+k*(q.x-p.x),z=p.z+k*(q.z-p.z);
  if(!r.visible)h.cycle=null;
  if(valid(x,z))p.set(x,floorAt(x,z),z);else p.set(q.x,floorAt(q.x,q.z),q.z);
  r.rotation.y=r.visible?followAngle(r.rotation.y,q.angle,dt,11):q.angle;
  r.visible=true;
  const washing=id==='pip'&&!v.paused&&v.mode!=='drinks'&&(s.dishes||s.hygiene<100);
  const work=!v.paused&&id==='luz'&&v.goal&&v.goal.left<v.goal.total;
  h.travel(t,dt,floorAt,true,washing?.83:work?.63:0,true,washing||work?.81:0);
  if(washing){
   const a=v.wash*5;
   h.rig.ArmR.rotation.x-=.18*Math.sin(a);h.rig.ArmR.rotation.y+=.21*Math.cos(a);
   h.rig.ElbowR.rotation.x+=.24*Math.sin(a);
  }
 }
}
