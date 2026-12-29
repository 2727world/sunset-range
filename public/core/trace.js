import {tasteOfHome} from './grassfed.js';
import {originOf,moveMeat} from './stock.js';
import {sum} from './catalog.js';
import {cents} from './accounts.js';

// Keep the order number, not the animal's nickname, as the primary key.
// A second thaw gets a new D label, but still belongs to the same F order.
export {originOf};
export function stockFor(s,record){
 const same=b=>originOf(b)===record.id;
 const cuts=s.cuts.filter(same),frozen=s.freezer.find(same);
 const lots=s.lots.filter(b=>same(b)&&b.grams>0);
 const prep=same(s.prep?.lot)?s.prep?.lot:null;
 return {cuts,frozen,lots,prep,
  chilled:sum(cuts.map(b=>sum(b.parts))),ready:sum(lots.map(b=>b.grams))};
}
export function traceService(s,t,r,meat){
 const portions=t.group||1;
 const all=sum(meat.map(p=>p.g))*portions;
 const byAnimal=new Map();
 for(const p of meat){
  const lot=s.lots.find(b=>b.id===p.lot);
  if(lot&&r.accepted){moveMeat(s,lot,'paid',p.g*portions);moveMeat(s,lot,'count',portions)}
  if(!lot?.own)continue;
  const record=s.record.find(x=>x.id===originOf(lot));
  if(!record)continue;
  if(p===meat[0])Object.assign(r.trace,{tag:record.tag,order:record.id,raised:record.day,
    animalKg:record.kg,grade:record.quality,arrived:record.arrival});
  if(!r.accepted)continue;
  const sold=byAnimal.get(record)||{grams:0,count:0};
  sold.count+=portions;sold.grams+=p.g*portions;byAnimal.set(record,sold);
  if(lot.form)s.totals.traced=(s.totals.traced||0)+portions;
 }
 for(const [b,part] of byAnimal){
  const out=b.sales??={grams:0,patties:0,pay:0,visits:0,ratings:0};
  out.grams+=part.grams;out.patties+=part.count;out.visits++;out.ratings+=r.score;
  // Mixed patties share a receipt by mass. Only a paid meal is attributed.
  out.pay=cents(out.pay+r.earned*part.grams/all);
 }
}

export function recordDish(s,t,r,meat){
 const source=s.lots.find(l=>l.id===r.lot);
 r.trace={name:meat[0].name,breed:meat[0].breed,source:source?.source||r.lot,style:r.style,
  count:meat.length,grams:sum(meat.map(p=>p.g)),fat:meat[0].fat,age:source?.age??0,grind:meat[0].grind,formed:!!source?.form,mm:source?.form?.mm??0,rate:source?.rate??0,batch:source?.batch||''};
 tasteOfHome(s,r,meat);traceService(s,t,r,meat);
}
