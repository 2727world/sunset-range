import {validRadio} from './radio.js';
import {validMeals} from './takeaway.js';
import {validOrigins} from './grassfed.js';
import {tableGuest,mealExtra} from './outposts.js';
import {validCommunity} from './community.js';
import {validLease} from './lease.js';
import {initialRange,validRange} from './country.js';
import {validPromise,validLine} from './neighbors.js';
import {validClothes} from './wardrobe.js';
import {validPicnic} from './picnic.js';
import {validUtility} from './utility.js';
import {validYard} from './yard.js';
import {validDisc} from './disc.js';
import {validBedding} from './barn.js';
import {custom} from './freight.js';
import {validDispatchBook} from './dispatch.js';
import {validRoute} from './route.js';
import {validCombo} from './letters.js';
import {restoreBook,validBook} from './stock.js';
import {trims,rangeOf,mold} from './prep.js';
import {validHandwork} from './handwork.js';
import {farmStart,farmValid,crops} from './farm.js';
import {cashKeys,billNames,coldDays} from './accounts.js';
import {validOuting,releaseHerd,migrateOuting} from './pasture.js';
import {cuts,sizes,hotSides,isDrink,upgradeKitchen} from './sides.js';
import {isSave} from './life.js';
import {breeds,weatherTable,styles,people,pantry,rations,has,section} from './catalog.js';
import {validateRecipe} from './herd.js';
import {validStaff} from './staff.js';
export const MAX_BYTES=512*1024;
const list=(x,max=128)=>Array.isArray(x)&&x.length<=max;
const num=(x,lo=-1e10,hi=1e10)=>Number.isFinite(x)&&x>=lo&&x<=hi;
const nums=(xs,n)=>list(xs,n)&&xs.length===n&&xs.every(x=>num(x));
const str=(x,n=160)=>typeof x==='string'&&x.length<=n&&!/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(x);
const record=x=>x!=null&&typeof x==='object'&&!Array.isArray(x);
export function scalarTree(x,depth=0){
 if(depth>13)return false;
 if(typeof x==='string')return str(x,500);
 if(typeof x==='number')return Number.isFinite(x);
 if(!x||x===true)return true;
 if(typeof x!=='object'||Object.keys(x).length>180)return false;
 return Object.entries(x).every(([key,v])=>str(key,42)&&!Object.hasOwn(Object.prototype,key)&&key!=='prototype'&&scalarTree(v,depth+1));
}
const numbers=(o,keys)=>record(o)&&keys.every(k=>num(o[k]));
const strings=(xs,n=128)=>list(xs,n)&&xs.every(x=>str(x,500));
const logEntry=entry=>record(entry)&&num(entry.day)&&str(entry.time)&&str(entry.text,500);
const validTrip=p=>!p||numbers(p,['count','ate','drank','seconds','bonus'])&&nums(p.used,2)&&
 typeof p.abort==='boolean'&&typeof p.full==='boolean';
const amounts=(x,types)=>x===undefined||record(x)&&Object.entries(x).every(([k,v])=>has(types,k)&&num(v));
const numericDay=d=>validLine(d)&&(d?.limit==null||[0,1,3,5].includes(d.limit))&&amounts(d?.flows,cashKeys)&&amounts(d?.bills,billNames)&&['items','tradeCost','spoilage','coldWaste','used','profit','margin'].every(k=>d?.[k]===undefined||num(d[k]))&&validTrip(d?.pasture)&&validTrip(d?.ramble)&&
 (!d?.picture||record(d.picture)&&integer(d.picture.pay,12,22)&&str(d.picture.title,32)&&integer(d.picture.seat,0,3)&&integer(d.picture.tag,1,1e8))&&numbers(d,['start','fed','made','income','tips','good','lost','km','orders','house','waste','items'])&&
 list(d.scores,10)&&d.scores.every(x=>num(x,0,100))&&num(d.orders,0,10);
const integer=(x,min,max)=>Number.isInteger(x)&&num(x,min,max);
const validExtras=extras=>extras===undefined||record(extras)&&Object.entries(extras).every(([id,q])=>record(q)&&(
 isDrink(id)?has(sizes,q.size)&&integer(q.ice,0,3):
 hotSides.includes(id)&&has(cuts,q.cut)&&integer(q.salt,0,2)&&typeof q.crisp==='boolean'));
