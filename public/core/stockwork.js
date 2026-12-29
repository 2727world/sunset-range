// Low-stress stock work. A rancher picks a single animal and uses the
// edge of its flight zone to move it. There is no loss for walking away.
import {highlands,byField,pastureUnits} from './country.js';
import {dist,mouth,boundPoint,grounds} from './range.js';
import {mounted} from './horse.js';
import {roll,clamp} from './catalog.js';

const meadows=[[-14.1,.46],[-13.26,-6.27],[-20.5,-9.45],[-24.1,-2.8],
 [5.21,-11.23],[-2.11,-13.48],[8.17,-15.22],[1.07,-21.8]];
for(const f of highlands)for(let i=0;i<6;i++){
 const a=i*Math.PI/3;
 meadows.push([f.x+12*Math.sin(a),f.z+12*Math.cos(a),f.field]);
}
export const flowerRadius=3.28,settle=1.66;
const spot=i=>({x:meadows[i][0],z:meadows[i][1],field:meadows[i][2]??(i<4?1:0)});
const drove=(s,id)=>s.today.herded?.includes(id);
const active=(p,id)=>p.riders.some(r=>r?.cut?.tag===id);
export function validCut(s,p,r,i){
 const c=r.cut;if(c===undefined)return true;
 return !!c&&mounted(r)&&!drove(s,c.tag)&&Number.isInteger(c.spot)&&c.spot>=0&&c.spot<meadows.length&&
  Number.isFinite(c.angle)&&Math.abs(c.angle)<=Math.PI&&p.herd.some(v=>v.id===c.tag&&v.visited&&v.leader===i)&&Number.isFinite(c.still)&&c.still>=0&&c.still<settle;
}
export function validHerded(s){
 const tags=s.today.herded;
 return tags===undefined||Array.isArray(tags)&&tags.length<=128&&tags.every(v=>Number.isSafeInteger(v)&&v>0)&&new Set(tags).size===tags.length;
}
export function nearby(s,seat,tag){
 const p=s.outing,r=p.riders[seat];
 return p.herd.filter(v=>v.leader===seat&&v.visited&&!v.missed&&!v.parked&&
  !drove(s,v.id)&&!active(p,v.id)&&v.z<mouth-2.3&&dist(v,r)<=13&&
  (tag==null||v.id===tag)).sort((a,b)=>dist(r,a)-dist(r,b))[0];
}
export function cutCommand(s,seat,tag){
 const p=s.outing,r=p.riders[seat];
 if(r.cut){delete r.cut;return ''}
 if((s.today.herded?.length||0)>=128)return '今天练得够多了，休息吧';
 if(!mounted(r)||p.opened==null||r.z>mouth-2.3)return '骑马走出围栏后再试';
 if(p.dog.tag)return '先等麦粒接回掉队的牛';
 const ox=nearby(s,seat,tag);
 if(!ox)return '走到自己照看的牛旁边，停留和练过的牛先休息';
 // Pick a slightly different flower patch each day, within a short drive
 // of the animal. A hungry animal should get an actual meal if available.
 const c=s.herd.find(v=>v.id===ox.id),seed=s.seed*91+ox.id*7+s.day*31;
 let best=Infinity,choice;
 for(let j=0;j<meadows.length;j++){
  const a=spot(j),d=dist(ox,a);
  if(d<8||p.riders.some(v=>v?.cut?.spot===j))continue;
  const cost=Math.abs(12-d)+roll(seed+j)*5+
   (!c.fed&&!p.walk&&pastureUnits(s,a.field)<(c.age<6?3.3:6.2)?13:0);
  if(cost<best){best=cost;choice=j}
 }
 if(choice==null)return '附近的花坡已有伙伴练习，稍后再来';
 const end=spot(choice);
 r.cut={tag:ox.id,spot:choice,still:0,angle:Math.atan2(ox.x-end.x,ox.z-end.z)};r.free=true;r.rest=false;
 r.tx=r.x;r.tz=r.z;r.speed=0;r.heading=null;
 return '';
}
export function cutInfo(p,r,ox=null){
 const cut=r?.cut;if(!cut)return null;
 const v=ox||p.herd.find(c=>c.id===cut.tag);if(!v)return null;
 const dest=spot(cut.spot),left=dist(v,dest),d=dist(v,r);
 const dx=(dest.x-v.x)/Math.max(.01,left),dz=(dest.z-v.z)/Math.max(.01,left);
 const dot=((v.x-r.x)*dx+(v.z-r.z)*dz)/Math.max(.01,d);
 // The blue marker first goes around a flank. It never asks the
 // horse to take a shortcut straight through the selected animal.
 const arrived=left<=flowerRadius;
 const flank=!arrived&&dot<-.07;
 const side=(r.x-v.x)*dz-(r.z-v.z)*dx>0?1:-1;
 const keep=arrived?4.18:flank?.31:3.28;
 let behind=boundPoint(v.x-dx*keep+(flank?dz*side*4.64:0),
  Math.min(mouth-1.85,v.z-dz*keep-(flank?dx*side*4.64:0)),1.18);
 // Another rider may be standing on the ideal pressure line. Offer a
 // clear approach to one side so the horse needn't push through a friend.
 const block=pt=>{
  let cost=0;
  for(const u of p.riders)if(u&&u!==r){
   if(u.horse)cost+=Math.max(0,2.98-dist(pt,u.horse));
   if(!mounted(u))cost+=Math.max(0,(u.picnic?2.91:2.03)-dist(pt,u));
  }
  return cost;
 };
 let best=block(behind);
 if(best>0&&!arrived&&!flank){
  for(const offset of [1,-1,2,-2,3,-3,4,-4,5,-5]){
   const a=offset*.243,tx=dx*Math.cos(a)+dz*Math.sin(a),tz=dz*Math.cos(a)-dx*Math.sin(a);
   const pt=boundPoint(v.x-tx*keep,Math.min(mouth-1.85,v.z-tz*keep),1.18);
   const cost=block(pt)+Math.abs(a)*.31+dist(pt,r)*.045;
   if(cost<best){behind=pt;best=cost}
  }
 }
 return {v,dest,left,d,dx,dz,dot,behind,arrived,flank};
}
export function moveCut(s,p,r,v,c,dt,stride){
 const q=cutInfo(p,r,v);
 v.waiting=v.missed=v.parked=false;
 v.munch=v.drinking=false;
 if(q.arrived){
  v.speed=0;
  // Release pressure by keeping the horse clear of the animal.
  if(q.d>=2.32)r.cut.still+=dt;
  else r.cut.still=0;
  if(r.cut.still>=settle){
   (s.today.herded??=[]).push(v.id);
   s.totals.herded=(s.totals.herded||0)+1;
   c.trust=clamp(c.trust+9);c.calm=clamp(c.calm+8);c.checked=true;
   v.relaxUntil=p.time+10;delete r.cut;
  }
  return;
 }
 const reach=5.89+clamp((r.speed-4)*.26,0,1.2);
 const pressure=clamp((reach-q.d)/3.3,0,1);
 if(pressure<=0||q.dot<-.42&&q.d>=2.12){v.speed=0;return}
 // A horse alongside bends the path, and a horse in front blocks it.
 // Ease the last few metres for riders using a small touch joystick.
 const aim=clamp(.22+q.dot*.43+(q.left<6?.16:0),0,.86);
 const x=(v.x-r.x)/Math.max(.02,q.d)*(1-aim)+q.dx*aim;
 const z=(v.z-r.z)/Math.max(.02,q.d)*(1-aim)+q.dz*aim;
 const tx=v.x+x*5,tz=Math.min(mouth-2.1,v.z+z*5);
 stride(p,v,tx,tz,(c.age<6?3.36:3.96)*pressure,dt,.62);
 v.look=1;c.checked=true;
}
export function endCut(p){for(const r of p.riders)if(r)delete r.cut}
export function flowerTitle(field){return (byField(field)||(field?grounds.west:grounds.east)).title.slice(0,2)+'花甸'}
