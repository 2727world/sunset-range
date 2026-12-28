import {clamp,has,costOf,labels} from './catalog.js';
import {takeIngredient} from './farm.js';
import {cents} from './accounts.js';
import {near,grounds,dist} from './range.js';

// Packed food comes from the same bins as the evening service. One box
// and one flask are shared by the crew. Neither refills on a second walk.
export const lunches={
 garden:{name:'菜园三明治',needs:['whole','lettuce','tomato'],hunger:44,energy:11},
 ranch:{name:'黑麦煎蛋堡',needs:['rye','egg','cheddar'],hunger:68,energy:4}
};
export const flask=s=>s.weather==='heat'?'冰凉薄荷水':'热薄荷茶';
export const durationOf={sip:3.85,bite:4.35};
export const brewEnergy=18;
const natural=n=>Number.isSafeInteger(n)&&n>=0;
export function lunchOffer(s,id){
 if(!has(lunches,id))return null;
 const box=lunches[id],own=box.needs.filter(k=>s.farm.produce[k]?.length).length;
 const cost=box.needs.reduce((n,k)=>cents(n+((s.farm.produce[k]?.[0]??costOf(k)*100)/100)),0);
 const missing=box.needs.filter(k=>!s.stock[k]).map(k=>labels[k]);
 return {...box,cost,own,missing,boost:box.energy+own*3};
}
export function packLunch(s,id){
 if(s.today.lunch)return '今天已经打包过了，留些食材给晚餐';
 const offer=lunchOffer(s,id);
 if(!offer)return '选择一种便当';
 if(offer.missing.length)return '还缺'+offer.missing.join('、');
 let cost=0;
 for(const k of offer.needs){s.stock[k]--;cost=cents(cost+takeIngredient(s,k))}
 s.today.items=cents(s.today.items+cost);
 s.today.lunch={id,cost,own:offer.own,eaten:false};
 return '';
}
export function eatLunch(s){
 const box=s.today.lunch;
 if(!box||box.eaten)return false;
 const meal=lunches[box.id];
 s.hunger=clamp(s.hunger+meal.hunger);
 s.fatigue=clamp(s.fatigue-meal.energy-box.own*3);
 box.eaten=true;
 return true;
}
export function canSit(r){
 return !!r&&near(r,grounds.shade)&&(!r.horse||r.horse.mode==='stay')&&!r.cut;
}
export function picnic(s,seat,a){
 const p=s.outing,r=p.riders[seat],q=r.picnic;
 if(a.op==='picnic'){
  if(q){delete r.picnic;return ''}
  if(!canSit(r))return '到松林山脊，先下马再来歇脚';
  if(p.dog.disc&&p.dog.seat===seat)return '等麦粒带回飞盘';
  if(p.riders.some(u=>u?.picnic&&dist(u,r)<1.9))return '往旁边走两步，给野餐毯留点位置';
  r.tx=r.x;r.tz=r.z;r.angle=.56;r.speed=r.pace=0;r.heading=null;
  r.picnic={since:p.time};
  return '';
 }
 if(!q||!has(durationOf,a.id))return '坐下后再打开野餐篮';
 if(q.kind)return '手里还有东西，慢慢来';
 if(a.id==='bite'){
  if(!s.today.lunch||s.today.lunch.eaten)return '明天可以从小屋带一份新便当';
  if(p.riders.some(v=>v?.picnic?.kind==='bite'))return '伙伴正在分享这份便当';
 }
 Object.assign(q,{kind:a.id,at:p.time});
 return '';
}
// Rewards require the full animation. Standing up midway leaves the
// supplies untouched. Everyone can still have a sip after the daily boost.
export function restTick(s,r){
 const q=r.picnic;
 if(!q?.kind||s.outing.time-q.at<durationOf[q.kind])return;
 if(q.kind==='bite')eatLunch(s);
 if(q.kind==='sip'&&!s.today.tea){
  s.today.tea=true;s.fatigue=clamp(s.fatigue-brewEnergy);
 }
 delete q.kind;delete q.at;
}
export function validPicnic(s){
 const t=s.today,b=t.lunch,p=s.outing;
 if(t.tea!==undefined&&t.tea!==true)return false;
 if(b!==undefined&&(!b||!has(lunches,b.id)||typeof b.eaten!=='boolean'||!natural(b.own)||
  b.own>(b.id==='garden'?2:0)||!Number.isFinite(b.cost)||b.cost<0||b.cost>100))return false;
 if(!p)return true;
 let bites=0;
 for(const r of p.riders){
  if(!r||r.picnic===undefined)continue;
  const q=r.picnic;
  if(!q||!canSit(r)||r.tx!==r.x||r.tz!==r.z||r.speed!==0||!Number.isFinite(q.since)||q.since<0||q.since>p.time)return false;
  if(q.kind===undefined){if(q.at!==undefined)return false;continue}
  if(!has(durationOf,q.kind)||!Number.isFinite(q.at)||q.at<q.since||q.at>p.time||p.time-q.at>=durationOf[q.kind])return false;
  if(q.kind==='bite'&&(!b||b.eaten||++bites>1))return false;
 }
 return true;
}