const cup=c=>isDrink(c?.type)&&has(sizes,c.size)&&integer(c.ice,0,3)&&num(c.liquid,0,1.001)&&num(c.foam,0,1)&&num(c.spill,0,1)&&
 typeof c.running==='boolean'&&(c.slow==null||typeof c.slow==='boolean')&&numbers(c,['serial','until']);
const fried=f=>hotSides.includes(f?.type)&&numbers(f,['seconds','crust'])&&
 (f.down===undefined||typeof f.down==='boolean'&&has(cuts,f.cut)&&integer(f.salt,0,3)&&integer(f.turns,0,1e6)&&
 numbers(f,['shakes','shakeAt','drained','serial'])&&['oil','moisture','core','even'].every(a=>num(f[a],0,1)));
const review=r=>(r?.story===undefined||r.accepted&&r.score>=70&&['met','gift'].includes(r.story))&&(r?.letter==null||str(r.letter,12)&&typeof r.stamp==='boolean'&&integer(r.bonus,0,60))&&(r?.cost==null||numbers(r,['cost','margin']))&&(r?.sideNotes===undefined||strings(r.sideNotes,5))&&has(people,r?.person)&&strings(r.notes)&&numbers(r,['score','earned','stars','base','tip','day','seconds'])&&
 num(r.stars,1,5)&&num(r.score,0,100)&&(!r.trace||str(r.trace.name)&&str(r.trace.source)&&has(breeds,r.trace.breed)&&
 has(styles,r.trace.style)&&numbers(r.trace,['count','grams','fat','age','grind']));
function order(q){
 return record(q)&&validExtras(q.extras)&&has(styles,q.style)&&has(pantry.bun,q.bun)&&[1,2].includes(q.patties)&&
  (!q.cheese||has(pantry.cheese,q.cheese))&&list(q.sides,3)&&q.sides.every(id=>has(pantry.side,id))&&
  list(q.sauces,4)&&q.sauces.every(id=>has(pantry.sauce,id))&&list(q.veg,6)&&q.veg.every(id=>has(pantry.veg,id));
}
const beef=p=>p?.type==='meat'&&has(styles,p.style)&&nums(p.skin,2)&&nums(p.brown,2)&&nums(p.contact,2)&&
 (!p.marks||nums(p.marks,2))&&[0,1].includes(p.face)&&num(p.mm,1,32)&&num(p.grind,3,10)&&num(p.water,0,1)&&num(p.core)&&num(p.peak)&&num(p.oil)&&
 numbers(p,['serial','g','fat','quality','juice','tender','flavor','seconds','flips','salt','pepper','melt','smoke'])&&
 has(breeds,p.breed)&&str(p.lot,24)&&str(p.name,24)&&(!p.cheese||has(pantry.cheese,p.cheese));
