import {sum} from './catalog.js';
import {supply} from './herd.js';
import {coldDays} from './accounts.js';

// Estimates use a gram budget, not a promise of a particular recipe. Spend
// the earliest expiry first. A truck arriving tomorrow cannot cover tonight.
function schedule(s,extra,ownOnly){
 const stock=[],life=12+(s.owns.cold?6:0);
 const outage=s.weather==='rain'&&!s.owns.solar&&s.day%4===0?2:0;
 const add=(grams,days,arrival=0,aging=false,cold=false)=>{
  const lost=!arrival&&!cold?outage:0;
  if(grams>0)stock.push({grams,arrival,until:arrival+Math.max(1,days-lost),aging});
 };
 const allowed=b=>!ownOnly||b.own;
 for(const b of s.cuts.filter(allowed))add(sum(b.parts),b.fresh+life-12,0,b.aging);
 for(const b of s.lots.filter(allowed))if(b.grams>=(b.form?.g??90))add(b.grams,b.fresh);
 if(s.prep&&allowed(s.prep.lot))add(s.prep.lot.grams,s.prep.lot.fresh);
 for(const b of s.freezer.filter(allowed))add(b.grams,b.frozen,0,false,true);
 for(const b of [...s.shipments.filter(allowed),...extra]){
  const fresh=b.own?Math.min(4200,b.grams):b.grams,arrival=Math.max(0,b.arrival-s.day);
  add(fresh,life,arrival);
  add(b.grams-fresh,coldDays,arrival,false,true);
 }
 return stock.sort((a,b)=>a.until-b.until);
}
function run(stock,daily,nights=365){
 const grams=stock.map(b=>b.grams);
 let expired=0;
 for(let i=0;i<nights;i++){
  let need=daily;
  for(const [j,b] of stock.entries()){
   if(b.arrival>i||!grams[j])continue;
   if(b.until<=i){expired+=grams[j];grams[j]=0;continue}
   const taken=Math.min(need,grams[j]);
   grams[j]-=taken;need-=taken;
   if(b.aging){
    const loss=Math.ceil(grams[j]*.016);
    grams[j]-=loss;expired+=loss;
   }
  }
  if(need)return {nights:i,expired,short:need};
 }
 return {nights,expired,short:0};
}
export function timeline(s,g,n){
 const v=supply(s,g,n);
 const today=run(schedule(s,[],false),v.daily);
 const ready=v.herd.filter(({c})=>!c.keep);
 const capacity=Math.max(0,s.herd.length-1);
 const next=ready.slice(0,capacity);
 // The bridge ends on the morning our next growing animal could arrive.
 // Never assume a breeding cow will be sent away or a future weight gained.
 const first=next[0],second=next[1];
 const candidate=first?.days===0?first:null;
 const target=candidate?second:first;
 if(!target)return {v,today,candidate};
 const nights=target.days+2;
 const plan=candidate?[{own:true,grams:candidate.yield,arrival:s.day+2}]:[];
 const own=schedule(s,plan,true);
 const bridge=run(own,v.daily,nights);
 let low=0,high=Math.floor(sum(own.map(b=>b.grams))/g/nights)+1;
 while(low+1<high){
  const mid=Math.floor((low+high)/2);
  if(run(own,mid*g,nights).short)high=mid;else low=mid;
 }
 return {v,today,candidate,target,bridge,limit:low,nights};
}
