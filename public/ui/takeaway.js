import {quoteMeal,phoneCalls,completedMeals,callers} from '../core/takeaway.js';
import {feeding,fieldLine} from '../core/grassfed.js';
import {depot,depots} from '../core/freight.js';
import {people,styles,clock} from '../core/catalog.js';
import {ingredientList} from '../core/kitchen.js';
import {locals} from '../core/community.js';
import {button as b,ico,iconBtn as ib,dialog,kv,money,tip,esc,starRow} from './kit.js';
import {mapOf} from './runs.js';

export function mealLink(s){
 const o=s.today.outside;
 const note=o?depot(o.site).name+' · '+o.score+' 分　查看回执':s.minute>=930?'今天已收线 · 看送达足迹':
  phoneCalls(s).map(id=>people[depot(id).who].name).join('、')+'　15:30 截单';
 return `<button class="lunch-link" data-c="${o?'mealSlip':'calls'}">
  ${ico(o?'PackageCheck':'PhoneCall',23)}<span><b>${o?'午餐已签收':'镇外午餐 · 白天外送'}</b><small>${note}</small></span>${ico('ChevronRight',18)}</button>`;
}
function stamps(s){
 return `<div class="postage-book" aria-label="送达足迹">${depots.map(d=>{
  const log=s.deliveries?.[d.id];
  return `<span class="${log?'inked':''}" title="${d.name}${log?' · 最高 '+log.best+' 分':''}">${d.code}</span>`;
 }).join('')}</div>`;
}
function current(app){
 const s=app.game,calls=phoneCalls(s);
 const id=calls.includes(app.lunchSite)?app.lunchSite:calls.find(k=>!quoteMeal(s,k).error)||calls[0];
 const a=quoteMeal(s,id),q=a.options.some(l=>l.id===app.lunchLot)?quoteMeal(s,id,app.lunchLot):a;
 return {s,id,calls,...q};
}
export function callsBoard(app){
 const {s,id,calls,q,options,lot,offer,t,grams,error}=current(app);
 const d=depot(id),p=people[d.who],feed=feeding(s,lot);
 const close=s.minute>=930;
 const tabs=calls.map(k=>{
  const spot=depot(k),caller=people[spot.who];
  return `<button class="caller ${k===id?'active':''}" data-c="callView/${k}" aria-pressed="${k===id}">
    <b>${caller.name}${s.deliveries?.[k]?ico('Check',15):''}</b><small>${spot.name}</small></button>`;
 }).join('');
 const desc=`<div class="callers">${tabs}</div>
 <section class="phone-note" style="--station:#${locals[d.who].color.toString(16).padStart(6,'0')}">
  <div><b>${p.job}　${p.name}</b><span>${d.code}　${d.name}</span></div>
  <p>「${callers[id][0]}」</p>
 </section>
 <div class="lunch-tray">
  <div><b>${styles[q.style].name} × ${q.patties}</b><strong>${t?money(t.price):''}</strong></div>
  <small>${ingredientList(q).join(' · ')}</small>
  ${options.length?`<div class="meat-select">${options.map(l=>b('callLot/'+l.id,esc(l.name)+' · '+esc(l.id),null,'tiny '+(l===lot?'selected':''))).join('')}</div>
  <small>取用 ${grams} g · 这批余 ${lot.grams-grams} g${feed?' · '+fieldLine(feed):''}</small>`:''}
 </div>
 <div class="dispatch-map lunch-map">${mapOf(d.east,[id],false,false,[],true)}
 <div><span>${d.east?'东':'西'}线　${offer.metres} m　·　至少 ${offer.need} L</span><span>配送 +${money(offer.fee)}</span></div></div>
 ${error?tip(error,'AlertTriangle'):tip('先按小票煎好、装盒，再自己开车。湿度到 60% 就透气一会儿，别让餐盒降到 60°C 以下。','Wind')}
 <div class="lunch-count"><b>送达足迹　${completedMeals(s)} / 12</b><span>每天可送一餐，不占货运和晚市名额</span></div>${stamps(s)}`;
 const go=offer.need>s.fuel?'gas':!lot?'prep':s.hygiene<20||s.dishes>11||s.condition<10?'sink':'road';
 return dialog(close?'今天的来电':'镇外午餐','ROUTE 07 · '+clock(s.minute)+'　/　15:30 截单',desc,{
  icon:'PhoneCall',cls:'phone-book',dismiss:'back',
  foot:b('back','返回','ArrowLeft')+(error&&!close?b('lunchShop/'+go,({gas:'去车库',prep:'去制饼',sink:'去水槽',road:'去集市'})[go],'ArrowRight','prime'):
   b('lunchOrder/'+id,error?'今天已收线':'接单下厨　'+money(t.price+offer.fee),'Flame','hot',!!error))
 });
}
export function callCommand(app,op,id){
 if(app.net||app.scene!=='field'||app.game.today.route||app.game.outing)return;
 if(op==='mealSlip'&&app.game.today.outside)return app.open('mealSlip');
 if(op==='calls'){
  if(app.game.today.outside)return app.open('mealSlip');
  app.lunchSite=app.lunchLot=null;app.audio.fx('bell');return app.open('calls');
 }
 if(app.overlay!=='calls')return;
 if(op==='callView'){app.lunchSite=id;app.lunchLot=null;app.redraw();return}
 if(op==='callLot'){app.lunchLot=id;app.redraw(true);return}
 if(op==='lunchShop'){app.clearModal();app.go(id);return}
 const m=current(app);
 if(op==='lunchOrder'&&m.lot&&m.id===id)return app.do({op,id,lot:m.lot.id});
}
export function mealSlip(s){
 const o=s.today.outside,d=depot(o.site),r=s.reviews.find(r=>r.day===s.day&&r.takeaway===d.name);
 return dialog(d.name+' · 已送达','SIGNATURE　/　'+d.code,
  '<div class="revenue">'+ico('HandPlatter',30)+'<b>+'+money(o.earned+o.fee)+'</b><small>'+people[d.who].name+'　'+o.score+' 分</small></div>'+
  (r?'<div class="hot-comment">'+starRow(r.stars)+'<p>'+esc(r.notes.join(' '))+'</p></div>':'')+
  kv('餐费 / 小费 / 配送',money(o.earned-o.tip)+' / '+money(o.tip)+' / '+money(o.fee))+
  kv('食材成本 / 用油',money(o.cost)+' / '+o.litres.toFixed(1)+' L')+
  kv('温度 / 酥脆 / 保管评分',o.heat.toFixed(1)+'°C / '+o.crisp+'% / '+o.grade)+
  (r?.trace?kv(esc(r.trace.name)+' · '+r.trace.grams+' g',r.trace.finish?fieldLine(r.trace.finish):esc(r.trace.source)):'')+
  (o.yielded?tip('礼让牛群过街，名气 +1。汤姆也收到了消息。','HandHeart'):'')+
  kv('送达足迹',completedMeals(s)+' / 12　·　这站最高 '+s.deliveries[o.site].best+' 分')+stamps(s)+
  tip('餐费计入今日营业额，配送费计入运费。17:00 仍可正常开门。','Sunset'),
  {cls:'small',dismiss:'back',foot:b('back','收好回执','Check','prime full')});
}

