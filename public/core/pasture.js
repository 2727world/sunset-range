// Distances in metres. Only the fixed-step herd simulation can consume forage,
// clear the gate, inspect cattle or record a successful return.
import {startHelper,patrol,catchingUp} from './tailhand.js';
import {collectNote} from './outposts.js';
import {escort,onDrive,trackEscort,escortDog,escortOx,validEscort} from './escort.js';
import {penAction,penCenter,penCow,moveToPeg,validNightPen,dawnPasture} from './nightpen.js';
import {recordField} from './grassfed.js';
import {musterCommand,musterTick,validMuster,leaveRound,handAt} from './muster.js';
import {fixWater,validPipes} from './irrigation.js';
import {rescueOps,helpCalf,searchStep,dogSearch,validSearch} from './stray.js';
import {startNote,settleLease} from './lease.js';
import {timberAim} from './terrain.js';
import {grazeNeed,travelTo,drivePace,releaseTarget,countryTarget,fieldAt,drinkingPlace,eatHay,hayNet,countryCheck,plotNumber,stockCount} from './droving.js';
import {byField,highland,highlands,grassBenefits,pastureUnits,flavourBonus,spendGrass,farFromHome,besidePool} from './country.js';
import {bypass} from './bridle.js';
import {runCommand,runStep,racing,rideIn,fenceBarrels,startMoving,validRace,validAwards} from './barrels.js';
import {startWild,roamWild,recordWild,validWild} from './wildlife.js';
import {nature,paired} from './friend.js';
import {approach,greetCommand,validHello} from './greet.js';
import {bodies,spaceHerd,handlers,measureStride} from './flock.js';
import {picnic,restTick} from './picnic.js';
import {cutCommand,endCut,moveCut,validCut,validHerded} from './stockwork.js';
import {hitch,mounted,boarding,horseTick,saddleCommand,validHorse} from './horse.js';
import {discTallies,throwDisc,chase,validDisc,trainedAt} from './disc.js';
import {clamp,one,roll} from './catalog.js';
import {dist,near,grounds,allowed,safeTarget,trailAim,constrain,creek,mouth,gateLift} from './range.js';
export {near,grounds};
export const westEast=['east','west'];
export const availableCow=c=>c.age>=3&&c.health>=45&&!c.vet;
export const forage=grazeNeed;
export const trailWords=new Set(['turnout','makeWay','postNote','escort','nightPen','muster','windmill',...rescueOps,'droving','hayNet','greet','stroke','picnic','enjoy','saddle','cutCow','unlatch','lead','whistle','waitHerd','roam','fetch','throwDisc','roundUp','splitHerd','stayCow','stable','abandonTrail','picture','observe','barrel']);
export const activeTrail=s=>s?.state==='ranch'&&!!s.outing;
const TAU=Math.PI*2;
const dogAt=(rider,seat)=>({x:rider.x-1.53,z:rider.z+.43,angle:Math.PI,seat,tag:0,speed:0,at:-10,bark:-10});
const tagState=c=>({
 fedBefore:!!c.fed,ate:!!c.fed,graze:0,sip:c.water>=90?1:0,plot:-1,drank:c.water>=90,field:-1,
 bond:0,rested:0,visited:false,look:0,forageX:0,forageZ:0,relaxUntil:0,next:0,
 prefer:roll(c.id*17+c.field*23)>.49?1:0
});
export const bondGoal=11;
export const ridgeTime=4.8;
function start(s,seats,a,camp=null){
 if(s.today.camp)return '先请邻居把今晚驻牧的牛群带回家';
 const oneCow=a.tag!=null;
 const cows=s.herd.filter(c=>availableCow(c)&&(!camp||camp.tags.includes(c.id))&&(!oneCow||c.id===a.tag));
 if(!cows.length)return '幼犊、当日就诊或虚弱的牛需要在栏内照料';
 const resume=a.id==='resume'&&!!s.today.pasture&&!s.today.pasture.full&&cows.some(c=>!c.fed||c.water<90);
 const walk=oneCow||!resume&&(!!s.today.pasture||cows.every(c=>c.fed));
 if(!oneCow&&!resume&&s.today.pasture&&a.id!=='walk')return '已经出过牧，未吃饱的牛可以继续放牧';
 if(s.minute>1230)return '天快黑了，今天留在牛舍吧';
 const riders=Array(4).fill(null);
 seats.forEach((id,j)=>{
  const x=(j-(seats.length-1)/2)*3.55;
  riders[id]={x,z:24.3,tx:x,tz:24.3,angle:Math.PI,heading:null,speed:0,rest:false,free:false,call:-9,pace:0,horse:hitch(id)};
  if(seats.length>1){
   const horse=riders[id].horse;
   horse.x=x+(x<0?-1:1)*1.563;horse.angle=Math.PI+Math.sign(x)*.173;
  }
 });
 if(!walk)startNote(s);
 for(const c of s.herd)c.checked??=false;
 const dog=dogAt(riders[seats[0]],seats[0]);
 if(seats.length>1){dog.x=riders[seats[0]].x;dog.z=22.72}
 dog.stats={...(s.today.dogPlay??discTallies())};
 s.outing={v:2,time:0,opened:null,walk,dog,riders,fauna:startWild(s),herd:cows.map((c,i)=>{
   const side=i%2?1:-1;
   const z=[20.89,26.12,28.55,30.98][Math.floor(i/4)]+(i%2)*.18;
   const x=side*(1.51+Math.floor(i%4/2)*3.42)+(roll(c.id*72)-.5)*.66;
   return {id:c.id,leader:seats[i%seats.length],x,z,angle:Math.PI+side*.27,speed:0,...tagState(c),prefer:nature(c).field,
    missed:false,waiting:false,parked:false,walk:0,drinking:false,munch:false};
  }),used:[0,0],called:0};
 if(camp)dawnPasture(s,s.outing,camp,a.value);
 startHelper(s,s.outing);
 return '';
}
export function resumePasture(s,seats,camp,destination){
 if(camp&&s.herd.some(c=>camp.tags.includes(c.id)&&availableCow(c)))start(s,seats,{value:destination},camp);
}
export function herdReport(s,seat=null){
 const h=s.outing.herd.filter(v=>seat===null||seat===v.leader);
 const count=fn=>h.filter(fn).length;
 const portions=h.filter(v=>!v.ate).map(v=>forage(s.herd.find(c=>c.id===v.id)));
 const stock=one(portions.reduce((n,v)=>n+v,0));
 return {total:h.length,ate:count(v=>v.ate),fresh:count(v=>v.ate&&!v.fedBefore&&v.field>=0),drank:count(v=>v.drank),
  inside:count(v=>v.z>mouth+.54),lost:count(v=>v.missed),need:stock,smallest:portions.length?Math.min(...portions):0,walking:count(v=>v.speed>.1),
  close:count(v=>v.bond>=bondGoal),ridge:count(v=>v.rested>=ridgeTime),out:count(v=>v.visited)};
}
function finish(s,abort,camp=false){
 const p=s.outing,h=p.herd,r=herdReport(s);
 if(!abort&&!camp&&r.inside<r.total)return '还有 '+(r.total-r.inside)+' 头在外面，把牛群带回木门';
 if(!abort&&r.out!==r.total)return '先打开门，让牛群走进草场';
 if(!abort&&!camp&&!near(p.riders[0],grounds.gate))return '领队也要回到木门内';
 const full=!abort&&r.drank===r.total&&(p.walk||r.ate===r.total);
 let extra=0,newWalks=0,newBonds=0;
 for(const v of h){
  const c=s.herd.find(c=>c.id===v.id);
  if(v.ate&&!v.fedBefore&&v.field>=0){
   const bonus=flavourBonus(v.field);grassBenefits(c,byField(v.field));
   c.grass=one(clamp(c.grass+bonus));c.trust=clamp(c.trust+(full?8:3));
   c.calm=clamp(c.calm+(full?9:4));extra+=bonus;c.grazed=true;
   c.rangeDays=(c.rangeDays||0)+1;recordField(c,byField(v.field));
  }
  if(v.visited&&v.walk>=12&&!c.walked){
   c.walked=true;newWalks++;
   c.clean=clamp(c.clean-(s.weather==='rain'?10:2));c.calm=clamp(c.calm+(abort?-3:8));
  }
  if(!abort&&v.visited){
   if(v.bond>=bondGoal&&!c.accompanied){
    c.accompanied=true;newBonds++;c.trust=clamp(c.trust+12);c.calm=clamp(c.calm+5);
    c.checked=true;
   }
   if(v.rested>=ridgeTime&&!c.shade){
    c.shade=true;c.calm=clamp(c.calm+8);c.trust=clamp(c.trust+4);
   }
  }
 }
 const ridden=Math.round(p.riders.reduce((sum,r)=>sum+(r?.horse?.metres||0),0));
 if(ridden>0){
  s.today.ridden=(s.today.ridden||0)+ridden;
  s.totals.ridden=(s.totals.ridden||0)+ridden;
 }
 const stats=p.dog.stats;
 if(stats?.throws){
  const gain=stats.caught-(s.today.dogPlay?.caught||0);
  s.totals.catches=(s.totals.catches||0)+Math.max(0,gain);
  s.totals.bestThrow=Math.max(s.totals.bestThrow||0,stats.record);
  s.today.dogPlay={...stats};
 }
 const changed=r.fresh||r.out;
 if(changed){
  const summary={count:r.total,ate:r.ate,drank:r.drank,full,used:p.used.map(one),seconds:one(p.time),abort,bonus:extra,
   fresh:r.fresh,walked:newWalks,bonds:newBonds,ridge:r.ridge,ridden,distance:Math.round(h.reduce((d,v)=>d+v.walk,0)/h.length)};
  if(p.walk)s.today.ramble=summary;
  else {
   const before=s.today.pasture;
   if(before){
    for(const key of ['seconds','fresh','bonus','walked','bonds','ridden'])summary[key]=one(summary[key]+(before[key]||0));
    summary.used=summary.used.map((n,i)=>one(n+before.used[i]));
   }
   if(p.cropped||before?.cropped)summary.cropped=highlands.map((_,i)=>one((p.cropped?.[i]||0)+(before?.cropped?.[i]||0)));
   summary.hayFed=(p.hayFed||0)+(before?.hayFed||0);
   settleLease(s,p,summary);
   s.today.pasture=summary;
  }
  if(newBonds)s.totals.bonds=(s.totals.bonds||0)+newBonds;
 }
 s.outing=null;return '';
}
// Local newspaper commissions. Composition uses the observer's real position
// and the current behaviour of a tagged animal, never client-supplied points.
// Animals can drink along the entire shallow reach, not from a second
// line several metres behind the bank. Keep the same boundary for photos.
const atSpring=drinkingPlace;
const stories=[
 ['草尖上的早餐','拍到低头采食的牛','graze'],
 ['溪水清凉','拍到在溪畔喝水或歇脚的牛','water'],
 ['牧犬与伙伴','让麦粒靠近一头牛，一起拍下来','dog'],
 ['林荫午休','跟牛群去山脊树荫下拍照','ridge'],
 ['结伴出行','拍下两头结伴而行的牛','pair']
];
export function assignment(s){
 const i=s.day===1?0:s.day===2?1:s.day===3?2:s.day===4?3:s.day===5?4:Math.floor(roll(s.seed+s.day*971)*stories.length);
 const herd=s.outing?.herd??s.herd.filter(availableCow);
 const most=Math.max(...s.grass,...s.range.map(j=>j.left));
 const walk=s.outing?s.outing.walk:s.today.pasture||herd.every(c=>c.fed);
 const grazable=s.outing?herd.some(v=>v.ate&&!v.fedBefore||!v.ate&&most>=forage(s.herd.find(c=>c.id===v.id))):
  herd.some(c=>!c.fed&&most>=forage(c));
 const [title,hint,id]=stories[i===0&&(walk||!grazable)||i===4&&herd.length<2?2:i];
 return {title,hint,id};
}
export function photoQuote(s,seat,tag){
 const p=s.outing,r=p?.riders[seat],v=p?.herd.find(v=>v.id===tag);
 if(!v||!r)return {error:'把一头牛放入取景框'};
 const {id,title,hint}=assignment(s);
 if(!v.visited)return {error:'出门后再来拍摄'};
 const d=dist(v,r);
 if(d<1.65||d>15)return {error:d<1.65?'退后两步，留出画面':'靠近牛群，15 米内拍摄'};
 const pair=p.herd.some(u=>u!==v&&dist(u,v)<5.9);
 const story={graze:v.munch&&v.field!==-1||v.munch&&v.plot!==-1,water:(near(v,grounds.spring)||atSpring(v))&&v.drank||v.drinking,
  dog:dist(p.dog,v)<5,ridge:near(v,grounds.shade),pair}[id];
 if(!story)return {error:hint};
 const light=s.minute<585||s.minute>=959;
 const composed=d>=3.4&&d<=8.7;
 const pay=12+(light?3:0)+(composed?4:0)+(pair?3:0);
 return {title,pay,light,composed,pair,tag};
}
export function trailCommand(s,a,seat=0,seats=[0]){
 const p=s.outing;
 if(!p)return a.op==='turnout'?start(s,seats,a):'还没有开始放牧';
 const rider=p.riders[seat];
 if(!rider)return '领队尚未到达';
 if(a.op==='escort')return escort(s,a,seat);
 if(p.drive&&a.op!=='abandonTrail')return '请先交回领队或结束护送';
 if(a.op==='nightPen'){
  const err=penAction(s,a,seat);
  return err||a.task!=='finish'?err:finish(s,false,true);
 }
 if(p.fold&&!['abandonTrail','lead'].includes(a.op))return '请先收好或完成夜栏';
 if(a.op==='muster'||a.op==='lead'&&a.id==='pressure')return musterCommand(s,a,seat);
 if(handAt(p,seat)&&a.op!=='abandonTrail')return '先离开收牛栏';
 if(p.muster&&['searchCalf','roundUp','splitHerd','throwDisc','fetch','stable'].includes(a.op))return '等伙伴和麦粒收完牛';
 if(p.seek?.seat===seat&&p.seek.mode!=='home'&&['greet','picnic'].includes(a.op))return '先把小牛交还或结束搜寻';
 if(a.op==='greet'||a.op==='stroke')return greetCommand(s,seat,a);
 if(rider.hello&&!['abandonTrail','stable','roundUp','splitHerd'].includes(a.op))return '先和它挥手告别';
 if(a.op==='picnic'||a.op==='enjoy')return picnic(s,seat,a);
 if(rider.picnic&&!['abandonTrail','stable','picture'].includes(a.op))return '先收起野餐毯再出发';
 if(a.op==='barrel')return p.seek?.seat===seat&&p.seek.mode!=='home'?'找完小牛再去绕桶':runCommand(p,rider,a);
 if(rider.race&&!['lead','stable','abandonTrail'].includes(a.op))return '先结束绕桶，回到自由放牧';
 if(rescueOps.includes(a.op))return helpCalf(s,seat,a);
 const looking=p.seek?.seat===seat&&p.seek.mode!=='home';
 if(p.seek&&p.seek.mode!=='home'&&['fetch','throwDisc'].includes(a.op))return '麦粒在帮忙找小牛，先完成或结束搜寻';
 if(looking&&['postNote','cutCow','droving','hayNet','whistle','roundUp','roam','waitHerd'].includes(a.op))return '先交还小牛，或结束搜寻';
 const mine=p.herd.filter(v=>v.leader===seat);
 switch(a.op){
  case 'makeWay':
   if(rider.cut||boarding(rider)||rider.horse?.mode==='call')return '先等站稳或结束分牛';
   if(rider.spaceUntil>p.time)return '正在让路，朝空隙往前走';
   rider.spaceUntil=p.time+3.4;
   return '';
  case 'postNote':return collectNote(s,rider,a.id);
  case 'windmill':return fixWater(s,p,rider,a);
  case 'droving':return travelTo(p,rider,seat,a);
  case 'hayNet':return hayNet(s,p,rider,seat);
  case 'cutCow':{
   const error=cutCommand(s,seat,a.tag);
   if(!error){delete rider.drove;delete rider.hay}
   return error;
  }
  case 'saddle':{
   const err=saddleCommand(p,rider,seat);
   if(!err){delete rider.cut;delete rider.drove;delete rider.hay}
   return err;
  }
  case 'unlatch':
   if(p.opened!=null)return '木门已经打开';
   if(rider.z<mouth||Math.abs(rider.x)>8.5)return '回到门边再开门';
   if(a.id!=null&&!highland(a.id))return '请先选定牧地';
   p.opened=p.time;
   for(const r of p.riders)if(r)r.free=true;
   // Open the gate and set the first destination in one shared command.
   // Other riders can pick their own path after the latch is released.
   return a.id?travelTo(p,rider,seat,a):'';
  case 'lead':{
   if(!allowed(a.x,a.z))return '请在草场内指定位置';
   if(a.value!=null&&(!Number.isFinite(a.value)||Math.abs(a.value)>Math.PI))return '请重新调整朝向';
   if(a.z<mouth&&p.opened==null)return '按 E 或点「打开木门」先放牛';
   const goal=safeTarget(p,a.x,a.z);
   if(p.fold){
    if(dist(goal,penCenter(highland(p.fold.id)))>55)return '先把夜栏收好再离开';
    p.fold.hands[seat]=null;
   }
   if(rider.race){
    if(a.id==='guide'||a.id==='track')return '先结束绕桶';
    const error=startMoving(p,rider,goal);if(error)return error;
   }
   delete rider.drove;delete rider.hay;
   rider.pace=Number(a.run===true);
   if(a.id==='track'){
    // Quietly leave cattle to graze. Keep any individually parked cattle still.
    delete rider.cut;rider.free=true;rider.rest=false;rider.pace=0;
    for(const v of mine)v.missed=false;
   }
   if(a.id==='guide'&&!looking){delete rider.camp;delete rider.cut;rider.free=false;rider.rest=false}
   const horse=rider.horse;
   if(boarding(rider)||horse?.mode==='call'){
    if(!a.move&&a.value==null){
     horse.route=goal;
     rider.tx=rider.x;rider.tz=rider.z;rider.heading=null;
     return '';
    }
    delete horse.route;
    if(boarding(rider))return '';
   }
   rider.tx=goal.x;rider.tz=goal.z;
   if(a.value==null)rider.heading=null;
   else {rider.heading=a.value;if(!mounted(rider)&&!boarding(rider))rider.angle=a.value+Math.PI}
   return '';
  }
  case 'throwDisc':return throwDisc(s,a,seat);
  case 'observe':return recordWild(s,seat,a.id,a.value);
  case 'picture':
   if(s.today.picture)return '今天已经登报，可以继续拍照留念';
   if(!Number.isSafeInteger(a.tag))return '选一头牛再拍';
   {const q=photoQuote(s,seat,a.tag);if(q.error)return q.error;
    s.today.picture={...q,seat};s.totals.pictures=(s.totals.pictures||0)+1;return ''}
  case 'stayCow':{
   const v=p.herd.find(v=>v.id===a.tag);
   if(!v)return '没有找到这头牛';
   if(v.leader!==seat)return '这头牛现在由另一位伙伴带领';
   if(v.missed)return '它掉队了，先吹短哨召回';
   if(rider.cut?.tag===v.id)delete rider.cut;
   v.parked=!v.parked;v.waiting=v.parked||rider.rest;
   if(v.parked)v.speed=0;
   return '';
  }
  case 'splitHerd':{
   const team=p.riders.flatMap((r,i)=>r?[i]:[]);
   if(team.length<2||p.herd.length<2)return '至少需要两位领队、两头牛才能分队';
   if(p.herd.every((v,j)=>v.leader===team[j%team.length]))return '大家已经分好队了';
   endCut(p);for(const r of p.riders)if(r)delete r.hello;
   p.herd.forEach((v,j)=>{
    v.leader=team[j%team.length];v.missed=v.waiting=v.parked=false;
   });
   for(const id of team){
    const r=p.riders[id];if(r.race)continue;r.rest=r.free=false;r.call=p.time;
   }
   p.dog.tag=0;p.called++;return '';
  }
  case 'roundUp':
  case 'whistle':{
   if(p.time-rider.call<1.15)return '先让它们跟上来';
   delete rider.cut;
   if(a.op==='roundUp'){endCut(p);for(const r of p.riders)if(r)delete r.hello;for(const v of p.herd)v.leader=seat;p.dog.tag=0}
   delete rider.camp;rider.call=p.time;rider.rest=rider.free=false;p.called++;
   for(const v of p.herd)if(v.leader===seat){v.missed=v.waiting=v.parked=false}
   return '';
  }
  case 'fetch':{
   if(!mine.length)return '先分队或集群，再派麦粒去接牛';
   if(p.opened==null)return '打开木门后再派麦粒';
   if(p.dog.tag&&p.time-p.dog.at<15)return '麦粒正在接牛';
   const ox=mine.sort((a,b)=>Number(b.missed)-Number(a.missed)||dist(b,rider)-dist(a,rider))[0];
   if(p.dog.disc){delete p.dog.disc;p.dog.stats.streak=0}
   delete rider.cut;
   delete rider.hay;p.dog.tag=ox.id;p.dog.at=p.time;p.dog.seat=seat;p.dog.reach=dist(p.dog,ox);
   rider.rest=false;return '';
  }
  case 'roam':
   if(p.opened==null)return '先打开木门';
   delete rider.drove;delete rider.hay;delete rider.camp;delete rider.cut;rider.free=!rider.free;rider.rest=false;
   for(const v of mine)v.missed=v.waiting=v.parked=false;
   return '';
  case 'waitHerd':
   delete rider.cut;delete rider.drove;rider.tx=rider.x;rider.tz=rider.z;rider.rest=!rider.rest;return '';
  case 'stable':case 'abandonTrail':return finish(s,a.op==='abandonTrail');
  default:return '先带牛群回到围栏';
 }
}
export function releaseHerd(s,seat,backup){
 const p=s?.outing;if(!p||!p.riders[backup])return;
 leaveRound(p,seat);
 if(p.fold)p.fold.hands[seat]=null;
 if(p.drive)p.drive.crew[seat]=null;
 p.riders[seat]=null;
 if(p.seek?.seat===seat){
  if(p.seek.mode==='home')p.seek.seat=backup;
  else delete p.seek; // The returning host can start a fresh track with the dog.
 }
 if(p.dog?.seat===seat){p.dog.seat=backup;p.dog.tag=0}
 for(const v of p.herd)if(v.leader===seat){
  v.leader=backup;v.missed=v.waiting=v.parked=false;
 }
}
function stride(p,v,x,z,max,dt,radius=.38,avoidX=0,avoidZ=0){
 let target=trailAim(p,v,x,z,radius);
 if(v.heading==null)target=timberAim(v,target,radius>.46?1.39:radius+.095);
 if(radius===.38&&v.heading==null)target=bypass(p,v,target,.415,v);
 else if(v.mode==='call')target=bypass(p,v,target,.838,p.riders.find(r=>r?.horse===v));
 const dx=target.x-v.x+avoidX,dz=target.z-v.z+avoidZ;
 const d=Math.hypot(dx,dz);
 if(d<.06){v.speed=0;return}
 const want=Math.atan2(dx,dz),diff=want-v.angle;
 const rate=radius>.46?3.24:6.45;
 const turn=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-dt*rate,dt*rate);
 v.angle=(v.angle+turn+TAU)%TAU;
 const throttle=radius>.46?clamp(.6+.53*Math.cos(diff),.16,1):1;
 const step=Math.min(max*throttle,d*5)*dt;
 const loc=constrain(p,v,v.x+dx*step/d,v.z+dz*step/d,radius);
 v.speed=dist(loc,v)/dt;
 v.x=loc.x;v.z=loc.z;
}
function graze(s,p,v,c,dt){
 v.munch=v.drinking=false;
 const rider=p.riders[v.leader];
 if(eatHay(s,p,rider,v,c,dt))return;
 const j=fieldAt(v);
 if(!v.ate&&j!==v.plot){v.plot=j;v.graze=0}
 if(v.speed>.67)return;
 if(atSpring(v)){
  if(!v.drank){
   v.drinking=true;
   v.sip=Math.min(1,v.sip+dt/(s.weather==='heat'?4.15:3.15));
   if(v.sip>=1){c.water=100;v.drank=true;v.relaxUntil=p.time+2.2}
  }else if(p.time<v.relaxUntil)v.drinking=true;
  return;
 }
 if(j<0||p.walk||v.fedBefore)return;
 if(v.ate){v.munch=v.field===j&&Math.sin(p.time*1.7+c.id)<.63;return}
 const amount=forage(c);
 if(pastureUnits(s,j)<amount||!amount)return;
 // Earmark a parcel during a deliberate drive. A rest at a junction does
 // not consume the very pasture the rancher decided to leave fallow.
 // A radio visit has no matching grazing field until the player picks one.
 if(rider.drove&&rider.drove!=='home'&&byField(j)?.id!==rider.drove&&!v.parked)return;
 v.munch=true;
 v.graze=Math.min(1,v.graze+dt/((j?(nature(c).kind==='clover'?5.1:6.3):4.95)*(c.age<6?.84:1)*(c.water<30?1.42:1)));
 if(v.graze<1)return;
 spendGrass(s,p,j,amount);
 v.ate=true;v.field=j;v.forageX=v.x;v.forageZ=v.z;v.relaxUntil=p.time+2.6+roll(v.id)*2;
 c.fed=true;c.feed='pasture';s.today.fed++;
 c.food=clamp(c.food+63);c.calm=clamp(c.calm+2);
}
function destination(s,p,v,c){
 // Released animals can choose neighbouring paddocks, finish drinking and
 // wander on their own. A whistle or a route takes precedence immediately.
 if(!v.visited)return 'exit';
 if(v.relaxUntil>p.time)return 'pause';
 if(p.riders[v.leader]?.camp)return p.riders[v.leader].camp;
 const east=s.grass[0]>=forage(c),west=s.grass[1]>=forage(c);
 if(!p.walk&&(!v.ate&&(!east&&!west||farFromHome(v.x,v.z))||v.field>=2)){
  const f=releaseTarget(s,v,c);if(f)return f.id;
 }
 if(!v.drank&&(c.water<30||s.weather==='heat'||v.ate||p.walk||nature(c).kind==='brook'||!east&&!west))return 'spring';
 if(!p.walk&&!v.ate&&(east||west))return west&&(!east||v.prefer)?'west':'east';
 if(!v.drank)return 'spring';
 if(p.walk||s.weather==='heat'||p.time>78||nature(c).kind==='pine')return 'shade';
 return v.field===1?'west':'east';
}
function dogStep(p,dt){
 if(onDrive(p)){
  const to=escortDog(p);
  stride(p,p.dog,to.x,to.z,9.6,dt,.27);return;
 }
 if(dogSearch(p,dt,stride))return;
 if(p.dog.disc){chase(p,dt,stride);return}
 const dog=p.dog,r=p.riders[dog.seat],v=dog.tag?p.herd.find(o=>o.id===dog.tag):null;
 let x=r.x+1.65*Math.cos(r.angle)-.91*Math.sin(r.angle);
 let z=r.z-1.65*Math.sin(r.angle)-.91*Math.cos(r.angle);
 if(!v&&r.picnic){
  x=r.x-1.22*Math.cos(r.angle)+.54*Math.sin(r.angle);
  z=r.z+1.22*Math.sin(r.angle)+.54*Math.cos(r.angle);
  if(dist(dog,{x,z})<.35){
   const delta=Math.atan2(r.x-dog.x,r.z-dog.z)-dog.angle;
   dog.angle+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*4,dt*4);
  }
 }
 if(v){
  const d=Math.max(.01,dist(v,r)),nx=(v.x-r.x)/d,nz=(v.z-r.z)/d;
  const side=dist(v,dog)>4.6?2.11:.2;
  x=v.x+nx*1.7+nz*side;z=v.z+nz*1.7-nx*side;
  if(dist(dog,v)<3.55&&dog.bark<dog.at){
   v.parked=v.missed=false;dog.bark=p.time;
  }
  if(d<3.7&&dog.bark>=dog.at||p.time-dog.at>Math.max(24,(dog.reach||0)/7+14))dog.tag=0;
 }
 stride(p,dog,x,z,v?(dog.stats?.caught>=trainedAt?10.3:8.52):Math.min(mounted(r)?10.45:6.11,Math.max(2.12,dist(dog,r)*1.44)),dt,.27);
}
// A stationary horse takes up more than a lane at the water. Keep the
// arrival order on each side of its shoulders. In particular, an odd herd
// must not send its middle cow straight through the saddle. The shallows
// extend 12.9 m each way, so narrow the pitch only on a crowded side.
function splitBank(h,i,n){
 const centre=grounds.spring.z,span=12.55;
 const gap=1.72+.92*Math.abs(Math.cos(h.angle));
 const offset=Math.abs(h.z-centre)<.18?0:clamp(h.z-centre,-span,span);
 const left=Math.max(0,span+offset-gap),right=Math.max(0,span-offset-gap);
 // Keep the central lane on the same side as the horse comes to a halt.
 const cut=Math.round(n*left/(left+right));
 const upper=i<cut,count=upper?cut:n-cut;
 const pitch=Math.min(1.53,(upper?left:right)/Math.max(1,count-1));
 const lane=upper?cut-i-1:i-cut;
 const side=upper?-1:1;
 // Reuse the undisturbed lanes when the horse stops off to one side.
 const normal=side*((i-(n-1)*.5)*1.53-offset);
 const away=clamp(normal,gap+lane*pitch,span-side*offset-(count-lane-1)*pitch);
 return centre+offset+side*away;
}
function step(s,p,dt,animals){
 p.time+=dt;
 trackEscort(s,p,dt);
 const hands=handlers(p);
 for(const r of p.riders)if(r){
  if(r.picnic){restTick(s,r);continue}
  if(r.race)rideIn(p,r);
  if(horseTick(p,r,dt,stride))continue;
  stride(p,r,r.tx,r.tz,drivePace(p,r)??(r.pace?6.78:r.free?3.36:2.62),dt);
  if(r.heading!=null)r.angle=r.heading+Math.PI;
  if(p.fold)moveToPeg(p,r,p.riders.indexOf(r));
 }
 musterTick(p,dt);dogStep(p,dt);searchStep(p,dt,stride);
 const weather=s.weather==='rain'?.9:1,open=gateLift(p)>.9;
 // Respect the order of approach rather than ear-tag order. Crossing
 // lanes is particularly hard when a mounted rider is watching the bank.
 if(p.helper)patrol(s,p,dt,stride);
 const order=p.herd.slice().sort((a,b)=>a.z-b.z||a.id-b.id);
 for(let i=0;i<p.herd.length;i++){
  const v=p.herd[i],r=p.riders[v.leader],c=animals[i].stock;
  if(r.hello?.tag===v.id){animals[i].driven=true;approach(p,r,v,c,dt,stride);continue}
  animals[i].driven=r.cut?.tag===v.id;
  if(animals[i].driven){moveCut(s,p,r,v,c,dt,stride);continue}
  const to=dist(v,r),recall=p.time-r.call<12||catchingUp(p,v),dog=p.dog.tag===v.id&&p.dog.bark>=p.dog.at;
  const free=r.free&&!dog;
  if(open&&!onDrive(p)&&!free&&!v.parked&&!recall&&!dog&&to>13+c.trust*.065&&c.age<9&&paired(c)<3&&r.pace&&r.speed>4.5)v.missed=true;
  v.waiting=r.rest||v.missed||!!v.parked;
  if(!open||v.waiting){
   v.speed=0;continue;
  }
  const a=i*2.39996+.67,rad=1.56+2.74*Math.sqrt(i/p.herd.length);
  const site=free?destination(s,p,v,c):'';
  const local=onDrive(p)?escortOx(p,i):p.fold?penCow(p.fold,i):countryTarget(s,p,r,v,c,site,a,i);
  const hay=r.hay&&!v.ate&&stockCount(s);
  const watching=dist(r,grounds.spring);
  const atWater=free?site==='spring':watching<4.55||
   watching<9.3&&Math.hypot(r.tx-grounds.spring.x,r.tz-grounds.spring.z)<6.4;
  let x=r.x+Math.sin(a)*rad,z=r.z+Math.cos(a)*rad;
  if(hay){
   x=r.hay.x+Math.sin(a)*rad;z=r.hay.z+Math.cos(a)*rad;
  }else if(local){
   // Crossing a field behind the saddle is common on the way to water.
   // Take a clear tangent round either shoulder before aiming for the pool.
   const target=(local.pool||p.fold||onDrive(p))&&p.riders.some(u=>u&&dist(u,v)<6.1)?bypass(p,v,local,.95,null):local;
   x=target.x;z=target.z;
  }
  else if(atWater){
   // Even sixteen cows get their own stretch of bank. A calf's
   // muzzle reaches less far, so it steps a little closer.
   const rank=order.indexOf(v),lane=rank-(p.herd.length-1)*.5;
   const crew=p.riders.some((r,i)=>i>0&&r);
   const pitch=crew?clamp(10.71/Math.max(1,p.herd.length-1),1.53,3.57):1.53;
   const h=r.horse;
   z=!crew&&h&&h.x>15.7&&Math.abs(h.z-grounds.spring.z)<12.55?
    splitBank(h,rank,p.herd.length):grounds.spring.z+lane*pitch;
   x=creek(z)-(c.age<6?1.02:1.31);
   if(!crew&&v.x>12&&Math.abs(v.z-z)>2.6&&v.x<19)x=18.65;
   // A cow behind a pair of handlers cannot take the straight segment
   // to its drinking lane. Stay on the near side of that pair until past it.
   if(crew&&v.x>10&&v.x<21.64){
    for(const u of p.riders)if(u&&u.x-v.x>-.86&&u.x-v.x<5.35){
     const sign=v.z<u.z?-1:1,margin=mounted(u)?2.68:1.94;
     if(Math.abs(v.z-u.z)<margin+.49&&(z-u.z)*sign<margin){
      z=u.z+sign*margin;
      if(u.x-v.x>1.12)x=Math.min(x,u.x+1.03);
     }
    }
   }
  }else if(free){
   if(site==='exit'){x=Math.sin(a)*3.1;z=12.4}
   else if(site==='pause'){x=v.x;z=v.z}
   else{
    const k=grounds[site];
    const pace=Math.floor((p.time+v.id%9)*.088);
    if(v.next!==pace||!near(v,k)&&dist(v,k)>k.r+1)v.next=pace;
    const angle=a+(v.ate||p.walk?v.next*.98:0);
    const spread=Math.min(k.r-1.7,rad*1.55);
    x=k.x+Math.sin(angle)*spread;z=k.z+Math.cos(angle)*spread;
   }
  }else if(v.visited&&r.z>mouth+3.36&&near(r,grounds.gate)){
   // After crossing, peel off into the deep bays. Keeping a tight escort
   // formation around four handlers leaves the last calves in the doorway.
   const side=v.z>mouth+.6?(v.x<0?-1:1):i%2?-1:1;
   const lane=side*(1.46+2.79*(i%3));
   if(v.z<=mouth+.68){
    x=clamp(v.x*.23+side*2.13,-2.89,2.89);z=24.89;
   }else{
    const dogleg=v.z<22.75&&Math.abs(v.x)<4.62;
    x=dogleg?side*5.52:lane;z=dogleg?23.49:28.06+Math.floor(i/3)%2*2.13;
   }
  }else if(r.picnic){
   // Leave the view downhill clear. Settle around the back and sides
   // of the blanket in two loose rings instead of crowding the person.
   const lane=(i*5)%8,turn=r.angle+Math.PI+(lane-3.5)*.397;
   const gap=(i<8?3.56:5.91)+.38*Math.sin(v.id*1.14);
   x=r.x+Math.sin(turn)*gap;z=r.z+Math.cos(turn)*gap;
  }else if(r.z<mouth-3&&r.speed>.9){
   // Follow behind a moving handler, spread out again when they stop.
   const wide=r.drove&&Math.hypot(r.x,r.z-11)>21;
   const columns=wide?Math.min(5,Math.ceil(Math.sqrt(p.herd.length*1.42))):3;
   const lane=(i%columns-(columns-1)*.5)*(wide?2.27:1.96),back=(wide?3.15:2.32)+Math.floor(i/columns)*(wide?3.05:1.83);
   x=r.x+lane*Math.cos(r.angle)-back*Math.sin(r.angle);
   z=r.z-lane*Math.sin(r.angle)-back*Math.cos(r.angle);
  }
  let sx=0,sz=0;
  for(const u of p.herd){
   if(u===v)continue;
   const dx=v.x-u.x,dz=v.z-u.z,d=Math.max(.01,Math.hypot(dx,dz));
   const space=atWater?1.36:1.91;
   if(d<space){sx+=dx*(space-d)/d;sz+=dz*(space-d)/d}
  }
  for(const rider of p.riders)if(rider){
   const d=Math.max(.02,dist(v,rider));
   const reach=rider.picnic?2.78:mounted(rider)?2.24:1.21;
   if(d<reach){sx+=(v.x-rider.x)*(reach-d)/d;sz+=(v.z-rider.z)*(reach-d)/d}
  }
  // Cattle peel away from a halted handler as soon as there is
  // reachable grass. Do not make them fight the horse for a fixed slot.
  const patch=(r.speed<.44||Math.hypot(r.x-r.tx,r.z-r.tz)<1.29)&&!r.picnic&&!free&&!dog&&!p.walk&&!atWater&&to<6.83&&v.visited&&
   westEast.find(key=>near(r,grounds[key])&&near(v,grounds[key])&&s.grass[grounds[key].field]>=forage(c));
  // A curved bank may recede between a lane and a hoof. Stop on the
  // actual drinking margin, never just within one stride of the lane.
  const resting=local&&(local.pool?besidePool(v)&&(!v.drank||dist(v,local)<1.23):
   dist(v,local)<(onDrive(p)?.56:p.fold?.9:2.1)||!onDrive(p)&&v.munch&&fieldAt(v)>=2&&!v.ate);
  const browsing=resting||patch&&(!v.ate||v.field===grounds[patch].field&&p.time<v.relaxUntil+5);
  const slow=free&&v.visited&&dist(v,{x,z})<5.2;
  const catchUp=onDrive(p)&&local?clamp((dist(v,local)-3.15)*.39,0,2.83):0;
  const max=(2.27+catchUp+roll(c.id*71)*.56+c.trust*.007+(recall?1.07+(nature(c).kind==='pal'?.67:0)+(paired(c)?.38:0):0)+(dog?1.94:0))*
   (c.age<6?.82:1)*weather*(slow?.57:1);
  const prior=v.angle,atBank=atWater&&Math.hypot(x-v.x,z-v.z)<2.57;
  if(browsing)v.speed=0;
  else stride(p,v,x,z,atBank?Math.min(max,1.54):max,dt,.62,sx*.8,sz*.8);

  if(v.z<mouth-1.9)v.visited=true;
  if(v.visited&&v.z<mouth-1.45){
   if(to<7.6){
    v.look=Math.min(1,v.look+dt*.42);
    if(v.look>=1&&!c.checked){c.checked=true;c.trust=clamp(c.trust+2)}
    if(v.speed>.51&&r.speed>.42&&r.speed<4.08)v.bond=Math.min(bondGoal,v.bond+dt);
   }
   if(v.speed<.62&&near(v,grounds.shade)&&near(r,grounds.shade))v.rested=Math.min(ridgeTime,v.rested+dt);
  }
  if(!atWater&&v.speed<.12&&v.visited&&!v.parked&&(near(v,grounds.west)||near(v,grounds.east)||near(v,grounds.shade)||local&&!local.pool)){
   // Graze at different bearings, with slow steps round the rooted patch.
   const want=a+.83*Math.sin(p.time*.157+c.id*2);
   const delta=want-v.angle;
   v.angle+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*.72,dt*.72);
  }
  if(local?.pool&&v.speed<.57){
   const bend=Math.atan2(local.pool.x-v.x,local.pool.z-v.z)-prior;
   v.angle=prior+clamp(Math.atan2(Math.sin(bend),Math.cos(bend)),-dt*2.3,dt*2.3);
  }else if(atWater&&(atBank||v.speed<.57)){
   v.angle=prior;
   const bend=Math.PI/2-v.angle;
   v.angle+=clamp(Math.atan2(Math.sin(bend),Math.cos(bend)),-dt*2.3,dt*2.3);
  }
 }
 const active=racing(p);
 if(active)fenceBarrels(p);
 spaceHerd(p,animals,hands,dt);
 if(active)fenceBarrels(p);
 measureStride(animals,hands,dt);
 if(active){
  for(let i=0;i<4;i++)if(p.riders[i]?.race)runStep(s,p.riders[i],i);
 }
 roamWild(s,p,dt);
 for(const b of animals)if(!b.driven)graze(s,p,b.v,b.stock,dt);
}
export function trailTick(s,seconds){
 const p=s.outing;if(!p||!Number.isFinite(seconds)||seconds<=0)return;
 const animals=bodies(s);
 let minutes=0;
 for(let left=Math.min(seconds,120);left>1e-7;left-=.05){
  const dt=Math.min(.05,left);
  step(s,p,dt,animals);
  // The long stock trails use a slower day clock. Keep room for a return
  // drive, chores and a dinner shift, including with a herd of sixteen.
  minutes+=dt*(p.riders.some(r=>r&&farFromHome(r.x,r.z))?.67:1.38);
 }
 return minutes;
}

