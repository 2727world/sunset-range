import {roomId,ORDERS,ROUND_SECONDS} from '../core/duel.js';
import {ingredientList} from '../core/kitchen.js';
import {people,styles,breeds,traits} from '../core/catalog.js';
import {button as b,iconBtn as ib,esc,dialog,title,tip,row,metric,kv,ico,money,duration,field} from './kit.js';

export function meet(s) {
 const t=s.ticket,g=people[t.person];
 const greeting=t.matchingHouse?'我就等这款招牌！和上次一样，多付四块也值。':t.repeat?'上次的口味很合适，今天还是老样子。':g.line;
 return `<aside class="arrival">
   <div class="docket">
    <div class="overline">GUEST № ${String(t.id+1).padStart(2,'0')}　/　${String(s.today.orders).padStart(2,'0')}</div>
    <h2>${g.name} <small>${g.job} · ${traits[g.trait]}</small></h2>
    <p>“${greeting}”</p>
    ${t.surprise?'':kv(esc(t.lotName)+' · '+t.lot,styles[t.style].name+' × '+t.patties)}
    <div class="order-list">${ingredientList(t).map(n=>'<span>'+esc(n)+'</span>').join('')}</div>
    <footer><strong>${money(t.price)}</strong>${b('accept','接单下厨','ChefHat','prime')}</footer>
   </div>
   ${ib('pause','Pause','暂停','glass arrivalPause')}
 </aside>`;
}
export function lobby(platform,name,history){
 const network=platform.info;
 const guest=network.user?.isGuest;
 const status=network.ready?(network.kind==='node'?'独立服务器 · '+network.db:guest?'游客已连接':'平台连接正常'):'等待连接';
 return dialog('双人煎台对决','GRILL DUEL · 1 VS 1',
   tip('两位厨师同时开灶，'+duration(ROUND_SECONDS)+' 内各做 '+ORDERS+' 份相同订单。成交得口味分，前 90 秒交付每单最多加 10 分。退餐不得分。','Swords')+
   field('比赛昵称','<input type="text" id="playerName" value="'+esc(name)+'" maxlength="12" placeholder="你的昵称" autocomplete="off">')+
   '<div class="room-create">'+b('create','创建双人房间','Plus','prime full',!network.ready)+'</div>'+
   title('加入朋友的房间')+
   '<div class="join-code"><input id="roomCode" maxlength="6" placeholder="六位房间码" aria-label="房间码" spellcheck="false" autocomplete="off" autocapitalize="characters">'+b('join','加入','ArrowRight','',!network.ready)+'</div>'+
   row(status,'单人牧场的资金和库存不会用于对决。',network.ready?'':b('retry','重试','RefreshCcw'),'Cloud')+
   (history?.length?title('近期战绩')+history.slice(0,5).map(r=>kv(esc(r.outcome)+'　'+new Date(r.time).toLocaleDateString('zh-CN'),r.mine+' ∶ '+r.theirs)).join(''):''),
   {cls:'medium',icon:'Swords'});
}
export function waiting(net,code){
 const me=net?.players[net.seat],other=net?.players[1-net.seat];
 const progress=net?.phase==='countdown';
 let body=net?`<div class="match-code"><small>将房间码发给朋友</small><div><strong>${esc(code)}</strong>${ib('copy','Copy','复制房间码','clear')}</div></div>
 ${row(esc(me.name)+' · 你',me.ready||progress?'准备就绪':'待准备',ico(me.ready||progress?'CheckCircle2':'Clock'),'ChefHat')}
 ${row(other?esc(other.name):'等待对手加入',other?(other.ready||progress?'准备就绪':'待准备'):'在另一台设备输入房间码',ico(other?.ready||progress?'CheckCircle2':'Clock'),'ChefHat')}
 ${progress?'<h2 class="countdown">'+Math.max(1,Math.ceil(net.countdown))+'</h2>':tip('双方准备后开始倒计时。对局中不能暂停，离开房间将结束比赛。')}`:tip('正在连接房间，首次进入需要载入厨房。','LoaderCircle');
 return dialog('双人煎台对决','GRILL DUEL · ROOM',body,{cls:'small',dismiss:null,foot:
  b('leave','离开','DoorOpen')+(me&&!progress?b('ready',me.ready?'取消准备':'准备','Check','prime'):'' )});
}
export function results(net){
 const result=net.result,me=net.players[net.seat],other=net.players[1-net.seat],i=net.seat;
 const outcome=result.winner<0?'平局':result.winner===i?'你赢了':'对手获胜';
 const msg={time:'限时结束',served:'双方均已交付',leave:'对手中途离开'}[result.cause];
 return dialog(outcome,'GRILL DUEL · RESULTS',
 '<div class="numbers">'+metric(esc(result.names[i])+' · 你',result.points[i]+' 分',result.completed[i]+' 桌')+
  metric(esc(result.names[1-i]),result.points[1-i]+' 分',result.completed[1-i]+' 桌')+'</div>'+
  tip(msg+' · 对决用时 '+duration(result.seconds),'Swords')+
  title('你的订单')+(me.results.map((r,n)=>kv('第 '+(n+1)+' 桌 · '+(r.accepted?'成交':'未成交')+' / '+duration(r.seconds),r.points+' 分')).join('')||'<small>本轮未交付订单。</small>')+
  (other?row(esc(other.name),other.ready?'想再来一局':'正在查看结果',ico(other.ready?'Check':'Clock')):''),
  {cls:'small',dismiss:null,icon:'Trophy',foot:b('leave','返回菜单','Home')+(other?b('ready',me.ready?'取消准备':'再来一局','RefreshCcw','prime'):'')});
}
