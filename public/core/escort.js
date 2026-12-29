// Ride abreast of the last row on a real pasture transfer. The line is a
// moving reference, not a rail. Haunches, shoulders, hooves and the dog
// still go through the shared world collision and terrain constraints.
import {highland} from './country.js';
import {dist,boundPoint,allowed} from './range.js';
import {travelTo} from './droving.js';
import {boarding} from './horse.js';
import {roll,clamp} from './catalog.js';
import {flow} from './accounts.js';
import {communityWork} from './community.js';

const choices=['grass','birds','calf'];
export const wings={left:-1,behind:0,right:1};
export const paces={walk:1.95,jog:3.38,ease:.59};
export const driveMiles=d=>Math.ceil(Math.max(0,d.length-d.along));
export const incident=d=>d.stops[d.passed];
export const onDrive=p=>p?.drive?.phase==='trail';
export const projectAlong=(d,v)=>(v.x-d.x)*d.u+(v.z-d.z)*d.w;
export const projectSide=(d,v)=>(v.z-d.z)*d.u-(v.x-d.x)*d.w;
// Positive right as seen when looking from behind the herd toward the pass.
export function spot(d,along,side=0){
 return boundPoint(d.x+d.u*along-d.w*side,d.z+d.w*along+d.u*side,1.78);
}
const target=(d,ahead,side=0)=>spot(d,d.along+ahead,side);
const lowStock=s=>s.outing.herd.map((v,i)=>({i,c:s.herd.find(c=>c.id===v.id)})).sort((a,b)=>a.c.age-b.c.age||a.i-b.i);
export function canEscort(s,f){
 const p=s.outing;
 if(!f||!p||p.walk||p.drive||p.fold||s.today.drive)return '每天可护送自家牛群赶场一次';
 if(p.muster||p.dog.disc||p.seek&&p.seek.mode!=='home'||p.riders.some(r=>r&&(r.picnic||r.hello||r.cut||r.race)))return '先完成手里的活';
 if(p.herd.every(v=>v.ate))return '牛群已经吃饱，明早再去赶场';
 const host=p.riders[0];
 if(dist(host,f)<79)return '至少离牧地 79 米才能组织长途赶场';
 if(p.riders.some(r=>r&&dist(r,host)>35)||p.herd.some(v=>dist(v,host)>47))return '全队集合，离领队近一点再出发';
 return '';
}
function alignment(d,pos){
 const f=highland(d.id),length=dist(pos,f);
 d.x=pos.x;d.z=pos.z;d.u=(f.x-pos.x)/length;d.w=(f.z-pos.z)/length;
 d.length=length-11;
}
function begin(s,f){
 const p=s.outing,err=canEscort(s,f);
 if(err)return err;
 p.opened??=p.time;
 const d=p.drive={id:f.id,phase:'gather',at:p.time,pace:'walk',along:0,passed:0,helped:0,stops:[],
  crew:p.riders.map((r,j)=>r?{side:[0,-1,1,0][j],saves:0}:null)};
 p.dog.tag=0;
 p.riders.forEach((r,j)=>{if(r)travelTo(p,r,j,{id:f.id})});
 alignment(d,p.riders[0]);
 return '';
}
function formLine(s,p,d){
 const a=p.riders[0];
 // Clear the stock gate and its hinges before moving out to a flank.
 if(a.z>6||Math.hypot(a.x,a.z-14)<17||p.herd.some(v=>!v.visited)||
    p.riders.some(r=>r&&(boarding(r)||r.horse?.mode==='call')))return;
 alignment(d,a);
 if(d.length<34){delete p.drive;return}
 d.phase='trail';d.ready=p.time;
 const salt=s.seed*.13+s.day*793+highland(d.id).field*231;
 const n=clamp(Math.round(d.length/39),2,6);
 const ages=lowStock(s);
 let last=-1;
 for(let i=0;i<n;i++){
  let k=(i+Math.floor(roll(salt+173*Math.floor(i/3))*3))%3;
  if(s.day===1&&i<2)k=i;
  if(k===last)k=(k+1)%3;
  last=k;
  const index=k===2?ages[0].i:Math.floor(roll(salt+57*i+4)*p.herd.length);
  const side=roll(salt+71*i+41)>.49?1:-1;
  const m=(i+.55+roll(salt+i*67)*.116)/n;
  d.stops.push({index,kind:choices[k],side,atDistance:10+(d.length-21)*m});
 }
 for(const r of p.riders)if(r){r.pace=1;r.heading=null;r.call=-99}
}
function record(s){
 const p=s.outing,d=p.drive;
 if(d.phase!=='arrived')return '先把大伙儿护送到草场';
 const amount=7+d.helped*5,site=highland(d.id);
 const stars=d.helped===d.stops.length;
 s.today.drive={id:d.id,heads:p.herd.length,helped:d.helped,n:d.stops.length,amount,metres:Math.round(d.length)};
 const book=s.trailBook??={};
 const page=book[d.id]??={trips:0,stars:false,best:0};
 page.trips++;page.stars||=stars;page.best=Math.max(page.best,d.helped);
 for(const v of p.herd){
  const c=s.herd.find(c=>c.id===v.id);
  c.trust=clamp(c.trust+1+d.helped);c.calm=clamp(c.calm+(stars?6:2));
 }
 flow(s,'range',amount);communityWork(s,site.neighbor,'drive');
 delete p.drive;
 return '';
}
export function escort(s,a,seat){
 const p=s.outing,d=p.drive;
 if(['start','leave','finish'].includes(a.task)&&seat!==0)return '由房主确认路线与交班';
 if(a.task==='start')return begin(s,highland(a.id));
 if(!d)return '先在牧区图上选护送的牧地';
 if(a.task==='finish')return record(s);
 if(a.task==='leave'){
  if(d.phase==='arrived')return record(s);
  p.riders.forEach((r,j)=>{if(r)travelTo(p,r,j,{id:d.id})});
  delete p.drive;
  return '';
 }
 if(d.phase!=='trail')return '等全群走出木门';
 if(Object.hasOwn(wings,a.task)){d.crew[seat].side=wings[a.task];return ''}
 if(Object.hasOwn(paces,a.task)){d.pace=a.task;return ''}
 if(a.task!=='dog')return '请选择赶场动作';
 const e=incident(d);
 if(!e?.at)return '看到掉队的牛再派麦粒';
 if(e.kind==='birds')return '鸟惊了牛，先放慢脚步，别追';
 if(e.dog!=null)return '麦粒已经出发';
 p.dog.seat=seat;e.dog=p.time;return '';
}
const lineCount=p=>Math.max(1,Math.min(5,Math.ceil(Math.sqrt(p.herd.length*1.25))));
const flank=(p,d,side)=>d.crew.filter((u,i)=>u&&u.side===side&&p.riders[i]);
const rear=p=>3.33+Math.floor((p.herd.length-1)/lineCount(p))*1.66;
export function escortOx(p,i){
 const d=p.drive,e=incident(d);
 if(e?.at!=null&&i===e.index&&e.kind!=='birds'){
  const lead=e.kind==='grass'?0:-2.42;
  return spot(d,e.atDistance+lead,e.side*(e.kind==='grass'?8.4:4.3));
 }
 const cols=lineCount(p),row=Math.floor(i/cols),width=Math.min(cols,p.herd.length-row*cols);
 const sway=.62*Math.sin(.96*p.time+.43*i);
 const offset=1.97*(i%cols-(width-1)*.5)+sway;
 return target(d,4.77-row*3.02+.32*Math.sin(p.time+i),offset);
}
export function escortDog(p){
 const d=p.drive,e=incident(d);
 if(e?.dog!=null){
  const v=p.herd[e.index];
  return {x:v.x-d.u*1.74-d.w*e.side*1.88,z:v.z-d.w*1.74+d.u*e.side*1.88};
 }
 return target(d,-rear(p)-.51,(d.crew[p.dog.seat].side>0?-1:1)*(lineCount(p)+2.45));
}
function moveHands(p,d,e){
 for(const [j,u] of d.crew.entries()){
  if(!u)continue;
  const r=p.riders[j],same=flank(p,d,u.side),n=same.indexOf(u);
  const toCow=e?.at!=null&&e.kind!=='birds'&&u.side===e.side;
  const offset=toCow?0:u.side?(lineCount(p)+2.83+n*1.62)*u.side:(n-(same.length-1)/2)*3.24;
  const point=toCow?spot(d,e.atDistance-(e.kind==='grass'?1.82:5.3)-n*3.62,
    u.side*(e.kind==='grass'?10.46:6.47)):target(d,(u.side?-.91:-rear(p))-n*.97,offset);
  r.tx=point.x;r.tz=point.z;
  if(dist(r,point)<.52)r.angle=Math.atan2(d.u,d.w);
 }
}
function resolved(p,d,e,dt){
 if(e.kind==='birds'){
  e.calm=clamp(e.calm+(d.pace==='ease'?dt:-.92*dt),0,1.06);
  return e.calm>=1.04?0:-1;
 }
 const cow=p.herd[e.index];
 const side=d.crew.findIndex((hand,i)=>hand?.side===e.side&&dist(p.riders[i],cow)<4.64&&
  (projectSide(d,p.riders[i])-projectSide(d,cow))*e.side>.06);
 if(side>=0)return side;
 if(e.dog!=null&&dist(cow,p.dog)<3.7){p.dog.bark=p.time;return p.dog.seat}
 return -1;
}
export function trailEscort(s,p,dt){
 const d=p.drive;if(!d||d.phase==='arrived')return;
 if(d.phase==='gather'){formLine(s,p,d);return}
 const e=incident(d),f=highland(d.id);
 let pace=paces[d.pace];
 if(e){
  if(e.at==null&&d.along>=e.atDistance){
   e.at=p.time;e.calm=0;
  }
  if(e.at!=null){
   const j=resolved(p,d,e,dt);
   const timeout=p.time-e.at>10.2;
   if(j>=0||timeout){
    e.end=p.time;e.handler=j;
    if(j>=0){d.helped++;d.crew[j].saves++}
    d.passed++;
    if(e.kind==='birds'&&d.pace==='ease')d.pace='walk';
    // Regroup behind the nearest calf. An unanswered distraction costs
    // the attendance premium, never a missing animal or a blocked save.
   }else pace=Math.min(pace,e.kind==='birds'?1.19:.65);
  }
 }
 // Limit the line's advance by the true centre of the herd, so a tired
 // group still has room to move around rocks without losing the rider.
 const avg=p.herd.reduce((n,v)=>n+projectAlong(d,v),0)/p.herd.length;
 const back=Math.min(...p.herd.map(v=>projectAlong(d,v)));
 const lead=Math.min(clamp(6+avg-d.along,.57,1),clamp((rear(p)+6+back-d.along)*.66,.46,1));
 d.along=Math.min(d.length,d.along+pace*lead*dt);
 moveHands(p,d,incident(d));
 if(d.along<d.length||d.passed<d.stops.length)return;
 if(!d.gatherAt)d.gatherAt=p.time;
 if(!p.herd.every(v=>dist(v,f)<f.r)){
  // Release the formation near the water. Regular movement takes over
  // while stragglers walk into the pasture instead of teleporting in.
  if(p.time-d.gatherAt>3.6){
   d.phase='settling';
   p.riders.forEach((r,j)=>{if(r)travelTo(p,r,j,{id:d.id})});
  }
  return;
 }
 d.phase='arrived';d.arrived=p.time;
 p.riders.forEach((r,j)=>{if(r)travelTo(p,r,j,{id:d.id})});
}
export function trackEscort(s,p,dt){
 const d=p.drive;
 if(!d)return;
 if(d.phase==='settling'){
  if(p.herd.every(v=>dist(v,highland(d.id))<highland(d.id).r+4)){d.phase='arrived';d.arrived=p.time}
  return;
 }
 trailEscort(s,p,dt);
}
const number=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const count=(n,lo=0,hi=999999)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
export function validEscort(s){
 if(s.trailBook!==undefined&&(!s.trailBook||Array.isArray(s.trailBook)||typeof s.trailBook!=='object'||
  !Object.entries(s.trailBook).every(([id,v])=>highland(id)&&count(v?.trips,1)&&typeof v.stars==='boolean'&&count(v.best,0,6))))return false;
 const done=s.today.drive;
 if(done!==undefined&&(!highland(done?.id)||!s.trailBook?.[done.id]||!count(done.n,2,6)||!count(done.helped,0,done.n)||
  !count(done.metres,30,650)||!count(done.heads,1,16)||done.amount!==7+5*done.helped))return false;
 const p=s.outing,d=p?.drive;
 if(d===undefined)return true;
 if(!highland(d?.id)||p.walk||p.fold||p.muster||done||p.opened==null||!['gather','trail','settling','arrived'].includes(d.phase))return false;
 const at=t=>number(t,0,p.time+.001);
 if(!at(d.at)||!allowed(d.x,d.z)||!number(d.length,33,650)||!number(d.along,0,d.length)||!Object.hasOwn(paces,d.pace)||
   Math.abs(Math.hypot(d.u,d.w)-1)>.001||!Number.isFinite(d.u)||!Number.isFinite(d.w))return false;
 if(!Array.isArray(d.crew)||d.crew.length!==4||!d.crew.every((h,i)=>h?!!p.riders[i]&&[-1,0,1].includes(h.side)&&count(h.saves,0,6):h===null&&!p.riders[i]))return false;
 if(!Array.isArray(d.stops)||!count(d.stops.length,d.phase==='gather'?0:2,6)||!count(d.passed,0,d.stops.length)||!count(d.helped,0,d.passed))return false;
 if(d.phase==='arrived'&&(!at(d.arrived)||d.passed!==d.stops.length))return false;
 return d.stops.every((e,i)=>e&&count(e.index,0,p.herd.length-1)&&choices.includes(e.kind)&&Math.abs(e.side)===1&&number(e.atDistance,0,d.length)&&
  (e.at===undefined||at(e.at)&&number(e.calm,0,1.06))&&(e.dog===undefined||at(e.dog))&&
  (i<d.passed?at(e.end)&&count(e.handler,-1,3):e.end===undefined));
}
