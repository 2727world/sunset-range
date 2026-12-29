import {nature,petPlace,paired,remember,validFriend} from './friend.js';
import {clamp} from './catalog.js';
import {clearOfTimber} from './terrain.js';
import {dist,mouth,creek,bounds} from './range.js';
import {wrapAngle} from './steering.js';
export const strokes=3,gentle=.56;
export const stature=c=>clamp((c.kg/520)**.335,.5,1.16);
// The muzzle passes beside the handler’s right hip, leaving room for a
// bent elbow. The smallest calf still needs its full collision radius.
export const armLength=c=>Math.max(1.24,.46+1.29*stature(c));
const walker=r=>r&&!r.cut&&!r.picnic&&(!r.horse||r.horse.mode==='stay');
export function companion(s,seat,tag){
 const p=s.outing,r=p?.riders[seat];
 if(!walker(r)||r.z>mouth-2.3)return;
 return p.herd.filter(v=>v.leader===seat&&v.visited&&!v.missed&&v.z<mouth-1.7&&v.id!==p.dog.tag&&
  dist(v,r)<11&&(tag==null||v.id===tag)).sort((a,b)=>dist(a,r)-dist(b,r))[0];
}
function contact(r,v,c){
 const gap=dist(r,v)-armLength(c);
 const face=Math.abs(wrapAngle(Math.atan2(r.x-v.x,r.z-v.z)-v.angle));
 const side=Math.abs(wrapAngle(Math.atan2(v.x-r.x,v.z-r.z)-r.angle));
 return gap<.16&&gap>-.26&&face<.42&&side<.19&&v.speed<.61;
}
export function greeting(s,seat){
 const p=s.outing,r=p?.riders[seat],h=r?.hello;
 if(!h)return;
 const v=p.herd.find(v=>v.id===h.tag),c=s.herd.find(c=>c.id===h.tag);
 return {h,v,c,r,ready:contact(r,v,c),gap:Math.max(0,dist(r,v)-armLength(c)),known:!!s.today.petted?.includes(c.id)};
}
function facing(p,r,c,v){
 const base=Math.atan2(v.x-r.x,v.z-r.z),reach=armLength(c);
 let best=Infinity,turn=base;
 for(let i=0;i<20;i++){
  const a=base+(i%2?1:-1)*Math.ceil(i/2)*Math.PI/10;
  const x=r.x+reach*Math.sin(a),z=r.z+reach*Math.cos(a);
  if(x<bounds.left+.8||!clearOfTimber(x,z,1.36)||x>creek(z)-1.14||z<bounds.top+1||z>mouth-1.36)continue;
  let cost=Math.abs(a-base);
  for(const u of p.riders)if(u){
   if(u!==r)cost+=8*Math.max(0,2.32-dist(u,{x,z}));
   if(u.horse)cost+=6*Math.max(0,2.41-dist(u.horse,{x,z}));
  }
  for(const o of p.herd)if(o!==v)cost+=Math.max(0,2-dist(o,{x,z}))*(o.parked?5:.41);
  if(cost<best){turn=a;best=cost}
 }
 return wrapAngle(turn);
}
export function greetCommand(s,seat,a){
 const p=s.outing,r=p.riders[seat];
 if(a.op==='greet'){
  if(r.hello){delete r.hello;return ''}
  if(!walker(r))return '先下马，走近一点再叫它';
  if(p.dog.disc&&p.dog.seat===seat)return '等麦粒把飞盘送回来';
  const v=companion(s,seat,a.tag);
  if(!v)return '在门外靠近你带的牛，11 米内可以叫它的名字';
  const c=s.herd.find(c=>c.id===v.id);
  r.hello={tag:v.id,since:p.time,n:0,last:-1};
  r.tx=r.x;r.tz=r.z;r.speed=r.pace=0;r.heading=null;
  r.angle=facing(p,r,c,v);v.parked=v.missed=false;
  return '';
 }
 const q=greeting(s,seat);
 if(!q||a.tag!==q.v.id||a.i!==q.h.n)return '请先叫它的名字';
 if(!q.ready)return '等它把头靠近再摸摸它';
 const {h,c}=q;
 if(p.time-h.last<gentle)return '慢一点，让它放松';
 if(h.n>=strokes)return '它已经放松下来了';
 const spot=a.value===undefined?1:a.value;
 if(!petPlace(spot))return '轻轻摸一摸绒顶、额头或鼻梁';
 h.n++;h.last=p.time;h.spot=spot;
 if(spot===nature(c).spot)h.found=true;
 // The usual care always works. Finding the favourite spot is optional.
 // A second meeting can find it, but never farms trust or days together.
 if(h.n===strokes&&h.found)remember(c,s.day);
 if(h.n===strokes&&!q.known){
  (s.today.petted??=[]).push(c.id);c.checked=true;
  c.calm=clamp(c.calm+7);c.trust=clamp(c.trust+6);
 }
 return '';
}
// A dismounted rider is often on the far side of the horse. Route
// the approaching cow around a flank and then back to the open palm.
function aroundHorse(p,v,point){
 let aim=point,closest=Infinity;
 const dx=point.x-v.x,dz=point.z-v.z,len=Math.hypot(dx,dz);
 if(len<.48)return aim;
 const x=dx/len,z=dz/len;
 for(const u of p.riders){
  const horse=u?.horse;if(!horse)continue;
  const along=(horse.x-v.x)*x+(horse.z-v.z)*z;
  const side=(v.x-horse.x)*z-(v.z-horse.z)*x;
  if(along<.05||along>len||Math.abs(side)>1.92||along>closest||dist(horse,point)<1.99)continue;
  closest=along;
  for(const sign of side>=0?[1,-1]:[-1,1]){
   const bend={x:horse.x+sign*z*2.99,z:horse.z-sign*x*2.99};
   if(bend.x<bounds.left+.68||!clearOfTimber(bend.x,bend.z,.82)||bend.x>creek(bend.z)-.75||bend.z<bounds.top+.4||bend.z>mouth-.95)continue;
   aim=bend;break;
  }
 }
 return aim;
}
export function approach(p,r,v,c,dt,stride){
 v.munch=v.drinking=v.waiting=false;
 const gap=armLength(c),close=dist(v,r)<gap+1;
 // A timid cow watches the offered hand before stepping in.
 if(p.time-r.hello.since<(paired(c)?.09:.31)+(100-c.trust)*(nature(c).kind==='pal'?.003:.008)){v.speed=0;return}
 const {x,z}=aroundHorse(p,v,{x:r.x+gap*Math.sin(r.angle),z:r.z+gap*Math.cos(r.angle)});
 const prev=v.angle;
 if(dist(v,{x,z})<.072)v.speed=0;
 else stride(p,v,x,z,close?.96:1.95+c.trust*.014,dt,.62);
 if(close){
  const look=Math.atan2(r.x-v.x,r.z-v.z)-.157*clamp(gap+1-dist(v,r),0,1);
  v.angle=wrapAngle(prev+clamp(wrapAngle(look-prev),-dt*3.1,dt*3.1));
 }
}
export function validHello(s){
 if(!s.herd.every(c=>validFriend(c,s.day)))return false;
 const ids=s.today.petted;
 if(ids!==undefined&&(!Array.isArray(ids)||ids.length>160||new Set(ids).size!==ids.length||ids.some(id=>!Number.isSafeInteger(id)||id<1)))return false;
 const p=s.outing;
 return !p||p.riders.every((r,i)=>{
  if(!r||r.hello===undefined)return true;
  const h=r.hello;
  const c=s.herd.find(v=>v.id===h?.tag);
  return !!h&&!!c&&(h.spot===undefined&&h.found===undefined||
    h.n>0&&petPlace(h.spot)&&(h.found===undefined? h.spot!==nature(c).spot:
      h.found===true&&(h.n>1||h.spot===nature(c).spot)&&(h.n!==strokes||c.friend?.last===s.day)))&&walker(r)&&r.tx===r.x&&r.tz===r.z&&r.speed===0&&r.z<=mouth-2.3&&
   Number.isFinite(h.since)&&h.since>=0&&h.since<=p.time&&Number.isInteger(h.n)&&h.n>=0&&h.n<=strokes&&
   (h.n===strokes?!!ids?.includes(h.tag):true)&&Number.isFinite(h.last)&&(h.n===0?h.last===-1:h.last>=h.since&&h.last<=p.time)&&
   p.herd.some(v=>v.id===h.tag&&v.leader===i&&v.visited);
 });
}