// Scale v0.6 paddock visits in place. Already eaten grass, tags, pending
// mouthfuls and whistle ownership survive a mid-visit update.
export function migrateOuting(s){
 const p=s.outing;if(!p||!validOuting(s))return;
 p.fauna??=startWild(s);
 if(p.v!==undefined)return;
 p.v=2;p.walk=false;p.opened=-2;
 for(const [id,r] of p.riders.entries())if(r){
  r.horse=hitch(id);
  const target=safeTarget(p,r.tx*2.76,r.tz*2.53);
  Object.assign(r,safeTarget(p,r.x*2.76,r.z*2.53),{tx:target.x,tz:target.z,free:false});
 }
 p.dog=dogAt(p.riders[0],0);Object.assign(p.dog,safeTarget(p,p.dog.x,p.dog.z));
 p.herd=p.herd.map(v=>{
  const c=s.herd.find(c=>c.id===v.id);
  return {...tagState(c),...v,...safeTarget(p,v.x*2.76,v.z*2.53),fedBefore:!v.ate&&!!c.fed,
   visited:!!v.ate||v.walk>4,ate:v.ate||!!c.fed,parked:!!v.parked};
 });
}
export function validOuting(s){
 if(!validEscort(s)||!validNightPen(s)||!validMuster(s)||!validPipes(s)||!validSearch(s)||!validAwards(s)||!validWild(s)||!validHerded(s)||!validHello(s))return false;
 const p=s.outing;if(p==null)return true;
 const old=p.v===undefined;
 const finite=(v,keys)=>keys.every(k=>Number.isFinite(v?.[k]));
 const pos=(x,z)=>old?Math.abs(x)<=13.51&&Math.abs(z)<=10.91:allowed(x,z);
 const within=v=>finite(v,['x','z','speed','angle'])&&pos(v.x,v.z);
 const seat=id=>Number.isInteger(id)&&id>=0&&id<4&&!!p.riders[id];
 return s.state==='ranch'&&(!s.today.pasture||!old&&(p.walk||!s.today.pasture.full))&&!s.today.route&&finite(p,['time','called'])&&p.time>=0&&
  Array.isArray(p.used)&&p.used.length===2&&p.used.every(n=>Number.isFinite(n)&&n>=0)&&
  Array.isArray(p.riders)&&p.riders.length===4&&!!p.riders[0]&&p.riders.every((v,i)=>v===null||
    within(v)&&(v.spaceUntil==null||Number.isFinite(v.spaceUntil)&&v.spaceUntil>=0&&v.spaceUntil<=p.time+3.41)&&countryCheck(v,p)&&validRace(s,p,v,i)&&validCut(s,p,v,i)&&validHorse(v.horse,p,v)&&(v.heading==null||Number.isFinite(v.heading)&&Math.abs(v.heading)<=Math.PI)&&finite(v,['tx','tz','call','pace'])&&pos(v.tx,v.tz)&&(old||typeof v.free==='boolean'))&&
  Array.isArray(p.herd)&&p.herd.length>0&&p.herd.length<=16&&new Set(p.herd.map(c=>c.id)).size===p.herd.length&&
  (old||p.v===2&&typeof p.walk==='boolean'&&(p.opened===null||Number.isFinite(p.opened)&&p.opened<=p.time)&&
   within(p.dog)&&validDisc(p.dog,p.time)&&seat(p.dog.seat)&&finite(p.dog,['at','bark'])&&(!p.dog.tag||p.herd.some(v=>v.id===p.dog.tag)))&&
  p.herd.every(v=>within(v)&&seat(v.leader)&&s.herd.some(c=>c.id===v.id)&&
    finite(v,['graze','sip','walk'])&&v.graze>=0&&v.graze<=1&&v.sip>=0&&v.sip<=1&&v.walk>=0&&
    (old||finite(v,['bond','rested','look','relaxUntil','next','forageX','forageZ'])&&typeof v.visited==='boolean'&&typeof v.fedBefore==='boolean'&&[0,1].includes(v.prefer)&&
     v.bond>=0&&v.bond<=bondGoal&&v.rested>=0&&v.rested<=ridgeTime&&v.look>=0&&v.look<=1&&(!v.fedBefore||v.ate))&&
    ['waiting','missed','drinking','munch'].every(k=>typeof v[k]==='boolean')&&plotNumber(v.field)&&plotNumber(v.plot)&&
    (v.parked==null||typeof v.parked==='boolean')&&typeof v.drank==='boolean'&&typeof v.ate==='boolean'&&(!v.ate||v.field>=0||!old&&(v.fedBefore||v.field===-2)));
}
