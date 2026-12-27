// Portable pasture simulation. Positions are metres in a local, fenced paddock.
// The renderer never awards food, drinking water or a successful return.
import {clamp,one,roll} from './catalog.js';
export const grounds={
 west:{x:-7,z:-2,r:4.39,title:'西坡苜蓿',field:1},
 east:{x:1,z:-6,r:4.08,title:'东坡牧草',field:0},
 spring:{x:7,z:1,r:4.42,title:'溪边饮水'},
 gate:{x:0,z:6.79,r:4.18,title:'木门归栏'}
};
export const westEast=['east','west'];
export const availableCow=c=>c.age>=3&&c.health>=45&&!c.vet;
export const near=(v,site)=>Math.hypot(v.x-site.x,v.z-site.z)<=site.r;
export const forage=c=>c.fed?1.2:c.age<6?3.3:6.2;
export const trailWords=new Set(['turnout','lead','whistle','waitHerd','roundUp','splitHerd','stayCow','stable','abandonTrail']);
export const activeTrail=s=>s?.state==='ranch'&&!!s.outing;
const TAU=Math.PI*2;
function start(s,seats){
 if(s.today.pasture)return '今天已经放过牧了，轮牧地需要休息';
 if(s.minute>1230)return '天快黑了，今天在牛舍里饲喂吧';
 const cows=s.herd.filter(availableCow);
 if(!cows.length)return '幼犊、当日就诊或虚弱的牛需要在栏内照料';
 const riders=Array(4).fill(null);
 seats.forEach((id,j)=>{
  const x=(j-(seats.length-1)/2)*1.36;
  riders[id]={x,z:6,tx:x,tz:6,angle:Math.PI,heading:null,speed:0,rest:false,call:-9,pace:0};
 });
 s.outing={time:0,riders,herd:cows.map((c,i)=>{
   const a=i*2.39996,rad=1.24+1.91*Math.sqrt(i/cows.length);
   return {id:c.id,leader:seats[i%seats.length],x:Math.sin(a)*rad,z:6.7+Math.cos(a)*rad,
    angle:Math.PI,speed:0,graze:0,sip:c.water>=90?1:0,plot:-1,ate:false,drank:c.water>=90,missed:false,
    waiting:false,parked:false,field:-1,walk:0,drinking:false,munch:false};
  }),used:[0,0],called:0};
 return '';
}
export function herdReport(s,seat=null){
 const h=s.outing.herd.filter(v=>seat===null||seat===v.leader);
 const count=fn=>h.filter(fn).length;
 const stock=h.filter(v=>!v.ate).reduce((n,v)=>n+forage(s.herd.find(c=>c.id===v.id)),0);
 return {total:h.length,ate:count(v=>v.ate),drank:count(v=>v.drank),inside:count(v=>near(v,grounds.gate)),
  lost:count(v=>v.missed),need:Math.ceil(stock),walking:count(v=>v.speed>.1)};
}
function finish(s,abort){
 const p=s.outing,h=p.herd,r=herdReport(s);
 if(!abort&&r.inside<r.total)return '还有 '+(r.total-r.inside)+' 头在外面，把牛群带回木门';
 if(!abort&&!r.ate&&!h.some(v=>v.walk>4))return '牛群还没出发，先点草场，或结束本次放牧';
 const full=!abort&&r.ate===r.total&&r.drank===r.total;
 const rain=s.weather==='rain';
 let extra=0;
 for(const v of h){
   const c=s.herd.find(c=>c.id===v.id);
   if(v.ate){
    const bonus=v.field===1?9:6;
    c.grass=one(clamp(c.grass+bonus));c.trust=clamp(c.trust+(full?9:3));
    c.calm=clamp(c.calm+(full?11:4));extra+=bonus;c.grazed=true;
   }
   if(v.walk>=8){
    c.walked=true;c.clean=clamp(c.clean-(rain?11:3));c.calm=clamp(c.calm+(abort?-5:3));
   }
 }
 const changed=r.ate||h.some(v=>v.walk>4)||p.time>8;
 if(changed)s.today.pasture={count:r.total,ate:r.ate,drank:r.drank,full,used:p.used.map(one),seconds:one(p.time),abort,bonus:extra};
 s.outing=null;
 return '';
}
export function trailCommand(s,a,seat=0,seats=[0]){
 const p=s.outing;
 if(!p)return a.op==='turnout'?start(s,seats):'还没有开始放牧';
 const rider=p.riders[seat];
 if(!rider)return '领队尚未到达';
 switch(a.op){
  case 'lead':{
   if(![a.x,a.z].every(Number.isFinite)||Math.abs(a.x)>13.5||a.z< -10.9||a.z>10.9)return '请在围栏内指定位置';
   if(a.value!=null&&(!Number.isFinite(a.value)||Math.abs(a.value)>Math.PI))return '请重新调整朝向';
   rider.tx=a.x;rider.tz=a.z;rider.pace=Number(a.run===true);rider.rest=false;
   if(a.value==null)rider.heading=null;
   else {rider.heading=a.value;rider.angle=a.value+Math.PI}
   return '';
  }
  case 'stayCow':{
   const v=p.herd.find(v=>v.id===a.tag);
   if(!v)return '没有找到这头牛';
   if(v.leader!==seat)return '这头牛现在由另一位伙伴带领';
   if(v.missed)return '它掉队了，先吹短哨召回';
   v.parked=!v.parked;v.waiting=v.parked||rider.rest;
   if(v.parked)v.speed=0;
   return '';
  }
  case 'splitHerd':{
   const team=p.riders.flatMap((r,i)=>r?[i]:[]);
   if(team.length<2||p.herd.length<2)return '至少需要两位领队、两头牛才能分队';
   if(p.herd.every((v,j)=>v.leader===team[j%team.length]))return '大家已经分好队了';
   // Re-assignment changes ownership only. Eating, drinking and pasture use are never reset.
   p.herd.forEach((v,j)=>{
    v.leader=team[j%team.length];v.missed=v.waiting=v.parked=false;
   });
   for(const id of team){
    const r=p.riders[id];r.rest=false;r.call=p.time;
   }
   p.called++;
   return '';
  }
  case 'roundUp':
  case 'whistle':{
   if(p.time-rider.call<1.15)return '先让它们跟上来';
   if(a.op==='roundUp'){
    for(const v of p.herd)v.leader=seat;
   }
   rider.call=p.time;rider.rest=false;p.called++;
   for(const v of p.herd)if(v.leader===seat){v.missed=v.waiting=v.parked=false}
   return '';
  }
  case 'waitHerd':
   rider.tx=rider.x;rider.tz=rider.z;rider.rest=!rider.rest;return '';
  case 'stable':case 'abandonTrail':return finish(s,a.op==='abandonTrail');
  default:return '先带牛群回到围栏';
 }
}
export function releaseHerd(s,seat,backup){
 const p=s?.outing;if(!p||!p.riders[backup])return;
 p.riders[seat]=null;
 for(const v of p.herd)if(v.leader===seat){
  v.leader=backup;v.missed=v.waiting=v.parked=false;
 }
}
function stride(v,dx,dz,max,dt){
 dx=clamp(v.x+dx,-13.5,13.5)-v.x;dz=clamp(v.z+dz,-10.9,10.9)-v.z;
 const d=Math.hypot(dx,dz);
 // Ease into the formation. Snapping by a full step oscillates between two
 // neighbours in a crowded paddock and prevents the animal from drinking.
 v.speed=d<.055?0:Math.min(max,d*5.6);
 if(v.speed>0){
  const want=Math.atan2(dx,dz),diff=want-v.angle;
  v.angle+=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-dt*4.85,dt*4.85);
  v.angle=(v.angle+TAU)%TAU;
  const step=v.speed*dt;
  v.x=clamp(v.x+dx*step/d,-13.5,13.5);
  v.z=clamp(v.z+dz*step/d,-10.9,10.9);
 }
}
function eat(s,p,v,c,dt){
 v.munch=v.drinking=false;
 const j=westEast.findIndex(key=>near(v,grounds[key]));
 if(!v.ate&&j!==v.plot){v.plot=j;v.graze=0}
 if(v.speed>.7)return;
 if(!v.drank&&near(v,grounds.spring)){
  v.drinking=true;
  v.sip=Math.min(1,v.sip+dt/(s.weather==='heat'?3.8:2.6));
  if(v.sip>=1){c.water=100;v.drank=true}
  return;
 }
 if(j<0)return;
 if(v.ate){v.munch=true;return}
 const amount=forage(c);
 if(s.grass[j]<amount)return;
 v.munch=true;
 // A thirsty animal feeds more slowly. East grass is faster, west clover has stronger flavour.
 v.graze=Math.min(1,v.graze+dt/((j?5.36:4.23)*(c.age<6?.84:1)*(c.water<30?1.42:1)));
 if(v.graze<1)return;
 s.grass[j]=one(Math.max(0,s.grass[j]-amount));p.used[j]+=amount;
 v.ate=true;v.field=j;
 if(!c.fed){c.fed=true;c.feed='pasture';s.today.fed++}
 c.food=clamp(c.food+63);c.calm=clamp(c.calm+2);
}
function step(s,p,dt){
 p.time+=dt;
 for(const r of p.riders)if(r){
  stride(r,r.tx-r.x,r.tz-r.z,r.pace?6.45:3.27,dt);
  if(r.heading!=null)r.angle=r.heading+Math.PI;
 }
 const speedWeather=s.weather==='rain'?.89:1;
 for(let i=0;i<p.herd.length;i++){
  const v=p.herd[i],r=p.riders[v.leader],c=s.herd.find(c=>c.id===v.id);
  const to=Math.hypot(v.x-r.x,v.z-r.z),recall=p.time-r.call<6;
  if(!v.parked&&!recall&&to>8.9+c.trust*.046&&c.age<9)v.missed=true;
  v.waiting=r.rest||v.missed||!!v.parked;
  // Staggered targets make room for the rest of a large herd at the water.
  const a=i*2.39996+.315,rad=1.21+1.94*Math.sqrt(i/p.herd.length);
  let dx=r.x+Math.sin(a)*rad-v.x,dz=r.z+Math.cos(a)*rad-v.z;
  const drinking=Math.hypot(r.x-grounds.spring.x,r.z-grounds.spring.z)<1.74;
  if(drinking){
   // Approach the bank from both sides. Even the last calf gets its own place at the water.
   const place=i%5-2,rank=Math.floor(i/5);
   const lane=p.herd.length<=4?i-(p.herd.length-1)*.5:rank===3?0:place;
   const offset=lane*1.43;
   const x=[5.48,8.52,4.02,10.37][rank]+(rank===0?.151*offset*offset:0);
   dx=x-v.x;dz=1+offset-v.z;
  }
  let sx=0,sz=0;
  for(const u of p.herd){
   if(u===v)continue;
   const x=v.x-u.x,z=v.z-u.z,d=Math.max(.01,Math.hypot(x,z));
   if(d<1.47){sx+=x*(1.47-d)/d;sz+=z*(1.47-d)/d}
  }
  const max=(1.72+roll(c.id*71)*.42+c.trust*.008+(recall?1.28:0))*
    (c.age<6?.77:1)*speedWeather;
  if(!v.waiting){
   stride(v,dx+sx*.67,dz+sz*.67,max,dt);v.walk+=v.speed*dt;
  }else v.speed=0;
  if(drinking&&v.speed<.4){
    const bend=Math.PI/2-v.angle;
    v.angle+=clamp(Math.atan2(Math.sin(bend),Math.cos(bend)),-dt*2.3,dt*2.3);
  }
  eat(s,p,v,c,dt);
 }
}
export function trailTick(s,seconds){
 const p=s.outing;if(!p||!Number.isFinite(seconds)||seconds<=0)return;
 for(let left=Math.min(seconds,120);left>1e-7;left-=.05)step(s,p,Math.min(.05,left));
}
export function validOuting(s){
 const p=s.outing;if(p==null)return true;
 const finite=(v,keys)=>keys.every(k=>Number.isFinite(v?.[k]));
 const within=v=>finite(v,['x','z','speed','angle'])&&Math.abs(v.x)<=13.51&&Math.abs(v.z)<=10.91;
 return s.state==='ranch'&&!s.today.pasture&&!s.today.route&&finite(p,['time','called'])&&p.time>=0&&
  Array.isArray(p.used)&&p.used.length===2&&p.used.every(Number.isFinite)&&
  Array.isArray(p.riders)&&p.riders.length===4&&!!p.riders[0]&&p.riders.every(v=>v===null||
    within(v)&&(v.heading==null||Number.isFinite(v.heading)&&Math.abs(v.heading)<=Math.PI)&&finite(v,['tx','tz','call','pace'])&&Math.abs(v.tx)<=13.5&&Math.abs(v.tz)<=10.9)&&
  Array.isArray(p.herd)&&p.herd.length>0&&p.herd.length<=16&&new Set(p.herd.map(c=>c.id)).size===p.herd.length&&
  p.herd.every(v=>within(v)&&Number.isInteger(v.leader)&&p.riders[v.leader]&&s.herd.some(c=>c.id===v.id)&&
    finite(v,['graze','sip','walk'])&&v.graze>=0&&v.graze<=1&&v.sip>=0&&v.sip<=1&&v.walk>=0&&
    ['waiting','missed','drinking','munch'].every(k=>typeof v[k]==='boolean')&&[-1,0,1].includes(v.field)&&[-1,0,1].includes(v.plot)&&
    (v.parked==null||typeof v.parked==='boolean')&&typeof v.drank==='boolean'&&typeof v.ate==='boolean'&&(!v.ate||v.field>=0));
}
