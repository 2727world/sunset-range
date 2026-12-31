import {atDesk,fieldTrack,finishSide,validRelay,validShowcase} from './relay.js';
import {stories} from './stories.js';
import {soundSites,validSamples,sampleBonus} from './soundwalk.js';
import {roll,pantry,styles,section,labels,has,idName} from './catalog.js';
import {charFlavor,meatFlaws} from './fire.js';
import {menuPrice} from './kitchen.js';
import {fitsStyle} from './prep.js';

// The pair changes each morning. Each block of four days includes every
// listener, without depending on frame rate, who's hosting or the save date.
export const stations=Object.keys(stories);
export function onAir(s){
 const n=s.day-1,week=Math.floor(n/4),i=(n%4)*2;
 const order=stations.slice();
 if(week)for(let j=7;j>0;j--){
  const k=Math.floor(roll(s.seed+week*93+j*517)*(j+1));
  [order[j],order[k]]=[order[k],order[j]];
 }
 return order.slice(i,i+2);
}
export const tapeKey=(id,cut)=>id+cut;
export const tapesOf=s=>Object.keys(s.tapes??{}).length;
export const heard=(s,id)=>[0,1].filter(i=>s.tapes?.[tapeKey(id,i)]).length;
export const listenerList=s=>[...new Set([...onAir(s),...stations.filter(id=>heard(s,id))])];
export const faceName=cut=>cut===0?'A':'B';
export const minBroadcast=65;
export function bookAir(s,a,seat){
 if(seat!==0)return '请房主安排首桌';
 if(a.id==='cancel'){
  if(!s.today.radio)return '这张桌子已经空出来了';
  delete s.today.radio;return '';
 }
 if(!listenerList(s).includes(a.id))return '这位听众今天没有连线';
 if(s.minute>=1380)return '今晚的节目已经结束';
 if(s.today.letter||s.today.group)return '首桌已有来信或团餐。请先到餐厅取消预约';
 if(a.i!==undefined&&(![0,1].includes(a.i)||!s.tapes?.[tapeKey(a.id,a.i)]))return '还没有这一面的录音';
 const old=s.today.radio;
 if(old?.id===a.id&&old.rerun===a.i)return '这位听众已在首桌';
 s.today.radio=a.i==null?{id:a.id}:{id:a.id,rerun:a.i};
 return '';
}
export function tapeTitle(value){
 const text=idName(value,48).replace(/[\uD800-\uDFFF\u202a-\u202e\u2066-\u2069]/gu,'').trim();
 return Array.from(text).slice(0,12).join('').trimEnd();
}
export function nameTape(s,a,seat){
 if(seat!==0)return '由房主写下招牌名';
 if(!has(s.tapes||{},a.id)||typeof a.value!=='string')return '先收录一面磁带';
 const title=tapeTitle(a.value);
 if(!title)return '给这道汉堡起个名字吧';
 s.tapes[a.id].title=title;
 return '';
}
// Replace only the first ordinary ticket. Keep its actual starter lot,
// time, customer, and (if the soda counter is staffed) the requested cup.
export function airTicket(s,t,lots){
 const b=atDesk(s.today,t.id);
 if(!b||t.person!==b.id)return t;
 const recipe=s.tapes?.[tapeKey(b.id,b.rerun)]?.recipe;
 const wish=recipe?.patties[0]||'house';
 const choices=lots.filter(q=>fitsStyle(q,wish)&&
  (wish!=='stuff'||s.stock.cheddar)&&(wish!=='okla'||s.stock.onion));
 const preferred=choices.find(q=>q.id===s.feature)||choices.find(q=>q.id===t.lot)||choices[0];
 const lot=preferred||lots.find(q=>q.id===t.lot);
 const style=preferred?wish:t.style;
 const bun=s.stock[recipe?.bun]?recipe.bun:s.stock.sesame?'sesame':t.bun;
 const sides=s.today.hands?.pip&&!s.today.hands.pip.paused&&s.today.hands.pip.mode!=='wash'?
   t.sides.filter(id=>['cola','lemon','tea','orange'].includes(id)).slice(0,1):[];
 const extras=Object.fromEntries(sides.filter(id=>t.extras[id]).map(id=>[id,t.extras[id]]));
 const q={...t,style,bun,lot:lot.id,lotName:lot.name,breed:lot.breed,own:lot.own,patties:1,veg:[],sauces:[],cheese:null,sides,extras,toast:'any',amount:'normal',
  patience:Math.max(325,t.patience),repeat:false,matchingHouse:false,surprise:true,air:true,rerun:b.rerun!=null};
 q.price=menuPrice(s,lot,q,true)+4;
 return q;
}

