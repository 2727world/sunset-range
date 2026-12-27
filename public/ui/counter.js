import {patrons} from '../core/letters.js';
import {brief,signatureLine} from './letters.js';
import {cash} from './ledger.js';
import {unit,packCount} from '../core/prep.js';
import {portions} from '../core/stock.js';
import {mass} from './stock.js';
import {teamStrip,teamButton} from './session.js';
import {breeds,styles,people,traits,pantry,labels,section,clock,sum} from '../core/catalog.js';
import {displayProbe} from '../core/fire.js';
import {cheeseStatus} from '../core/kitchen.js';
import {ico,button as b,iconBtn as ib,esc,set,dialog,title,row,tip,kv,metric,starRow,money,opt,tabs,groupNames,groupIcons,duration} from './kit.js';
import {preference,isDrink,hotSides} from '../core/sides.js';
import {sideBoard,sideFrame,bayActions,chooseBay,shortcutBay} from './sidebench.js';
const entries=Object.entries;
const bar=(...a)=>'<div class="bar">'+a.join('')+'</div>';
const tabsOf={bun:'面包',veg:'夹层',cheese:'芝士',sauce:'酱料',side:'配餐'};
const itemColor={
 potato:'#db8d34',sesame:'#b45722',brioche:'#993d1d',rye:'#643824',whole:'#8a492e',wrap:'#699839',
 american:'#f49623',cheddar:'#ffb421',swiss:'#f0d694',blue:'#a9bfa4',jack:'#eaa665',gouda:'#f7be5a',mozz:'#fff7d7',
 lettuce:'#82ae4b',tomato:'#ca321c',pickle:'#68842c',onion:'#ad4a83',grilled:'#8f421f',pepper:'#338036',bacon:'#a43421',egg:'#fff6ec',
 avocado:'#a6bd4b',mushroom:'#93603f',slaw:'#b5c867',mustard:'#eba91d',ketchup:'#be2414',mayo:'#fff5cb',ranch:'#f1ecb7',bbq:'#703421',
 chili:'#b4391c',honey:'#e89c12',garlic:'#ffdb8a',houseSauce:'#c46b2a',fries:'#f4aa29',rings:'#ce7628',salad:'#86aa44',orange:'#e06c1c',tea:'#773d27',cola:'#6b2620',lemon:'#e7bd2b',corn:'#e2a92b'
};
const dot=id=>'<i class="sample" style="--sample:'+itemColor[id]+'"></i>';
export function kitchenState(){
 return {i:0,bay:null,cut:'classic',flavour:'cola',size:'regular',fryType:'fries',lot:null,style:'house',category:'bun',light:false,tab:'order',key:'',toast:false,cheese:'hot',inspect:-1};
}
export function firstStation(s,u){
 const k=s.k;
 if(!k)return;
 if(s.ticket&&u.key!==s.day+'/'+s.ticket.id){
  u.key=s.day+'/'+s.ticket.id;u.lot=s.ticket.lot;u.style=s.ticket.style;
 }
 if(!s.lots.some(l=>l.id===u.lot))u.lot=s.lots.find(l=>l.id===s.feature)?.id||s.lots[0]?.id;
 if(k.pans[u.i]||k.pans.every(x=>!x))return;
 const next=k.pans.findIndex(Boolean);
 if(next>=0)u.i=next;
}
// Stock is already debited on drop, including the packing crew's share.
// For an occupied pad always show the source of that patty, even if the
// player has selected a different lot on the neighbouring burner.
function balance(l,style){
 if(!l)return '';
 const n=portions(l,style);
 return '<span class="pad-stock" data-batch="'+esc(l.id)+'">本批余 '+mass(l.grams)+' · '+(n?'还能煎 '+n+' 块':l.grams?'不足一块':'已用完')+'</span>';
}
function receipt(s,u){
 const t=s.ticket,k=s.k;
 if(!t)return '<div class="stub"><div class="check-head"><b>TASTE TEST</b>'+ico('ChefHat',34)+'</div><h2>打样试煎</h2>'+
  '<p>自由选择配方、工艺和炉具。把肉饼放在面包底上，就能品尝并记入日志。</p><p>使用冷库的实际库存，试煎不收款。</p>'+
  tip('点击台面切换烤位，双击或按 Q 拉近。火候凭观察，也可手动测温。','Thermometer')+'</div>';
 const guest=people[t.person],source=s.lots.find(x=>x.id===t.lot);
 const ask=(id,extra='',n=1)=>{
   if(section(id)==='cheese'){
    const {plated,pans}=cheeseStatus(k,id);
    const heat=pans?' · 煎台 '+pans:'';
    const state=plated>=n?'Check':pans+plated>=n?'Flame':'Plus';
    return b('quick/'+id,dot(id)+'<span>'+labels[id]+'<small>装盘 '+plated+' / '+n+heat+'</small></span>'+ico(state,16),'','request cheese-ask '+(plated>=n?'checked':''));
   }
   const got=section(id)==='side'?k.sides.filter(x=>x.type===id).length:k.stack.filter(x=>x.type===id).length;
   return b('quick/'+id,dot(id)+'<span>'+labels[id]+extra+'</span>'+(n>1?'<b>× '+n+'</b>':'')+ico(got>=n?'Check':'Plus',15),'','request '+(got>=n?'checked':''));
 };
 const q=t.surprise?'自选搭配':styles[t.style].name+' × '+t.patties;
 return `<div class="stub">
  <div class="check-head"><b>GUEST CHECK</b><span>№ ${String(t.id+1).padStart(2,'0')}</span></div>
  <div class="guest"><div><h2>${guest.name}${t.repeat?'<small>熟客</small>':''}</h2><small>${guest.job} · ${traits[guest.trait]}</small></div><strong>${money(t.price)}</strong></div>
  <p class="quote">“${t.letter?patrons[t.person].line:t.group?'车队团餐 '+t.group+' 份，先做一份给我试吃。75 分验收。':t.matchingHouse?'招牌单，还是上次的味道。加价 $4 已算进小票。':t.repeat?'上次的搭配很好，今天还是老样子。':guest.line}”</p>
  ${t.letter?brief(t):''}
  ${!t.surprise?'<button class="meat-order" data-c="selectOrder" title="选择这款肉馅和工艺"><div>'+ico('Beef',18)+' <b>'+q+'</b></div><span>'+esc(t.lotName)+' · '+t.lot+'</span><small>'+breeds[t.breed].name+' / 每块 '+(source?.form?.g??styles[t.style].g)+' g</small>'+balance(source,t.style)+'</button>':tip('汉堡由你设计，试试搭配夹层和酱料。配餐按小票准备。','ChefHat')}
  <div class="want">
  ${t.surprise?'':ask(t.bun,({light:' · 微烤',dark:' · 烤脆'}[t.toast]||''))+
    (t.cheese?ask(t.cheese,'',t.patties):'<small>不加芝士</small>')+
    t.veg.map(id=>ask(id)).join('')+t.sauces.map(id=>ask(id,t.amount==='light'?' · 少量':'')).join('')}
  ${t.sides.length?'<small class="dashed">配餐</small>'+t.sides.map(id=>ask(id,preference(t,id)?' · '+preference(t,id):'')).join(''):''}
  </div>
  <div class="check-foot">${ico('Clock',16)} 已等待 <b id="waited"></b><span class="flex"></span>${b('refuse','谢绝','','clear tiny')}</div>
 </div>`;
}
function assembled(s){
 const k=s.k;
 const layers=k.stack.slice().reverse();
 const line=x=>x.type==='meat'?esc(x.name)+' '+x.g+' g'+(x.cheese?' + '+labels[x.cheese]:''):x.type==='top'?'面包盖':labels[x.type]+(x.amount==='light'?' · 少量':'');
 return `<div class="plated"><div class="bar-title">装配盘 <b>${k.stack.length} 层</b></div>
 ${layers.length?'<div class="layer-list">'+layers.map(x=>'<span>'+line(x)+'</span>').join('<i> / </i>')+'</div>':'<p>把面包底放到盘中，再加入肉饼和配料。</p>'}
 ${k.sides.length?'<p class="sides">'+ico('CupSoda',15)+'　'+k.sides.map(line).join(' · ')+'</p>':''}
 <div class="bar plateExtras">${k.stack.some(x=>x.type==='meat')?b('probeStack','测中心温度','Thermometer','tiny'):''}${k.sides.length?b('removeSide','撤配餐','','tiny'):''}</div>
 </div>`;
}
function stations(s,u){
 return '<div class="stations">'+s.k.pans.map((p,i)=>b('slot/'+i,
  '<em>'+(i+1)+'</em><span>'+['左铁板','右铁板','炭烤网'][i]+'<small>'+(p?p.cheese?labels[p.cheese]:esc(p.name):'空位')+'</small></span>','',i===u.i?'active':'')).join('')+'</div>';
}
function heat(s,u){
 const k=s.k,grill=u.i===2,value=grill?k.coal:k.heat;
 return '<div class="heat">'+ico('Flame',19)+'<span>'+(grill?'炭火':'铁板')+'</span>'+
  [0,1,2,3,4,5].map(n=>b('heat/'+n,n||'关','',n===value?'power':'' )).join('')+'</div>';
}
function tools(s,u){
 const k=s.k,p=k.pans[u.i];
 const lot=s.lots.find(l=>l.id===u.lot);
 if(lot?.form)u.style=lot.form.style;
 const lots=s.lots.map(v=>opt(v.id,v.id+' '+v.name+' · '+(v.form?packCount(v)+' 块':v.grams+' g'),u.lot)).join('');
 const recipes=entries(styles).filter(([id])=>!lot?.form||id===lot.form.style).map(([id,v])=>opt(id,v.name+' · '+(lot?.form?.g??v.g)+'g',u.style)).join('');
 const style=styles[u.style],weight=lot?unit(lot,u.style):style.g;
 return '<div class="grill">'+stations(s,u)+heat(s,u)+(p?
  '<div class="bar-title"><span>'+esc(p.name)+' · '+styles[p.style].name+'</span>'+ib('discard','Trash2','丢弃这块肉饼','tiny clear')+'</div>'+
  '<div class="meat-details">'+esc(p.lot)+' · '+p.g+'g · 盐 '+p.salt+' · 胡椒 '+p.pepper+(p.cheese?' · '+labels[p.cheese]:'')+balance(s.lots.find(l=>l.id===p.lot),p.style)+'</div>'+
  bar(b('flip','翻面','FlipVertical2','hot'),b('lift','装盘','HandPlatter','prime'))+
  bar(b('press',p.pressed?'已压':'压肉','ArrowDownToLine','',p.pressed||p.lid),b('lid',p.lid?'揭盖':'加盖','CookingPot'),b('probe','测温','Thermometer'))+
  bar(b('season/salt','海盐'),b('season/black','黑胡椒'),b('season/onion','洋葱丝','',p.onions?'selected':'',p.onions))+
  (u.inspect<0?'<small class="hand-tools">长按压肉 · 上划翻面 · 拖至空烤位或装配盘</small>':''):
  '<div class="choose-meat"><label><span>牛肉</span><select id="lot">'+lots+'</select></label>'+
  '<label><span>做法</span><select id="style">'+recipes+'</select></label>'+
  '<small>'+style.info+'</small>'+balance(lot,u.style)+'</div>'+
  b('drop','下肉 · '+weight+' g','Flame','hot full',!lot||!portions(lot,u.style)))+'</div>';
}
function toppings(s,u){
 const k=s.k,cat=u.category;
 const options=entries(pantry[cat]).map(([id,label])=>b('item/'+id,dot(id)+'<span>'+label+'</span><small>'+s.stock[id]+'</small>','','supply',s.stock[id]<1)).join('');
 return '<div class="toppings">'+tabs(tabsOf,cat,'category')+
  (cat==='bun'?bar(b('toastMode/off','直接放底','',!u.toast?'selected':''),b('toastMode/on','送烘架','',u.toast?'selected':'')):
  cat==='cheese'?bar(b('cheeseMode/hot','铺到肉饼','',u.cheese==='hot'?'selected':''),b('cheeseMode/cold','冷放夹层','',u.cheese==='cold'?'selected':'')):
  cat==='sauce'?bar(b('amount/normal','标准量','',!u.light?'selected':''),b('amount/light','少量','',u.light?'selected':'')):'')+
  '<div class="supply-list">'+options+'</div></div>';
}
function basket(k){
 return '<div class="baskets">'+(k.toast?'<div><span>烘架 · '+labels[k.toast.type]+'</span>'+b('takeToast','取面包','ArrowUpFromLine','tiny prime')+ib('binToast','Trash2','丢弃面包','tiny clear')+'</div>':'')+'</div>';
}
function finishButtons(s){
 const k=s.k,top=k.stack.at(-1)?.type==='top',tasting=s.state==='tasting',meat=k.stack.some(x=>x.type==='meat');
 return '<div class="finish">'+
  ib('clear','Trash2','清空装配盘和配餐','clear')+
  b('undo','撤一层','Undo2','line-btn',!k.stack.length)+
  b('close','盖面包','Sandwich','line-btn',top||!meat)+
  b('deliver',tasting?'品尝':'出餐','HandPlatter','hot',tasting?!meat:!top)+'</div>';
}

