import {airWelcome} from './night-order.js';
import {spoken} from './speech.js';
import {guestQuote} from '../core/script.js';
import {meetAtDiner,locals,crowd} from '../core/community.js';
import {returnVisit} from './neighbors.js';
import {gradeOf,courseNames,clockRun} from '../core/barrels.js';
import {wildlife} from '../core/wildlife.js';
import {patrons} from '../core/letters.js';
import {brief} from './letters.js';
import {assignments,calls,spots} from '../core/coop.js';
import {colors} from './pasture.js';
import {ingredientList} from '../core/kitchen.js';
import {people,styles,breeds,traits} from '../core/catalog.js';
import {button as b,iconBtn as ib,esc,dialog,title,tip,row,metric,kv,ico,money,duration,field,tabs} from './kit.js';

// A visitor can notice the day's work without replacing a special order,
// a regular's usual recipe or any information needed to cook their meal.
function counterTalk(s,t){
 const {barrels,finds,dogPlay,picture,pasture}=s.today;
 const lines=[];
 if(barrels){
  const {id,best}=barrels;
  const time=clockRun(best.time);
  lines.push(gradeOf(best)===3?'今天的'+courseNames[id]+'只用了 '+time+'？下次我得赶早，亲眼看看最后那个弯。':
   !best.faults?'听说你今天绕了三只桶，一只都没碰。换我来，第二只就得去捡帽子。':
   '我在路边听到蹄声了。记住啊，眼睛先看下一个桶，马会跟着你转。');
 }
 const rare=finds?.find(q=>q.gold);
 if(rare)lines.push({
  Hare:'听说你拍到了那只竖起耳朵的兔子。我经过西坡时，只见过它的白尾巴。',
  Fox:'东坡那只狐狸扑进草里的时候，你真按下了快门？下次带我也去等一回。',
  Fawn:'松林那头小鹿肯在你面前低头吃草，看来你走路比我轻。',
  Drake:'白石溪那只鸭子一头扎进水里的样子，我家小孩看了能笑一天。'
 }[rare.id]);
 else if(finds?.length)lines.push('听说你在'+wildlife[finds[0].id].place+'看到了'+wildlife[finds[0].id].name+'。明早我也去那儿碰碰运气。');
 if(picture)lines.push('报社那张《'+picture.title+'》是你拍的吧？我认得你家的牛。');
 if(dogPlay?.caught)lines.push('你家的麦粒今天接了 '+dogPlay.caught+' 次飞盘。它一听见风声，耳朵就竖起来了。');
 if(pasture?.full&&pasture.fresh)lines.push('今天路过溪边，看见你家牛喝完水慢慢往回走。我也来歇歇脚。');
 return lines[t.id];
}
export function meet(s) {
 const t=s.ticket,g=people[t.person];
 const returning=returnVisit(s,t.person);
 const why=meetAtDiner(s,t.person),vouched=crowd(s).some(q=>q.id===t.person)||s.today.invited===t.person;
 const cue=guestQuote(s,t);
 const greeting=t.air?null:t.letter?patrons[t.person].line:t.group?'给车队带 '+t.group+' 份，先按小票做一份给我试吃。75 分通过，剩下的由协作厨房照样制作。':t.matchingHouse?'我就等这款招牌！和上次一样，多付四块也值。':returning|| (t.repeat?'上次的口味很合适，今天还是老样子。':vouched&&why||counterTalk(s,t)||null);
 return `<aside class="arrival">
   <div class="docket"><div class="docket-body">
    <div class="overline">GUEST № ${String(t.id+1).padStart(2,'0')}　/　${String(s.today.orders).padStart(2,'0')}</div>
    <h2>${g.name} <small>${g.job} · ${traits[g.trait]}${returning?' · 回访':''}</small></h2>
    <div class="from-mainstreet">${ico('MapPin',14)} 来自对街 · ${locals[t.person].shop}</div>
    <p>“${spoken(t.person,cue)}”</p>${greeting?'<small class="guest-context">'+esc(greeting)+'</small>':''}${b('repeatVoice','再听一遍','Volume2','tiny clear')}${t.air?airWelcome(s):t.letter?brief(t):''}
    ${t.surprise?'':kv(esc(t.lotName)+' · '+t.lot,styles[t.style].name+' × '+t.patties)}
    <div class="order-list"> ${ingredientList(t).slice(t.air?1:0).map(n=>'<span>'+esc(n)+'</span>').join('')}</div>
    </div><footer><strong>${money(t.price)}</strong>${b('accept','接单下厨','ChefHat','prime')}</footer>
   </div>
   ${ib('pause','Pause','暂停','glass arrivalPause')}
 </aside>`;
}
const roleIcon={grill:'Flame',fry:'CookingPot',drink:'CupSoda',plate:'HandPlatter'};
const staff=v=>v.players.filter(Boolean).length;
const codeBlock=code=>`<div class="match-code"><small>邀请朋友输入房间码</small><div><strong>${esc(code)}</strong>${ib('copy','Copy','复制房间码','clear')}</div></div>`;
function teamList(net,waiting=false){
 return '<div class="staff">'+net.players.map((p,i)=>{
  if(!p)return waiting?'<div class="seat free">'+ico('UserRound',18)+'<span>等待加入</span></div>':'';
  const me=net.seat===i,role=assignments[p.role],status=waiting?p.ready?'已准备':'待准备':spots[p.spot];
  return `<div class="seat ${me?'my':''}"><i style="background:${colors[i]}">${ico(roleIcon[p.role],19)}</i>
  <div><b>${esc(p.name)}${me?' · 我':''}</b><small>${i===0?'房主 · ':''}${role}</small></div>
  <span class="${p.ready||!waiting?'done':''}">${status}</span></div>`;
 }).join('')+'</div>';
}
const roles=net=>title('晚市分工','开店后可自由换岗')+tabs(assignments,net.players[net.seat].role,'role');
export function lobby(platform,name,history){
 const network=platform.info;
 const status=network.ready?(network.kind==='node'?'独立服务器 · '+network.db:network.user?.isGuest?'游客已连接':'平台连接正常'):'等待连接';
 return dialog('多人协作牧场','CO-OP　/　2 – 4 PLAYERS',
  '<div class="room-invite"><b>一起放牧，合开一家汉堡店</b><p>白天分头照顾牛群，晚上分配煎台、炸炉、饮料和装盘。大家做同一张单，收入归到同一本账。</p></div>'+
  field('你的昵称','<input type="text" id="playerName" value="'+esc(name)+'" maxlength="12" placeholder="在店里怎么称呼你" autocomplete="off">')+
  '<div class="room-create">'+b('create','创建协作房间','Plus','prime full',!network.ready)+'</div>'+
  title('加入朋友的牧场')+
  '<div class="join-code"><input id="roomCode" maxlength="6" placeholder="六位房间码" aria-label="房间码" spellcheck="false" autocomplete="off" autocapitalize="characters">'+b('join','加入','ArrowRight','',!network.ready)+'</div>'+
  row(status,'房间使用一份新牧场，和单人存档分开。房主离开后解散。',network.ready?'':b('retry','重试','RefreshCcw'),'Cloud')+
  (history?.length?title('近期协作日报')+history.slice(0,5).map(r=>kv(new Date(r.time).toLocaleDateString('zh-CN')+' · '+r.crew+' 人',r.good+'/'+r.orders+' 桌　'+money(r.income)+'　'+r.score+' 分')).join(''):''),
  {cls:'medium crew-lobby',icon:'Users'});
}
export function waiting(net,code){
 const me=net?.players[net.seat],progress=net?.phase==='countdown';
 const total=net?staff(net):0;
 const body=net?codeBlock(code)+title('今天的伙伴　'+total+' / 4',total<2?'再邀请至少一位朋友':'全员准备后出发')+
  teamList(net,true)+(progress?'<h2 class="countdown">'+Math.max(1,Math.ceil(net.countdown))+'</h2>':
   roles(net)+tip('至少两个人才能出发。等朋友都到齐再点准备，开工后不再接收新成员。','Users')):
  tip('正在进入牧场…','LoaderCircle');
 return dialog('协作房间','SUNSET RANGE　/　FARM CREW',body,{cls:'medium crew-room',icon:'Fence',dismiss:null,foot:
  b('leave',me&&net.seat===0?'解散房间':'离开','DoorOpen')+(me&&!progress?b('ready',me.ready?'取消准备':'准备','Check','prime'):'')});
}
export function teamBoard(net){
 const host=net.seat===0,s=net.game;
 return dialog('伙伴与分工','SUNSET RANGE　/　'+staff(net)+' PEOPLE',
  teamList(net)+roles(net)+title('招呼队友','点一下发送给所有人')+
  '<div class="calls">'+calls.map((msg,i)=>b('call/'+i,msg,'','tiny')).join('')+'</div>'+
  (net.call?tip('<b>'+esc(net.call.name)+'</b>　'+calls[net.call.id],'Volume2'):'')+
  tip('大家共享库存和现金。房主负责开店、清点、接下一桌和换日。房间不会因打开菜单暂停。')+
  '<div class="bar">'+b('guide','经营手册','BookOpen','slim')+b('settings','设置','Settings2','slim')+
  (host&&s.k&&!s.review?b('earlyEnd','打烊','Store','slim'):'')+'</div>',
  {cls:'medium',icon:'Users',foot:b('quitRoom',host?'解散牧场':'离开牧场','LogOut','danger')+b('back','继续协作','ArrowRight','prime')});
}
export function contributions(net){
 const r=net.result;if(!r)return '';
 return title('今日分工','共 '+r.members.length+' 人 · '+duration(r.seconds))+
   '<div class="contrib">'+r.members.map(p=>`<div><i style="background:${colors[p.seat]}"></i><b>${esc(p.name)}${p.seat===net.seat?' · 我':''}</b><small>放牧 ${p.work.trail}　照料 ${p.work.care}　煎肉 ${p.work.grill}　配餐 ${p.work.sides}　合盖 ${p.work.plated}</small></div>`).join('')+'</div>'+
   (r.members.some(p=>p.work.trail)?'<small>采食和饮水计入当时的领队，发现新印记计入拍摄者。</small>':'');
}
export function teamButton(net){
 return b('team','<span id="crewLabel">'+staff(net)+' 人协作</span>','Users','clear crew-button',false,'查看队友和分工');
}
export function teamStrip(net){
 return `<button class="crew-strip glass" data-c="team" aria-label="查看队友和分工">${net.players.map((p,i)=>p&&i!==net.seat?
  `<span><i style="background:${colors[i]}"></i><b>${esc(p.name)}</b> ${spots[p.spot]}</span>`:'').join('')}</button>`;
}
