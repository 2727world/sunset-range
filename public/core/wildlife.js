// A shared hillside, in the same metres and seconds as the moving herd.
// The journal stores observations only. Camera pixels never enter the room.
import {clamp,has,roll} from './catalog.js';
import {dist,creek} from './range.js';
import {wrapAngle} from './steering.js';

export const wildlife={
 Hare:{name:'棉尾兔',place:'西坡苜蓿',habit:'竖耳听风',hint:'等它停住，前爪离地，耳朵竖起来。',x:-24.3,z:-3.4,
  eye:.28,width:1.32,shy:2.72,run:4.08,pace:.86,span:10,track:'小爪印'},
 Drake:{name:'绿头鸭',place:'白石溪',habit:'扎水觅食',hint:'等尾羽翘起来，在它把头埋进水里时拍。',x:26,z:2.4,
  eye:.18,width:1.55,shy:3.14,run:2.17,pace:.62,span:9,track:'水纹'},
 Fawn:{name:'白尾鹿',place:'松林山脊',habit:'低头采食',hint:'等小鹿把鼻尖伸进草丛，留意耳朵的方向。',x:-24,z:-24.6,
  eye:.69,width:2.76,shy:3.82,run:5.34,pace:.86,span:12,track:'蹄印'},
 Fox:{name:'赤狐',place:'东坡牧草',habit:'跃起扑草',hint:'前腿压低后，它会连扑两次。准备好快门。',x:9.3,z:-20.2,
  eye:.44,width:1.94,shy:3.05,run:4.94,pace:1.17,span:11,track:'梅花脚印'}
};
export const kinds=Object.keys(wildlife);
const water=id=>id==='Drake';
const bank=z=>creek(z)+.69+.18*Math.cos(z*.34);
const mark=id=>wildlife[id].span;
function place(s,id,n){
 const w=wildlife[id],seed=s.day*11.71+s.seed*.378+kinds.indexOf(id)*711;
 const a=roll(seed)*6.283+n*2.39996,d=1.36+2.39*roll(seed*11+n*71);
 const z=w.z+Math.cos(a)*d;
 return {x:water(id)?bank(z):w.x+d*Math.sin(a),z};
}
export function startWild(s){
 return kinds.map((id,i)=>{
  const a=place(s,id,0);
  return {...a,angle:Math.atan2(-a.x,8-a.z),speed:0,phase:i*2.6,flight:0,next:1,tx:a.x,tz:a.z};
 });
}
export function animal(p,id){return p?.fauna?.[kinds.indexOf(id)]}
export function viewpoint(s,id){
 const v=animal(s.outing,id);
 if(!v)return;
 if(water(id))return {x:creek(v.z)-5.83,z:v.z+.5};
 const aim=Math.atan2(-v.x,11-v.z)+(id==='Hare'?.29:-.19);
 return {x:v.x+7.29*Math.sin(aim),z:v.z+7.29*Math.cos(aim)};
}
function escape(p,id,v,source){
 const w=wildlife[id];
 const dx=v.x-source.x,dz=v.z-source.z;
 if(water(id)){
  v.tz=clamp(v.z+(dz<0?-6.9:6.9),w.z-7.8,w.z+7.8);
  v.tx=bank(v.tz);return;
 }
 // Run across the slope if moving away would meet a fence or another rider.
 let best=-Infinity;
 for(let i=0;i<12;i++){
  const a=Math.atan2(dx,dz)+i*Math.PI/6;
  const x=v.x+Math.sin(a)*6.2,z=v.z+Math.cos(a)*6.2;
  if(x< -33||x>16.1||z< -29||z>8.55)continue;
  const q={x,z},score=dist(q,source)-.68*dist(q,w)-p.riders.reduce((t,r)=>t+(r?Math.max(0,5-dist(r,q)):0),0);
  if(score>best){best=score;v.tx=x;v.tz=z}
 }
}
function threats(p,id,v){
 const w=wildlife[id];
 let source,closest=Infinity;
 for(const r of p.riders)if(r){
  const d=dist(v,r);
  // A walk at a respectful distance is quiet, even on horseback.
  const sound=p.time-r.call<1.4?12:r.speed>4.18?9.7:r.horse?.mode==='ride'&&r.speed>2.4?6.1:w.shy;
  if(d<sound&&d<closest){source=r;closest=d}
 }
 if(p.dog.speed>3.2&&dist(p.dog,v)<3.3)return p.dog;
 return source;
}
export function behavior(p,id,lag=0){
 const v=animal(p,id);
 if(!v)return null;
 const q=(v.phase-lag)/mark(id),still=!v.flight&&v.speed<.21;
 const watch=still&&q>.35&&q<.78;
 const u=clamp((q-.35)/.43,0,1);
 const act=watch?Math.min(1,u*5.9,(1-u)*5.9):0;
 const bounce=id==='Fox'&&watch?Math.max(0,Math.sin(((u*2)%1-.21)*Math.PI*1.82)):0;
 const rare=watch&&(id==='Fox'?bounce>.34:act>.71);
 return {v,still,watch,act,bounce,rare,quiet:still&&q>.13&&q<=.35};
}
export function roamWild(s,p,dt){
 if(!p.fauna)return;
 for(let i=0;i<kinds.length;i++){
  const id=kinds[i],w=wildlife[id],v=p.fauna[i];
  v.flight=Math.max(0,v.flight-dt);
  if(!v.flight){
   const threat=threats(p,id,v);
   if(threat){
    escape(p,id,v,threat);v.flight=3.14;v.phase=0;
   }else if(v.speed<.21||v.phase>w.span*.78){
    v.phase+=dt;
    if(v.phase>=w.span){
     const a=place(s,id,v.next++);
     v.phase=0;v.tx=a.x;v.tz=a.z;
    }
   }
  }
  const priorX=v.x,priorZ=v.z;
  let dx=v.tx-v.x,dz=v.tz-v.z;
  const d=Math.hypot(dx,dz);
  if(d>.025){
   const aim=water(id)?Math.atan2((bank(v.z+.04)-bank(v.z-.04))*.5*Math.sign(dz),.04*Math.sign(dz)):Math.atan2(dx,dz);
   const rate=(v.flight?7.5:3.64)*dt;
   v.angle=wrapAngle(v.angle+clamp(wrapAngle(aim-v.angle),-rate,rate));
   const length=Math.min(d,(v.flight?w.run:w.pace)*dt*(.31+.69*Math.max(0,Math.cos(v.angle-aim))));
   v.x+=length*dx/d;v.z+=length*dz/d;
   if(water(id))v.x=bank(v.z);
  }
  // Preserve a small buffer in front of muzzles, paws and the picnic mat.
  if(!water(id)){
   const avoid=(q,gap)=>{
    const a=v.x-q.x,b=v.z-q.z;
    if(Math.abs(a)>=gap||Math.abs(b)>=gap)return;
    const dist=Math.hypot(a,b);
    if(dist>=gap)return;
    const k=Math.min(.44,gap-dist);
    v.x+=dist?a*k/dist:k;v.z+=dist?b*k/dist:0;
    if(Math.hypot(v.tx-q.x,v.tz-q.z)<gap){v.tx=v.x;v.tz=v.z}
   };
   const buffer=id==='Fawn'?.61:id==='Fox'?.395:.22;
   for(const ox of p.herd)avoid(ox,buffer+1.25);
   for(const r of p.riders)if(r){
    if(r.horse)avoid(r.horse,buffer+1.49);
    avoid(r,buffer+(r.picnic?1.8:.43));
   }
   avoid(p.dog,buffer+.59);
   // Several bodies can push an animal toward the edge in a single tick.
   // A just-cancelled destination must stay inside as well as the animal.
   v.x=clamp(v.x,-34,19);v.z=clamp(v.z,-29.84,13);
   v.tx=clamp(v.tx,-34,19);v.tz=clamp(v.tz,-29.84,13);
  }
  v.speed=Math.min(7,Math.hypot(v.x-priorX,v.z-priorZ)/dt);
 }
}
export function observation(s,seat,id,at){
 const p=s.outing,r=p?.riders[seat];
 // The host accepts a short, bounded look back at its own pose curve.
 // A stale or future timestamp cannot turn a miss into a rare behaviour.
 const lag=Number.isFinite(at)&&p&&at<=p.time&&at>=p.time-.75?p.time-at:0;
 const q=behavior(p,id,lag);
 if(!r||!q||!has(wildlife,id))return {error:'尚未发现足迹'};
 const w=wildlife[id],d=dist(r,q.v);
 if(p.opened==null||r.z>16)return {error:'先走出木门，跟着足迹寻找它'};
 if(d>14)return {error:'沿着'+w.track+'再靠近些，保持在 14 米内'};
 if(q.v.flight)return {error:'它受惊了，停下脚步，别吹哨'};
 if(d<w.shy-.04||r.speed>.57)return {error:'放慢脚步，留出一点距离'};
 const old=s.sightings?.[id],first=!old,gold=q.rare&&!old?.gold;
 return {first,gold,rare:q.rare,improved:first||gold,name:w.name,title:q.rare?w.habit:(first?'初见':'再见到')+w.name};
}
export function recordWild(s,seat,id,at){
 const shot=observation(s,seat,id,at);
 if(shot.error)return shot.error;
 if(!shot.improved)return '手记已有这枚印记，照片仍可留在相册';
 const book=s.sightings??={};
 book[id]??={day:s.day};
 if(shot.gold)book[id].gold=s.day;
 (s.today.finds??=[]).push({id,gold:shot.gold,seat});
 return '';
}
export function collection(s){
 const found=kinds.filter(k=>s.sightings?.[k]),gold=found.filter(k=>s.sightings[k].gold);
 return {found:found.length,gold:gold.length,total:found.length+gold.length};
}
export function validWild(s){
 const p=s.outing;
 if(p?.fauna!==undefined&&(!Array.isArray(p.fauna)||p.fauna.length!==kinds.length||!p.fauna.every((v,i)=>{
  const wet=water(kinds[i]);
  const safe=(x,z)=>x>=-35&&x<=(wet?30:20)&&z>=-30&&z<14&&(!wet||Math.abs(x-bank(z))<.02);
  return !!v&&['x','z','tx','tz','speed','angle','phase','flight'].every(k=>Number.isFinite(v[k]))&&
   safe(v.x,v.z)&&safe(v.tx,v.tz)&&v.speed>=0&&v.speed<=7&&Math.abs(v.angle)<3.15&&
   v.phase>=0&&v.phase<=mark(kinds[i])&&v.flight>=0&&v.flight<=3.15&&Number.isSafeInteger(v.next)&&v.next>=1;
 })))return false;
 const day=n=>Number.isInteger(n)&&n>0&&n<=s.day;
 if(s.sightings!==undefined&&(!s.sightings||Array.isArray(s.sightings)||typeof s.sightings!=='object'||
  !Object.entries(s.sightings).every(([k,o])=>has(wildlife,k)&&day(o?.day)&&(o.gold===undefined||day(o.gold)&&o.gold>=o.day))))return false;
 const finds=s.today?.finds;
 return finds===undefined||Array.isArray(finds)&&finds.length<=8&&finds.every(q=>q&&has(wildlife,q.id)&&
  s.sightings?.[q.id]?.[q.gold?'gold':'day']===s.day&&typeof q.gold==='boolean'&&Number.isInteger(q.seat)&&q.seat>=0&&q.seat<=3)&&
  new Set(finds.map(q=>q.id+q.gold)).size===finds.length;
}