function validDish(d){
 return list(d.stack,24)&&d.stack.every(it=>(it?.melt==null||num(it.melt,0,1))&&(it?.farmCent==null||has(crops,it.type)&&integer(it.farmCent,0,100))&&
  (it?.type==='meat'?beef(it):it?.type==='top'?has(pantry.bun,it.bun):!!section(it?.type)))&&
  list(d.sides,5)&&d.sides.every(x=>has(pantry.side,x?.type)&&numbers(x,['served','crust'])&&
   (x.liquid==null||cup(x))&&(x.down==null||fried(x)));
}
function validKitchen(k){
 return record(k)&&(k.atOrder==null||num(k.atOrder))&&nums(k.plates,3)&&[k.heat,k.coal].every(v=>Number.isInteger(v)&&num(v,0,5))&&
  Array.isArray(k.pans)&&k.pans.length===3&&numbers(k,['spent','waste','grease','sequence'])&&k.pans.every(p=>p===null||beef(p))&&num(k.time,0)&&validDish(k)&&list(k.history,24)&&
  (!k.fryer||fried(k.fryer))&&(!k.cup||cup(k.cup))&&
  (!k.oil||num(k.oil.temp,50,220)&&[155,180,195].includes(k.oil.set))&&
  (!k.toast||has(pantry.bun,k.toast.type)&&numbers(k.toast,['seconds','brown']))&&
  (!k.fryer||numbers(k.fryer,['seconds','crust']))&&
  (!k.probe||numbers(k.probe,['start','until','serial'])&&[-1,0,1,2].includes(k.probe.index));
}
function isForm(f){
 if(!record(f)||!has(styles,f.style)||!integer(f.g,...rangeOf(f.style))||!integer(f.grip,0,100))return false;
 const result=mold(f.style,f.g,f.grip);
 return f.mm===result.mm&&f.penalty===result.penalty;
}
function workbench(w){
 if(w==null)return true;
 if(w.plan!=null&&!has(styles,w.plan))return false;
 if(!has(trims,w.trim)||!nums(w.take,6)||!w.take.every(x=>integer(x,0,8400))||!integer(w.scrap,0,8400)||
   !validLots([w.lot])||w.lot.form||!integer(w.lot.grams,90,8400)||w.lot.grams+w.scrap>w.take.reduce((a,b)=>a+b,0))return false;
 if(!validHandwork(w))return false;
 if(['slicing','cut','milling'].includes(w.step)&&w.lot.grams+w.scrap!==w.take.reduce((a,b)=>a+b,0))return false;
 if(['slicing','cut','milling','ground'].includes(w.step))return !w.weight&&!w.form;
 const p=w.weight;
 return ['weighed','formed'].includes(w.step)&&has(styles,p?.style)&&integer(p.g,...rangeOf(p.style))&&integer(p.n,1,60)&&
  p.n*p.g<=w.lot.grams&&(w.step==='weighed'?!w.form:isForm(w.form)&&w.form.g===p.g&&w.form.style===p.style);
}
const validLots=lots=>list(lots,14)&&lots.every(b=>rated(b)&&integer(b.grams,0,600000)&&
 (!b.form||isForm(b.form)&&b.grams%b.form.g===0)&&has(breeds,b.breed)&&str(b.name,24)&&str(b.id,24)&&nums(b.mix,6)&&
 numbers(b,['fresh','grams','fat','quality','flavor','tender','juice','age'])&&num(b.grind,3,10));
