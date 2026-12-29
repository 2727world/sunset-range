import {styles,labels,people,has,clamp,sum,one} from './catalog.js';
import {flow,cents} from './accounts.js';
import {unit,fitsStyle,usable} from './prep.js';
import {quoteLetter} from './letters.js';
import {menuPrice,judge,clearServed,operate} from './kitchen.js';
import {slip} from './slip.js';
import {makeKitchen} from './fire.js';
import {sideRequests} from './sides.js';
import {depot,plan,custom,atEnd} from './freight.js';
import {launch,mealGrade} from './dispatch.js';
import {courteous} from './crossing.js';
import {recordDish} from './trace.js';
import {communityWork} from './community.js';

// Regulars call from the places where they actually work. Four different
// calls in each distance band, staggered so no one can be in two places.
export const callers={
 cream:['给刚出生的犊牛做检查，午休走不开。来份简单的，芝士铺在肉上。','house','sesame','american','pickle','mustard'],
 stone:['挖机的传动带断了。修完就吃，来个一咬有肉汁的。','house','brioche','gouda','mushroom','garlic'],
 apple:['今天帮果园拉头一批果子。薄脆的，配一杯冰茶解渴。','smash','potato','cheddar','lettuce','bbq','tea'],
 clay:['在拍陶工拉坯的手。酸黄瓜和黄芥末就好，手上全是泥。','house','potato','swiss','pickle','mustard'],
 pine:['今天在林子里巡了一上午，想闻一闻炭火味。','fire','whole','jack','pepper','bbq','salad'],
 wind:['趁风小补风车叶片。我想吃厚一点的，来杯橙汽水。','thick','brioche','gouda','bacon','ranch','orange'],
 chapel:['婚礼专访还没结束。我在礼堂背面等，带一份洋葱圈吧。','melt','rye','swiss','grilled','honey','rings'],
 scope:['镜头一架就走不开。等天黑前，想先来份双层的。','smash','sesame','cheddar','tomato','mayo','salad',2],
 lodge:['这班跑到旅舍才休息，想吃一份热薯条和焦边的牛肉。','smash','potato','cheddar','onion','bbq','fries',2],
 horse:['刚给打了石膏的小马复查。来个夹心的，配杯柠檬汽水。','stuff','brioche','jack','lettuce','ranch','lemon'],
 rodeo:['我把马鞍和号码牌运到了。洋葱跟牛肉一起压，薯条撒点盐。','okla','potato','american','pickle','ketchup','fries'],
 rock:['今天守着远栏。来一块烤网上的牛肉，蘑菇、蒜酱、玉米脆棒。','fire','whole','gouda','mushroom','garlic','corn']
};
const bands=[['cream','stone','apple','clay'],['pine','chapel','wind','scope'],['rodeo','rock','horse','lodge']];
export function phoneCalls(s){
 const i=(s.day-1)%4,j=Math.floor((s.day-1)/4);
 const list=bands.map((v,n)=>v[(i+(n?j*n:0))%4]);
 for(let n=1;n<3;n++){
  const used=list.slice(0,n).map(id=>depot(id).who);
  if(used.includes(depot(list[n]).who)){
   const v=bands[n];list[n]=v.find(id=>!used.includes(depot(id).who));
  }
 }
 return list;
}
export const completedMeals=s=>Object.keys(s.deliveries||{}).length;
export function mealOffer(id){
 const p=plan([id]);
 return {metres:p.metres,need:Math.ceil(p.metres*.0175),fee:Math.round(8+p.metres*.042)};
}
function menu(s,id){
 const [,style,bun,cheese,veg,sauce,side,patties=1]=callers[id];
 const sides=side?[side]:[];
 return {style,bun,cheese,veg:[veg],sauces:[sauce],patties,sides,toast:'any',amount:'normal',
  extras:sideRequests(sides,s.day*73+s.seed,s.day===1)};
}
function ticket(s,id,l){
 const q=menu(s,id);
 return {...q,id:0,person:depot(id).who,lot:l.id,lotName:l.name,breed:l.breed,own:l.own,price:menuPrice(s,l,q),
  time:0,patience:360,repeat:false,matchingHouse:false,surprise:false};
}
function ingredients(q){
 const food=[q.bun,...q.veg,...q.sauces,...q.sides,...Array(q.patties).fill(q.cheese)];
 if(q.style==='okla'||q.style==='stuff')food.push(...Array(q.patties).fill(q.style==='stuff'?'cheddar':'onion'));
 return food;
}
function held(s){
 const p=s.today.group;
 if(p)return {id:p.lot,grams:p.g*p.n,food:['sesame','american','pickle','mustard']};
 if(s.today.letter){
  const a=quoteLetter(s,s.today.letter);
  if(a.error)return {error:'先处理晚餐预约 · '+a.error};
  return {id:a.lot.id,grams:a.grams,food:ingredients(a.q)};
 }
 return {food:[]};
}
function stockError(s,reserve,foods=[]){
 const stock={...s.stock};
 for(const id of reserve.food)if(--stock[id]<0)return labels[id]+'已为晚餐预留';
 for(const id of foods)if(--stock[id]<0)return '还缺'+labels[id]+(reserve.food.includes(id)?'，晚餐已预留':'，集市可补货');
 if(reserve.id&&!s.lots.some(l=>l.id===reserve.id&&l.grams>=reserve.grams))return '这批牛肉已为晚餐预留';
 return '';
}
export function quoteMeal(s,id,batch){
 if(!has(callers,id)||!phoneCalls(s).includes(id))return {error:'这通电话已经过期'};
 const q=menu(s,id),reserve=held(s),offer=mealOffer(id);
 const options=s.lots.filter(l=>usable(l)&&(!s.menu.length||s.menu.includes(l.id))&&
  fitsStyle({...l,grams:l.grams-(reserve.id===l.id?reserve.grams:0)},q.style,q.patties));
 const lot=batch?options.find(l=>l.id===batch):options.find(l=>l.id===s.feature)||options[0];
 const error=s.today.outside?'今天已经送过餐了':s.minute>=930?'15:30 后不再接单':
  s.today.load?'先完成车库装车':s.condition<10?'先保养烤台':s.hygiene<20||s.dishes>11?'先清洗台面和餐具':
  s.fuel<offer.need?'先加油，至少 '+offer.need+' L':reserve.error||
  (!lot?'请上架足量散绞肉或'+styles[q.style].name:stockError(s,reserve,ingredients(q)));
 return {offer,q,options,lot,t:lot?ticket(s,id,lot):null,grams:lot?unit(lot,q.style)*q.patties:0,error};
}
export function takeCall(s,a){
 if(s.state!=='ranch'||s.today.route||s.outing||s.takeaway)return '先做完手上的活';
 const {error,t}=quoteMeal(s,a.id,a.lot);
 if(error)return error;
 s.state='takeaway';s.takeaway={site:a.id,lot:t.lot};
 s.k=makeKitchen(s.owns.stove&&s.condition>=45);s.ticket=t;
 if(s.condition<45)s.k.plates=s.k.plates.map(v=>v-45);
 return '';
}
// Check each withdrawal, including a second attempt after discarding a
// patty. The evening booking never silently loses its last ingredients.
export function cookMeal(s,a){
 if(a.op==='drop'&&(a.lot!==s.ticket.lot||a.style!==s.ticket.style))return '请点小票选回这份外送要的肉饼';
 if(!(s.today.letter||s.today.group)||!['drop','season','add','side','toast'].includes(a.op))return operate(s,a);
 const reserve=held(s);
 if(reserve.error)return reserve.error;
 const food=a.op==='drop'?(a.style==='stuff'?['cheddar']:[]):has(s.stock,a.id)?[a.id]:[];
 if(a.op==='drop'&&reserve.id===a.lot){
  const l=s.lots.find(l=>l.id===a.lot);
  if(l.grams-unit(l,a.style)<reserve.grams)return '剩下的肉饼已为晚餐预留';
 }
 return stockError(s,reserve,food)||operate(s,a);
}
function checkBox(s,t,k){
 const v=slip(k,t);
 if(!v.top)return '请盖好面包再装盒';
 if(!v.ready)return v.missing.length?'还缺'+v.missing.join('、'):v.extra.join('、');
 const review=judge({...s,k,ticket:t});
 if(review.error)return review.error;
 if(review.unsafe)return '中心还没熟透，请从装配盘撤回肉饼再煎';
 if(!review.accepted)return '请检查火候和配餐，或重新制作后装盒';
 return '';
}
export function boxMeal(s){
 const k=s.k,t=s.ticket;
 const error=checkBox(s,t,k);if(error)return error;
 if(k.pans.some(Boolean)||k.toast||k.cup||k.fryer)return '请先处理灶台、烘架和配餐台上剩下的食材';
 const a=s.takeaway;
 // Freeze the cooking clock, not a client-supplied price or evaluation.
 a.box={stack:k.stack,sides:k.sides,time:k.time,cost:k.spent,hygiene:s.hygiene,fatigue:s.fatigue};
 clearServed(k);
 launch(s,[a.site],true);
 return '';
}
export function cancelMeal(s){
 const a=s.takeaway;
 if(a?.box){
  s.today.waste+=sum(a.box.stack.map(v=>v.g||0));s.today.route=null;
 }
 delete s.takeaway;
}
function forJudge(box){
 return {...box,pans:[null,null,null]};
}
export const doorstep=s=>!!(s.today.route?.hot&&atEnd(s.today.route));
export function openBox(s){
 if(!doorstep(s)||s.takeaway.opened)return '餐盒没有到站或已经打开';
 s.takeaway.opened=true;return '';
}
export function handMeal(s){
 const a=s.takeaway,r=s.today.route;
 if(!doorstep(s)||!r.parked||r.busy||r.cargo||!a?.opened||s.today.outside)return '请先停稳，在客人面前打开餐盒';
 const site=depot(a.site),l=s.lots.find(v=>v.id===a.lot),box=a.box;
 const t=ticket(s,a.site,l),k=forJudge(box),review=judge({...s,k,ticket:t,hygiene:box.hygiene,fatigue:box.fatigue});
 const care=mealGrade(r),{fee}=mealOffer(a.site);
 if(!review.accepted)return '餐盒内容有误';
 const warm=r.temperature>=60,crisp=r.condition>=85;
 review.notes.unshift(!warm?'有点凉了，下次记得及时关上透气口。':!crisp?'热气把面包闷软了，长途记得开一下透气口。':'打开盒子还冒着热气，边缘也没软！');
 review.score=Math.round((review.score*3+care)/4);
 review.stars=clamp(Math.floor((review.score+8)/20)+1,1,5);
 review.tip=review.score>=76?Math.round((review.score-70)*.23):0;
 review.earned=review.base+review.tip;review.cost=box.cost;review.takeaway=site.name;
 recordDish(s,t,review,box.stack.filter(p=>p.type==='meat'));
 review.margin=cents(review.earned-review.cost);
 s.reviews.unshift(review);s.reviews.length=Math.min(24,s.reviews.length);
 s.money=cents(s.money+review.earned);s.today.income+=review.earned;s.today.tips+=review.tip;
 s.totals.guests++;s.totals.earned+=review.earned;
 if(review.stars===5)s.totals.stars++;
 if(review.own){s.totals.own++;s.today.house++}
 const record=(s.deliveries??={})[a.site]??={count:0,best:0};
 record.best=Math.max(record.best,review.score);record.count++;record.day=s.day;
 communityWork(s,site.who,'takeaway');
 if(courteous(r))communityWork(s,'tom','crossing');
 s.rep=clamp(s.rep+(review.score>=80?1:review.score<60?-1:0)+Number(courteous(r)));
 flow(s,'freight',fee);
 s.today.outside={site:a.site,score:review.score,fee,earned:review.earned,tip:review.tip,cost:box.cost,grade:care,
  heat:one(r.temperature),crisp:Math.round(r.condition),metres:Math.round(r.metres),litres:one(r.litres),yielded:courteous(r)};
 s.today.route=null;delete s.takeaway;
 return '';
}
export function outsideLine(o){
 const v=depot(o.site);
 return v.name+' · '+people[v.who].name+'已签收，餐费含小费 $'+o.earned+'，配送费 $'+o.fee+'，'+o.score+' 分。';
}

