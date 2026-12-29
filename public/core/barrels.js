// A cloverleaf on the flat southern meadow. Coordinates are ground metres,
// bearings are clockwise in map space (+x east, +z south). The room clock,
// not the client, measures the turns and each split.
import {dist,coursePosts,bounds} from './range.js';
import {mounted} from './horse.js';
import {wrapAngle} from './steering.js';
import {has} from './catalog.js';

export const barrels=coursePosts;
export const courseNames={right:'右手三叶',left:'左手三叶'};
export const courses=Object.keys(courseNames);
export const finishZ=13.84,ringRadius=3.12,workRadius=5.18;
export const flags=['起点','一号桶','二号桶','三号桶','冲线'];
export const racing=p=>p?.riders?.some(r=>r?.race);
export function gradeOf(run){
 if(!run)return 0;
 return !run.faults&&run.time<=1570?3:run.time<=2150?2:1;
}
// A fault can beat a clean time even with the penalty. The ghost uses
// the fastest splits, while earned ribbons can only improve.
export const topMedal=r=>r?.wonGold?3:gradeOf(r);
export function bestOf(prior,run){
 const faster=!prior||run.time<prior.time||run.time===prior.time&&run.faults<prior.faults;
 const best=faster?run:prior;
 if(gradeOf(best)<3&&(topMedal(prior)===3||gradeOf(run)===3))return {...best,wonGold:true};
 return best;
}
export const medal=['未完赛','铜章','银章','金章'];
export const clockRun=n=>(n/100).toFixed(2)+' 秒';
export const timeAt=(p,q)=>q.result?.time??(q.start==null?0:Math.round(100*(p.time-q.start))+q.faults*250);
export function turnAt(id,index){
 if(index>2)return null;
 const left=id==='left',i=index<2&&left?1-index:index;
 const sense=(left?-1:1)*(index===0?1:-1);
 const a=[Math.PI,-1.048,.506][index];
 const arc=[4.89,4.61,3.76][index];
 return {center:barrels[i],i,sense,a:left?Math.PI-a:a,arc};
}
export function onRing(turn,progress,radius=ringRadius){
 const angle=turn.a+turn.sense*progress;
 return {x:turn.center.x+Math.cos(angle)*radius,z:turn.center.z+Math.sin(angle)*radius};
}
export function raceGoal(q){
 if(q.mode==='approach'||q.mode==='finish')return {x:q.lane,z:finishZ};
 const turn=turnAt(q.id,q.index);
 if(!turn)return {x:q.lane*.83,z:q.lastZ>=finishZ?finishZ-2.24:finishZ+1.38};
 const p=q.angle==null?0:Math.min(turn.arc+.18,Math.max(0,q.sweep+1.03));
 return onRing(turn,p);
}
export function startRun(p,r,id){
 if(!has(courseNames,id))return '请选择绕桶方向';
 if(p.opened==null||!mounted(r))return '开门、骑上马后再来练习';
 if(r.cut||r.hello||r.picnic)return '先结束手头的活动';
 if(r.race&&r.race.mode!=='finish'&&r.race.mode!=='ready')return '正在绕桶，先结束这圈';
 // A race cannot erect a barrel around another player's stationary
 // interaction or a deliberately parked animal.
 if(!racing(p)){
  const onPost=(v,reach)=>v&&barrels.some(c=>dist(v,c)<reach);
  if(p.herd.some(v=>v.parked&&onPost(v,2.41)))return '赛道旁有停留的牛，先吹哨带它离开木桶位置';
  if(p.riders.some(v=>v&&v!==r&&(v.hello&&onPost(v,1.01)||!mounted(v)&&onPost(v.horse,2.17))))
   return '伙伴正在木桶位置附近，先让出场地再开始';
 }
 // Reserve a separate chute for each active rider. On a solo run, the
 // middle of the gate stays directly in line with barrel three.
 const lines=p.riders.filter(Boolean).length>1?[-.855,.855,-2.565,2.565,-3.44,3.44]:[0];
 const occupied=x=>p.riders.some(v=>v!==r&&v?.race&&Math.abs(v.race.lane-x)<1.35);
 const lane=lines.find(x=>!occupied(x))??[0,1.71,-1.71,3.42,-3.42].find(x=>!occupied(x));
 if(lane==null)return '起点有人，先让伙伴出发';
 delete r.drove;delete r.hay;
 r.race={id,mode:'approach',at:p.time,start:null,index:0,sweep:0,angle:null,splits:[],lane,
  touched:0,faults:0,hitAt:-10,hit:-1,missAt:-10};
 r.free=true;r.rest=false;r.pace=0;r.heading=null;r.tx=lane;r.tz=finishZ;
 for(const v of p.herd)if(p.riders[v.leader]===r&&!v.parked)v.missed=false;
 return '';
}
function halt(r){
 r.tx=r.x;r.tz=r.z;r.speed=r.horse.speed=0;r.pace=0;r.heading=null;
}
export function leaveCourse(r){
 if(!r.race)return '已经回到牧场';
 halt(r);delete r.race;return '';
}
export function runCommand(p,r,a){
 if(a.id==='stop')return leaveCourse(r);
 return startRun(p,r,a.id);
}
export function startMoving(p,r,goal){
 const q=r.race;
 if(!q)return '';
 if(q.mode==='finish')return '再跑一圈，或回到牧场';
 if(q.mode==='approach')return '先让马走到起点';
 if(q.mode==='ready'&&dist(goal,r)>.12){
  q.start=p.time;q.mode='run';
 }
 return '';
}
// Approach from the far end of the valley without automatically riding
// straight through the third barrel. Keep the timing line clear.
export function rideIn(p,r){
 const q=r.race;
 if(q?.mode!=='approach')return;
 let x=q.lane,z=finishZ;
 for(const b of barrels){
  const dx=x-r.x,dz=z-r.z,d=dx*dx+dz*dz;
  if(d<.01)break;
  const u=((b.x-r.x)*dx+(b.z-r.z)*dz)/d;
  if(u<.01||u>1)continue;
  const tx=r.x+dx*u,tz=r.z+dz*u;
  if(Math.hypot(tx-b.x,tz-b.z)>2.17)continue;
  const side=(tx-b.x)*dz-(tz-b.z)*dx<0?-1:1;
  x=b.x+3*side*dz/Math.sqrt(d);z=b.z-3*side*dx/Math.sqrt(d);
  break;
 }
 r.tx=x;r.tz=z;r.pace=Number(dist(r,{x,z})>6.8);
}
function settleRun(s,r,seat){
 const p=s.outing,q=r.race,id=q.id,time=timeAt(p,q);
 const run={time,faults:q.faults,day:s.day,splits:[...q.splits],seat};
 const book=s.bestRuns??={},prior=book[id];
 const record=!prior||time<prior.time||time===prior.time&&run.faults<prior.faults;
 book[id]=bestOf(prior,run);
 const day=s.today.barrels??={n:0,best:run,id,clear:0};
 day.n++;if(day.best.time>time){day.best=run;day.id=id}
 if(!run.faults)day.clear++;
 s.totals.runs=(s.totals.runs||0)+1;
 q.result={...run,record,previous:prior?.time||0};q.mode='finish';
 // Do not freeze the first finisher on the timing line. Coast to the
 // run-out behind it so the following horses can complete their laps.
 r.tx=q.lane;r.tz=finishZ+2.7;r.heading=null;r.pace=0;
}
// Project off the band of a barrel. Horse / bovine noses reach farther
// forward than a person's chest. Remaining in contact is one fault.
function checkBody(o,radius,shaft,hit){
 let mask=0;
 for(let i=0;i<3;i++){
  const b=barrels[i],dx=o.x-b.x,dz=o.z-b.z;
  if(Math.abs(dx)>2.4||Math.abs(dz)>2.4)continue;
  const d=Math.hypot(dx,dz);
  const nx=d?dx/d:1,nz=d?dz/d:0;
  const along=-nx*Math.sin(o.angle)-nz*Math.cos(o.angle);
  const gap=.413+radius+shaft*Math.abs(along)*(along>0?1:.71);
  if(d>gap+.25)continue;
  if(d<gap){
   o.x+=nx*(gap-d);o.z+=nz*(gap-d);
   hit?.(i);mask|=1<<i;
  }else if(d<gap+.17)mask|=1<<(i+4);
 }
 return mask;
}
export function fenceBarrels(p){
 for(const v of p.herd)checkBody(v,.5,.8);
 checkBody(p.dog,.24,.27);
 for(const r of p.riders)if(r){
  const h=r.horse,q=r.race;
  if(h){
   const mask=checkBody(h,.49,1.04,i=>{
    const bit=1<<i;
    if(q?.mode==='run'&&!(q.touched&bit)){
     q.faults++;q.hitAt=p.time;q.hit=i;
    }
   });
   if(q)q.touched=(mask&7)|(q.touched&mask>>4);
   if(mounted(r)){r.x=h.x;r.z=h.z}
  }
  if(!mounted(r)&&!r.hello&&!r.picnic)checkBody(r,.395,0);
 }
}
export function runStep(s,r,seat){
 const p=s.outing,q=r.race;
 if(q.mode==='approach'){
  if(Math.hypot(r.x-q.lane,r.z-finishZ)<.42){
   q.mode='ready';halt(r);r.heading=0;
  }
  return;
 }
 if(q.mode!=='run')return;
 if(q.index===3){
  const across=r.z>=finishZ&&q.lastZ<finishZ;
  if(across&&Math.abs(r.x)<3.78)settleRun(s,r,seat);
  else if(across)q.missAt=p.time;
  q.lastZ=r.z;return;
 }
 const turn=turnAt(q.id,q.index),b=turn.center,d=dist(b,r);
 if(d>workRadius){
  if(q.angle!=null){q.sweep=0;q.angle=null;q.missAt=p.time}
  return;
 }
 const theta=Math.atan2(r.z-b.z,r.x-b.x);
 if(q.angle==null){
  const offset=wrapAngle(theta-turn.a)*turn.sense;
  if(offset<-.94||offset>.41||d>4.56)return;
  q.angle=theta;q.sweep=Math.min(0,offset);return;
 }
 const step=wrapAngle(theta-q.angle)*turn.sense;
 q.angle=theta;q.sweep+=step;
 // Reversing unwinds the same turn. Circling backwards never advances it.
 if(q.sweep< -1.36){q.sweep=0;q.angle=null;q.missAt=p.time;return}
 if(q.sweep<turn.arc)return;
 q.splits.push(timeAt(p,q));q.index++;q.sweep=0;q.angle=null;
 if(q.index===3)q.lastZ=r.z;
}
const int=(n,low=0,to=1e9)=>Number.isSafeInteger(n)&&n>=low&&n<=to;
const splits=(q,n,end)=>Array.isArray(q.splits)&&q.splits.length===n&&q.splits.every((v,i,a)=>int(v,1,end)&&(!i||v>a[i-1]));
function validResult(s,r){
 return !!r&&int(r.time,1)&&int(r.day,1,s.day)&&int(r.seat,0,3)&&int(r.faults,0,1e6)&&
  r.time>r.faults*250&&splits(r,3,r.time-1);
}
export function validAwards(s){
 const runs=s.bestRuns,d=s.today?.barrels;
 return (runs===undefined||runs&&typeof runs==='object'&&!Array.isArray(runs)&&Object.keys(runs).every(k=>has(courseNames,k)&&validResult(s,runs[k])&&
   (runs[k].wonGold===undefined||runs[k].wonGold===true&&runs[k].time<=1570)))&&
  (s.totals?.runs===undefined||int(s.totals.runs))&&
  (d===undefined||d&&int(d.n,1,s.totals.runs)&&int(d.clear,0,d.n)&&has(courseNames,d.id)&&validResult(s,d.best)&&d.best.day===s.day&&runs?.[d.id]?.time<=d.best.time);
}
export function validRace(s,p,r,i){
 const q=r.race;if(q===undefined)return true;
 if(!q||r.cut||r.picnic||r.hello||!mounted(r)||p.opened==null||!has(courseNames,q.id)||!int(q.index,0,3)||
  !int(q.faults,0,1e6)||!int(q.touched,0,7)||!int(q.hit,-1,2)||
  !['sweep','lane','at','hitAt','missAt'].every(k=>Number.isFinite(q[k]))||
  q.at<0||q.at>p.time||Math.abs(q.lane)>3.5||q.hitAt>p.time||q.missAt>p.time||
  q.sweep< -1.36||q.sweep>=(turnAt(q.id,q.index)?.arc||1)||
  !(q.angle===null?q.sweep===0:q.index<3&&Number.isFinite(q.angle)&&Math.abs(q.angle)<=Math.PI)||
  q.index===3&&(!Number.isFinite(q.lastZ)||q.lastZ>bounds.bottom+.01||q.lastZ<bounds.top-.01))return false;
 if(q.mode==='ready'||q.mode==='approach')return !q.index&&!q.splits?.length&&Array.isArray(q.splits)&&q.angle===null&&q.start===null&&!q.faults&&q.result===undefined;
 if(!Number.isFinite(q.start)||q.start<q.at||q.start>p.time||!splits(q,q.index,timeAt(p,q)))return false;
 if(q.mode==='run')return q.result===undefined;
 return q.mode==='finish'&&q.index===3&&validResult(s,q.result)&&q.result.seat===i&&q.result.day===s.day&&q.result.faults===q.faults&&
  typeof q.result.record==='boolean'&&int(q.result.previous)&&!!s.today?.barrels&&q.result.splits.every((n,j)=>q.splits[j]===n);
}
