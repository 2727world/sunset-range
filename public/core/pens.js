import {free,walkStep,cowBody,cowFits,hitsCow,walkerRadius} from './navigation.js';
import {clamp,roll} from './catalog.js';
import {wrapAngle} from './steering.js';

const {PI}=Math;
// Ease around a stationary flank in a packed pen. Only engage after
// sustained forward input has failed. Never reverse the walker's input,
// move a stationary player, or skip a collision check.
function gapBeside(pos,x,z,truck,bodies,side){
 let best=null,score=.156;
 for(const hand of [1,-1])for(let j=1;j<=6;j++){
  const a=j*PI/12*hand,c=Math.cos(a),s=Math.sin(a);
  const u=x*c+z*s,v=z*c-x*s;
  let d=.08;
  while(d<1.28&&free(pos.x+u*d,pos.z+v*d,truck,bodies))d+=.08;
  const value=(d-.08)*(.49+.51*c)+(hand===side?.082:0);
  if(value>score){best={u,v,x,z,hand,left:.3};score=value}
 }
 return best;
}
export function penWalk(p,dx,dz,dt,truck,bodies,door,state){
 const d=Math.hypot(dx,dz);
 if(d<=.0001){state.slow=state.side=0;state.gap=null;return false}
 const a=p.x,b=p.z,x=dx/d,z=dz/d;
 let gap=state.gap,blockedByCow=false;
 if(gap&&(gap.left<=0||x*gap.x+z*gap.z<.948||x*gap.u+z*gap.v<-.001))gap=state.gap=null;
 if(!gap&&state.slow>.21){
  state.slow=0;
  if(free(a+x*.29,b+z*.29,truck)&&bodies.some(v=>hitsCow(v,a+x*.19,b+z*.19,walkerRadius+.22))){
   blockedByCow=true;
   gap=state.gap=gapBeside(p,x,z,truck,bodies,state.side);
   if(gap)state.side=gap.hand;
  }
 }
 if(gap){
  walkStep(p,gap.u*d,gap.v*d,truck,bodies,door);
  gap.left-=dt;
  if(Math.hypot(p.x-a,p.z-b)<d*.23)gap.left=0;
 }else{
  walkStep(p,dx,dz,truck,bodies,door);
  const forward=(p.x-a)*x+(p.z-b)*z;
  state.slow=Math.max(0,(state.slow||0)+dt*(1-2.8*forward/d));
  if(!state.slow)state.side=0;
 }
 // In a full pen a delay can wedge both shoulders into the next row.
 // Signal before stepping into a gap if two or more cattle flank it.
 if(!blockedByCow&&bodies.length>8){
  let near=0,ahead=false;
  for(const v of bodies)if((v.x-a)**2+(v.z-b)**2<10.56){
   near++;
   if(!ahead)ahead=hitsCow(v,a+x*.64,b+z*.64,walkerRadius+.23);
   if(near>=2&&ahead)return true;
  }
 }
 return blockedByCow;
}

const full=[
 [[-20.63,.14,PI],[-18.79,.18,PI],[-16.97,.17,PI],[-15.18,.19,PI],[-13.34,.145,PI],[-11.37,.16,PI],
  [-20.71,3.46,0],[-18.93,3.51,0],[-17.19,3.39,0],[-15.38,3.35,0],[-13.55,3.36,0],[-11.54,3.47,0],
  [-20.97,-3.56,PI],[-19.23,-3.58,PI],[-17.48,-3.54,PI],[-11.17,-3.56,PI]],
 [[-32.66,.288,PI],[-30.83,.301,PI],[-28.92,.29,PI],[-27.05,.291,PI],[-25.19,.291,PI],[-23.28,.297,PI],
  [-32.79,3.42,0],[-30.92,3.42,0],[-29.06,3.44,0],[-27.26,3.41,0],[-25.42,3.41,0],[-23.46,3.48,0],
  [-28.30,-3.56,PI-.077],[-26.03,-2.51,1.571],[-23.17,-3.56,PI],[-30.83,6.28,1.571]]
];
const sparse=[
 [[-18.69,.13,1.04],[-13.28,-.29,-.21],[-17.51,3.48,-.42],[-11.48,3.64,-.42],[-20.39,-3.47,2.6],[-20.56,4.06,.22],[-11.32,-3.44,3.13],[-15.89,-1.51,1.22]],
 [[-29.34,.38,.77],[-24.54,-.61,.46],[-26.56,3.37,-.31],[-32.13,4.17,1.01],[-23.49,4.194,-.11],[-28.43,4.31,-.38],[-32.61,.79,-.094],[-23.41,-3.44,3.1]]
];
export function penSlot(field,j,crowded=false){return (crowded?full:sparse)[field][j]}
export function grazingSpot(field,j,crowded){return penSlot(field,j,crowded).slice(0,2)}

