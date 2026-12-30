import {moveMeat} from './stock.js';
import {usable,unit,fitsStyle} from './prep.js';
import {cents,valueOf} from './accounts.js';
import {has,names,people,styles,pantry,labels,section,costOf,clamp,pick,roll,sum,one} from './catalog.js';
import {takeIngredient} from './farm.js';
import {meat,addPatty,press,turn,meatFlaws,taste,slide,charFlavor} from './fire.js';

import {isDrink,sideRequests,sideOps,doSide,sideText,sideTaste} from './sides.js';
const keys=Object.keys;
export function stockRoom(n=12) {
 return Object.fromEntries(Object.values(pantry).flatMap(g=>keys(g).map(id=>[id,n])));
}
// The same pantry bin supplies the inside of a patty and toppings.
// Reserve those portions while deciding what a customer can actually order.
function filling(style){
 return style==='stuff'?'cheddar':style==='okla'?'onion':null;
}
function canRepeat(q,stock){
 const needed={};
 const use=(id,count=1)=>{if(id)needed[id]=(needed[id]||0)+count};
 for(const id of [q.bun,...q.veg,...q.sauces,...q.sides])use(id);
 use(q.cheese,q.patties);use(filling(q.style),q.patties);
 return Object.entries(needed).every(([id,n])=>stock[id]>=n);
}
// The planning board and the actual ticket must quote the same menu price.
export function menuPrice(s,lot,q,surprise=false,matchingHouse=false){
 const sandwich=surprise?17:10+q.patties*styles[q.style].g*.042+q.veg.length*.5+Math.max(lot.quality-70,0)*.18;
 return Math.round((sandwich+q.sides.length*3.5)*(s.price??1))+(matchingHouse?4:0)+(s.rep>80?2:0);
}
export function newTicket(s,number,batch=false) {
 const n=s.seed+s.day*251+number*1877;
 const first=s.day===1;
 const stock={...s.stock};
 const options=group=>keys(pantry[group]).filter(k=>stock[k]>0);
 const choose=(group,k,alt)=>options(group).includes(alt)?alt:pick(options(group),n+k);
 const available=s.lots.filter(l=>usable(l)&&(!l.form||!filling(l.form.style)||stock[filling(l.form.style)]>0));
 const featured=available.find(l=>l.id===s.feature);
 let lot=(number===0||number%3===2?featured:null)||pick(available,n+1);
 if(!lot||!options('bun').length)return null;
 const houseSlot=!batch&&number===0&&(s.day===2||s.day%4===0&&s.regulars?.ben?.house);
 const booked=!batch&&s.today?.line?.[number+Number(!!s.today?.group||!!s.today?.letter)];
 const person=booked||(!batch&&s.day%5===0&&number===0?'lyn':houseSlot?'ben':first?['sam','jo','tom','mae','ray','lyn'][number]||'ida':pick(keys(people),n+5));
 const houseVisit=houseSlot&&person==='ben';
 const choice=first?[['house','sesame','american',['pickle'],['mustard'],[],1],
    ['smash','potato','cheddar',['lettuce','tomato'],['ketchup'],['fries'],1],
    ['house','brioche','american',['bacon','grilled'],['bbq'],['cola'],2],
    ['fire','sesame','jack',['onion','pepper'],['ranch'],['rings'],1]][number]:null;
 const usual=s.regulars?.[person];
 // A favourite survives a change in batch number. Prefer the same breed
 // and grind when offered. Never order food that isn't on tonight's menu.
 const memory=!batch&&!first&&usual?.last&&usual.day!==s.day&&(houseVisit||roll(n+54)<.32)&&canRepeat(usual.last,stock);
 const fits=l=>fitsStyle(l,usual.last.style,usual.last.patties);
 const sameBlend=l=>l.breed===usual.breed&&l.grind===usual.recipe?.grind&&l.mix.every((g,i)=>g===usual.recipe.mix[i]);
 const matching=memory&&available.filter(fits);
 const repeat=!!matching?.length;
 if(repeat)lot=matching.find(sameBlend)||
  matching.find(l=>l.breed===usual.breed)||(fits(lot)?lot:matching[0]);
 const list=keys(styles).filter(id=>fitsStyle(lot,id)&&(!filling(id)||stock[filling(id)]>0));
 const preferred=choice?.[0]??(person==='mae'?'fire':null);
 const style=list.includes(preferred)?preferred:pick(list,n+2);
 const inside=filling(style);
 const patties=fitsStyle(lot,style,2)&&(!inside||stock[inside]>=2)?(choice?.[6]??(roll(n+3)<.3?2:1)):1;
 if(inside)stock[inside]-=patties;
 const distinct=(group,count,k)=>{
  const xs=options(group);
  return Array.from({length:Math.min(xs.length,count)},(_,i)=>xs.splice(Math.floor(roll(n+k+i)*xs.length),1)[0]);
 };
 const veg=(choice?.[3]??distinct('veg',1+Math.floor(roll(n+12)*3),14)).filter(x=>stock[x]);
 const sauces=(choice?.[4]??distinct('sauce',1+Number(roll(n+25)>.83),20)).filter(x=>stock[x]);
 const sides=(choice?.[5]??distinct('side',Number(roll(n+77)>.22)+Number(roll(n+93)>.8),23)).filter(x=>stock[x]);
 const cheeses=options('cheese').filter(x=>stock[x]>=patties);
 const cheese=choice&&cheeses.includes(choice[2])?choice[2]:roll(n+8)<.13?null:pick(cheeses,n+8)||null;
 const bun=choose('bun',6,style==='melt'?'rye':choice?.[1]);
 const custom={style,patties,bun,cheese,veg,sauces,sides,toast:bun==='wrap'?'none':first?'any':pick(['any','light','dark','any'],n+47),amount:!first&&roll(n+89)<.27?'light':'normal'};
 const q=repeat?structuredClone(usual.last):custom;
 // Opening the staffed soda counter brings one paid drink sale, without
 // changing a regular's remembered order, a reservation or a chef's choice.
 const server=s.today?.hands?.pip;
 if(!batch&&!number&&server&&!server.paused&&server.mode!=='wash'&&!repeat&&person!=='ben'&&!sides.some(isDrink)){
  const beverage=['cola','lemon','orange','tea'].find(id=>stock[id]>0);
  if(beverage)sides.push(beverage);
 }
 q.extras??=sideRequests(q.sides,n+240,first);
 const surprise=!first&&person==='ben'&&!repeat;
 const matchingHouse=repeat&&usual.house&&sameBlend(lot);
 return {...q,id:number,person,lot:lot.id,lotName:lot.name,breed:lot.breed,own:lot.own,price:menuPrice(s,lot,q,surprise,matchingHouse),
  time:s.k.time,repeat,matchingHouse:!!matchingHouse,surprise,patience:Math.round((first&&number===0?420:175+q.sides.length*32+q.patties*24)*(person==='ray'?.79:1)/(s.price??1))};
}
export function remember(t){
 const {style,patties,bun,cheese,veg,sauces,sides,toast,amount,extras}=t;
 return {style,patties,bun,cheese,veg,sauces,sides,toast,amount,extras:extras??{}};
}
// Translate a chef's-choice dish back into a reproducible ticket. Only
// promise a return visit for combinations the normal order slip can express.
export function houseOrder(k){
 const stack=k.stack,base=stack[0],meat=stack.filter(x=>x.type==='meat');
 const ids=g=>stack.filter(x=>section(x.type)===g).map(x=>x.type);
 const veg=ids('veg'),sauces=ids('sauce'),sides=k.sides.map(s=>s.type);
 const cheese=plateCheeses(k).map(x=>x.cheese||x.type);
 const saucesOnBun=stack.filter(x=>section(x.type)==='sauce');
 const single=xs=>new Set(xs).size===xs.length;
 if(!base||!meat.length||meat.length>2||!meat.every(p=>p.style===meat[0].style&&p.lot===meat[0].lot)||
  !veg.length||veg.length>6||!single(veg)||!sauces.length||sauces.length>4||!single(sauces)||sides.length>3||!single(sides)||
  !saucesOnBun.every(x=>x.amount===saucesOnBun[0].amount)||
  (cheese.length&&(cheese.length!==meat.length||new Set(cheese).size!==1)))return null;
 return {style:meat[0].style,patties:meat.length,bun:base.type,cheese:cheese[0]||null,veg,sauces,sides,
  extras:Object.fromEntries(k.sides.flatMap(it=>it.size?[[it.type,{size:it.size,ice:it.ice}]]:it.cut?[[it.type,{cut:it.cut,salt:Math.min(2,it.salt),crisp:it.crust>=1}]]:[])),
  amount:saucesOnBun[0].amount,toast:base.type==='wrap'?'none':base.brown>=.66?'dark':base.brown>=.08?'light':'any'};
}
export const maxLayers=24;
export function plateCheeses(k){
 return k.stack.filter(v=>v.type==='meat'?!!v.cheese:section(v.type)==='cheese');
}
export function cheeseStatus(k,id){
 const plated=plateCheeses(k).filter(x=>(x.cheese||x.type)===id).length;
 const pans=k.pans.reduce((n,p)=>n+Number(p?.cheese===id),0);
 return {plated,pans};
}
// The guest check is also a set of shortcuts. Resolve counts again on the
// authority so two cooks tapping the same ticket cannot spend a second helping.
// The full pantry remains available for intentional extras.
export function itemCount(k,id){
 const kind=section(id);
 if(kind==='cheese'){
  const {plated,pans}=cheeseStatus(k,id);
  return {plated,working:pans};
 }
 const plated=(kind==='side'?k.sides:k.stack).filter(x=>x.type===id).length;
 const working=Number(k.toast?.type===id||k.fryer?.type===id||k.cup?.type===id);
 return {plated,working};
}
function used(s,id) {
 if(!has(s.stock,id)||s.stock[id]<1)return false;
 s.stock[id]--;s.k.spent=cents(s.k.spent+takeIngredient(s,id));return true;
}
function onStack(k,item){
 k.stack.push(item);k.history.push(item.serial);return '';
}
function lift(s,i) {
 const k=s.k,p=k.pans[i];
 if(!p)return '烤位空着';
 if(k.stack.length>=maxLayers-1)return '盘子已经满了';
 if(!k.stack.some(x=>section(x.type)==='bun'))return '先在盘中放一只面包';
 if(k.stack.some(x=>x.type==='top'))return '上盖已经放好';
 p.lid=false;p.removed=k.time;p.fromPan=i;k.pans[i]=null;
 if(k.probe?.serial===p.serial)k.probe.index=-1;
 return onStack(k,p);
}
function plate(k,id,data={}){
 if(k.stack.length>=maxLayers-1&&id!=='top')return '盘子已经满了';
 if(k.stack.some(x=>x.type==='top'))return '先揭开面包盖';
 return onStack(k,{type:id,serial:++k.sequence,...data});
}
export function operate(s,a) {
 const k=s.k;
 if(!k||!a||typeof a.op!=='string')return '工位尚未开放';
 if(a.quick&&s.ticket&&['add','season','side','toast'].includes(a.op)&&section(a.id)){
  const {plated,working}=itemCount(k,a.id);
  const need=s.ticket.cheese===a.id?s.ticket.patties:1;
  if(plated+working>=need)return '这份已准备，额外加量请用自选配料';
 }
 if(sideOps.has(a.op))return doSide(s,a,used);
 const i=Number.isInteger(a.i)&&a.i>=0&&a.i<3?a.i:-1;
 const p=k.pans[i],id=a.id;
 const group=section(id);
 const top=k.stack.at(-1)?.type==='top';
 const full=k.stack.length>=maxLayers-1;
 const bun=k.stack.some(v=>section(v.type)==='bun');
 switch(a.op){
  case 'heat':
    if(!Number.isInteger(a.value)||a.value<0||a.value>5)return '火力旋钮只设 0 至 5 挡';
    k[a.grill?'coal':'heat']=a.value;break;
  case 'drop': {
    if(i<0||p)return '烤位被占用';
    if(!has(styles,a.style))return '未选择做法';
    const l=s.lots.find(l=>l.id===a.lot);
    if(!l||l.fresh<=0)return '此批次不可用';
    if(l.form&&l.form.style!==a.style)return '已成型肉饼不能换做法，请选择对应托盘';
    const g=unit(l,a.style);
    if(l.grams<g)return '这一批绞肉不够一份';
    if(a.style==='stuff'&&!used(s,'cheddar'))return '夹心缺少切达';
    moveMeat(s,l,'draw',g);l.grams-=g;k.spent=cents(k.spent+valueOf(l,g));k.used=(k.used||0)+g;
    addPatty(k,i,meat(l,a.style,++k.sequence));break;
  }
  case 'transfer':return slide(k,i,a.to);
  case 'flip':
    if(!p)return '烤位空着';
    turn(p);break;
  case 'press':
    if(!p||!press(p))return '不能重复压肉，加盖时请先取盖';
    break;
  case 'lid':
    if(!p)return '烤位空着';
    p.lid=!p.lid;break;
  case 'probe': {
    const m=p||(a.i===-1?k.stack.findLast(x=>x.type==='meat'):null);
    if(!m)return '探针没有接触到肉饼';
    k.probe={serial:m.serial,index:i,start:k.time,until:k.time+5};break;
  }
  case 'lift':return lift(s,i);
  case 'season':
    if(!p||p.lid)return '请在未加盖的烤位操作';
    if(id==='salt'||id==='black'){
      const key=id==='salt'?'salt':'pepper';p[key]=Math.min(5,p[key]+1);
    }else if(id==='onion'){
      if(p.onions)return '洋葱已经加好';
      if(!used(s,id))return '洋葱售罄';p.onions=true;
    }else if(group==='cheese'){
      if(p.cheese)return '肉饼上已经铺了芝士';
      if(!used(s,id))return '这款芝士已用完';
      p.cheese=id;p.melt=0;
    }else return '调料不在料盒中';
    break;
  case 'discard':
    if(!p)return '烤位空着';
    k.waste+=p.g;k.pans[i]=null;break;
  case 'toast':
    if(group!=='bun'||id==='wrap')return '请选择可烤的面包';
    if(k.toast)return '烘面包架已占用';
    if(!used(s,id))return '没有这种面包了';
    k.toast={type:id,seconds:0,brown:0};break;
  case 'takeToast':
    if(!k.toast)return '烘面包架空着';
    if(bun||k.stack.length)return '盘子上已有面包';
    plate(k,k.toast.type,{brown:k.toast.brown,toasted:k.toast.seconds});k.toast=null;break;
  case 'binToast':
    if(!k.toast)return '架子上没有面包';
    k.toast=null;break;
  case 'add': {
    if(!group||group==='side')return '请选择夹层';
    if(top||full)return '先揭开面包盖或腾出空间';
    if(group==='bun'&&bun)return '盘中已有面包';
    if(group!=='bun'&&!bun)return '请先放上面包底';
    const farmCent=s.farm?.produce?.[id]?.[0];
    if(!used(s,id))return '这种食材售罄了';
    return plate(k,id,{brown:0,amount:group==='sauce'&&a.light?'light':'normal',...(farmCent==null?{}:{farmCent})});
  }
  case 'close':
    if(top||!bun)return '没有可盖的面包';
    if(!k.stack.some(x=>x.type==='meat'))return '还没有放肉饼';
    return plate(k,'top',{bun:k.stack[0].type});
  case 'undo': {
    if(!k.stack.length)return '装配盘是空的';
    const layer=k.stack.at(-1);
    if(layer.type==='meat'){
      const slot=Number.isInteger(layer.fromPan)&&layer.fromPan>=0&&layer.fromPan<3&&!k.pans[layer.fromPan]?layer.fromPan:k.pans.findIndex(p=>!p);
      if(slot<0)return '没有空位回锅';
      k.pans[slot]=layer;layer.removed=null;layer.grill=slot===2;
      if(k.probe?.serial===layer.serial)k.probe.index=slot;
    }else if(layer.type!=='top'){
      if(section(layer.type)==='bun'&&(layer.brown>0||layer.toasted!=null)){
        if(k.toast)return '烘架已占用';
        k.toast={type:layer.type,brown:layer.brown,seconds:layer.toasted??0};
      }else{
        s.stock[layer.type]++;
        if(layer.farmCent!=null)s.farm.produce[layer.type].unshift(layer.farmCent);
        k.spent=cents(k.spent-(layer.farmCent!=null?layer.farmCent/100:costOf(layer.type)));
      }
    }
    k.history.pop();k.stack.pop();break;
  }
  case 'clear':
    k.waste+=sum(k.stack.map(x=>x.g||0));k.stack=[];k.history=[];k.sides=[];break;
  default:return '无效的厨房操作';
 }
 return '';
}
export function ingredientList(t){
 if(t.surprise)return ['交给店主决定',...t.sides.map(i=>sideText(t,i))];
 return [labels[t.bun]+({light:' · 微烤',dark:' · 烤脆'}[t.toast]||''),
  t.cheese?labels[t.cheese]+(t.patties>1?' × '+t.patties:''):'不加芝士',
  ...t.veg,...t.sauces.map(id=>labels[id]+(t.amount==='light'?' · 少量':'')),...t.sides.map(i=>sideText(t,i))].map(i=>labels[i]||i);
}
function counted(ids){
 const counts=new Map();
 for(const id of ids)counts.set(id,(counts.get(id)||0)+1);
 return [...counts].map(([id,n])=>labels[id]+(n>1?' × '+n:'')).join('、');
}
function mismatches(need,got) {
 const extra=[...got],missing=[];
 for (const id of need){
  const j=extra.indexOf(id);
  if(j<0)missing.push(id);else extra.splice(j,1);
 }
 return {missing,extra};
}
export function judge(s) {
 const k=s.k,t=s.ticket;
 if(!t)return {error:'还没接到订单'};
 const items=k.stack;
 if(items.at(-1)?.type!=='top')return {error:'盖上面包后才能上餐'};
 const ps=items.filter(x=>x.type==='meat');
 if(!ps.length)return {error:'盘子里缺少肉饼'};
 const guest=people[t.person],notes=[],flags=ps.map(meatFlaws);
 const unsafe=flags.some(f=>f.unsafe),time=k.time-t.time;
 let deduction=0;
 const mark=(n,text)=>{deduction+=n;if(text&&!notes.includes(text))notes.push(text)};
 let cooked=sum(ps.map(x=>taste(x,guest.trait)))/ps.length;
 if(unsafe)mark(100,'中心加热不足，餐品退回');
 else {
   if(ps.some(x=>x.grip!=null&&x.grip>78))mark(2,'成型时压得太实了，肉有点紧');
   if(ps.some(x=>Math.abs(x.g-styles[x.style].g)>5))mark(3,'肉饼分量和菜单有出入');
   if(flags.some(f=>f.burnt))mark(4,'表面发苦了');
   if(flags.some(f=>f.dry))mark(1,'肉汁有些少');
   if(flags.some(f=>f.raw))mark(3,'有一面没有煎出香气');
   if(flags.some(f=>f.cold))mark(2,'送来时已经凉了');
   if(flags.some(f=>f.press))mark(2,'我想要压出薄边的肉饼');
   if(ps.some(p=>p.salt>1))mark(3,'盐放得多了');
   if(ps.some(p=>p.style==='okla'&&!p.onions))mark(1,'少了和肉一起压煎的洋葱');
   if(ps.some(p=>p.style==='fire'&&!charFlavor(p)))mark(1,'没吃到炭火的味道');
 }
 const bread=items[0];
 if(bread.brown>1.5)mark(12,'面包烤焦了');
 if(!t.surprise){
   if(ps.some(p=>p.lot!==t.lot))mark(16,'用的牛肉和点的不一样');
   if(ps.some(p=>p.style!==t.style))mark(11,'肉饼做法不对');
   if(ps.length!==t.patties)mark(16,'肉饼数量不对');
   if(bread.type!==t.bun)mark(8,'面包选错了');
   if((t.toast==='light'&&(bread.brown<.08||bread.brown>.82))||(t.toast==='dark'&&bread.brown<.66))mark(6,'面包烘烤程度不合口味');
   const got=items.filter(p=>['veg','sauce'].includes(section(p.type))).map(p=>p.type);
   const slices=plateCheeses(k);
   got.push(...slices.map(p=>p.cheese||p.type));
   const need=[...t.veg,...t.sauces,...(t.cheese?Array(t.patties).fill(t.cheese):[])];
   const diff=mismatches(need,got);
   if(diff.missing.length)mark(diff.missing.length*(guest.trait==='feel'?10:7),'少了'+counted(diff.missing));
   if(diff.extra.length)mark(diff.extra.length*5,'多放了'+counted(diff.extra));
   if(items.some(x=>section(x.type)==='sauce'&&x.amount!==t.amount))mark(5,'酱量不合口味');
   if(t.cheese&&ps.some(p=>p.cheese===t.cheese&&p.melt<.18))mark(2,'芝士还没化开');
 }
 const diff=mismatches(t.sides,k.sides.map(x=>x.type));
 if(diff.missing.length)mark(11*diff.missing.length,'缺少'+diff.missing.map(id=>labels[id]).join('、'));
 if(diff.extra.length)mark(3*diff.extra.length,'多了一份配餐');
 const sides=k.sides.map(it=>sideTaste(it,t.extras?.[it.type],k.time));
 for(const part of sides)mark(part.penalty);
 if(time>t.patience*.7)mark(Math.min(22,Math.ceil((time/t.patience-.7)*32)),'等得有点久');
 if((s.hygiene??100)<35)mark(9,'台面上全是油');
 if((s.fatigue??0)>88)mark(4,'摆盘太仓促了');
 if(guest.trait==='source'&&ps.every(p=>p.own))cooked+=2;
 const score=Math.round(clamp(cooked-deduction));
 const accepted=!unsafe&&score>=44,stars=unsafe?1:Math.max(1,Math.min(5,Math.floor((score+8)/20)+1));
 const base=accepted?t.price:0;
 const tip=accepted&&score>=76?Math.round((score-70)*.19*(time<t.patience*.45?1.35:1)):0;
 const positives=guest.trait==='bark'?'边缘脆得像薯片，下次还要这份。':guest.trait==='juice'?'轻轻一咬就能尝到肉汁。':guest.trait==='source'?'能尝出这批牛肉的香气，值得绕路来吃。':'肉香和配菜刚好，下回我还来。';
 return {person:t.person,score,stars,tip,base,earned:base+tip,accepted,unsafe,sideNotes:sides.map(x=>x.text),notes:notes.length?notes:[score>=80?positives:'有点普通，期待下次的新配方。'],
   seconds:one(time),lot:ps[0].lot,style:ps[0].style,own:ps.every(p=>p.own),day:s.day};
}
export function clearServed(k){
 k.stack=[];k.history=[];k.sides=[];k.probe=null;
 if(k.cup)k.cup.running=false;
}