export function doorstepScreen(app){
 const {takeaway:a,today:{route:r}}=app.game,d=depot(a.site),p=people[d.who];
 const source=app.game.lots.find(l=>l.id===a.lot);
 const opened=a.opened,count=a.box.stack.filter(v=>v.type==='meat').length;
 return `<section class="doorstep">
  <header class="glass">
   <div><small>${d.code}　/　${d.name}</small><b>${p.name}　<span>${p.job}</span></b></div>
   <p>${opened?'「这就开吃。谢谢你特地跑这一趟！」':'「一路辛苦了。搁在桌上吧！」'}</p>
  </header>
  ${ib('pause','Menu','暂停','glass')}
  <div class="handover glass">
    <div><b>${opened?esc(a.box.stack.find(v=>v.type==='meat').name)+' × '+count:'热餐送达'}</b>
     <small>${opened?esc(source.source)+' · 向上推餐盘':r.temperature.toFixed(1)+'°C　面包酥脆 '+Math.round(r.condition)+'%'}</small>
    </div>
    ${b(opened?'pushMeal':'unbox',(opened?'递给'+p.name:'打开餐盒')+' <kbd>E</kbd>',opened?'HandPlatter':'Package','hot')}
  </div>
 </section>`;
}
export function pushPlate(app,f){
 const h=app.handing;
 if(h&&app.game.takeaway?.opened&&!h.sent)h.slide=Math.max(0,Math.min(f,1));
}
export function passMeal(app){
 const h=app.handing;
 if(h&&app.game.takeaway?.opened&&!h.sent){h.sent=true;h.time=0;h.from=h.slide;app.audio.fx('bale')}
}
export function handoverFrame(app,dt){
 const h=app.handing;
 if(!app.overlay&&h.sent){
  h.time+=dt;
  const f=Math.min(1,h.time*1.83);
  h.slide=h.from+(1-h.from)*f*f*(3-2*f);
 }
 app.stage.handover(app.game,dt,h);
 if(!app.overlay&&h.sent&&(!app.prefs.motion||h.time>1.05)){
  h.sent=false;app.do({op:'handMeal'});
 }
}
