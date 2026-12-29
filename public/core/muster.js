// A neighbour's collecting yard on the edge of the active pasture. The
// player works with one dog. Other players may come over and work on foot.
import {one,roll,people} from './catalog.js';
import {highland,grassAt} from './country.js';
import {flow} from './accounts.js';
import {communityWork} from './community.js';
import {driveRound,flank,stand,reachFence,gateZ,fromPost} from './pressure.js';

const yardTypes=[
 // shift, half-width between the posts, count, stock
 [0,3.26,3,'hereford'],[-1.8,3.05,3,'shorthorn'],[3,2.54,5,'brahman'],
 [1.6,2.78,4,'angus'],[-3.3,2.58,5,'highland'],[2.9,2.96,4,'charolais'],[-2.55,2.68,4,'simmental']
];
export function yardAt(s,f){
 const [shift,width,n,breed]=yardTypes[f.field-2],side=(s.day+f.field)%2?1:-1;
 const gate=side*shift;
 return {gate,width,n,breed,field:f.id,owner:f.neighbor,name:people[f.neighbor].name};
}
export const emblemCount=s=>Object.keys(s.dogBook||{}).length;
export const handAt=(p,seat)=>p?.muster?.hands[seat];
export const herding=(app)=>handAt(app.game?.outing,app.net?.seat||0);
export const penned=m=>m.herd.filter(v=>v.slot>=0).length;
export const homeSafe=m=>m.herd.every(v=>v.settled);
export const quietCount=m=>m.herd.filter(v=>!v.startled).length;
export const wages=(n,quiet)=>12+5*n+quiet*4;
export const roundPay=(s,m)=>s.today.penned?0:wages(m.herd.length,quietCount(m));
export function newRound(s,f,seat){
 const {n,gate,width,breed}=yardAt(s,f),seed=s.seed+f.field*421+s.day*1597;
 const herd=Array.from({length:n},(_,i)=>{
  const x=(i/(n-1)-.5)*12.4+(roll(seed+93*i)-.5)*.72;
  const z=.55+roll(seed+522*i+52)*3.37+((i+s.day)%2)*1.32;
  return {x,z,breed:i===1&&f.field>3?'hereford':breed,angle:roll(seed+97*i)*6.28,speed:0,
   nerve:.87+.23*roll(seed+209*i+114),dx:0,dz:0,fear:0,startled:false,slot:-1,settled:false};
 });
 return {field:f.id,at:s.outing.time,time:0,gate,width,herd,lead:seat,hands:Array(4).fill(null),bark:-10,calls:0};
}
function sendHand(p,seat,f){
 const m=p.muster,r=p.riders[seat];
 const places=[0,-4.4,4.4,-7.9,7.9];
 const x=places.find(x=>m.hands.every(h=>!h||Math.hypot(x-h.x,9.5-h.z)>1.7)&&m.herd.every(v=>Math.hypot(x-v.x,9.5-v.z)>1.6))??0;
 m.hands[seat]={x,z:9.5,angle:Math.PI,speed:0,tx:x,tz:9.5,mode:'down',i:-1,until:0};
 // Keep the player's own herd by the grazing and the water.
 Object.assign(r,{camp:f.id,free:true,rest:false,tx:r.x,tz:r.z,heading:null,speed:0});
 delete r.hay;delete r.drove;delete r.cut;
 for(const v of p.herd)if(v.leader===seat&&!v.parked)v.missed=false;
 p.dog.seat=m.lead;
}
export function leaveRound(p,seat){
 const m=p.muster;
 if(!m?.hands[seat])return;
 m.hands[seat]=null;
 if(m.lead===seat){
  const next=m.hands.findIndex(Boolean);
  if(next===-1){delete p.muster;return}
  p.dog.seat=m.lead=next;stand(m.hands[next]);
 }
}
function start(s,p,r,seat,a){
 const f=grassAt(r),m=p.muster;
 if(!f||f.id!==a.id)return '请先抵达这片草场，收牛栏就在牧地旁';
 if(p.opened==null||r.hello||r.picnic||r.cut||r.race||['call','down','up'].includes(r.horse?.mode))return '先在草场上停稳';
 if(p.seek&&p.seek.mode!=='home'||p.dog.tag||p.dog.disc)return '等麦粒完成手头的工作';
 if(m&&m.field!==f.id)return '伙伴正在'+highland(m.field).title+'收牛，可以去那里帮忙';
 if(m?.hands[seat])return '已经在收牛了';
 if(!m)p.muster=newRound(s,f,seat);
 sendHand(p,seat,f);
 return '';
}
function settle(s,p,m){
 if(!homeSafe(m))return '等最后一头走进栏内，再关门';
 const f=highland(m.field),paid=!s.today.penned;
 const quiet=quietCount(m),count=m.herd.length,pay=roundPay(s,m);
 const time=one(m.time);
 const book=s.dogBook??={};
 const record=book[f.id];
 if(!record||quiet>record.quiet||quiet===record.quiet&&time<record.time)book[f.id]={quiet,time};
 if(paid){
  s.today.penned={field:f.id,quiet,count,time,pay};
  flow(s,'range',pay);
  communityWork(s,f.neighbor,'muster');
 }
 delete p.muster;
 return '';
}
export function musterCommand(s,a,seat){
 const p=s.outing,r=p.riders[seat],m=p.muster,h=handAt(p,seat);
 if(a.op==='muster'&&a.task==='start')return start(s,p,r,seat,a);
 if(!h)return '还没进入收牛栏';
 if(a.op==='lead'){
  if(!Number.isFinite(a.x)||!Number.isFinite(a.z)||Math.abs(a.x)>14||a.z< -13||a.z>13)return '选一处栏内草地';
  const {x,z}=reachFence(m,a,.65);
  delete h.arc;Object.assign(h,{tx:x,tz:z,i:-1,mode:'walk',until:m.time+.22});return '';
 }
 if(a.task==='close')return settle(s,p,m);
 if(a.task==='leave'){leaveRound(p,seat);return ''}
 if(a.task==='down'){stand(h);return ''}
 if(homeSafe(m))return '牛都进栏了，可以关门';
 if(a.task==='bark'){
  if(seat!==m.lead)return '由带犬的伙伴指挥麦粒';
  if(m.time-m.bark<2.4)return '让麦粒缓口气';
  m.bark=m.time;m.calls++;return '';
 }
 if(a.task==='flank'){
  const i=a.i??fromPost(m,h);
  if(!Number.isInteger(i)||!m.herd[i]||m.herd[i].slot!==-1)return '选一头还没进门的牛';
  flank(m,h,i);return '';
 }
 return '看好栏门，靠近领头牛的后方';
}
export function musterTick(p,dt){
 const m=p.muster;
 if(m&&!homeSafe(m))driveRound(m,dt);
}
export function validMuster(s){
 const p=s.outing,m=p?.muster;
 const finite=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;
 const record=(q,n)=>q&&Number.isInteger(q.quiet)&&finite(q.quiet,0,n)&&finite(q.time,0,1e9);
 if(s.dogBook!==undefined&&(!s.dogBook||Array.isArray(s.dogBook)||typeof s.dogBook!=='object'||
  !Object.entries(s.dogBook).every(([id,q])=>highland(id)&&record(q,yardAt(s,highland(id)).n))))return false;
 const t=s.today.penned;
 if(t!==undefined&&(!t||!highland(t.field)||!s.dogBook?.[t.field]||t.count!==yardAt(s,highland(t.field)).n||
  !record(t,t.count)||t.pay!==wages(t.count,t.quiet)))return false;
 if(m===undefined)return true;
 const f=highland(m?.field);
 if(!f||!Array.isArray(m.herd)||!Array.isArray(m.hands)||m.hands.length!==4||!Number.isInteger(m.lead)||!m.hands[m.lead]||
  !finite(m.at,0,p.time)||!finite(m.time,0,p.time-m.at+.05)||!finite(m.bark,-10,m.time)||!Number.isInteger(m.calls)||!finite(m.calls,0,1e8)||
  p.dog.seat!==m.lead||p.dog.tag||p.dog.disc||p.seek&&p.seek.mode!=='home')return false;
 const {gate,width,n,breed}=yardAt(s,f);
 if(gate!==m.gate||width!==m.width||m.herd.length!==n)return false;
 const slots=m.herd.filter(v=>v.slot!==-1).map(v=>v.slot).sort();
 const body=v=>v&&finite(v.x,-11,11)&&finite(v.z,-12.5,11)&&finite(v.angle,-1e10,1e10)&&finite(v.speed,0,25);
 return slots.every((t,i)=>t===i)&&m.herd.every((v,i)=>body(v)&&v.breed===(i===1&&f.field>3?'hereford':breed)&&
  finite(v.nerve,.87,1.11)&&finite(v.dx,-5,5)&&finite(v.dz,-5,5)&&finite(v.fear,0,1)&&typeof v.startled==='boolean'&&
  typeof v.settled==='boolean'&&(!v.settled||v.slot!==-1&&v.z<gateZ-2)&&
  (v.slot===-1?v.z>=gateZ-.1:v.z<=gateZ+.5))&&
  m.hands.every((h,i)=>h===null||p.riders[i]?.camp===f.id&&body(h)&&finite(h.tx,-11,11)&&finite(h.tz,gateZ,11)&&
   ['walk','down','round','push'].includes(h.mode)&&Number.isInteger(h.i)&&h.i>=-1&&h.i<n&&
   (h.mode==='round'?finite(h.last,0,m.time)&&Array.isArray(h.arc)&&h.arc.length<=70&&
    h.arc.every(u=>finite(u?.x,-11,11)&&finite(u.z,gateZ,11)):h.arc===undefined)&&
   (h.i>=0||h.mode==='walk'||h.mode==='down')&&finite(h.until,0,m.time+12));
}
