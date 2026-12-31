import {airStub,airWarning,airPrize,airControls,orderOps,refreshTaste} from './night-order.js';
import {fieldTrack} from '../core/relay.js';
import {spoken} from './speech.js';
import {replyQuote} from '../core/script.js';
import {fieldLine} from '../core/grassfed.js';
import {reviewStory} from './neighbors.js';
import {slip} from './slip.js';
import {brief,signatureLine} from './letters.js';
import {cash} from './ledger.js';
import {unit,packCount} from '../core/prep.js';
import {portions} from '../core/stock.js';
import {mass} from './stock.js';
import {teamStrip,teamButton} from './session.js';
import {breeds,styles,people,traits,pantry,labels,section,clock} from '../core/catalog.js';
import {displayProbe} from '../core/fire.js';
import {depot} from '../core/freight.js';
import {cheeseStatus,itemCount} from '../core/kitchen.js';
import {ico,button as b,iconBtn as ib,esc,set,dialog,tip,kv,metric,starRow,money,opt,tabs,duration} from './kit.js';
import {isDrink,hotSides} from '../core/sides.js';
import {serverSlip,serverFrame,sideBoard,sideFrame,bayActions,chooseBay,shortcutBay} from './sidebench.js';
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
 return {i:0,bay:null,cut:'classic',flavour:'cola',size:'regular',fryType:'fries',lot:null,style:'house',category:'bun',light:false,tab:'order',key:'',toast:false,cheese:'hot',inspect:-1,pantry:null,check:false};
}
export function firstStation(s,u){
 const k=s.k;
 if(!k)return;
 if(s.ticket&&u.key!==s.day+'/'+s.ticket.id){
  u.key=s.day+'/'+s.ticket.id;u.lot=s.ticket.lot;u.style=s.ticket.style;
  if(u.style==='fire'&&!k.pans.some(Boolean))u.i=2;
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
function request(r){
 const {id,kind,detail,need,plated,working,done}=r;
 const hot=kind==='cheese',busy=!done&&working>0;
 const state=done?'Check':busy?(hot?'Flame':kind==='bun'?'ArrowUpFromLine':'Clock'):'Plus';
 const count=hot?'装盘 '+plated+' / '+need+(working?' · 煎台 '+working:''):detail;
 const status=busy&&!hot?kind==='bun'?'取面包':kind==='side'?'制作中':'':'';
 const cue=done?'已装盘':busy?'查看进度':kind==='side'?'准备配餐':'添加';
 return b('quick/'+id,dot(id)+'<span>'+labels[id]+(need>1?' × '+need:'')+(count?'<small>'+count+'</small>':'')+'</span>'+
  (status?'<em>'+status+'</em>':'')+ico(state,16),'','request '+(hot?'cheese-ask ':'')+(done?'checked':busy?'working':''),false,labels[id]+'　'+cue);
}
function receipt(s,u,v){
 const t=s.ticket;
 if(!t)return '<div class="stub"><div class="check-head"><b>TASTE TEST</b>'+ico('ChefHat',30)+'</div><h2>打样试煎</h2>'+
  '<p>自选肉馅和做法。先放面包底，煎好肉饼再装盘品尝。</p><p>试煎消耗实际库存，结果会记入日志。</p>'+
  tip('点烤位切换，双击或按 Q 拉近。用探针测温，火候自己掌握。','Thermometer')+'</div>';
 const guest=people[t.person],source=s.lots.find(x=>x.id===t.lot);
 const ready=v.placed>=t.patties;
 const state='装盘 '+v.placed+' / '+t.patties+(v.working?' · 煎台 '+v.working:'');
 const note=s.takeaway?'<div class="slip-wish">外送 · '+depot(s.takeaway.site).name+'　配齐后装盒</div>':t.letter?brief(t):t.group?'<div class="slip-wish">车队 '+t.group+' 份 · 先做一份，75 分验收</div>':t.matchingHouse?'<div class="slip-wish">熟客招牌 · 餐费已含 $4 加价</div>':'';
 const fillings=v.rows.filter(r=>r.kind!=='side'),sides=v.rows.filter(r=>r.kind==='side');
 return `<div class="stub">
  <div class="check-head"><b>点菜单 <span>№ ${String(t.id+1).padStart(2,'0')}</span></b>
   <span class="wait">${ico('Clock',14)} <span id="waited"></span></span></div>
  <div class="guest"><h2>${guest.name}<small>${t.repeat?'熟客 · ':''}${traits[guest.trait]}</small></h2><strong>${money(t.price)}</strong></div>
  ${note}
  ${t.air?airStub(s,u):t.surprise?tip('汉堡由你搭配，配餐按单准备。','ChefHat'):`<button class="meat-order ${ready?'checked':v.working?'working':''}" data-c="selectOrder" title="选择小票上的肉馅和做法">
   <div>${ico('Beef',18)}<b>${styles[t.style].name} × ${t.patties}</b>${ico(ready?'Check':'ChevronRight',17)}</div>
   <span>${esc(t.lotName)} · ${esc(t.lot)} · ${source?.form?.g??styles[t.style].g} g/块</span>
   <small>${state}</small>${balance(source,t.style)}</button>`}
  ${fillings.length?'<div class="slip-section"><b>汉堡</b><span>'+(t.cheese?'点配料添加':'不加芝士')+'</span></div><div class="want">'+fillings.map(request).join('')+'</div>':''}
  ${sides.length?'<div class="slip-section"><b>配餐</b><span>已上托盘 '+(sides.length-v.sides.length)+' / '+sides.length+'</span></div><div class="want sides-want">'+sides.map(request).join('')+'</div>':''}
  ${serverSlip(s)}
  <div class="check-foot">${b('auditSlip','核对 <b>'+v.done+' / '+v.total+'</b>','ClipboardCheck','clear tiny')}
  ${b('refuse','谢绝','','clear tiny')}</div>
 </div>`;
}
function assembled(s,v){
 const k=s.k;
 const line=x=>x.type==='meat'?esc(x.name)+' '+x.g+' g'+(x.cheese?' + '+labels[x.cheese]:''):x.type==='top'?'面包盖':labels[x.type]+(x.amount==='light'?' · 少量':'');
 const headline=s.ticket?.air&&v.ready&&airWarning(s)?'待选口味':v.ready?v.top?'食材齐了':s.state==='tasting'?'可品尝':'可盖面包':v.extra.length?'核对配方':v.bread?'待装 '+(v.total-v.done)+' 份':'待放面包底';
 const layers=k.stack.map((x,i)=>'<span><i>'+String(i+1).padStart(2,'0')+'</i>'+line(x)+'</span>');
 return `<div class="plated">
 <div class="bar-title">${ico('Layers3',17)} 装配盘 <b>${headline}</b></div>
 ${layers.length?'<div class="layer-list">'+layers.join('')+'</div>':'<p>'+(k.toast?'从烘架取回面包底。':v.custom?'从配料里选一只面包。':'点小票上的面包，放底或送上烘架。')+'</p>'}
 ${k.sides.length?'<p class="sides">'+ico('CupSoda',15)+'　'+k.sides.map(line).join(' · ')+'</p>':''}
 ${v.extra.length?'<p class="wrong">'+v.extra.join(' · ')+'</p>':''}
 <div class="bar plateExtras">${k.stack.some(x=>x.type==='meat')?b('probeStack','测中心温度','Thermometer','tiny'):''}${k.sides.length?b('removeSide','撤配餐','','tiny'):''}</div>
 </div>`;
}
function stations(s,u){
 return '<div class="stations">'+s.k.pans.map((p,i)=>b('slot/'+i,
  '<em>'+(i+1)+'</em><span>'+['左铁板','右铁板','炭烤网'][i]+'<small>'+(p?p.lid?'已加盖':p.cheese?labels[p.cheese]:esc(p.name):'空位')+'</small></span>','',(i===u.i?'active ':'')+(p?'occupied':''))).join('')+'</div>';
}
function heat(s,u){
 const k=s.k,grill=u.i===2,value=grill?k.coal:k.heat;
 return '<div class="heat">'+ico('Flame',19)+'<span>'+(grill?'炭火':'双板')+'</span>'+
  [0,1,2,3,4,5].map(n=>b('heat/'+n,n||'关','',n===value?'power':'' )).join('')+'</div>';
}
function tools(s,u,v){
 const k=s.k,p=k.pans[u.i];
 const lot=s.lots.find(l=>l.id===u.lot);
 if(lot?.form)u.style=lot.form.style;
 const lots=s.lots.map(v=>opt(v.id,v.id+' '+v.name+' · '+(v.form?packCount(v)+' 块':v.grams+' g'),u.lot)).join('');
 const recipes=entries(styles).filter(([id])=>!lot?.form||id===lot.form.style).map(([id,v])=>opt(id,v.name+' · '+(lot?.form?.g??v.g)+'g',u.style)).join('');
 const style=styles[u.style],weight=lot?unit(lot,u.style):style.g;
 const key=v=>'<kbd>'+v+'</kbd>';
 const stock=(l,mode)=>l?.id===s.ticket?.lot&&mode===s.ticket?.style&&!v.custom?'<div class="same-batch">'+balance(l,mode)+'</div>':balance(l,mode);
 const selected=p?s.lots.find(l=>l.id===p.lot):lot;
 const stockInfo=stock(selected,p?.style||u.style);
 const cheese=p?.cheese?labels[p.cheese]:'';
 const method=p?styles[p.style]:style;
 const facts=p?esc(p.lot)+' · '+p.g+' g · 翻面 '+p.flips+' 次'+(cheese?' · '+cheese:''):'';
 return '<div class="grill"><div class="bench-title">'+ico('Flame',17)+' 煎台 <small>'+(u.i===2?'炭火独立调节':'左右共用火力')+'</small></div>'+stations(s,u)+heat(s,u)+(p?
  '<div class="on-heat"><div class="bar-title"><span>'+esc(p.name)+' · '+method.name+'</span>'+ib('discard','Trash2','丢弃这块肉饼','tiny clear')+'</div>'+
  '<div class="meat-details">'+facts+'</div>'+stockInfo+'</div>'+
  '<div class="bar main-tools">'+b('flip','翻面'+key('F'),'FlipVertical2','hot')+b('lift','装盘'+key('R'),'HandPlatter','prime')+'</div>'+
  bar(b('press',p.pressed?'已压':'压肉','ArrowDownToLine','',p.pressed||p.lid,'压肉 (P)'),b('lid',p.lid?'揭盖':'加盖','CookingPot',p.lid?'selected':'',false,p.lid?'揭盖 (L)':'加盖 (L)'),b('probe','测温','Thermometer','',false,'手动测温 (T)'))+
  '<div class="seasoning"><span>调味</span>'+
   b('season/salt','海盐 <b>'+p.salt+'</b>','',p.salt?'flavoured':'',p.lid||p.salt>=5,'加海盐 (S)')+
   b('season/black','黑胡椒 <b>'+p.pepper+'</b>','',p.pepper?'flavoured':'',p.lid||p.pepper>=5,'加黑胡椒 (B)')+
   b('season/onion','洋葱丝'+(p.onions?ico('Check',14):''),'',p.onions?'flavoured':'',p.onions||p.lid||!s.stock.onion)+'</div>':
  '<div class="choose-meat"><label><span>牛肉</span><select id="lot">'+lots+'</select></label>'+
  '<label><span>做法</span><select id="style">'+recipes+'</select></label>'+
  '<small>'+style.info+'</small>'+stockInfo+'</div>'+
  b('drop','下肉 · '+weight+' g'+key('F'),'Flame','hot full',!lot||!portions(lot,u.style)))+
  (u.inspect<0?'<small class="hand-tools">'+(p?'长按压肉 · 上划翻面 · 拖动移锅':'点选烤位 · 双击近看')+'</small>':'')+'</div>';
}
function toppings(s,u,v){
 const cat=u.category,expand=u.pantry??v.custom;
 const options=entries(pantry[cat]).map(([id,label])=>{
  const wanted=v.rows.find(r=>r.id===id);
  return b('item/'+id,dot(id)+'<span>'+label+'</span>'+(wanted&&!wanted.done?' <i title="小票需要">'+ico('Star',13)+'</i>':'')+'<small>'+s.stock[id]+'</small>','','supply',s.stock[id]<1);
 }).join('');
 const extra=cat==='bun'?bar(b('toastMode/off','直接放底','',!u.toast?'selected':''),b('toastMode/on','送烘架','',u.toast?'selected':'')):
  cat==='cheese'?bar(b('cheeseMode/hot','铺到肉饼','',u.cheese==='hot'?'selected':''),b('cheeseMode/cold','冷放夹层','',u.cheese==='cold'?'selected':'')):
  cat==='sauce'?bar(b('amount/normal','标准量','',!u.light?'selected':''),b('amount/light','少量','',u.light?'selected':'')):'';
 return '<div class="toppings '+(expand?'expanded':'')+'">'+
  '<button class="bench-title" data-c="shelf" aria-expanded="'+expand+'">'+ico('Salad',18)+' 自选配料 <small>'+(expand?'收起':'加量或修改搭配')+ico('ChevronDown',15)+'</small></button>'+
  tabs(tabsOf,cat,'category')+'<div class="supply-items">'+extra+'<div class="supply-list">'+options+'</div></div></div>';
}
function basket(k){
 return '<div class="baskets">'+(k.toast?'<div><span>烘架 · '+labels[k.toast.type]+'</span>'+b('takeToast','取面包','ArrowUpFromLine','tiny prime')+ib('binToast','Trash2','丢弃面包','tiny clear')+'</div>':'')+'</div>';
}
function audit(v,tasting){
 const missing=v.missing.length?'<p>缺 '+v.missing.join('、')+'</p>':'';
 const extra=v.extra.length?'<p>'+v.extra.join(' · ')+'</p>':'';
 return '<div class="pass-check'+(v.ready?' complete':'')+'">'+
  '<div>'+ico(v.ready?'CheckCircle2':'ClipboardList',17)+' '+(v.ready?'用料已齐':'出餐核对')+ib('dismissCheck','X','收起核对','clear tiny')+'</div>'+
  missing+extra+(v.ready?'<p>'+(v.top?'已盖面包。':tasting?'':'请盖上面包。')+'火候请自行确认。</p>':v.top&&(!v.sides.length||v.missing.length>v.sides.length||v.extra.length)?'<p>点「揭面包」可以继续加料。</p>':'')+'</div>';
}
function finishButtons(s){
 const k=s.k,top=k.stack.at(-1)?.type==='top',tasting=s.state==='tasting',meat=k.stack.some(x=>x.type==='meat');
 return '<div class="finish">'+
  ib('clear','Trash2','清空装配盘和配餐','clear')+
  b('undo',top?'揭面包':'撤一层','Undo2','line-btn',!k.stack.length)+
  b('close',top?'已盖好':'盖面包','Sandwich','line-btn',top||!meat)+
  b('deliver',tasting?'品尝':s.takeaway?'装盒出发':'出餐','HandPlatter','hot',tasting?!meat:!top)+'</div>';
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
 const k=s.k,v=slip(k,s.ticket);
 const prompt=s.ticket?.air&&v.ready?(airWarning(s)?'核对故事口味':'故事口味已齐'):v.ready?'用料已齐':v.extra.length?'用料有差异':v.sides.length&&v.top?'缺 '+v.sides.length+' 份配餐':'已装 '+v.done+' / '+v.total;
 const head=  '<span class="kclock">'+ico('Clock',18)+' <b id="dinnerTime">'+clock(s.minute)+'</b></span><span class="register">'+money(s.money)+'</span>';
 return `<section id="counter" class="counter tab-${u.tab} ${u.inspect>=0?'zoomed':''}">
  <header class="service">
   <span class="sign">SUNSET <i>★</i> RANGE</span>
   <span class="courses">${s.takeaway?'镇外午餐':s.state==='tasting'?'试煎':net?'协作第 '+s.day+' 天':'第 '+s.day+' 天'}${s.ticket&&!s.takeaway?'　'+(s.ticket.id+1)+' / '+s.today.orders+' 桌':''}</span>
   ${head}<span class="flex"></span>
   ${ib('guide','BookOpen','厨房手册','clear manual')+(net?teamButton(net):ib('pause','Pause','暂停','clear'))}
   ${b('end',net?'退出':s.takeaway?'取消外送':s.state==='tasting'?'返回':'打烊','DoorOpen','clear end')}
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
  <nav class="mobile-tabs">${tabs({order:s.ticket?'小票 <em>'+v.done+'/'+v.total+'</em>':'试煎',tools:'煎台',items:'配料',plate:'装配盘'},u.tab,'workTab')}</nav>
  <aside class="check scroll" data-scroll="order">${u.check?audit(v,s.state==='tasting'):''}${receipt(s,u,v)}${assembled(s,v)}</aside>
  <aside class="controls scroll" data-scroll="tools">${tools(s,u,v)}${toppings(s,u,v)}</aside>
  <div class="bill">
   <div class="pile">${b('audit',prompt,'ClipboardCheck','clear tiny tally '+(v.ready?'ready':v.extra.length||v.top?'alert':''),false,'核对小票和装配盘')}</div>${finishButtons(s)}
  </div>
 </section>`;
}
export function review(s,net){
 const r=s.review,v=r.trace;
 const guest=people[r.person],last=s.today.scores.length>=s.today.orders;
 const next=last?'打烊结账':'接待下一桌';
 return dialog(guest.name+' · '+(r.accepted?'用餐结束':'未成交'),'TABLE '+String(s.today.scores.length).padStart(2,'0')+' · '+guest.job,
  '<div class="grade">'+starRow(r.stars)+'<span>'+r.score+' <small>/ 100</small></span></div>'+
  '<div class="table-reply">“'+spoken(r.person,replyQuote(r),'room',r.air?.extra?fieldTrack(s,(r.air.turn||1)-1)?.source||'':'')+'” '+ib('repeatVoice','Volume2','重听','clear tiny')+'</div>'+
  airPrize(s,net)+signatureLine(r)+reviewStory(s,r)+'<div class="review-note">'+r.notes.map(esc).join('<br>')+'</div>'+
  (r.sideNotes?.length?'<div class="side-feedback">'+r.sideNotes.map(esc).join('<br>')+'</div>':'')+
  (v?'<div class="dish-origin"><b>'+esc(v.name)+' · '+styles[v.style].name+'　'+v.grams+' g</b><small>'+breeds[v.breed].name+'　'+esc(v.source)+'<br>熟成 '+v.age+' 天　含脂 '+v.fat+'%　绞盘 '+v.grind+' mm'+(v.formed?'<br>手工制饼 · '+v.mm+' mm · '+esc(v.batch):'')+(v.finish?'<br>主牧地 '+fieldLine(v.finish):'')+(v.order?'<br>'+esc(v.order)+'　出栏 '+v.animalKg+' kg · 牧场品质 '+v.grade:'')+'</small></div>':'')+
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
 serverFrame(s);
 if(s.ticket?.air&&(s.k.stack.some(item=>item.melt!=null)||s.k.pans.some(item=>item?.cheese)))refreshTaste(s,document.querySelector('.tasting-slip'));
 if(s.ticket)set('waited',s.takeaway?'余 '+duration(s.ticket.patience-s.k.time):duration(s.k.time-s.ticket.time));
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
 if(t?.air&&orderOps.has(op))return airControls(app,op,id);
 const moveTab=key=>{u.tab=key};
 const pickTab=key=>{u.category=key;u.pantry=true;moveTab('items')};
 if(op==='workTab')moveTab(id);
 else if(op==='shelf'){
  u.pantry=!(u.pantry??(!t||t.surprise));moveTab(u.pantry?'items':'tools');
 }else if(op==='audit'||op==='auditSlip'||op==='dismissCheck'){
  u.check=!u.check;moveTab('order');
 }
 else if(op==='slot'){u.i=Number(id);if(u.inspect>=0)u.inspect=u.i;moveTab('tools')}
 else if(op==='category')pickTab(id);
 else if(op==='amount')u.light=id==='light';
 else if(op==='toastMode')u.toast=id==='on';
 else if(op==='cheeseMode')u.cheese=id;
 else if(op==='heat')return doIt(op,{grill:i===2,value:Number(id)});
 else if(op==='selectOrder'){
  if(t){
   u.lot=t.lot;u.style=t.style;
   const match=x=>x&&x.lot===t.lot&&x.style===t.style;
   const slot=k.pans.findIndex(match);
   const missing=t.patties-k.stack.filter(match).length-k.pans.filter(match).length;
   if(missing>0&&k.pans.includes(null)){
    if(t.style==='fire'&&!k.pans[2])u.i=2;
    else if(p)u.i=k.pans.findIndex(x=>!x);
   }else if(slot>=0)u.i=slot;
   if(u.inspect>=0)u.inspect=u.i;
   moveTab('tools');
  }
 }else if(['inspect','burger','backZoom'].includes(op)){
  const x=op==='inspect'?i:op==='burger'?4:-1;
  u.inspect=u.inspect===x?-1:x;
 }else if(op==='item'||op==='quick'){
  const cat=section(id),quick=op==='quick';
  const add=(action,props)=>doIt(action,{...props,quick});
  if(quick&&cat!=='cheese'&&itemCount(k,id).plated){
   return app.toast(labels[id]+'已装盘，已跳过重复添加');
  }
  if(cat==='bun'){
   if(k.toast&&k.toast.type===id&&quick)return doIt('takeToast');
   const toast=id!=='wrap'&&(quick?(t.toast==='light'||t.toast==='dark'):u.toast);
   return add(toast?'toast':'add',{id});
  }
  if(cat==='side'){
    if(isDrink(id))return chooseBay(app,'drink',id);
    if(hotSides.includes(id))return chooseBay(app,'fry',id);
    return add('side',{id});
  }
  if(cat==='cheese'&&quick&&t&&!t.surprise){
   const counts=cheeseStatus(k,id);
   if(counts.plated>=t.patties)return app.toast('盘中已有足够的'+labels[id]+'。额外加量请用自选配料。');
   const onGrill=k.pans.findIndex(x=>x?.cheese===id);
   if(onGrill>=0&&counts.pans+counts.plated>=t.patties){
    u.i=onGrill;if(u.inspect>=0)u.inspect=onGrill;
    moveTab('tools');app.toast('芝士在 '+(onGrill+1)+' 号烤位，随肉饼装盘');
   }else{
    const accepts=x=>x&&!x.cheese&&!x.lid&&x.lot===t.lot;
    const slot=accepts(p)?i:k.pans.findIndex(accepts);
    if(slot<0&&k.pans.some(x=>x?.lid&&!x.cheese&&x.lot===t.lot))return app.toast('先揭开锅盖，再铺芝士。');
    if(slot>=0)return add('season',{i:slot,id});
    return add('add',{id});
   }
  }else if(cat==='cheese'&&(quick?!!p:u.cheese==='hot'))return add('season',{id});
  else return add('add',{id,light:quick?t.amount==='light':u.light});
 }else if(op==='removeSide'){
  const part=k.sides.at(-1);
  if(!part)return;
  return app.confirm('撤掉最后一份配餐','丢弃'+labels[part.type]+'，原料不会退回。',()=>doIt('removeSide',{i:k.sides.indexOf(part),serial:part.serial}));
 }else if(op==='probeStack')return doIt('probe',{i:-1});
 else if(op==='quickFire')return kitchenCommand(app,p?'flip':'drop');
 else if(simple.has(op)){
  const go=()=>doIt(op,{id,lot:u.lot,style:u.style});
  if(s.takeaway&&(op==='end'||op==='refuse'))return app.confirm('取消这份外送？','用掉的食材不会退回。今天还可以重新接单。',go,'取消外送');
  if(op==='end'&&app.net)return app.click('quitRoom');
  if(op==='end')return app.confirm(s.state==='tasting'?'结束试煎':'提前打烊','未出餐的食材不会退回库存。',go);
  if(op==='deliver'&&t&&!s.takeaway){
   const missing=slip(k,t).sides.map(r=>r.id);
   const warning=t.air&&airWarning(s);
   if(missing.length||warning){
    const sides=missing.length?'托盘还缺'+missing.map(id=>labels[id]).join('、')+(app.net?'。可以等队友做好后再出餐。':'。回到小票点配餐，可以继续制作。'):'';
    const detail=warning?warning+'现在出餐可正常结账，但不会收录磁带。':'';
    return app.confirm(warning?'按普通餐点结账？':'还有配餐没做好',detail+sides,()=>doIt('deliver',{partial:true}),'仍然出餐');
   }
  }
  if(op==='refuse')return app.confirm('谢绝本桌','本单记作未成交，装配盘中的食材将被清空。',go);
  if(op==='clear')return app.confirm('清空装配盘','当前盘中的汉堡与配餐将被丢弃。',go);
  if(op==='discard')return app.confirm('丢弃肉饼','移除选中烤位的肉饼，肉馅不会退回库存。',go);
  return go();
 }else return;
 // Keep the other column where it was when selecting a tab or a burner.
 app.drawCounter();
 if(['audit','auditSlip','dismissCheck','workTab'].includes(op))document.querySelector('.check')?.scrollTo(0,0);
 if(['slot','selectOrder','workTab','quick'].includes(op))document.querySelector('.controls')?.scrollTo(0,0);
 if(op==='category'||op==='shelf'&&u.pantry)document.querySelector('.toppings')?.scrollIntoView({block:'nearest'});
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
