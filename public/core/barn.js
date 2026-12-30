import {homeHerd} from './nightpen.js';
import {clamp,one,roll} from './catalog.js';
import {tend} from './herd.js';

// Metres, looking down the centre aisle. Keep the stations and collision
// bounds identical on the host, in the renderer and for tap-to-walk.
const tasks=['fork','tipCart','takeStraw','bedStall','pumpWell','fillTrough'];
export const barnOps=new Set(tasks);
export const fixtures={
 tipCart:{x:-3.65,z:-3.39,h:1.02,name:'堆肥口',icon:'Recycle',op:'tipCart',duration:1.14},
 takeStraw:{x:-1.09,z:-3.39,h:1.15,name:'干垫草',icon:'Wheat',op:'takeStraw',duration:.71},
 pumpWell:{x:1.34,z:-3.39,h:1.48,name:'井泵',icon:'Droplets',op:'pumpWell',duration:.69},
 fillTrough:{x:3.82,z:-3.39,h:.95,name:'饮水槽',icon:'Waves',op:'fillTrough',duration:.96}
};
export const barnReach=1.59;
export const standAt=p=>p.op==='tipCart'?{x:p.x,z:p.z+2.437}:
 p.op==='fillTrough'?{x:p.x-.928,z:p.z+1.086}:
 p.op==='pumpWell'?{x:p.x,z:p.z+1.386}:{x:p.x+.08,z:p.z+1.078};
