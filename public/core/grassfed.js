import {highland} from './country.js';
import {people,has} from './catalog.js';
import {originOf} from './stock.js';

// Record real mouthfuls, never rides, netted hay, or the initial free stock.
// Reinsert the most recent pasture so that equal day counts have a tie-breaker.
export function recordField(c,f){
 if(!f)return;
 const fields=c.fields??={},count=fields[f.id]||0;
 delete fields[f.id];fields[f.id]=count+1;
}
export function signature(fields){
 let main;
 for(const [id,n] of Object.entries(fields||{}))if(!main||n>=main.days)main={id,days:n};
 return main;
}
export function fieldLine(q){
 const f=highland(q?.id);return f?f.title+' · '+f.grass+' '+q.days+' 天':'';
}
// Follow the original contract through the freezer and all re-packing.
export function feeding(s,l){
 if(!l?.own)return;
 return s.meatBook?.find(v=>v.own&&v.id===originOf(l))?.finish;
}
export function kitchenOrigin(s,parts){
 const feed=parts.map(p=>feeding(s,s.lots.find(l=>l.id===p.lot)));
 if(!feed[0]||!feed.every(q=>q?.id===feed[0].id))return;
 return {id:feed[0].id,days:Math.min(...feed.map(v=>v.days))};
}
export function tasteOfHome(s,r,meat){
 const q=kitchenOrigin(s,meat);
 if(!q)return;
 r.trace.finish=q;
 if(r.score<70||!r.accepted)return;
 const who=r.person,f=highland(q.id),bonus=2+Math.min(3,q.days)+2*Number(who===f.neighbor);
 const book=s.localDishes??={};
 const been=book[q.id];
 book[q.id]={best:Math.max(been?.best??0,r.score),served:(been?.served??0)+1,who,day:s.day};
 const line=who===f.neighbor?'我还记得牛群在'+f.title+'吃草的样子。':f.title+'的'+f.grass+'，这份我会记住。';
 r.notes.push(line+' 原产地小费 +$'+bonus);
 r.tip+=bonus;r.earned+=bonus;
}
const count=n=>Number.isSafeInteger(n)&&n>0&&n<=1e9;
function finish(q){
 return q===undefined||!!(highland(q?.id)&&count(q.days));
}
export function validOrigins(s){
 const rows=q=>!!q&&typeof q==='object'&&!Array.isArray(q)&&Object.keys(q).length<=7&&Object.keys(q).every(id=>highland(id));
 return s.herd.every(c=>c.fields===undefined||rows(c.fields)&&Object.values(c.fields).every(count)&&
    Object.values(c.fields).reduce((n,v)=>n+v,0)<=(c.rangeDays||0))&&
  [s.record,s.meatBook,s.shipments,s.cuts,s.freezer].every(v=>!v||v.every(b=>b.finish===undefined||b.own&&finish(b.finish)))&&
  [s.review,...s.reviews].every(r=>finish(r?.trace?.finish))&&
  (s.localDishes===undefined||rows(s.localDishes)&&Object.values(s.localDishes).every(v=>
   count(v?.served)&&count(v.day)&&v.day<=s.day&&has(people,v.who)&&v.best>=70&&v.best<=100&&Number.isFinite(v.best)));
}
