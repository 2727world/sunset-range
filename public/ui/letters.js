import {mealExtra,tableGuest} from '../core/outposts.js';
import {highland} from '../core/country.js';
import {patrons,todaysLetters,draft,letterLots,quoteLetter} from '../core/letters.js';
import {people,pantry,styles,breeds,labels,idName} from '../core/catalog.js';
import {button as b,esc,ico,field,opt,tip,title,money} from './kit.js';

const print=['HandHeart','Truck','Beef','Timer','Flame','Camera','Settings2','NotebookPen'];
const glyph=id=>print[Object.keys(patrons).indexOf(id)];
const dollars=v=>'$'+v.toFixed(2);
const score=s=>Object.keys(s.postcards||{}).length;
function badge(id,lit=true){
 return '<i class="route-seal'+(lit?' marked':'')+'">'+ico(glyph(id),23)+'</i>';
}
export function mailButton(s){
 const a=s.today.letter;
 if(a){
  const q=quoteLetter(s,a);
  return '<div class="reserved">'+badge(a.id)+'<div><b>首桌 · '+esc(a.title)+'</b><small>'+people[a.id].name+
   ' · '+(q.error?'原料有变，点开调整':esc(a.lot)+' · '+q.grams+' g · 额外 '+money(q.bonus))+
   '</small></div>'+b('inbox','查看','ChevronRight','tiny')+'</div>';
 }
 const ids=todaysLetters(s);
 return '<button class="postbox" data-c="inbox"><span class="mail-label">'+ico('Send',23)+'</span><span><strong>食客来信 <small>可选 · '+score(s)+' / 8 枚印章</small></strong>'+
  '<small>' +(tableGuest(s)?highland(s.today.porch).title+' · '+people[tableGuest(s)].name+'的便签，盖章多 $6':ids.map(id=>people[id].name+'的'+styles[patrons[id].style].name).join('　或　'))+'</small></span>'+ico('ChevronRight',19)+'</button>';
}
const description=q=>[q.bun,q.cheese,q.veg,q.sauce].map(k=>labels[k]).join(' · ');
const choose=(s,a,key,label,group,blocked='')=>field(label,'<select id="mail-'+key+'">'+
 Object.keys(pantry[group]).filter(id=>id!==blocked).map(id=>opt(id,labels[id]+(s.farm.produce[id]?.length?' · 自种':!s.stock[id]?' · 缺货':''),a[key])).join('')+'</select>');
