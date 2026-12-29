// A portable six-post night paddock. The host owns the clock and the site.
// A missed strike still seats a peg. A neighbour checks the loose ones.
import {dist} from './range.js';
import {highland,highlands,pastureUnits,bestGrazing} from './country.js';
import {boarding,mounted,saddleCommand} from './horse.js';
import {grazeNeed,travelTo} from './droving.js';
import {flow} from './accounts.js';
import {communityWork} from './community.js';

export const pegCount=6;
const turn=Math.PI/3;
const relative=(v,a,d)=>({x:v.x+d*Math.sin(a),z:v.z+d*Math.cos(a)});
export function penCenter(f){
 return relative(f,Math.atan2(f.x-f.pool.x,f.z-f.pool.z),2.45);
}
export const pegPlace=(q,i,r=11.48)=>relative(penCenter(highland(q.id)),q.angle+i*turn,r);
export const penCow=(q,i)=>relative(penCenter(highland(q.id)),i*2.39996+.37,1.18+1.185*Math.sqrt(i));
export const penField=r=>highlands.find(f=>dist(f,r)<f.r+15);
export const atCamp=(s,tag)=>!!s.today?.camp?.tags.includes(tag);
export const homeHerd=s=>s.today?.camp?s.herd.filter(c=>!atCamp(s,c.id)):s.herd;
export const counted=p=>p.herd.filter(v=>dist(v,penCenter(highland(p.fold.id)))<8.43).length;
export const postsSet=q=>q.marks.filter(Boolean).length;
export const postsFirm=q=>q.marks.filter(n=>n===2).length;
export function canFold(s,f){
 const p=s.outing;
 if(!p||p.walk||p.opened==null||!f)return '出牧后，在外牧地扎营';
 if(p.muster||p.seek&&p.seek.mode!=='home'||p.dog.disc||p.riders.some(r=>r&&(r.race||r.picnic||r.hello||boarding(r))))return '先结束手上的活动，再合围';
 if(p.herd.some(v=>!v.visited||!v.ate||!v.drank))return '等全群吃饱喝足再搭夜栏';
 if(p.herd.some(v=>s.herd.find(c=>c.id===v.id).pregnant===1))return '今晚有牛临产，要带回家照看';
 if([...p.herd,...p.riders].some(v=>v&&dist(v,f)>f.r+15))return '牛群和队员都到'+f.title+'再一起扎营';
 return '';
}
export function nextPeg(p,seat){
 const r=p.riders[seat],q=p.fold;
 let best=-1,least=Infinity;
 for(let i=0;i<pegCount;i++){
  if(q.marks[i]||q.hands.some(h=>h?.i===i))continue;
  const d=dist(r,pegPlace(q,i));
  if(d<least){least=d;best=i}
 }
 return best;
}
// Alternating hard and soft soil shifts the sweet spot. Judge the impact on
// the same fixed-step clock as hoof travel. Save/reload never rerolls it.
export function tension(p,h){
 const beat=1.24-.063*(h.i%3),u=((p.time-h.at)/beat)%2;
 const force=1-Math.abs(u-1),target=[.68,.45,.78,.56,.72,.4][h.i];
 return {target,force,firm:Math.abs(force-target)<=.167};
}
function reserve(p,seat,i){
 const q=p.fold,r=p.riders[seat];
 if(q.hands[seat]||i<0||i>=pegCount||!Number.isInteger(i)||q.marks[i]||q.hands.some(h=>h?.i===i))return '请选还没有人打的桩';
 q.hands[seat]={i,at:null};
 const goal=pegPlace(q,i,12.31);
 Object.assign(r,{tx:goal.x,tz:goal.z,heading:null,pace:1});
 return '';
}
function layout(p,f){
 // Rotate the kit to leave space around tied horses, including the mallet arc.
 const q={id:f.id,angle:0,hands:Array(4).fill(null),marks:Array(pegCount).fill(0),at:p.time};
 let gap=0,angle=0;
 for(let j=0;j<24;j++){
  q.angle=j*turn/24;
  let nearest=9;
  for(const r of p.riders)if(r?.horse){
   for(let k=0;k<pegCount;k++)nearest=Math.min(nearest,dist(r.horse,pegPlace(q,k,12)));
  }
  if(nearest>gap){gap=nearest;angle=q.angle}
 }
 q.angle=angle;return q;
}
export function moveToPeg(p,r,seat){
 const q=p.fold,h=q.hands[seat];if(!h||boarding(r))return;
 const peg=pegPlace(q,h.i);
 if(dist(r,peg)>1.33){h.at=null;return}
 r.angle=Math.atan2(peg.x-r.x,peg.z-r.z);
 if(Math.hypot(r.x-r.tx,r.z-r.tz)<.22||r.speed<.25){
  r.tx=r.x;r.tz=r.z;r.pace=0;h.at??=p.time;
 }
}
export function penAction(s,a,seat){
 const p=s.outing,r=p.riders[seat],q=p.fold;
 if(!['peg','hit'].includes(a.task)&&seat!==0)return '请房主确认驻牧';
 if(a.task==='start'){
  if(q)return '已经在搭夜栏了';
  const f=highland(a.id),err=canFold(s,f);if(err)return err;
  p.fold=layout(p,f);
  for(const [j,u] of p.riders.entries())if(u){
   if(mounted(u)||u.horse?.mode==='call')saddleCommand(p,u,j);
   if(u.horse)delete u.horse.route;
   delete u.drove;delete u.cut;delete u.hay;delete u.camp;
   Object.assign(u,{tx:u.x,tz:u.z,rest:false,free:false,pace:0,heading:null,call:p.time});
  }
  for(const v of p.herd)v.parked=v.waiting=v.missed=false;
  p.dog.tag=0;
  return '';
 }
 if(!q)return '先选好草场搭夜栏';
 if(a.task==='cancel'){
  delete p.fold;
  p.riders.forEach((u,j)=>{if(u)travelTo(p,u,j,{id:q.id})});
  return '';
 }
 if(a.task==='peg'){
  if(boarding(r))return '下马后就可以动手了';
  return reserve(p,seat,a.i??nextPeg(p,seat));
 }
 if(a.task==='hit'){
  const h=q.hands[seat];
  if(h?.at==null||a.i!==h.i||q.marks[h.i]||dist(r,pegPlace(q,h.i))>1.34)return '站到桩边再落锤';
  q.marks[h.i]=tension(p,h).firm?2:1;
  q.hands[seat]=null;
  (q.hits??=Array(4).fill(null))[seat]={i:h.i,at:p.time};
  return '';
 }
 if(a.task!=='finish')return '请选择桩位或收起夜栏';
 if(postsSet(q)<pegCount)return '六根桩都打好才能拉起围绳';
 if(counted(p)!==p.herd.length)return '等最后一头牛走进来再拉围绳';
 const err=canFold(s,highland(q.id));if(err)return err;
 const firm=postsFirm(q),fee=pegCount-firm;
 s.today.camp={id:q.id,tags:p.herd.map(v=>v.id),firm,fee};
 s.totals.camps=(s.totals.camps||0)+1;
 if(fee)flow(s,'range',-fee);
 communityWork(s,highland(q.id).neighbor,'camp');
 return '';
}
export function dawnPasture(s,p,camp,destination){
 const f=highland(camp.id),origin=penCenter(f);
 p.opened=-2;
 p.herd.forEach((v,i)=>Object.assign(v,penCow(camp,i),{visited:true}));
 const need=p.herd.reduce((sum,v)=>sum+grazeNeed(s.herd.find(c=>c.id===v.id)),0);
 const goal=highland(destination)||(pastureUnits(s,f.field)>=need?f:bestGrazing(s,origin,need)||f);
 // Start mounted outside the ring with enough space for four horses.
 p.riders.forEach((r,i)=>{
  if(!r)return;
  const spot=relative(origin,Math.atan2(f.x-f.pool.x,f.z-f.pool.z)+(i-1.5)*.49,10.71);
  const angle=Math.atan2(f.x-spot.x,f.z-spot.z);
  Object.assign(r,spot,{angle,tx:spot.x,tz:spot.z});
  Object.assign(r.horse,spot,{angle,mode:'ride'});
  travelTo(p,r,i,{id:goal.id});
 });
 Object.assign(p.dog,relative(origin,Math.atan2(f.x-f.pool.x,f.z-f.pool.z),8.5));
}
export function validNightPen(s){
 for(const day of [s.today,s.summary]){
  const camp=day?.camp;if(camp===undefined)continue;
  if(!day.pasture?.full||!highland(camp?.id)||!Array.isArray(camp.tags)||!camp.tags.length||
   !Number.isInteger(camp.firm)||camp.firm<0||camp.firm>pegCount||camp.fee!==pegCount-camp.firm||
   new Set(camp.tags).size!==camp.tags.length||camp.tags.length!==day.pasture.count||
   camp.tags.some(id=>!s.herd.some(c=>c.id===id&&(day!==s.today||c.fed&&c.water>=90))))return false;
 }
 if(s.totals.camps!==undefined&&(!Number.isSafeInteger(s.totals.camps)||s.totals.camps<1))return false;
 const p=s.outing,q=p?.fold;
 if(p&&s.today.camp)return false;
 if(q===undefined)return true;
 const time=n=>Number.isFinite(n)&&n>=0&&n<=p.time+.001;
 const peg=i=>Number.isInteger(i)&&i>=0&&i<pegCount;
 if(!q||!time(q.at)||!Number.isFinite(q.angle)||q.angle<0||q.angle>=turn||!highland(q.id)||p.walk||p.muster||
   p.opened==null||p.herd.some(v=>!v.visited||!v.ate||!v.drank)||!Array.isArray(q.marks)||q.marks.length!==pegCount||!q.marks.every(n=>[0,1,2].includes(n)))return false;
 if(q.hits!==undefined&&(!Array.isArray(q.hits)||q.hits.length!==4||!q.hits.every(h=>h===null||h&&peg(h.i)&&time(h.at)&&q.marks[h.i])))return false;
 return Array.isArray(q.hands)&&q.hands.length===4&&q.hands.every((h,j)=>h===null||h&&p.riders[j]&&peg(h.i)&&!q.marks[h.i]&&
  q.hands.findIndex(u=>u?.i===h.i)===j&&(h.at===null||time(h.at)));
}