const validStock=stock=>record(stock)&&Object.values(pantry).every(g=>Object.keys(g).every(key=>Number.isInteger(stock[key])&&num(stock[key],0,100)));
const validTicket=q=>order(q)&&has(people,q.person)&&has(breeds,q.breed)&&str(q.lot,24)&&str(q.lotName,24)&&numbers(q,['id','price','time','patience']);
const rated=b=>b.rate===undefined||num(b.rate,0,1e5);
const origin=b=>has(breeds,b.breed)&&str(b.id,24)&&str(b.source)&&numbers(b,['quality','flavor','tender','juice','marble'])&&rated(b);
function validHistory(r){
 if(!record(r)||!has(breeds,r.breed)||!str(r.id,24)||!str(r.source)||!numbers(r,['day','tag','kg','grams','quality','arrival']))return false;
 if(!['months','basis','income','trust'].every(k=>r[k]==null||num(r[k]))||r.feed!=null&&!has(rations,r.feed))return false;
 return r.sales==null||numbers(r.sales,['patties','grams','pay','visits','ratings'])&&integer(r.sales.visits,1,1e9);
}
function business(s){
 const g=s.today?.group,a=s.today?.letter,line=s.today?.line;
 if(line!==undefined){
  const i=s.today.scores.length-Number(!!s.review);
  if(s.state!=='open'||line[i]!== (s.review||s.ticket)?.person||s.ticket&&s.ticket.id!==i)return false;
 }
 if(a!=null&&(!validCombo(a)||!str(a.lot,24)||g))return false;
 if(s.ticket?.letter!=null&&(!a||s.ticket.letter!==a.title||s.ticket.lot!==a.lot||s.ticket.person!==a.id||
    !integer(s.ticket.bonus,0,18+mealExtra(s,s.ticket.person))))return false;
 if(s.postcards!=null&&(!record(s.postcards)||Object.entries(s.postcards).some(([key,c])=>
  !validCombo(c)||c.id!==key||!str(c.lot,24)||!integer(c.day,1,s.day)||!integer(c.best,0,100)||
  !integer(c.visits,1,1e9)||!has(breeds,c.breed)||!integer(c.grind,3,10)||typeof c.own!=='boolean')))return false;
 if(s.totals?.letters!=null&&!integer(s.totals.letters,0,1e9))return false;
 if(g!=null&&(!record(g)||![8,16,32,48].includes(g.n)||!str(g.lot,24)||!str(g.name,32)||!integer(g.g,81,220)||!num(g.fee,0)||!num(g.price,0)))return false;
 if(s.ticket?.group!=null&&(!g||s.ticket.group!==g.n||s.ticket.lot!==g.lot))return false;
 return workbench(s.prep)&&list(s.freezer,24)&&s.freezer.every(b=>origin(b)&&b.own&&integer(b.grams,1,350000)&&integer(b.frozen,1,coldDays))&&
  integer(s.arrears,0,2)&&typeof s.failed==='boolean'&&s.failed===(s.arrears===2)&&(!s.failed||s.state==='report')&&
  (s.run==null||integer(s.run,0,1e9))&&num(s.debt,0)&&s.cuts.every(rated)&&s.lots.every(rated)&&s.shipments.every(rated)&&
  (s.totals?.traced==null||integer(s.totals.traced,0,1e9))&&s.herd.every(c=>(c.keep===undefined||typeof c.keep==='boolean')&&(c.basis===undefined||num(c.basis,0,1e7)));
}
export function validSave(s){
 try{
  const r=s?.today?.route;
  if(r&&(!validRoute(r)||s.state!=='ranch'||s.today.job&&!custom(r))||!validDispatchBook(s))return false;
  const fare=s?.today?.freight;
  if(fare&&(!record(fare)||typeof fare.east!=='boolean'||!numbers(fare,['pay','prompt','base','smooth','metres','seconds','litres'])))return false;
  return isSave(s)&&validRadio(s)&&validStaff(s)&&validMeals(s,validTicket,validDish)&&validOrigins(s)&&validRange(s)&&validCommunity(s)&&(s.today.porch===undefined||!!tableGuest(s))&&validLease(s)&&validClothes(s)&&business(s)&&validOuting(s)&&validPicnic(s)&&farmValid(s)&&validBedding(s)&&validUtility(s)&&validYard(s)&&validDisc({stats:s.today?.dogPlay},0)&&scalarTree(s)&&num(s.seed)&&has(weatherTable,s.weather)&&num(s.rep,0,100)&&
   ['fuel','condition','hygiene','dishes','hunger','fatigue','debt','price','barn','waterTank','feedStock','serial','nextTag'].every(k=>num(s[k]))&&
   nums(s.grass,2)&&list(s.log,32)&&s.log.every(logEntry)&&list(s.reviews,24)&&s.reviews.every(review)&&
   list(s.records,35)&&s.records.every(r=>numbers(r,['day','good','balance','rep','cash']))&&
   validBook(s.meatBook)&&list(s.record,25)&&s.record.every(validHistory)&&strings(s.badges,32)&&strings(s.menu,15)&&
   record(s.regulars)&&Object.entries(s.regulars).every(([person,r])=>has(people,person)&&record(r)&&validPromise(r.promise,s.day)&&(!r.house||r.last&&str(r.blend,24)&&has(breeds,r.breed)&&r.recipe)&&(!r.recipe||!validateRecipe(r.recipe))&&(!r.last||order(r.last)))&&
   record(s.owns)&&(s.siloOn===undefined||typeof s.siloOn==='boolean')&&numericDay(s.today)&&(s.totals?.outings==null||num(s.totals.outings,0))&&(s.totals?.herded===undefined||integer(s.totals.herded,0,1e9))&&numbers(s.totals,['guests','stars','own','earned'])&&validStock(s.stock)&&
   [s.totals,s.today].every(a=>['bales','picked','handFed','hayUsed','pictures','bonds','barns','catches','ridden'].every(k=>a[k]===undefined||integer(a[k],0,1e9)))&&
   new Set(s.herd.map(c=>c.id)).size===s.herd.length&&s.herd.length+s.herd.filter(c=>c.pregnant).length<=16&&
   s.herd.every(c=>has(breeds,c.breed)&&str(c.name,16)&&num(c.kg,25,850)&&num(c.age,0)&&Number.isSafeInteger(c.id)&&num(c.id,1)&&list(c.history,14)&&c.history.every(h=>nums(h,3))&&
     numbers(c,['genes','grass'])&&(c.rangeDays==null||integer(c.rangeDays,0,1e9))&&integer(c.pregnant,0,84)&&(!c.pregnant||c.sex==='F')&&
     (c.term==null||integer(c.term,Math.max(1,c.pregnant),84))&&(c.dam==null||integer(c.dam,1,s.nextTag-1))&&
     (c.born==null||integer(c.born,1,s.day))&&(!c.sire||has(breeds,c.sire))&&['F','M'].includes(c.sex)&&
     (c.manger===undefined||c.fed===true&&record(c.manger)&&integer(c.manger.bites,1,2)&&typeof c.manger.home==='boolean')&&
     [0,1].includes(c.field)&&has(rations,c.feed)&&['food','water','clean','fat','calm','health','trust'].every(k=>num(c[k],0,100)))&&
   list(s.recipes,16)&&s.recipes.length>=4&&s.recipes.every(r=>str(r?.name,24)&&!validateRecipe(r))&&
   list(s.shipments,64)&&s.shipments.every(b=>has(breeds,b.breed)&&num(b.grams)&&num(b.arrival))&&
   s.cuts.every(b=>numbers(b,['quality','flavor','tender','juice','marble'])&&has(breeds,b.breed)&&nums(b.parts,6)&&str(b.id,24)&&num(b.age)&&num(b.fresh))&&
   validLots(s.lots)&&
   (!s.k||validKitchen(s.k))&&(!s.served||(s.state==='open'&&s.review&&validDish(s.served)))&&
   (s.state!=='open'||(s.review?review(s.review):validTicket(s.ticket)))&&
   (s.state!=='report'||numericDay(s.summary)&&strings(s.summary.logs)&&numbers(s.summary,['day','cash','fees','balance']));
 }catch{return false}
}
// These are the only additions to the v1 pantry. Do not refill existing bins.
export function resumeSave(s){
 if(s?.v===1&&record(s.stock)){
  // v0.2: keep every old lot, loan, and open ticket. No starter items added.
  if(s.staff===undefined)s.staff=[];
  if(s.range===undefined)s.range=initialRange();
  if(s.prep===undefined)s.prep=null;
  if(s.farm===undefined)s.farm=farmStart();
  if(s.freezer===undefined)s.freezer=[];
  if(s.arrears===undefined)s.arrears=0;
  if(s.failed===undefined)s.failed=false;
  for(const id of ['orange','tea'])if(!Object.hasOwn(s.stock,id))s.stock[id]=6;
  // A personal save can resume only one leader. Return any companions'
  // animals to the player without discarding their progress on the trail.
  if(s.meatBook===undefined&&validSave(s))restoreBook(s);
  if(s.outing&&validSave(s)){
   migrateOuting(s);
   for(let i=1;i<s.outing.riders.length;i++)if(s.outing.riders[i])releaseHerd(s,i,0);
  }
  if(record(s.k)){
   if(s.k.fryer==null||record(s.k.fryer))upgradeKitchen(s.k);
   if(record(s.k.cup))s.k.cup.running=false;
  }
 }
 return s;
}
export function readSave(raw){
 if(typeof raw!=='string'||raw.length>MAX_BYTES||new TextEncoder().encode(raw).length>MAX_BYTES)throw Error('存档太大');
 const parsed=resumeSave(JSON.parse(raw));
 if(!validSave(parsed))throw Error('存档损坏，或版本与当前游戏不兼容');
 return parsed;
}
export function read(key,fallback=null){
 try{return JSON.parse(localStorage.getItem('sunset.v1.'+key))??fallback}catch{return fallback}
}
export function write(key,value){
 try{localStorage.setItem('sunset.v1.'+key,JSON.stringify(value));return true}catch{return false}
}
