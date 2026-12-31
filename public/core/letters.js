import {has,styles,labels,people,section,pantry,names,idName,sum,costOf,roll} from './catalog.js';
import {mealExtra,tableGuest} from './outposts.js';
import {fitsStyle,unit,usable} from './prep.js';
import {charFlavor,meatFlaws} from './fire.js';
import {menuPrice,plateCheeses} from './kitchen.js';
import {valueOf,cents} from './accounts.js';

// Each letter has a guest's request and a separate craft test. The kitchen
// grades what was actually served, including where the cheese was melted.
export const patrons=names([
 {id:'jo',title:'牧场初雪',style:'house',own:true,grade:72,tip:8,
  house:['sesame','american','pickle','mustard'],line:'我刚给小牛做完检查。想吃一块自家牛肉，芝士得软得沿着边缘垂下来。',
  wish:'自养经典手拍 · 芝士在肉饼上融透',reply:'芝士裹住热乎乎的肉，好久没吃到这么扎实的一口了。'},
 {id:'sam',title:'零点脆边',style:'smash',grade:75,tip:9,
  house:['potato','cheddar','onion','bbq'],line:'凌晨交班前，最想听见咬破薄脆肉边的那一声。别把中间煎干了。',
  wish:'压出薄边 · 双面焦香，保住肉汁',reply:'就是这个声音。下次开夜车，我还在这儿停。'},
 {id:'tom',title:'山谷肉汁',style:'thick',grade:74,tip:11,
  house:['brioche','gouda','mushroom','garlic'],line:'修了一天围栏。来份厚实的，咬开能尝到肉汁，黑胡椒得现磨。',
  wish:'厚切肉堡 · 现磨黑胡椒，中心多汁',reply:'看，肉汁全留在里面了。这份可别从菜单上撤掉。'},
 {id:'ray',title:'过山口',style:'okla',grade:74,tip:10,
  house:['potato','american','pickle','ketchup'],line:'山口的车队等着我呢。把生洋葱跟肉一起压上铁板，趁热递过来。',
  wish:'洋葱压堡 · 带洋葱压煎，85 秒内上桌',reply:'洋葱甜，边缘脆，我还有工夫喝口水。'},
 {id:'mae',title:'松林余烬',style:'fire',grade:78,tip:13,
  house:['whole','jack','pepper','bbq'],line:'今晚守瞭望塔。想念露营时的炭香，记得两面都在烤网上留些火印。',
  wish:'炭烤肉堡 · 两面都有烤网焦纹',reply:'这个香味，像小时候守着篝火过夜。'},
 {id:'ida',title:'晴窗黑麦',style:'melt',bun:'rye',toast:'dark',grade:77,tip:12,
  house:['rye','swiss','grilled','honey'],line:'要拍一张窗边早餐的照片。黑麦吐司烤脆，拉开时要看见一层融化的芝士。',
  wish:'烤脆黑麦 · 融化芝士，吐司不焦黑',reply:'光从窗户斜过来，正好照在芝士上。照片我会寄回来。'},
 {id:'ben',title:'车库双心',style:'stuff',grade:77,tip:13,
  house:['brioche','jack','bacon','houseSauce'],line:'我在车库打了个赌。中间是切达，外面再融另一种芝士，能把两种味道都留住吗？',
  wish:'切达夹心 · 外层融化另一款芝士',reply:'这赌我赢了。修车铺的伙计们肯定会来找你。'},
 {id:'lyn',title:'公路头版',style:'smash',patties:2,formed:true,grade:80,tip:18,
  house:['sesame','cheddar','lettuce','mayo'],line:'我想拍下你从分切到上桌的招牌。请自己绞肉、称好两块薄饼，两层都要铺化开的芝士。',
  wish:'亲手成型的双层薄脆 · 两片芝士分别融化',reply:'两层切面都很漂亮，下期公路美食专栏的头图有了。'}
]);
const ids=Object.keys(patrons);
export function todaysLetters(s){
 const i=s.day-1;
 // A staggered second route changes partners between rotations.
 const offset=i<4?0:1+Math.floor(roll(s.seed+Math.floor(i/4)*719)*3);
 const pair=[ids[i%4],ids[4+(i+offset)%4]],visitor=tableGuest(s);
 return visitor?[visitor,...pair.filter(id=>id!==visitor)]:pair;
}
export const eligible=(p,l)=>!!l&&usable(l)&&fitsStyle(l,p.style,p.patties||1)&&(!p.own||l.own)&&
 (!p.formed||l.form&&Math.abs(l.form.g-styles[p.style].g)<=5);