export function inReach(p,a){
 return p.op==='tipCart'?distanceTo(standAt(p),a)<.53:distanceTo(p,a)<=barnReach+.01;
}
export const barnBounds=(x,z)=>({x:clamp(x,-4.38,4.38),z:clamp(z,-2.39,3.85)});
export const distanceTo=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const popcount=n=>(n>>>0).toString(2).replaceAll('0','').length;
export const thirsty=s=>homeHerd(s).filter(c=>c.water<90&&!s.outing?.herd.some(v=>v.id===c.id));
export const drinkingNow=s=>thirsty(s).slice(0,Math.min(s.waterTank,4));
// Keep the current occupants where possible. For larger herds, make room
// for the exact batch about to receive water, even beyond the sixth cow.
export function stallHerd(s,old,group,n=6){
 const slots=Array.from({length:n},(_,i)=>homeHerd(s).find(c=>old[i]===c.id));
 const reserved=new Set(group);
 for(const c of group){
  if(slots.includes(c))continue;
  let index=slots.indexOf(undefined);
  if(index<0)index=slots.findLastIndex(a=>!reserved.has(a));
  if(index>=0)slots[index]=c;
 }
 for(const c of homeHerd(s)){
  const index=slots.indexOf(undefined);if(index<0)break;
  if(!slots.includes(c))slots[index]=c;
 }
 return slots;
}
export function bedding(s){
 if(s.today.bedding)return s.today.bedding;
 const n=s.barn>=100?0:Math.min(6,3+Math.ceil((100-s.barn)/34));
 return {n,base:s.barn,cleared:0,tipped:0,straw:0,laid:0};
}
export function litter(s){
 const b=bedding(s),seed=s.seed+s.day*713.31;
 // Choose one of several rows on either side and vary their positions.
 const order=[0,1,2,3,4,5].sort((a,k)=>roll(seed+a*23)-roll(seed+k*23));
 return order.slice(0,b.n).map((slot,i)=>{
  const x=(slot%2?1:-1)*(1.49+roll(seed+slot*13)*2.1);
  const z=Math.floor(slot/2)*1.93-1.14+roll(seed+slot*43)*.54;
  const op=b.laid&(1<<i)?'done':b.cleared&(1<<i)?'bedStall':'fork';
  return {x,z,i,op,h:.24,duration:op==='fork'?1.05:.79,icon:op==='fork'?'Shovel':'Wheat',name:op==='fork'?'铲起':'铺草'};
 });
}
export function barnReport(s){
 const b=bedding(s),cleared=popcount(b.cleared),laid=popcount(b.laid),cart=cleared-b.tipped;
 const next=cleared<b.n?'fork':cart?'tipCart':laid===b.n?'done':b.straw?'bedStall':'takeStraw';
 return {...b,cleared,cart,laid,next,thirst:thirsty(s).length};
}
export function barnTargets(s){
 const r=barnReport(s);
 return [...litter(s).filter(p=>p.op==='fork'||p.op==='bedStall'&&r.straw>0),
  ...Object.values(fixtures).filter(p=>({
    tipCart:r.cart>0,takeStraw:!r.straw&&r.tipped===r.n&&r.n>r.laid,
    pumpWell:s.waterTank<24,fillTrough:s.waterTank>0&&r.thirst>0
  })[p.op])];
}
export function barnGuard(s,a){
 const r=barnReport(s);
 if(a.op==='pumpWell')return String(s.waterTank);
 if(a.op==='fillTrough')return [s.waterTank,...thirsty(s).map(c=>c.id)].join('/');
 if(a.op==='fork'||a.op==='bedStall')return litter(s)[a.i]?.op||'';
 return [r.tipped,r.cart,r.straw].join('/');
}
// Choose a stance that gives the fork room on the floor, including
// the last row where a worker approaching from the door has little room.
export function workSpot(p,u){
 if(p.i==null)return standAt(p);
 const a=Math.atan2(u.x-p.x,u.z-p.z);
 for(let j=0;j<=24;j++){
  const angle=a+(j%2?1:-1)*Math.ceil(j/2)*Math.PI/12;
  const x=p.x+1.032*Math.sin(angle),z=p.z+1.032*Math.cos(angle);
  const q=barnBounds(x,z);
  if(distanceTo(q,p)>=1.005)return q;
 }
 return barnBounds(p.x,p.z-Math.sign(p.z||1)*1.032);
}
export function barnWork(s,a){
 if(!Number.isFinite(a.x)||!Number.isFinite(a.z)||distanceTo(a,barnBounds(a.x,a.z))>.02)return '先走进牛舍，再使用工具';
 const p=barnTargets(s).find(v=>v.op===a.op&&v.i===a.i);
 if(!p)return '这里已经处理过了，看看下一个位置';
 if(!inReach(p,a))return '走近一点再动手';
 if(a.op==='pumpWell'){
  s.waterTank=Math.min(24,s.waterTank+4);
  return {minutes:1};
 }
 if(a.op==='fillTrough'){
  const cows=drinkingNow(s);
  for(const c of cows)tend(s,c,'water');
  return {minutes:3,text:'水槽放水 · '+cows.length+' 头牛饮足，余水 '+s.waterTank+' 份'};
 }
 const b=s.today.bedding??=bedding(s);
 const r=barnReport(s);
 let minutes=2,text='';
 if(a.op==='fork'){b.cleared|=1<<a.i;minutes=3}
 if(a.op==='tipCart'){
  b.tipped+=r.cart;
  const amount=Math.min(12-s.farm.compost,Math.floor(2*b.tipped/b.n)-Math.floor(2*r.tipped/b.n));
  s.farm.compost+=amount;
  text='倒入 '+r.cart+' 堆旧垫料'+(amount?'，收获 '+amount+' 袋堆肥':s.farm.compost===12?'，堆肥仓已满':'，继续积肥');
  minutes=4;
 }
 if(a.op==='takeStraw')b.straw=b.n-r.laid;
 if(a.op==='bedStall'){b.laid|=1<<a.i;b.straw--}
 // Carrying waste out and laying a fresh bed both matter overnight, even
 // if the player leaves mid-job. Compute from the original dirt level.
 const progress=(popcount(b.cleared)*.48+b.tipped*.2+popcount(b.laid)*.32)/b.n;
 s.barn=one(b.base+(100-b.base)*progress);
 if(b.laid===(1<<b.n)-1){
  s.barn=100;s.today.mucked=true;s.totals.barns=(s.totals.barns||0)+1;
  text='铲净旧垫料，铺好 '+b.n+' 处新草，牛舍清洁度 100';
 }
 return {minutes,text};
}
export function validBedding(s){
 const b=s.today?.bedding;
 if(b===undefined)return true;
 if(!b||![b.n,b.cleared,b.tipped,b.straw,b.laid].every(n=>Number.isInteger(n)&&n>=0))return false;
 if(b.n<1||b.n>6||!Number.isFinite(b.base)||b.base<0||b.base>=100||b.cleared>=(1<<b.n)||(b.laid&b.cleared)!==b.laid)return false;
 if(b.tipped>popcount(b.cleared)||b.tipped<b.n&&(b.laid||b.straw))return false;
 return !b.straw||b.straw+popcount(b.laid)===b.n;
}

