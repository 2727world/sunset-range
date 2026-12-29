import {roll,clamp,people} from './catalog.js';
import {highland,highlands} from './country.js';
import {clearOfTimber} from './terrain.js';
import {dist,allowed,creek,mouth} from './range.js';
import {grazingNote} from './lease.js';
import {flow} from './accounts.js';
import {communityWork} from './community.js';

const calves=[
 ['榛子','hereford','白鼻梁，爱听低低的哨声'],
 ['小石头','angus','黑毛，右耳有一枚黄牌'],
 ['椰奶','charolais','一身白毛，怕快跑的马'],
 ['肉桂','shorthorn','棕红毛，饿了会叫'],
 ['乌梅','angus','黑毛，看到人会先转身'],
 ['小杏','hereford','白脸红身，跟紧妈妈才安心']
];
export const rescuePay=36;
export const rescueOps=['searchCalf','soothe','showDam','reunite'];
const shift=(p,a,d)=>({x:p.x+Math.sin(a)*d,z:p.z+Math.cos(a)*d});
const room=v=>v.x> -380&&v.x<creek(v.z)-8&&v.z> -352&&v.z<mouth-7&&clearOfTimber(v.x,v.z,3.66);
function path(f,seed){
 // Pick a strip on the side away from the water. The same trail is
 // reconstructed on the peers, including the side of each muddy print.
 let best;
 for(let n=0;n<60;n++){
  const a=roll(seed+n*538)*Math.PI*2,bend=(roll(seed+n+78)-.5)*.83;
  const trail=Array.from({length:8},(_,i)=>shift(f,a+bend*Math.sin(i*.74),5+i*5.47));
  const end=trail.at(-1),dam=shift(f,a+Math.PI*.8,18);
  if(dist(dam,f.pool)<12||!room(dam)||trail.some(v=>dist(v,f.pool)<10||!room(v)))continue;
  best={trail,dam};
  if(Array.from({length:15},(_,i)=>({x:dam.x+(end.x-dam.x)*i/14,z:dam.z+(end.z-dam.z)*i/14})).every(room))return best;
 }
 return best??{trail:Array.from({length:8},(_,i)=>shift(f,Math.atan2(f.x-f.pool.x,f.z-f.pool.z),3+i*2.6)),dam:shift(f,1.55,15)};
}
export function lostNotice(s){
 const day=s.day,n=(day-1)%calves.length;
 const [name,breed,hint]=calves[n];
 const field=grazingNote(s)?.id||highlands[(day-1)%7].id;
 const f=highland(field),who=f.neighbor==='tom'?'jo':'tom';
 return {name,breed,hint,field,who,owner:people[who].name,seed:s.seed*113+s.day*117};
}
export function beginSearch(s,p,r,seat){
 if(s.today.reunited)return '母子已经团聚了';
 if(p.seek){
  if(p.seek.seat!==seat)return '有伙伴在带麦粒找牛';
  delete r.camp;delete p.seek;r.tx=r.x;r.tz=r.z;r.heading=null;return '';
 }
 if(r.horse?.mode&&['call','up','down'].includes(r.horse.mode))return '等马站稳再找';
 if(p.opened==null||p.dog.disc||p.dog.tag)return '开门后等麦粒空下来';
 const note=lostNotice(s),f=highland(note.field);
 if(dist(f,r)>f.r+3)return '先到'+f.title+'，从草坡上的蹄印开始找';
 const {trail,dam}=path(f,note.seed),calf=trail.at(-1);
 const animal=(v,angle)=>({...v,speed:0,angle});
 p.seek={seat,field:f.id,trail,step:0,mode:'trail',calf:animal(calf,Math.atan2(f.x-calf.x,f.z-calf.z)),dam:animal(dam,Math.atan2(calf.x-dam.x,calf.z-dam.z)),
  at:p.time,heard:0,until:-1,scares:0,last:-10};
 p.dog.seat=seat;
 // The herd keeps eating and drinking here even if its rider goes to
 // look for the neighbour’s calf. Nobody must babysit the meal timer.
 r.camp=f.id;r.free=true;r.rest=false;r.tx=r.x;r.tz=r.z;r.heading=null;r.speed=0;
 delete r.hay;delete r.drove;delete r.cut;
 return '';
}
const lookAt=(v,goal,dt)=>{
 const a=Math.atan2(goal.x-v.x,goal.z-v.z)-v.angle;
 v.angle+=clamp(Math.atan2(Math.sin(a),Math.cos(a)),-dt*3.48,dt*3.48);
};
export function dogSearch(p,dt,stride){
 const q=p.seek;
 if(!q)return false;
 const d=p.dog,r=p.riders[q.seat];
 if(q.mode==='trail'){
  const goal=q.trail[q.step],gap=dist(r,d);
  if(q.step&&gap>14){d.speed=0;lookAt(d,r,dt);return true}
  stride(p,d,goal.x,goal.z,5.06,dt,.27);
  if(dist(d,goal)<1.44&&p.time>q.until){
   q.step++;d.bark=p.time;q.until=p.time+.24;
   if(q.step===q.trail.length-1){q.mode='calm';q.at=p.time;q.until=-1}
  }
  return true;
 }
 const to=dist(d,q.calf)<3.16?shift(q.calf,Math.atan2(d.x-q.calf.x,d.z-q.calf.z),4.21):d;
 if(q.mode==='calm'){
  if(to===d){d.speed=0;lookAt(d,q.calf,dt)}
  else stride(p,d,to.x,to.z,4,dt,.27);
  return true;
 }
 return false;
}
// Keep the tracker on the visible prints, then stop at a safe calling
// distance. Clicking the calf itself would make the rider walk into it.
export function searchGuide(p){
 const q=p.seek,r=p.riders[q.seat],v=q.calf;
 if(q.mode==='trail'){
  const pt=q.trail[Math.max(0,q.step-1)];
  return dist(r,p.dog)>12&&dist(r,pt)>16?p.dog:pt;
 }
 if(q.mode==='calm'||q.mode==='follow'&&dist(v,r)>14){
  return shift(v,Math.atan2(r.x-v.x,r.z-v.z),Math.min(dist(v,r),5.42));
 }
 return q.dam;
}
export function calmState(p){
 const q=p.seek,r=p.riders[q.seat],gap=dist(r,q.calf);
 const scared=p.time<q.until;
 const slow=r.speed<.78&&!['up','down','call'].includes(r.horse?.mode);
 const ready=!scared&&p.time-q.last>1.46&&gap<=8.5&&slow;
 return {ready,gap,scared,slow};
}
export function searchStep(p,dt,stride){
 const q=p.seek;if(!q)return;
 const {calf:v,dam}=q,r=p.riders[q.seat];
 v.speed=dam.speed=0;
 if(q.mode==='home'){
  lookAt(dam,v,dt);
  if(dist(v,dam)>2.34)stride(p,v,dam.x,dam.z,2.61,dt,.51);
  else lookAt(v,dam,dt);
  return;
 }
 if(q.mode==='trail')return;
 if(q.mode==='calm'){
  const gap=dist(v,r);
  if(q.until>p.time&&q.away){
   stride(p,v,q.away.x,q.away.z,3.87,dt,.51);
   return;
  }
  delete q.away;
  if(gap<6.3&&r.speed>4.4&&q.scares<4&&p.time-q.last>.7){
   const a=Math.atan2(v.x-r.x,v.z-r.z);
   const to=[0,1,-1,1.6,-1.6].map(d=>shift(v,a+d,4.86)).find(room);
   if(to){q.away=to;q.scares++;q.until=p.time+1.4;q.last=p.time;return}
  }
  lookAt(v,r,dt);
  return;
 }
 const a=dist(v,dam),d=dist(v,r);
 if(a<7.52){
  lookAt(dam,v,dt);
  if(a>2.4)stride(p,v,dam.x,dam.z,3.4,dt,.51);
  else lookAt(v,dam,dt);
 }else if(d>3.12&&d<17)stride(p,v,r.x,r.z,3.68,dt,.51);
 else lookAt(v,r,dt);
}
export function helpCalf(s,seat,a){
 const p=s.outing,r=p.riders[seat],q=p.seek;
 if(a.op==='searchCalf')return beginSearch(s,p,r,seat);
 if(!q||q.seat!==seat||q.mode==='home'||s.today.reunited)return '先让麦粒循着蹄印找牛';
 const {calf:v,dam}=q;
 if(a.op==='soothe'){
  if(q.mode!=='calm')return '等麦粒找到小牛';
  const {gap,ready}=calmState(p);
  if(!ready)return gap>8.5?'靠近到 8 米左右，别冲过去':'停一停，等小牛回头看你';
  if(a.i!==q.heard)return '它已经听见这一声了';
  q.last=p.time;
  if(++q.heard===2){q.mode='follow';q.at=p.time}
  return '';
 }
 if(q.mode!=='follow')return '先停下轻声唤牛，让它认得你';
 if(a.op==='showDam'){
  // A guide can set a walking line, but the calf only follows a nearby
  // rider. A gallop or an interruption means going back to pick it up.
  if(dist(v,r)>15)return '小牛在等你，回头接近它';
  const to=shift(dam,Math.atan2(dam.x-r.x,dam.z-r.z),3.48);
  if(r.horse&&['up','down','call'].includes(r.horse.mode))r.horse.route=to;else{r.tx=to.x;r.tz=to.z;r.heading=null}r.pace=0;
  return '';
 }
 if(a.op!=='reunite'||dist(v,dam)>4.85||dist(r,dam)>10.5)return '一起走到母牛身边，再交还小牛';
 const note=lostNotice(s);
 q.mode='home';q.at=p.time;
 r.tx=r.x;r.tz=r.z;r.pace=0;r.heading=null;
 if(r.horse)delete r.horse.route;
 s.today.reunited=note.field;s.totals.reunited=(s.totals.reunited||0)+1;
 flow(s,'range',rescuePay);communityWork(s,note.who,'calf');
 return '';
}
export function validSearch(s){
 const p=s.outing,q=p?.seek;
 if(s.today.reunited!==undefined&&!highland(s.today.reunited))return false;
 if(s.totals.reunited!==undefined&&(!Number.isSafeInteger(s.totals.reunited)||s.totals.reunited<1))return false;
 if(!q)return q===undefined;
 const f=highland(q.field);
 if(!f||q.field!==lostNotice(s).field)return false;
 const pt=v=>v&&allowed(v.x,v.z)&&v.z<mouth-1;
 return Number.isInteger(q.seat)&&q.seat>=0&&q.seat<4&&!!p.riders[q.seat]&&
  [q.calf,q.dam].every(v=>pt(v)&&Number.isFinite(v.angle)&&Number.isFinite(v.speed))&&
  dist(f,q.dam)<=19&&Array.isArray(q.trail)&&q.trail.length===8&&q.trail.every(v=>pt(v)&&dist(f,v)<45)&&Number.isInteger(q.step)&&q.step>=0&&q.step<=7&&
  Number.isInteger(q.heard)&&q.heard>=0&&q.heard<=2&&Number.isInteger(q.scares)&&q.scares>=0&&q.scares<=4&&
  [q.at,q.until,q.last].every(Number.isFinite)&&q.at>=0&&q.at<=p.time&&q.last<=p.time&&q.until<=p.time+1.41&&(!q.away||pt(q.away))&&
  ['trail','calm','follow','home'].includes(q.mode)&&
  (q.mode==='home'?s.today.reunited===q.field:!s.today.reunited)&&
  (q.mode==='trail'?q.step<=6&&q.heard===0:q.step===7&&(q.mode==='calm'?q.heard<2:q.heard===2));
}