// In close-up, follow the food across transfers, plating and undo, even when
// another player made the move. Selecting a different view releases the lock.
export function followPatty(k,u){
 const prev=u.focusMeat;
 if(prev&&prev.slot===u.inspect){
  const pan=k.pans.findIndex(p=>p?.serial===prev.serial);
  const stacked=k.stack.some(x=>x.type==='meat'&&x.serial===prev.serial);
  if(pan>=0)u.i=u.inspect=pan;
  else if(stacked)u.inspect=4;
  else if(!k.stack.length&&u.inspect===4)u.inspect=-1;
 }
 const meat=u.inspect===4?k.stack.findLast(x=>x.type==='meat'):k.pans[u.inspect];
 u.focusMeat=meat?{slot:u.inspect,serial:meat.serial}:null;
}
export function counter(s,u,net){
 followPatty(s.k,u);
 if(u.bay)return sideBoard(s,u,net);
 const k=s.k;
 const head=  '<span class="kclock">'+ico('Clock',18)+' <b id="dinnerTime">'+clock(s.minute)+'</b></span><span class="register">'+money(s.money)+'</span>';
 return `<section id="counter" class="counter tab-${u.tab} ${u.inspect>=0?'zoomed':''}">
  <header class="service">
   <span class="sign">SUNSET <i>★</i> RANGE</span>
   <span class="courses">${s.state==='tasting'?'试煎':net?'协作第 '+s.day+' 天':'第 '+s.day+' 天'}${s.ticket?'　'+(s.ticket.id+1)+' / '+s.today.orders+' 桌':''}</span>
   ${head}<span class="flex"></span>
   ${ib('guide','BookOpen','厨房手册','clear manual')+(net?teamButton(net):ib('pause','Pause','暂停','clear'))}
   ${b('end',net?'退出':s.state==='tasting'?'返回':'打烊','DoorOpen','clear end')}
  </header>
  <div id="lineView">
   ${u.inspect<0?shortcutBay(k):''}
   <div class="zoom-tools">${u.inspect>=0?b('backZoom','回到全景','ZoomOut','glass'):
   ib('inspect','ZoomIn','近看烤位 · Q','glass')+ib('burger','Sandwich','近看汉堡 · V','glass')}</div>
   <div id="probeDisplay" hidden>${ico('Thermometer',16)} <b id="probeText"></b></div>
   <div id="crewBar">${net&&u.inspect<0?teamStrip(net):''}</div>
   ${u.inspect<0?'<div class="pad-labels"><span data-pad="3">烘架</span><span data-pad="4">装配盘</span><span data-pad="5">炸炉</span></div>':''}
   <div class="instruments">${basket(k)}</div>
  </div>
  <nav class="mobile-tabs">${tabs({order:'小票',tools:'煎台',items:'配菜',plate:'装配盘'},u.tab,'workTab')}</nav>
  <aside class="check scroll" data-scroll="order">${receipt(s,u)}${assembled(s)}</aside>
  <aside class="controls scroll" data-scroll="tools">${tools(s,u)}${toppings(s,u)}</aside>
  <div class="bill">
   <div class="pile">${k.stack.length?'<span>'+ico('Layers3',17)+' '+k.stack.length+' 层</span>':'装配盘空着'}
   ${k.stack.some(x=>x.type==='meat')?b('probeStack','测中心温度','Thermometer','clear tiny'):''}
   ${k.sides.length?b('removeSide','撤配餐','','clear tiny'):''}</div>${finishButtons(s)}
  </div>
 </section>`;
}
export function review(s,net){
 const r=s.review,v=r.trace;
 const guest=people[r.person],last=s.today.scores.length>=s.today.orders;
 const next=last?'打烊结账':'接待下一桌';
 return dialog(guest.name+' · '+(r.accepted?'用餐结束':'未成交'),'TABLE '+String(s.today.scores.length).padStart(2,'0')+' · '+guest.job,
  '<div class="grade">'+starRow(r.stars)+'<span>'+r.score+' <small>/ 100</small></span></div>'+
  signatureLine(r)+'<div class="review-note">'+r.notes.map(esc).join('<br>')+'</div>'+
  (r.sideNotes?.length?'<div class="side-feedback">'+r.sideNotes.map(esc).join('<br>')+'</div>':'')+
  (v?'<div class="dish-origin"><b>'+esc(v.name)+' · '+styles[v.style].name+'　'+v.grams+' g</b><small>'+breeds[v.breed].name+'　'+esc(v.source)+'<br>熟成 '+v.age+' 天　含脂 '+v.fat+'%　绞盘 '+v.grind+' mm'+(v.formed?'<br>手工制饼 · '+v.mm+' mm · '+esc(v.batch):'')+(v.order?'<br>'+esc(v.order)+'　出栏 '+v.animalKg+' kg · 牧场品质 '+v.grade:'')+'</small></div>':'')+
  kv('餐费',money(r.base))+kv('小费',money(r.tip))+kv(net?'团队实收':'实收',money(r.earned),'positive')+
  (r.cost==null?'':kv('本桌领料'+(r.group?'与人工':'')+' / 毛利',cash(r.cost)+' / '+cash(r.margin),r.margin<0?'negative':'positive'))+
  kv('等餐用时',duration(r.seconds))+(r.unsafe?tip('中心温度未达到门店的食品安全要求。下次可以插入探针，用读数复核。','Thermometer'):''),
  {cls:v?'small pass-review':'small',dismiss:null,foot:
   (net?ib('team','Users','协作与分工'):s.served?.stack.some(x=>x.type==='meat')?b('slice','看切面','Search','view-cut'):'')+
   b('next',net?.seat?'等待房主'+next:next,'ArrowRight','prime full',!!net?.seat)});
}
export function counterFrame(s,bench,net){
 if(!s.k)return;
 if(document.querySelector('.bay'))return sideFrame(s,net);
 if(s.ticket)set('waited',duration(s.k.time-s.ticket.time));
 set('dinnerTime',clock(s.minute));
 const probe=displayProbe(s.k),el=document.getElementById('probeDisplay');
 if(el){
  el.hidden=probe==null;
  if(probe){
    const i=s.k.probe.index;
    const [x,y]=bench.spot(i===-1?4:i,i===-1?.43:.349);
    el.style.left=Math.max(17,Math.min(83,x+8))+'%';el.style.top=Math.max(9,Math.min(84,y-2))+'%';set('probeText',probe);
  }
 }
 for(const pad of document.querySelectorAll('[data-pad]')){
  const [x,y]=bench.spot(+pad.dataset.pad);
  pad.style.left=x+'%';pad.style.top=Math.min(96,y+15)+'%';
 }
}
const simple=new Set(['drop','discard','flip','press','lid','probe','lift','season','clear','close','undo','takeToast','binToast','takeSide','binSide','deliver','refuse','next','end']);
export function kitchenCommand(app,op,id){
 const {game:s,station:u}=app,k=s.k,i=u.i;
 if(op==='bay'||u.bay&&op!=='end')return bayActions(app,op,id);
 const doIt=(op,props={})=>app.do({op,i,...props});
 const t=s.ticket,p=k.pans[i];
 const moveTab=key=>{u.tab=key};
 const pickTab=key=>{u.category=key;moveTab('items')};
 if(op==='workTab')moveTab(id);
 else if(op==='slot'){u.i=Number(id);if(u.inspect>=0)u.inspect=u.i;moveTab('tools')}
 else if(op==='category')pickTab(id);
 else if(op==='amount')u.light=id==='light';
 else if(op==='toastMode')u.toast=id==='on';
 else if(op==='cheeseMode')u.cheese=id;
 else if(op==='heat')return doIt(op,{grill:i===2,value:Number(id)});
 else if(op==='selectOrder'){
  if(t){u.lot=t.lot;u.style=t.style;moveTab('tools');app.toast('已选 '+t.lotName+' · '+styles[t.style].name)}
 }else if(['inspect','burger','backZoom'].includes(op)){
  const x=op==='inspect'?i:op==='burger'?4:-1;
  u.inspect=u.inspect===x?-1:x;
 }else if(op==='item'||op==='quick'){
  const cat=section(id),quick=op==='quick';
  if(cat==='bun'){
   if(k.toast&&k.toast.type===id&&quick)return doIt('takeToast');
   const toast=id!=='wrap'&&(quick?(t.toast==='light'||t.toast==='dark'):u.toast);
   return doIt(toast?'toast':'add',{id});
  }
  if(cat==='side'){
    if(isDrink(id))return chooseBay(app,'drink',id);
    if(hotSides.includes(id))return chooseBay(app,'fry',id);
    return doIt('side',{id});
  }
  if(cat==='cheese'&&quick&&t&&!t.surprise){
   const counts=cheeseStatus(k,id);
   if(counts.plated>=t.patties)return app.toast('盘中已有足够的'+labels[id]+'。加量可在配菜栏选择。');
   const onGrill=k.pans.findIndex(x=>x?.cheese===id);
   if(onGrill>=0&&counts.pans+counts.plated>=t.patties){
    u.i=onGrill;if(u.inspect>=0)u.inspect=onGrill;
    moveTab('tools');app.toast('芝士在 '+(onGrill+1)+' 号烤位，随肉饼装盘');
   }else{
    const accepts=x=>x&&!x.cheese&&!x.lid&&x.lot===t.lot;
    const slot=accepts(p)?i:k.pans.findIndex(accepts);
    if(slot<0&&k.pans.some(x=>x?.lid&&!x.cheese&&x.lot===t.lot))return app.toast('先揭开锅盖，再铺芝士。');
    if(slot>=0)return doIt('season',{i:slot,id});
    return doIt('add',{id});
   }
  }else if(cat==='cheese'&&(quick?!!p:u.cheese==='hot'))return doIt('season',{id});
  else return doIt('add',{id,light:quick?t.amount==='light':u.light});
 }else if(op==='removeSide'){
  return doIt('removeSide',{i:k.sides.length-1});
 }else if(op==='probeStack')return doIt('probe',{i:-1});
 else if(op==='quickFire')return kitchenCommand(app,p?'flip':'drop');
 else if(simple.has(op)){
  const go=()=>doIt(op,{id,lot:u.lot,style:u.style});
  if(op==='end'&&app.net)return app.click('quitRoom');
  if(op==='end')return app.confirm(s.state==='tasting'?'结束试煎':'提前打烊','未出餐的食材不会退回库存。',go);
  if(op==='deliver'&&app.net&&t){
   const missing=t.sides.filter(id=>!k.sides.some(it=>it.type===id));
   if(missing.length)return app.confirm('还有配餐没做好','托盘还缺'+missing.map(id=>labels[id]).join('、')+'。可以等队友做好后再出餐。',()=>doIt('deliver',{partial:true}),'仍然出餐');
  }
  if(op==='refuse')return app.confirm('谢绝本桌','本单记作未成交，装配盘中的食材将被清空。',go);
  if(op==='clear')return app.confirm('清空装配盘','当前盘中的汉堡与配餐将被丢弃。',go);
  if(op==='discard')return app.confirm('丢弃肉饼','移除选中烤位的肉饼，肉馅不会退回库存。',go);
  return go();
 }else return;
 app.drawCounter(op!=='category'&&op!=='workTab');
}
export function benchClick(app,slot,double){
 const {game:s,station:u}=app;
 if(u.inspect>=0){kitchenCommand(app,'backZoom');return}
 if(slot>=0&&slot<3){
   kitchenCommand(app,'slot',slot);
   if(double)kitchenCommand(app,'inspect');
 }else if(slot===3){
  if(s.k.toast)kitchenCommand(app,'takeToast');
  else {u.toast=true;kitchenCommand(app,'category','bun')}
 }else if(slot===4)kitchenCommand(app,'burger');
 else if(slot===5){
  chooseBay(app,'fry');
 }
}

export function cutScreen(p,n,total,tasting){
 const facts=breeds[p.breed].name+'　·　'+styles[p.style].name+'　·　'+p.g+' g'+(p.cheese?'　·　'+labels[p.cheese]:'');
 return `<div class="cut-board">
  <div class="cut-title"><small>SUNSET RANGE　/　${tasting?'TASTING':'AFTER SERVICE'}</small>
  <h2>${esc(p.name)} <span>· 肉饼切面</span></h2><p>${facts}</p></div>
  ${b('closeSlice',tasting?'返回牧场':'返回评价','ArrowLeft','glass')}
  <div class="cut-rack">
   <p>${ico('Rotate3d',18)} 拖动画面查看焦壳和切面</p>
   <div class="cut-spec">${metric('含脂',p.fat+'%')}${metric('绞盘',p.grind+' mm')}${metric('翻面',p.flips+' 次')}${metric('两面接触时间',p.contact.map(t=>t.toFixed(1)).join(' / ')+' s')}</div>
   ${total>1?b('nextSlice','第 '+(n+1)+' / '+total+' 块　换一块','ArrowRight','glass'):''}
  </div>
 </div>`;
}