// Taste is computed from the layers that actually reached the plate.
// One ingredient can play different roles for different people, but the
// same ingredient can never fill both notes in one listener's memory.
export const flavors={
 tang:['酸香','酸黄瓜、黄芥末或番茄',['pickle','mustard','tomato']],
 crisp:['爽脆','卷心菜丝、生菜或生洋葱',['slaw','lettuce','onion']],
 sweet:['焦甜','焦糖洋葱、蜂蜜芥末或铁板洋葱',['grilled','honey']],
 cream:['奶香','任意芝士、牧场酱或蛋黄酱',['ranch','mayo',...Object.keys(pantry.cheese)]],
 hot:['辣味','墨西哥椒、烟熏辣酱或胡椒杰克',['pepper','chili','jack']],
 smoke:['烟香','培根、烧烤酱或炭烤焦纹',['bacon','bbq']],
 green:['青鲜','牛油果、生菜、生菜包或菜丝',['avocado','lettuce','wrap','slaw']],
 pepper:['椒香','在铁板上现磨黑胡椒',[]],
 earth:['山野','蘑菇或黑麦吐司',['mushroom','rye']],
 toast:['烤香','面包上架烘烤至金黄，别烤焦',[]],
 hearty:['厚实','牛肉至少 160 克，或加一颗煎蛋',['egg']],
 stretch:['拉丝','把芝士放在热肉上，等它融开',[]]
};
export const toneName=id=>flavors[id][0];
export const toneList=p=>p.notes.map(toneName).join(' ＋ ');
export function tasting(stack){
 const meat=stack.filter(x=>x.type==='meat'),layers=[],counts={};
 for(const v of stack){
  const key=v.type==='meat'?v.cheese:v.type;
  if(!key||!['veg','sauce','cheese'].includes(section(key)))continue;
  layers.push(key);counts[key]=(counts[key]||0)+1;
 }
 const bun=stack[0]?.type,amount=meat.reduce((n,v)=>n+v.g,0);
 const items=new Set([...layers,bun]);
 const tags=new Set(Object.keys(flavors).filter(id=>flavors[id][2].some(x=>items.has(x))));
 if(meat.some(p=>p.pepper>0))tags.add('pepper');
 if(meat.some(p=>p.onions))tags.add('sweet');
 if(meat.some(charFlavor))tags.add('smoke');
 if(meat.some(p=>p.style==='stuff'))tags.add('cream');
 if(amount>=160)tags.add('hearty');
 if(stack.some(v=>(v.cheese||section(v.type)==='cheese')&&v.melt>=.42))tags.add('stretch');
 if(stack[0]?.brown>=.28&&stack[0].brown<=1.5)tags.add('toast');
 const excess=Object.values(counts).some(n=>n>1)||layers.length>4||meat.length>2;
 return {tags,bun,meat,excess,layers};
}
export function signal(s){
 const b=atDesk(s.today,s.ticket?.id);
 if(!b||!s.ticket?.air)return;
 const plate=tasting(s.k.stack);
 const paths=stories[b.id].paths.map((v,i)=>{
  const hit=v.notes.map(n=>plate.tags.has(n));
  return {...v,i,hit,hits:hit.filter(Boolean).length};
 });
 const tune=paths.filter(v=>v.hits===2);
 const mixed=tune.length>1,cut=tune.length===1?tune[0].i:null;
 return {...plate,paths,mixed,cut,via:b.via,carried:!!b.via&&plate.tags.has(b.via)};
}
function recipeOf(v){
 return {bun:v.bun,layers:v.layers.slice().sort(),patties:v.meat.map(p=>p.style).sort(),
  pepper:v.meat.some(p=>p.pepper>0),onion:v.meat.some(p=>p.onions),toast:v.tags.has('toast')};
}
export function recipeText(q){
 const extras=[q.pepper?'黑胡椒':'',q.onion?'铁板洋葱':''];
 return [(q.toast?'烤':'')+labels[q.bun],...q.patties.map(k=>styles[k].name),...q.layers.map(k=>labels[k]),...extras].filter(Boolean).join(' · ');
}
function sameRecipe(q,v){
 return q.bun===v.bun&&q.toast===v.toast&&q.pepper===v.pepper&&q.onion===v.onion&&
  q.patties.join('/')===v.patties.join('/')&&q.layers.join('/')===v.layers.join('/');
}
// A miss still goes through the normal food-safety check and cash register.
// Never fake the ordinary rating or take away an honest meal's earnings.
export function pressTape(s,r){
 const v=signal(s);if(!v)return;
 const n=s.ticket.id,{id,rerun,via}=atDesk(s.today,n);
 let why='';
 if(!r.accepted)why=r.unsafe?'中心没熟透，安全第一。':'没能送出这桌饭，改天再试。';
 else if(v.excess)why='味道挤在一起了。最多两块肉、四份夹层，夹层别重复。';
 else if(v.mixed)why='两段回忆都凑齐了。少放一味，给另一面留个悬念。';
 else if(v.cut==null)why='还差一点。选一面，把那一面的两种味道都做出来。';
 else if(v.meat.some(x=>meatFlaws(x).burnt))why='肉饼表面发苦，盖住了记忆里的味道。';
 else if(r.score<minBroadcast)why='味道找对了。再把成品做到 '+minBroadcast+' 分。';
 if(why){
  r.air={id,why,bonus:0};
  finishSide(s,n,{id,bonus:0});
  return;
 }
 const key=tapeKey(id,v.cut),book=s.tapes??={},old=book[key];
 const recipe=recipeOf(v),remake=rerun===v.cut&&old&&sameRecipe(old.recipe,recipe);
 const farm=v.meat.every(x=>x.own)||s.k.stack.some(x=>x.farmCent!=null);
 const sample=fieldTrack(s,n);
 const extra=sampleBonus(sample);
 const bridge=v.carried?4*n:0;
 const bonus=8+(!old?6:remake?5:0)+(farm?3:0)+extra+bridge;
 const record=book[key]={
  day:old?.day??s.day,last:s.day,plays:(old?.plays||0)+1,best:Math.max(r.score,old?.best||0),
  title:old?.title||v.paths[v.cut].title,recipe:old?.recipe??recipe,
  ambience:sample?.done?sample.source:old?.ambience??null
 };
 const note={id,cut:v.cut,bonus,fresh:!old,remake:!!remake,extra,farm};
 if(n)Object.assign(note,{turn:n+1,via,bridge});
 r.air={...note,title:record.title};
 r.tip+=bonus;r.earned+=bonus;
 finishSide(s,n,note);
}
function validRecipe(q){
 return !!q&&has(pantry.bun,q.bun)&&Array.isArray(q.patties)&&q.patties.length>=1&&q.patties.length<=2&&q.patties.every(k=>has(styles,k))&&
  Array.isArray(q.layers)&&q.layers.length<=4&&new Set(q.layers).size===q.layers.length&&q.layers.every(k=>typeof k==='string'&&['veg','sauce','cheese'].includes(section(k)))&&
  ['pepper','onion','toast'].every(k=>typeof q[k]==='boolean');
}
const int=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
export function validRadio(s){
 if(!validSamples(s.today)||!validSamples(s.summary))return false;
 const b=s.today.radio,book=s.tapes,record=x=>x&&typeof x==='object'&&!Array.isArray(x);
 if(book!==undefined&&(!record(book)||Object.entries(book).some(([k,v])=>
  !has(stories,k.slice(0,-1))||!/[01]$/.test(k)||!record(v)||!int(v.day,1,s.day)||!int(v.last,v.day,s.day)||
  !int(v.plays,1,v.last-v.day+1)||!int(v.best,minBroadcast,100)||typeof v.title!=='string'||!v.title||tapeTitle(v.title)!==v.title||
  !(v.ambience===null||soundSites.includes(v.ambience))||!validRecipe(v.recipe))))return false;
 if(b!==undefined&&(!record(b)||!has(stories,b.id)||s.today.letter||s.today.group||
   !listenerList(s).includes(b.id)||b.rerun!==undefined&&(!int(b.rerun,0,1)||!book?.[tapeKey(b.id,b.rerun)])||
   s.today.line&&s.today.line[0]!==b.id))return false;
 if(s.ticket?.air&&(!b||!s.ticket.surprise||s.ticket.person!==atDesk(s.today,s.ticket.id)?.id||s.state!=='open'))return false;
 if(b&&s.state==='open'&&!s.today.scores.length&&!s.ticket?.air)return false;
 const ok=(n,id)=>{
  if(n===undefined)return true;
  if(!record(n)||!has(stories,n.id)||id!==n.id)return false;
  if(n.cut===undefined)return n.bonus===0;
  if(!int(n.cut,0,1)||!book?.[tapeKey(n.id,n.cut)])return false;
  if(!['fresh','remake','farm'].every(k=>typeof n[k]==='boolean')||n.fresh&&n.remake||![0,5,8].includes(n.extra))return false;
  if(n.turn!==undefined){
   if(![2,3].includes(n.turn)||n.remake||!has(flavors,n.via)||![0,(n.turn-1)*4].includes(n.bridge))return false;
  }else if(n.via!==undefined||n.bridge!==undefined)return false;
  return n.bonus===8+(n.fresh?6:n.remake?5:0)+(n.farm?3:0)+n.extra+(n.bridge||0);
 };
 const review=r=>ok(r?.air,r?.person)&&(!r?.air||(r.air.cut===undefined?
  typeof r.air.why==='string'&&r.air.why.length<=96:r.accepted&&r.score>=minBroadcast&&r.tip>=r.air.bonus&&
   typeof r.air.title==='string'&&!!r.air.title&&tapeTitle(r.air.title)===r.air.title));
 return review(s.review)&&ok(s.today.broadcast,b?.id)&&ok(s.summary?.broadcast,s.summary?.radio?.id)&&
  validRelay(s,s.today,ok)&&validRelay(s,s.summary,ok)&&validShowcase(s)&&s.reviews.every(review);
}
