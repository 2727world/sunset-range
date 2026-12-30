import {handlesDrinks,pendingDrink,heldCup,staffAt,staffLine} from '../core/staff.js';
import {cupLevel} from '../core/sides.js';
import {labels,clock} from '../core/catalog.js';
import {drinks,isDrink,cuts,iceNames,sizes,saltNames,hotSides,sideText} from '../core/sides.js';
import {button as b,iconBtn as ib,ico,tabs,set,duration} from './kit.js';

const group=(...args)=>'<div class="bay-row">'+args.join('')+'</div>';
const line=(name,value)=>'<div class="bay-label">'+name+' <span>'+value+'</span></div>';
const hasItem=(k,id)=>k.sides.some(v=>v.type===id);
const choice=(id,txt,on,disabled=false)=>b(id,txt,'',on?'selected':'',disabled);
export function chooseBay(app,key,id){
 const u=app.station,k=app.game.k;
 app.releasePour?.();
 u.bay=key==='grill'?null:key;u.inspect=-1;
 if(key==='drink')u.flavour=k.cup?.type||(isDrink(id)?id:app.game.ticket?.sides.find(v=>isDrink(v)&&!hasItem(k,v))||u.flavour);
 if(key==='fry')u.fryType=k.fryer?.type||(hotSides.includes(id)?id:app.game.ticket?.sides.find(v=>hotSides.includes(v)&&!hasItem(k,v))||u.fryType);
 app.drawCounter(false);
}
export function bayActions(app,op,id){
 const u=app.station,s=app.game,k=s.k;
 switch(op){
  case 'bay':return chooseBay(app,id);
  case 'size':u.size=id;break;
  case 'flavour':
   if(k.cup)return app.do({op:'slideCup',id,serial:k.cup.serial});
   u.flavour=id;break;
  case 'cut':u.cut=id;break;
  case 'fryType':u.fryType=id;break;
  case 'loadFry':return app.do({op:'side',id:u.fryType,cut:u.cut});
  case 'loadCup':return app.do({op:'side',id:u.flavour,size:u.size});
  case 'dial':return app.do({op:'oil',value:({155:180,180:195,195:155})[k.oil.set]});
  case 'oil':case 'ice':return app.do({op,value:+id});
  case 'lower':case 'raise':case 'shake':case 'sprinkle':case 'takeSide':case 'cap':return app.do({op});
  case 'removePortion':{
   const part=k.sides[+id];if(!part)return;
   return app.confirm('撤掉这份配餐','丢弃这份'+labels[part.type]+'，食材不会退回。',()=>app.do({op:'removeSide',i:+id,serial:part.serial}));
  }
  case 'binSide':case 'binCup':{
   const part=op==='binSide'?k.fryer:k.cup;if(!part)return;
   return app.confirm('重新做这份配餐','这一份将丢弃，原料不会退回。',()=>app.do({op,serial:part.serial}));
  }
  case 'topUp':
  case 'pourHandle':return;
  default:return;
 }
 app.drawCounter();
}
export function shortcutBay(k){
 return '<div class="side-dock">'+
 b('bay/fry','炸炉'+(k.fryer?(k.fryer.down?' · 锅中':' · 在篮'):''),'CookingPot','glass '+(k.fryer?.down?'busy':''))+
 b('bay/drink','饮料'+(k.cup?' · 有杯':''),'CupSoda','glass')+'</div>';
}
function fryer(s,u){
 const k=s.k,f=k.fryer,kind=f?.type||u.fryType;
 const stock=s.stock[kind];
 const step=!f?'01　选择配餐':!f.turns?'02　放下炸篮':f.down?'03　看颜色提篮':'04　沥油与调味';
 return line(step,'<b id="thermostat"></b>')+
  group(...[155,180,195].map(v=>choice('oil/'+v,v+'°C',v===k.oil.set)))+
  (!f?group(...hotSides.map(id=>choice('fryType/'+id,labels[id],kind===id)))+
    (kind==='fries'?group(...Object.entries(cuts).map(([id,name])=>choice('cut/'+id,name,u.cut===id))):'')+
    b('loadFry','装篮 · '+labels[kind]+'　余 '+stock,'ShoppingBasket','full hot',!stock):
  '<div class="active-batch">'+ico('CookingPot')+'<b>'+labels[kind]+(kind==='fries'?' · '+cuts[f.cut]:'')+'</b><small>'+(f.turns?'下锅 '+f.turns+' 次':'生料')+'</small>'+ib('binSide','Trash2','弃掉这篮','tiny clear')+'</div>'+
    group(b('lower',f.turns?'复炸':'下锅','ArrowDownToLine',!f.down&&!f.salt?'hot':'',f.down||f.salt>0),
    b('raise','提篮','ArrowUpFromLine',f.down?'hot':'',!f.down),b('shake','抖篮','Move','',!f.turns))+
    group(b('sprinkle',f.salt?(saltNames[f.salt]||'重盐')+' · 再撒':'撒盐','Plus','',!f.turns||f.down||f.salt>=3),
      b('takeSide','装盘','HandPlatter','prime',!f.turns||f.down)))+
  '<p class="bay-hint">'+(!f?'选切法，点原料或篮子装篮。左侧旋钮可调油温，细薯比厚薯上色快。':!f.turns?'点下锅或向下拖动篮子。自己观察薯条和油泡。':f.down?'抖一抖把食材分开。观察颜色，向上拖篮子或点提篮。':'抖篮沥油，点盐罐调味，点左下纸盒装盘。一次薄盐，两次海盐。')+'</p>';
}
export function serverSlip(s){
 const v=staffAt(s,'pip');
 if(!v||v.paused||s.state!=='open')return '';
 const id=pendingDrink(s);
 return '<div class="soda-help">'+ico('CupSoda',16)+'<span id="handStatus">佩姬 · '+staffLine(s,'pip')+'</span>'+
  (id?b('useCup','我来接','','tiny'):'')+'</div>';
}
export function serverFrame(s){
 if(!staffAt(s,'pip'))return;
 set('handStatus','佩姬 · '+staffLine(s,'pip'));
 const fill=document.getElementById('serverPour');
 if(fill)fill.style.width=heldCup(s)?Math.min(100,100*cupLevel(s.k.cup))+'%':'0';
 if(handlesDrinks(s)&&pendingDrink(s)&&!heldCup(s)){
  const left=4-s.k.time+s.ticket.time;
  set('serverStart',left>0?'读单中 · '+Math.ceil(left)+' 秒':staffLine(s,'pip'));
 }
}
function dispenser(s,u){
 const k=s.k,c=k.cup,id=c?.type||u.flavour;
 const order=pendingDrink(s);
 if(order){
  const desc=sideText(s.ticket,order),held=heldCup(s);
  return line('佩姬当班',held?'<b id="glassStatus"></b>':'<b id="serverStart">准备中</b>')+
   '<div class="staff-drink"><b>'+desc+'</b><div class="soda-track"><i id="serverPour"></i></div>'+
   '<p>她会按单取杯、加冰，等泡沫退下后补满封杯。你可以回煎台继续做汉堡。</p></div>'+
   b('useCup','我来接这桌饮料','Hand','full')+
   '<p class="bay-hint">接手后保留杯中进度，这一桌不再自动接饮料。</p>';
 }
 return line(!c?'01　选口味和杯型':'02　加冰、接饮料','<b id="glassStatus"></b>')+
 (!c?'<div class="soda-choices">'+Object.entries(drinks).map(([key,d])=>b('flavour/'+key,
   '<i style="background:#'+d.mark.toString(16).padStart(6,'0')+'"></i>'+d.name,'',id===key?'selected':'')).join('')+'</div>'+
   group(...Object.entries(sizes).map(([x,name])=>choice('size/'+x,name,u.size===x)))+
   b('loadCup','取杯 · '+drinks[id].name+'　余 '+s.stock[id],'CupSoda','full hot',!s.stock[id]):
   '<div class="active-batch">'+ico('CupSoda')+'<b>'+labels[id]+' · '+sizes[c.size]+'</b><small>'+iceNames[c.ice]+'</small>'+ib('binCup','Trash2','弃杯重做','tiny clear')+'</div>'+
   group(...iceNames.map((name,j)=>choice('ice/'+j,name,j===c.ice,!!c.liquid||c.running)))+
   '<div class="bay-row pump">'+b('pourHandle','按住接饮料','Droplets','hot tap')+b('topUp','慢速补杯','','tap slow')+b('cap','封杯装盘','Check','prime',c.running||c.liquid<.18)+'</div>')+
  '<p class="bay-hint">'+(!c?'先选口味，也可以直接点机器上的标牌，然后取杯。':'滑动空杯或点标牌换口味。按住手柄接饮，松手停流。泡沫消退后按住「慢速补杯」补到红线。')+'</p>';
}
export function sideBoard(s,u,net){
 const k=s.k,fry=u.bay==='fry',ticket=s.ticket;
 const orders=ticket?.sides||[];
 const state=orders.map(id=>'<span class="'+(hasItem(k,id)?'made':'')+'">'+ico(hasItem(k,id)?'CheckCircle2':'CircleDot',14)+' '+sideText(ticket,id)+'</span>').join('');
 const plated=k.sides.map((v,i)=>b('removePortion/'+i,labels[v.type]+ico('X',13),'','tiny')).join('');
 return `<section class="bay ${fry?'frying':'pouring'}">
  <header class="bay-switch">
   ${b('bay/grill','回煎台','ArrowLeft','clear')}
   ${b('bay/fry','炸炉'+(k.fryer?.down?' ●':''),'CookingPot',fry?'active':'clear')}
   ${b('bay/drink','饮料机'+(k.cup?' ●':''),'CupSoda',fry?'clear':'active')}
   <div class="flex"></div>
   <span id="dinnerTime">${clock(s.minute)}</span>
   ${ib('guide','BookOpen','厨房手册 (H)','clear')}
   ${net?ib('team','Users','合作分工','clear'):ib('pause','Pause','暂停','clear')}
  </header>
  <div id="lineView">
   <div class="live-grill glass">${ico('Flame',16)}<span id="grillNow"></span></div>
   <div class="bay-caption">${fry?'HOT SIDES　 /　 02':'SODA FOUNTAIN　 /　 03'}</div>
  </div>
  <aside class="bay-controls scroll" data-scroll="bay">
   <div class="bay-slip"><div><b>${ticket?'№ '+String(ticket.id+1).padStart(2,'0')+'　配餐单':'自由试做'}</b><span id="waited"></span></div>
    ${state||'<span>'+(ticket?'本桌没有另点配餐':'配餐用料从库存扣除')+'</span>'}</div>
   ${fry||!pendingDrink(s)?serverSlip(s):''}
   <div class="bay-form">${fry?fryer(s,u):dispenser(s,u)}</div>
   <div class="bay-ready">${line('配餐托盘',k.sides.length+' / 5')}${plated||'<small>做好后放到托盘，回煎台一起出餐。</small>'}</div>
  </aside>
 </section>`;
}
export function sideFrame(s,net){
 serverFrame(s);
 const k=s.k,c=k.cup;
 if(s.ticket)set('waited','已等 '+duration(k.time-s.ticket.time));
 set('dinnerTime',clock(s.minute));
 set('thermostat','油温 '+Math.round(k.oil.temp)+'°C');
 set('glassStatus',!c?'自助出饮':c.spill>.045?'接水盘有溢出':c.running?(c.slow?'低流量出饮':'正在出饮'):c.foam>.074?'泡沫回落中':c.liquid?'可补杯':'空杯');
 const btn=document.querySelector('.bay [data-c="cap"]');
 if(btn)btn.disabled=!c||c.running||c.liquid<.18;
 for(const lever of document.querySelectorAll('.bay .tap')){
  const holding=!!c?.running&&!!c.slow===(lever.dataset.c==='topUp');
  lever.classList.toggle('flowing',holding);
  lever.disabled=!!(c?.running&&net&&net.tap!==net.seat);
  if(lever.disabled)set('glassStatus','队友正在接饮料');
  lever.setAttribute('aria-pressed',String(holding));
 }
 const pans=k.pans.flatMap((p,i)=>p?[(i+1)+' 号 · '+duration(p.seconds)]:[]);
 if(k.toast)pans.push('烘架 · '+duration(k.toast.seconds));
 if(k.fryer?.down&&document.querySelector('.pouring'))pans.push('炸篮在锅中');
 set('grillNow',pans.join('　')||'煎台空闲');
}