function sameOrder(a,b){
 if(a===b)return true;
 if(!a||!b||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;
 return Object.keys(a).length===Object.keys(b).length&&Object.entries(a).every(([k,x])=>Object.hasOwn(b,k)&&sameOrder(x,b[k]));
}
const nat=(n,min=0,max=1e9)=>Number.isInteger(n)&&n>=min&&n<=max;
const scalar=(n,min=0,max=1e9)=>Number.isFinite(n)&&n>=min&&n<=max;
function receipt(o){
 return has(callers,o?.site)&&nat(o.score,0,100)&&o.fee===mealOffer(o.site).fee&&nat(o.earned,1)&&nat(o.tip,0,o.earned)&&
  scalar(o.cost)&&nat(o.grade,0,100)&&scalar(o.heat,20,76)&&nat(o.crisp,0,100)&&nat(o.metres)&&scalar(o.litres)&&typeof o.yielded==='boolean';
}
export function validMeals(s,validTicket,validDish){
 const a=s.takeaway,r=s.today.route,o=s.today.outside;
 if(s.deliveries!==undefined){
  if(!s.deliveries||typeof s.deliveries!=='object'||Array.isArray(s.deliveries))return false;
  for(const [id,d] of Object.entries(s.deliveries)){
   if(!has(callers,id)||!nat(d?.day,1,s.day)||!nat(d.count,1,d.day)||!nat(d.best,0,100)||d.day===s.day&&o?.site!==id)return false;
  }
 }
 if(o!==undefined&&(!receipt(o)||s.deliveries?.[o.site]?.day!==s.day||!phoneCalls(s).includes(o.site)))return false;
 if(s.summary?.outside!==undefined&&!receipt(s.summary.outside))return false;
 if(a===undefined)return s.state!=='takeaway'&&r?.hot===undefined;
 if(!a||o||s.outing||s.today.load||s.review||s.awaitGuest||!phoneCalls(s).includes(a.site))return false;
 const l=s.lots.find(v=>v.id===a.lot);
 if(!l||l.fresh<=0)return false;
 const t=ticket(s,a.site,l),box=a.box;
 if(s.state==='takeaway'){
  return !r&&box===undefined&&a.opened===undefined&&s.k.time<=t.patience&&validTicket(s.ticket)&&sameOrder(t,s.ticket);
 }
 if(s.state!=='ranch'||!custom(r)||!r.hot||r.stops[0]!==a.site||s.ticket||!box||!validDish(box)||
    !scalar(box.time,0,t.patience)||!scalar(box.cost)||!scalar(box.hygiene,0,100)||!scalar(box.fatigue,0,100)||
    a.opened!==undefined&&(!atEnd(r)||a.opened!==true))return false;
 const meat=box.stack.filter(p=>p.type==='meat');
 return meat.length===t.patties&&meat.every(p=>p.lot===t.lot&&p.g===unit(l,t.style)&&p.style===t.style&&p.own===l.own&&p.breed===l.breed)&&
  !checkBox({...s,hygiene:box.hygiene,fatigue:box.fatigue},t,forJudge(box));
}
