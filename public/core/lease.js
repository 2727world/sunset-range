import {highlands} from './country.js';
import {roll,people} from './catalog.js';
import {flow} from './accounts.js';
import {communityWork,goodNeighbor} from './community.js';

// The co-op hires a herd to reduce fire fuel. The job is an offer, not a
// daily chore: if the near fields have rested, the owner can stay at home.
export function grazingNote(s){
 if(s.today.grazing)return s.today.grazing;
 const seq=(s.day-1)%7;
 const week=Math.floor((s.day-1)/7);
 const offset=week?Math.floor(roll(s.seed*3+week*173)*6)+1:0;
 const order=[0,1,3,6,2,5,4];
 const initial=order[(seq+offset)%7];
 for(let k=0;k<7;k++){
  const i=(initial+k)%7,f=highlands[i],field=s.range[i];
  if(field.left<20)continue;
  const pay=18+Math.floor(Math.hypot(f.x,f.z)/24)+(goodNeighbor(s,f.neighbor)?6:0);
  return {id:f.id,pay,min:Math.min(3,s.herd.filter(c=>c.age>=3&&!c.vet&&c.health>=45).length||1),who:f.neighbor};
 }
}
export function startNote(s){
 if(!s.today.grazing){
  const g=grazingNote(s);
  if(g)s.today.grazing=g;
 }
}
export function progressAt(s){
 const g=s.today.grazing;
 if(!g)return 0;
 const f=highlands.find(f=>f.id===g.id);
 return (s.today.pasture?.cleared||0)+(s.outing?.herd.filter(v=>v.field===f.field&&v.ate&&!v.fedBefore).length||0);
}
export function settleLease(s,p,summary){
 const g=s.today.grazing;
 if(p.walk||!g||g.done)return;
 summary.cleared=progressAt(s);
 if(!summary.full||summary.cleared<g.min)return;
 g.done=true;
 s.totals.leases=(s.totals.leases||0)+1;
 flow(s,'range',g.pay);communityWork(s,g.who,'lease');
}
export function grazingLine(g){
 const f=highlands.find(f=>f.id===g?.id);
 return !f?'':people[g.who].name+' · '+f.title+' 控草 '+(g.done?'已结算 +$'+g.pay:'至少 '+g.min+' 头吃草，饮足后归栏或驻牧 +$'+g.pay);
}
export function validLease(s){
 const g=s.today.grazing,c=s.today.pasture?.cleared;
 if(s.totals.leases!==undefined&&(!Number.isSafeInteger(s.totals.leases)||s.totals.leases<1))return false;
 if(c!==undefined&&(!Number.isInteger(c)||c<0||c>16))return false;
 if(g===undefined)return c===undefined;
 const f=highlands.find(f=>f.id===g?.id);
 return !!f&&g.who===f.neighbor&&Number.isInteger(g.min)&&g.min>=1&&g.min<=3&&Number.isInteger(g.pay)&&g.pay>=18&&g.pay<=48&&
  (g.done===undefined||g.done===true&&s.today.pasture?.cleared>=g.min&&s.today.pasture.full);
}