export function letterLots(s,id){
 return s.lots.filter(l=>eligible(patrons[id],l)&&(!s.menu.length||s.menu.includes(l.id)));
}
export function draft(s,id,rerun=false){
 const p=patrons[id],saved=rerun?s.postcards?.[id]:null;
 const lots=letterLots(s,id);
 const best=lots.find(l=>saved&&l.breed===saved.breed&&l.grind===saved.grind)||lots.find(l=>l.id===s.feature)||lots[0];
 const [bun,cheese,veg,sauce]=p.house;
 return {id,title:saved?.title??p.title,lot:best?.id||'',bun:saved?.bun??bun,cheese:saved?.cheese??cheese,
  veg:saved?.veg??veg,sauce:saved?.sauce??sauce,rerun};
}
export const validCombo=a=>!!a&&has(patrons,a.id)&&typeof a.title==='string'&&a.title.length>0&&a.title.length<=12&&a.title===idName(a.title,12)&&
 has(pantry.bun,a.bun)&&(!patrons[a.id].bun||a.bun===patrons[a.id].bun)&&has(pantry.cheese,a.cheese)&&
 !(a.id==='ben'&&a.cheese==='cheddar')&&has(pantry.veg,a.veg)&&has(pantry.sauce,a.sauce)&&typeof a.rerun==='boolean';
export function quoteLetter(s,a){
 if(!a||!has(patrons,a.id))return {error:'这封来信不存在'};
 const p=patrons[a.id],n=p.patties||1,saved=s.postcards?.[a.id];
 if(a.rerun){
  if(!saved||!['title','bun','cheese','veg','sauce'].every(k=>a[k]===saved[k]))return {error:'请重新选择已收藏的招牌'};
 }else if(!todaysLetters(s).includes(a.id))return {error:'来信已轮换，请看今天的信箱'};
 if(!validCombo(a))return {error:'请检查招牌名和搭配'};
 if(s.today.radio)return {error:'首桌已留给七号夜台，请先取消点播'};
 if(s.today.group)return {error:'首桌已留给团餐，请先在菜单取消团餐'};
 const lot=letterLots(s,a.id).find(l=>l.id===a.lot);
 if(!lot)return {error:p.formed?'需要上架两块同批薄脆肉饼，每块 90 g 左右，误差不超过 5 g':
  '请先上架足量'+(p.own?'自养':'')+'散绞肉或'+styles[p.style].name+'肉饼'};
 const q={style:p.style,patties:n,bun:a.bun,cheese:a.cheese,veg:[a.veg],sauces:[a.sauce],sides:[],
  toast:p.toast??(a.bun==='wrap'?'none':'any'),amount:'normal',extras:{}};
 const food=[a.bun,a.veg,a.sauce,...Array(n).fill(a.cheese)];
 if(p.style==='okla')food.push('onion');
 if(p.style==='stuff')food.push('cheddar');
 const stock={...s.stock};
 for(const x of food)if(--stock[x]<0)return {error:labels[x]+'不足，换个搭配或去集市补货'};
 const grams=unit(lot,p.style)*n;
 const cost=cents(n*cents(valueOf(lot,grams/n))+sum(food.map((id,i)=>{
  const k=food.slice(0,i).filter(x=>x===id).length;
  return cents((s.farm?.produce?.[id]?.[k]??costOf(id)*100)/100);
 })));
 const base=menuPrice(s,lot,q)+(a.rerun?4:0);
 const repeat=a.rerun&&saved.breed===lot.breed&&saved.grind===lot.grind;
 return {q,lot,grams,cost,price:base,bonus:(a.rerun?repeat?6:3:p.tip)+mealExtra(s,a.id)};
}
export function invite(s,a){
 if(a.id==='cancel'){delete s.today.letter;return ''}
 if(s.minute>=1380)return '今天已经过了营业时间';
 if(typeof a.title!=='string')return '请填写招牌名';
 const {id,lot,bun,cheese,veg,sauce}=a;
 const proposal={id,lot,bun,cheese,veg,sauce,title:idName(a.title,12),rerun:a.rerun===true};
 const {error}=quoteLetter(s,proposal);if(error)return error;
 s.today.letter=proposal;return '';
}
export function letterTicket(s){
 const a=s.today.letter,v=quoteLetter(s,a);
 if(v.error)return null;
 const {lot,q,price,bonus}=v;
 return {...q,id:0,lot:lot.id,lotName:lot.name,breed:lot.breed,own:lot.own,person:a.id,letter:a.title,
  bonus,rerun:a.rerun,price,patience:300,time:s.k.time};
}