// Stable, non-overlapping starts for both paddocks. Repartition only when
// the farm changes. A portrait, brush stroke or feeding camera must never
// leak its temporary turn into the next frame of the simulation.
export function resetPen(cows,reshuffle){
 const bodies=cows.map(c=>c.body);
 if(!reshuffle&&cows.every(c=>c.body)){
  let resized=false;
  for(const c of cows){
   if(c.size!==c.body.scale){c.body.scale=c.size;resized=true}
  }
  if(!resized||bodies.every(b=>cowFits(b,null,bodies,b)))return bodies;
 }
 for(let i=0;i<cows.length;i++){
  const c=cows[i],[x,z,angle]=c.home;
  c.body=bodies[i]=cowBody(x,z,angle,c.size);
  c.roam=null;c.stride=0;c.turn=0;c.makeRoomUntil=0;
 }
 return bodies;
}
function aim(c,time){
 const salt=c.c.id*1741+Math.floor(time*.08)*791+173*c.turn++;
 const [x,z,face]=c.home;
 const r=c.crowded?.184+roll(salt)*.17:.51+roll(salt)*1.52;
 const a=c.crowded?face+(roll(salt+3)-.5)*.57:roll(salt+7)*2*PI;
 return {x:x+r*Math.sin(a),z:z+r*Math.cos(a),next:time+6+roll(salt+1)*8,
  restUntil:time+roll(salt+13)*3.7,chew:roll(salt+5)>.26};
}
// A calm, well-known cow takes a few curious steps towards the player.
// Other animals sniff, chew and amble in their own small patch. Turning
// and stepping are separate attempts, so a blocked hoof can still pivot.
export function penStep(c,time,dt,person,truck,bodies,partners,lane){
 const body=c.body,k=c.size,head=Math.atan2(body.sn,body.cs);
 const dx=person.x-body.x,dz=person.z-body.z,d=Math.hypot(dx,dz);
 const look=d<2.93*k+.65;
 if(!c.roam||time>c.roam.next)c.roam=aim(c,time);
 const q=c.roam,active=c.c.health>35;
 const wait=time<(c.makeRoomUntil||0);
 const curious=active&&!wait&&!c.crowded&&c.c.trust>=52&&look&&d<3.88;
 const pause=time<q.restUntil;
 const x=look?dx:q.x-body.x,z=look?dz:q.z-body.z;
 const target=look||!pause?Math.atan2(x,z):head;
 const delta=wrapAngle(target-head);
 const turn=active&&!wait?clamp(delta,-dt*.823,dt*.823):0;
 const dist=look?d-k*1.83-.574:Math.hypot(x,z)-.123;
 const walk=active&&!wait&&dist>0&&(!look&&!pause||curious)&&Math.abs(delta)<.768;
 const length=walk?Math.min(dist,dt*(curious?.61:c.crowded?.156:.428)):0;
 const interior=c.c.field?[-33.02,-23.01]:[-21.13,-10.72];
 const check=(a,step,side=0)=>{
  const v=cowBody(body.x+Math.sin(a)*step+Math.cos(a)*side,body.z+Math.cos(a)*step-Math.sin(a)*side,a,k);
  if(v.x<interior[0]||v.x>interior[1]||v.z< -4.954||v.z>6.365||
     hitsCow(v,person.x,person.z,walkerRadius+.013))return false;
  if(partners?.size)for(const p of partners.values())if(hitsCow(v,p.x,p.z,walkerRadius))return false;
  if(!cowFits(v,truck,bodies,body))return false;
  Object.assign(body,v);
  return true;
 };
 let walked=0;
 // A curious nose used to pin a walker between two other animals. The
 // handler asks for a strip through the herd, not a larger circular force
 // that just packs the first cow against the fence. Keep testing the
 // actual seven-part body and the other animals on every little footfall.
 if(lane&&dt>0&&d<4.4&&(lane.step||lane.hold)){
  const f=lane.x,g=lane.z;
  const along=-dx*f-dz*g,across=-dx*g+dz*f;
  const width=.52+k*(.69+Math.abs(body.sn*g-body.cs*f)*1.12);
  const edge=lane.hold?.85:0;
  if(along>-.41-k*.89&&along<1.42+k*1.49+Math.min(.34,edge)&&Math.abs(across)<width+edge){
   const lr=Math.abs(across)>.025?Math.sign(across):c.c.id%2?1:-1;
   const outX=-dx/(d||1),outZ=-dz/(d||1);
   const n=Math.min(dt,.095)*(lane.hold?1.81:1.43);
   // Turn a shoulder into the corridor before sidestepping.
   const angle=wrapAngle(Math.atan2(f,g)-head);
   const yaw=Math.abs(angle)<PI/2?angle:wrapAngle(angle+PI);
   const facing=head+clamp(yaw,-dt*1.06,dt*1.06);
   const slip=(x,z)=>{
    const span=Math.hypot(x,z);
    if(span<.01)return false;
    const step=n/span;
    const sideStep=a=>check(a,(x*Math.sin(a)+z*Math.cos(a))*step,(x*Math.cos(a)-z*Math.sin(a))*step);
    return lane.hold&&sideStep(facing)||sideStep(head)||lane.hold&&sideStep(head-clamp(yaw,-dt*.88,dt*.88));
   };
   // Back first when hemmed in, step sideways when a shoulder is free.
   const sideX=g*lr,sideZ=-f*lr;
   const weight=Math.abs(across)<.81&&d<2.25*k?1.37:.27;
   if(slip(sideX+outX*weight,sideZ+outZ*weight)||
      slip(sideX,sideZ)||slip(outX,outZ)||slip(outX*1.27-sideX,outZ*1.27-sideZ)||
      Math.abs(across)<.31&&slip(-sideX,-sideZ)||
      lane.hold&&(slip(sideX-f,sideZ-g)||slip(sideX+f,sideZ+g)))walked=n;
   if(!walked&&lane.hold&&!check(facing,0)&&Math.abs(yaw)>.07)check(head-clamp(yaw,-dt*.78,dt*.78),0);
   c.makeRoomUntil=time+1.23;
  }
 }
 if(!walked&&dt>0&&(length>0||Math.abs(turn)>.0005)&&!(time<c.makeRoomUntil)){
  if(check(head+turn,length))walked=length;
  else if(length>0&&check(head,length))walked=length;
  else if(Math.abs(turn)>.0005&&check(head+turn,0))walked=0;
  else if(!look)q.next=Math.min(q.next,time+.74);
 }
 const pace=walked/Math.max(.001,dt);
 const stride=Math.min(1.12,pace*1.37);
 c.stride+=(stride-c.stride)*(1-Math.exp(-12*dt));
 const angle=Math.atan2(body.sn,body.cs);
 return {x:body.x,z:body.z,angle,pace:c.stride,look,graze:!look&&!walked&&active&&q.chew,
  glance:clamp(wrapAngle(target-angle),-.26,.26)};
}
