import {moveMeat} from './stock.js';
import {cents,flow,kgCost} from './accounts.js';
import {packCount,usable} from './prep.js';
import {styles,costOf,sum} from './catalog.js';

// Cook the lead driver's burger. Reserved patties and a paid packing crew
// reproduce it for the convoy. Only the sample uses the diner's own garnish.
export const convoys=[
 {n:8,name:'修车厂夜班',rep:0},
 {n:16,name:'公路车友会',rep:50},
 {n:32,name:'镇上棒球队',rep:65},
 {n:48,name:'西部货运车队',rep:80}
];
export function quoteGroup(s,lot,n){
 const job=convoys.find(j=>j.n===n);
 if(!job||!lot?.form||!usable(lot))return {error:'请先在制饼台做一盘肉饼'};
 const f=lot.form;
 const unit=Math.round((8+styles[f.style].g*.021+(lot.own?1:0)+(lot.quality>=88?1:0)));
 const fee=(n-1)*9;
 // The packing crew and the lead sample are two distinct withdrawals.
 const patty=kgCost(lot)*f.g/1000;
 const cost=cents(cents(patty*(n-1))+cents(patty)+fee+
  sum(['sesame','american','pickle','mustard'].map(id=>cents(costOf(id)))));
 const error=s.rep<job.rep?'名气达到 '+job.rep+' 后可接单':
   !['house','smash'].includes(f.style)?'只接受经典手拍或薄脆压堡':
   Math.abs(f.g-styles[f.style].g)>5?'每块重量误差需在 5 g 内':
   packCount(lot)<n?'还缺 '+(n-packCount(lot))+' 块同批肉饼':
   s.menu.length&&!s.menu.includes(lot.id)?'请先把这盘肉饼上架':
   !['sesame','american','pickle','mustard'].every(id=>s.stock[id]>0)?'领队试餐需要芝麻包、美式芝士、酸黄瓜与黄芥末':
   s.money<fee?'现金不足以预付包装与人工':'';
 return {n,name:job.name,lot:lot.id,g:f.g,price:unit*n,fee,cost,error};
}
export function reserveGroup(s,a){
 if(a.i===0){delete s.today.group;return ''}
 const q=quoteGroup(s,s.lots.find(l=>l.id===a.id),a.i);
 if(q.error)return q.error;
 s.today.group=q;return '';
}
export function groupTicket(s){
 const g=s.today.group,lot=s.lots.find(b=>b.id===g.lot),k=s.k;
 const grams=g.g*(g.n-1);
 moveMeat(s,lot,'draw',grams);lot.grams-=grams;k.used=(k.used||0)+grams;
 k.spent=Math.round((k.spent+grams*kgCost(lot)/1000)*100)/100;
 flow(s,'crew',-g.fee);
 return {id:0,person:'ray',group:g.n,lot:lot.id,lotName:lot.name,breed:lot.breed,own:lot.own,price:g.price,
  style:lot.form.style,patties:1,bun:'sesame',cheese:'american',veg:['pickle'],sauces:['mustard'],sides:[],
  toast:'any',amount:'normal',extras:{},time:k.time,patience:300};
}
export function gradeGroup(s,r){
 const t=s.ticket;if(!t.group)return;
 r.group=t.group;
 const plate=s.k.stack;
 const complete=plate[0]?.type===t.bun&&[t.cheese,...t.veg,...t.sauces].every(id=>plate.some(p=>p.type===id||p.cheese===id));
 const ok=t.sides.every(id=>s.k.sides.some(side=>side.type===id))&&r.accepted&&r.score>=75&&t.lot===r.lot&&t.style===r.style&&complete&&plate.filter(p=>p.type==='meat').length===1;
 if(!ok){
  r.base=r.tip=r.earned=0;r.accepted=false;
  r.notes.unshift('整单退回。须按小票配齐面包、夹层和配餐，用预订的单层肉饼，评分至少 75。');
  s.k.waste+=s.today.group.g*(t.group-1);
 }else{
  r.notes.unshift('领队验收通过，协作厨房已按样品完成 '+t.group+' 份。');
  s.totals.convoys=(s.totals.convoys||0)+1;
 }
}