function craft(t,k,r){
 const ps=k.stack.filter(x=>x.type==='meat'),bread=k.stack[0],p=patrons[t.person];
 const same=(want,got)=>want.length===got.length&&[...want].sort().join(' ')===[...got].sort().join(' ');
 const sides=k.sides.map(x=>x.type);
 const plate=k.stack.filter(x=>['veg','sauce'].includes(section(x.type))).map(x=>x.type);
 const cheese=plateCheeses(k).map(x=>x.cheese||x.type);
 if(!r.accepted||!ps.length)return '这份没能成交，改天再试。';
 if(ps.length!==t.patties||!ps.every(x=>x.lot===t.lot&&x.style===t.style))return '肉源、做法和层数得按说好的来。';
 if(bread?.type!==t.bun||!same([...t.veg,...t.sauces],plate)||!same(t.sides,sides)||
    !same(Array(t.patties).fill(t.cheese),cheese))return '面包、夹层或配餐和说好的搭配有出入。';
 if(ps.some(x=>meatFlaws(x).burnt))return '表面有点发苦，别让焦边变成焦炭。';
 if(['jo','ida','ben','lyn'].includes(p.id)&&ps.some(x=>x.cheese!==t.cheese||x.melt<.56))return '要在每块热肉饼上融化芝士，等边缘软下去。';
 if(styles[t.style].press&&ps.some(x=>!x.pressed))return '薄饼要趁刚下锅时压开。';
 const x=ps[0];
 if(p.id==='sam'&&(Math.min(...x.brown)<.33||x.water<.53))return '两面都要有焦边，咬开还得有汁。';
 if(p.id==='tom'&&(!x.pepper||x.water<.59||x.peak>96))return '厚切要有黑胡椒的香气，也得留住汁水。';
 if(p.id==='ray'&&(!x.onions||r.seconds>85))return '得加上铁板洋葱，85 秒内端上来。';
 if(p.id==='mae'&&(!charFlavor(x)||!x.marks||Math.min(...x.marks)<.09))return '两面都要在炭火烤网上留下焦纹。';
 if(p.id==='ida'&&(bread.brown<.66||bread.brown>1.5))return '需要烤脆的黑麦吐司，别让它发黑。';
 if(r.score<p.grade)return '还差 '+(p.grade-r.score)+' 分。我想再来尝一次。';
 return '';
}
export function gradeLetter(s,r){
 const t=s.ticket;
 if(!t.letter)return;
 const a=s.today.letter,p=patrons[t.person];
 const missed=craft(t,s.k,r);
 r.letter=t.letter;r.stamp=!missed;r.bonus=0;
 if(missed){r.notes.unshift(missed);return}
 const lot=s.lots.find(b=>b.id===t.lot);
 const cards=s.postcards??={},old=cards[t.person];
 const veg=s.k.stack.find(x=>x.type===a.veg);
 const garden=veg?.farmCent!=null?3:0;
 const amount=Object.keys(cards).length;
 const milestone=!old?(amount===3?12:amount===7?28:0):0;
 const bonus=t.bonus+garden+milestone;
 r.bonus=bonus;r.tip+=bonus;r.earned+=bonus;
 // Best score and number of visits persist even when the player debuts
 // a new version. The board stores the latest successful recipe.
 cards[t.person]={...a,day:s.day,best:Math.max(old?.best||0,r.score),visits:(old?.visits||0)+1,
  breed:lot.breed,grind:lot.grind,own:!!lot.own};
 s.totals.letters=(s.totals.letters||0)+1;
 r.notes.unshift(p.reply);
 if(mealExtra(s,t.person))r.notes.push('牧站便签的 $6 已计入小费。店里和牧站都挂上了这桌的彩旗。');
 if(garden)r.notes.push('自种蔬菜额外获得 $3。');
 if(milestone)r.notes.push('已收集 '+(amount+1)+' 枚不同的食客印章，镇上送来 $'+milestone+' 奖金。');
}
export function letterHistory(s){
 const r=s.reviews.find(x=>x.day===s.day&&x.letter);
 if(!r)return '';
 return people[r.person].name+' · 「'+r.letter+'」'+(r.stamp?'入选招牌，额外小费 $'+r.bonus+'。':'未获印章。');
}