// A fifth to seventh pose value describes a cosmetic gesture. It can
// never award a resource. The ordinary guarded command still does that.
export function gesture(p,t){
 return [tasks.indexOf(p.op),p.i??-1,Math.round(clamp(t,0,1)*1000)/1000];
}
export function validGesture(a){
 if(a.length!==7||!Number.isInteger(a[4])||!Number.isInteger(a[5])||
    !tasks[a[4]]||a[6]<0||a[6]>1||a[3]!==0)return false;
 const floor=a[4]===0||a[4]===3;
 if(floor?a[5]<0||a[5]>5:a[5]!==-1)return false;
 return distanceTo({x:a[0],z:a[1]},barnBounds(a[0],a[1]))<.003;
}
export function teammateJob(targets,pose){
 if(!pose||pose.length!==7||!validGesture(pose))return;
 const p=targets.find(v=>v.op===tasks[pose[4]]&&(v.i??-1)===pose[5]);
 if(!p)return;
 const worker={x:pose[0],z:pose[1]};
 const angle=p.i==null?Math.PI:Math.atan2(p.x-worker.x,p.z-worker.z);
 if(Math.cos(pose[2]-angle)<.997)return;
 const gap=p.i==null?distanceTo(worker,standAt(p)):Math.abs(distanceTo(worker,p)-1.032);
 if(gap<.056)return p;
}
// Keep local feet fixed, and let an idle coworker stand beside a busy
// worker, even if several packets put everyone at exactly the same valve.
export function roomForHelper(at,others){
 const fits=v=>others.every(o=>distanceTo(v,o)>.747);
 const start=barnBounds(at.x,at.z);
 if(fits(start))return start;
 for(let n=1;n<=5;n++)for(let i=0;i<24;i++){
  const a=(i%2?1:-1)*Math.ceil(i/2)*Math.PI/12;
  const q=barnBounds(at.x+n*.79*Math.cos(a),at.z+n*.79*Math.sin(a));
  if(fits(q))return q;
 }
 return start;
}

// The yard uses the footprint of the Blender building. Spread the stalls
// apart for the overhead work camera, but keep one set of floor positions.
export const barnSpace={x:-22,z:-11.502,sx:.676,sz:.824};
export const atBarn=({x,z})=>Math.abs(x-barnSpace.x)<3.119&&z<=-7.61&&z>=-13.66;
export const toWorkroom=({x,z})=>barnBounds((x-barnSpace.x)/barnSpace.sx,(z-barnSpace.z)/barnSpace.sz);
export function toBarn({x,z}){
 // Leave shoulder room after the zoom back to the yard. The projecting
 // handle has less horizontal clearance than the rest of the back wall.
 const dx=clamp(x*barnSpace.sx,-2.69,2.69);
 const stop=dx>.22&&dx<1.56?-12.944:-13.224;
 return {x:barnSpace.x+dx,z:Math.max(stop,barnSpace.z+z*barnSpace.sz)};
}