function album(s,u){
 const list=Object.values(s.postcards||{}).sort((a,b)=>b.day-a.day);
 return title('我的招牌',score(s)+' / 8 枚印章')+
  '<div class="stamp-row">'+Object.values(patrons).map(p=>'<span>'+badge(p.id,!!s.postcards?.[p.id])+'<small>'+people[p.id].name+'</small></span>').join('')+'</div>'+
  '<p class="caption">每枚印章都会在七号街挂起一面彩旗。集齐 4 / 8 种印章可分别获得 $12 / $28。招牌可以再上黑板，原价外加 $4。还原原来的品种与孔径，可以多得 $3 小费。</p>'+
  list.map(v=>'<div class="saved-special"><div><strong>'+esc(v.title)+'</strong>　'+people[v.id].name+' · 最高 '+v.best+' 分 · '+v.visits+' 次'+
   '<small>'+breeds[v.breed].name+' · '+v.grind+' mm · '+styles[patrons[v.id].style].name+'<br>'+description(v)+'</small></div>'+
   b('rerun/'+v.id,'挂回黑板','RotateCw','tiny '+(u.mail.id===v.id&&u.mail.rerun?'selected':''))+'</div>').join('');
}
const titleError=name=>!name?'请给招牌取个名字。':idName(name,12)!==name?'招牌名限 12 字，不能包含尖括号或控制字符。':'';
export function letters(s,u,net){
 const a=u.mail,p=patrons[a.id],guest=people[a.id];
 const lotList=letterLots(s,a.id);
 const error=titleError(a.title);
 const q=quoteLetter(s,error?{...a,title:p.title}:a),v=s.today.letter,rerun=a.rerun;
 // A team-mate may have used or unlisted the original tray while this
 // draft was open. Never display a different batch as if it were selected.
 const stale=lotList.length&&!lotList.some(l=>l.id===a.lot);
 const cost=q.error?tip(q.error,'AlertTriangle')+'<div class="bar">'+b('go/prep','去制饼','Beef','slim')+b('market/stock','补配料','ShoppingBasket','slim')+'</div>':
   '<div class="quote-slip"><div>牛肉 <b>'+q.grams+' g</b></div><div>领料 <b>'+dollars(q.cost)+'</b></div><div>标价 <b>'+money(q.price)+'</b></div></div>';
 return '<section class="letter-page">'+
  '<div class="postmark"><span>ROUTE 07　/　DINER MAIL</span><strong>一天一桌，给熟客设计一款汉堡</strong></div>'+
  '<div class="letter-pair">'+todaysLetters(s).map(id=>{
    const p=patrons[id],selected=id===a.id&&!rerun;
    return '<button class="envelope'+(selected?' selected':'')+'" data-c="readLetter/'+id+'" aria-pressed="'+selected+'">'+
    badge(id,selected)+'<span><b>'+people[id].name+(mealExtra(s,id)?' · 牧站':'')+'　<small>+$'+(p.tip+mealExtra(s,id))+'</small></b><small>'+styles[p.style].name+(p.patties?' × 2':'')+' · '+p.grade+' 分</small></span></button>';
  }).join('')+'</div>'+
  '<article class="wish-paper"><b>'+guest.name+' / '+guest.job+(mealExtra(s,a.id)?' · '+highland(s.today.porch).title+'便签，多 $6':'')+(rerun?' · 重温招牌':'')+'</b><p>“'+p.line+'”</p>'+
   '<strong>'+ico('Star',15)+' '+p.wish+' · '+p.grade+' 分</strong></article>'+
  (s.today.group?tip('想邀请食客，请先在菜单取消团餐。两种预订都占用首桌。','Info'):'')+
  (v?'<div class="bar">'+b('cancelMail','取消预订「'+esc(v.title)+'」','X','slim full',!!net?.seat)+'</div>':'')+
  (rerun?title('重做「'+esc(a.title)+'」',people[a.id].name)+'<p class="caption">'+description(a)+'</p>':
   field('招牌名','<input id="mail-title" maxlength="12" value="'+esc(a.title)+'" aria-describedby="mail-error" aria-invalid="'+!!error+'" autocomplete="off">')+
   '<small id="mail-error" role="status">'+error+'</small>')+
  field('选择牛肉','<select id="mail-lot">'+(stale?'<option value="" selected disabled>原批次不可用，请重新选择</option>':'')+(lotList.map(l=>opt(l.id,l.id+' · '+(l.own?'自养':'外采')+breeds[l.breed].name+' · '+l.grind+' mm · '+l.grams+' g',a.lot)).join('')||opt('','暂无符合要求的肉饼',''))+'</select>')+
  (rerun?'':'<div class="pairings">'+(p.bun?field('面包','<b>'+labels[p.bun]+'</b>'):choose(s,a,'bun','面包','bun'))+
   choose(s,a,'cheese','芝士','cheese',a.id==='ben'?'cheddar':'')+choose(s,a,'veg','配菜','veg')+choose(s,a,'sauce','酱料','sauce')+'</div>')+
  cost+'<p class="caption">开店后先做这桌。配齐小票，达到客人的口味和评分就能盖章'+(q.error?'':'，额外小费 '+money(q.bonus))+'。用自种配菜再加 $3。未盖章也按普通出餐结算。</p>'+
  (net?.seat?tip('由房主决定邀请，下厨时全员协作。','Users'):'')+
  album(s,u)+'</section>';
}
export function mailFooter(s,u,net){
 const a=u.mail;
 return b('closeMail','返回菜单','ArrowLeft','')+b('sendMail',net?.seat?'等待房主':s.today.letter?'更新首桌':'预订首桌','Send','prime',!!net?.seat||!!quoteLetter(s,a).error);
}
export function mailInput(s,u,id,v){
 if(!u.mail)return;
 const key=id.slice(5);
 if(!['title','lot','bun','cheese','veg','sauce'].includes(key))return;
 u.mail[key]=v;
 if(key==='title'){
  u.mail.title=v.trim();
  const error=titleError(u.mail.title);
  const msg=document.getElementById('mail-error');
  if(msg)msg.textContent=error;
  document.getElementById('mail-title')?.setAttribute('aria-invalid',String(!!error));
  const btn=document.querySelector('[data-c="sendMail"]');
  if(btn&&!btn.textContent.includes('等待房主'))btn.disabled=!!quoteLetter(s,u.mail).error;
  return;
 }
 return 'reload';
}
export function mailCommand(app,op,id){
 const {ranch:u,game:s}=app;
 if(op==='inbox')u.mail=s.today.letter?{...s.today.letter}:draft(s,todaysLetters(s)[0]);
 if(op==='closeMail')u.mail=null;
 if(op==='readLetter'||op==='rerun')u.mail=draft(s,id,op==='rerun');
 if(op==='sendMail'||op==='cancelMail'){
  const cancel=op==='cancelMail',a=cancel?{id:'cancel'}:u.mail;
  if(!a)return;
  if(!cancel){
   a.title=a.title.trim();
   const q=quoteLetter(s,a);
   if(q.error)return app.toast(q.error,true);
  }
  u.mail=null;
  return app.do({op:'invite',...a},cancel?'已取消首桌邀请':'已写上黑板，开店后先做「'+a.title+'」');
 }
 app.redraw(false);
}
export function brief(t){
 const p=patrons[t.person];
 return '<div class="slip-wish"><b>'+ico('Star',15)+esc(t.letter)+' · +$'+t.bonus+'</b><span>'+p.wish+' · '+p.grade+' 分</span></div>';
}
export function signatureLine(r){
 if(!r.letter)return '';
 return '<div class="stamp-result'+(r.stamp?' success':'')+'">'+badge(r.person,!!r.stamp)+'<div><b>「'+esc(r.letter)+'」'+(r.stamp?'成为店内招牌':'未获印章')+'</b><small>'+
 (r.stamp?'额外 $'+r.bonus+' 已计入小费，下次可在食客来信里再上黑板。':'下次轮到这位食客时，可以重新邀请。')+'</small></div></div>';
}
