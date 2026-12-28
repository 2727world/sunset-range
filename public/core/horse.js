// The stock horse is part of the shared meadow, even while its rider is
// walking. A whistle calls it to an open side of the rider, through the gate.
import {bypass} from './bridle.js';
import {allowed,dist,constrain,trailAim,creek,mouth} from './range.js';
import {clamp} from './catalog.js';
import {wrapAngle} from './steering.js';

export const saddleTime=.83;
export const mounts=['栗风','银星','墨石','赤霞'];
export const hitch=i=>({x:[3.46,-3.46,7.52,-7.52][i],z:23.94,angle:Math.PI+(i%2?-1:1)*.27,
 speed:0,mode:'stay',at:0,side:1,metres:0});
export const mounted=r=>r?.horse?.mode==='ride';
export const boarding=r=>r?.horse?.mode==='up'||r?.horse?.mode==='down';
export function saddleHeight(p,h){
 if(!h||h.mode==='stay'||h.mode==='call')return 0;
 if(h.mode==='ride')return 1;
 const t=clamp((p.time-h.at)/saddleTime,0,1);
 const f=t*t*(3-2*t);
 return h.mode==='up'?f:1-f;
}
export function validHorse(h,p,r){
 return h===undefined||!!h&&allowed(h.x,h.z)&&['angle','speed','at','metres'].every(k=>Number.isFinite(h[k]))&&
  (h.side===1||h.side===-1)&&h.at>=0&&h.at<=p.time+.001&&h.speed>=0&&h.metres>=0&&
  ['stay','call','up','ride','down'].includes(h.mode)&&
  (h.route===undefined||h.route&&['call','up','down'].includes(h.mode)&&allowed(h.route.x,h.route.z))&&
  (!boarding(r)||allowed(h.footX,h.footZ)&&Math.hypot(h.footX-h.x,h.footZ-h.z)<1.8)&&
  (!mounted(r)||dist(r,h)<.02);
}
function sideOf(p,v,offset,mode,horse){
 const radius=mode==='foot'?.38:1.06;
 let best=null;
 for(const d of [1,-1]){
  const x=v.x+Math.cos(v.angle)*offset*d,z=v.z-Math.sin(v.angle)*offset*d;
  const spot=constrain(p,v,x,z,radius);
  const cost=(horse ? .23*dist(horse,spot) : 0)+Math.hypot(spot.x-x,spot.z-z)+p.herd.reduce((a,c)=>a+Math.max(0,1.07-dist(spot,c)),0);
  if(!best||cost<best.cost)best={...spot,side:d,cost};
 }
 return best;
}
export function saddleCommand(p,r,seat){
 const h=r.horse??=hitch(seat);
 if(boarding(r))return '正在上下马';
 if(h.mode==='call'){h.speed=0;h.mode='stay';resumeRoute(r,h);return ''}
 if(p.dog.disc&&p.dog.seat===seat)return '等麦粒把飞盘带回来再上马';
 if(mounted(r)){
  const spot=sideOf(p,h,1.04,'foot');
  Object.assign(h,{mode:'down',at:p.time,side:spot.side,footX:spot.x,footZ:spot.z,speed:0});
 }else{
  h.mode='call';h.at=p.time;
 }
 r.tx=r.x;r.tz=r.z;r.speed=0;r.pace=0;r.heading=null;
 return '';
}
// The nose projects further forward than the shoulder. Leave room to stop at
// a rail and turn through the entrance, even at a canter.
const hoofSpace=.98;
export function horseSpace(p,r,x,z){
 const a=constrain(p,r,x,z,hoofSpace,1.746,1.257);
 // Check the bit and the rump against the curved bank as the horse turns.
 if(a.x>18)for(const d of [1.668,-1.186]){
  const dx=Math.sin(r.angle)*d,dz=Math.cos(r.angle)*d;
  a.x=Math.min(a.x,creek(a.z+dz)-.193-dx);
 }
 return a;
}
function ride(p,r,dt){
 const h=r.horse,manual=r.heading!=null;
 let target=trailAim(p,r,r.tx,r.tz,hoofSpace);
 if(!manual&&!r.race&&!r.cut)target=bypass(p,r,target,.875,r);
 const dx=target.x-r.x,dz=target.z-r.z,d=Math.hypot(dx,dz);
 const want=manual?r.heading+Math.PI:d>.04?Math.atan2(dx,dz):r.angle;
 const delta=wrapAngle(want-r.angle);
 r.angle=wrapAngle(r.angle+clamp(delta,-3.86*dt,3.86*dt));
 const reverse=manual&&Math.cos(r.angle)*dz+Math.sin(r.angle)*dx<0;
 const pace=reverse?2.28:r.pace?9.68:r.free?3.87:3.44;
 const max=d<.055?0:Math.min(d*(manual?10:4),pace*clamp(Math.cos(delta)+.24,.14,1));
 const speed=clamp(max,h.speed-dt*19.2,h.speed+dt*10.7);
 const inc=Math.min(speed*dt,d);
 const bearing=manual?r.angle+(reverse?Math.PI:0):Math.atan2(dx,dz);
 const v=horseSpace(p,r,r.x+Math.sin(bearing)*inc,r.z+Math.cos(bearing)*inc);
 const moved=dist(v,r);
 r.x=h.x=v.x;r.z=h.z=v.z;h.angle=r.angle;
 r.speed=h.speed=Math.min(pace,moved/dt);
}
// A destination chosen as the rider swings into/out of the saddle must
// survive the animation. Continuous steering cancels this queued route.
function resumeRoute(r,h){
 if(!h.route)return;
 r.tx=h.route.x;r.tz=h.route.z;r.heading=null;
 delete h.route;
}
export function horseTick(p,r,dt,stride){
 const h=r.horse;
 if(!h||h.mode==='stay')return false;
 if(h.mode==='ride'){ride(p,r,dt);return true}
 if(boarding(r)){
  const s=saddleHeight(p,h);
  r.x=h.footX*(1-s)+h.x*s;r.z=h.footZ*(1-s)+h.z*s;r.angle=h.angle;
  r.tx=r.x;r.tz=r.z;r.speed=0;
  if(p.time-h.at>=saddleTime){
   h.mode=h.mode==='up'?'ride':'stay';
   delete h.footX;delete h.footZ;resumeRoute(r,h);
  }
  return true;
 }
 // Call from across a paddock or either side of the open gate.
 const to=sideOf(p,r,1.09,'hoof',h);
 stride(p,h,to.x,to.z,Math.min(9.64,1.9+dist(h,r)*1.18),dt,.84);
 if(dist(h,r)<1.31&&r.speed<.55&&(r.z>mouth)===(h.z>mouth)){
  r.tx=r.x;r.tz=r.z;
  h.angle=r.angle;
  Object.assign(h,{mode:'up',at:p.time,side:-to.side,speed:0,footX:r.x,footZ:r.z});
  return true;
 }
 return false;
}
