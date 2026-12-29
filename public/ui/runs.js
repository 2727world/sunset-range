import {roadZ,direction,link,sideRoads,laneZ,trip,joinAt} from '../core/highway.js';
import {customOrders,noMore,completed,arrange,conflict,issue,depot,depots,foodName,plan,premium,priority,
 loadCount,products,branchList,activeLane,todayPick,returning,returnBay,atEnd,backHome,collecting,
 nextDrop,carries,dropCount,finalDepot} from '../core/freight.js';
import {transferTime,canUnload,loadingCrates,assistOn} from '../core/dispatch.js';
import {openCrossing,waitingAtGrid} from '../core/crossing.js';
import {navigation} from '../core/route.js';
import {people} from '../core/catalog.js';
import {button as b,ico,iconBtn as ib,dialog,kv,money,set,tip,title} from './kit.js';

// Same chain of junctions as the physical road. The farm is always at
// the left edge. Rotating the west map keeps left/right in driving order.
const projection=east=>{
 const d=direction(east),end=trip(east).end;
 const X=x=>(15+381*(d*x+13)/(end+13)),Y=z=>57+(z-18)*d*.411;
 return {X,Y,d,end};
};
const plans=new Map();
function lines(east){
 if(plans.has(east))return plans.get(east);
 const {X,Y,d,end}=projection(east);
 const path=(a,m,fn)=>{
  const pts=[];
  for(let i=a;i<=m;i+=4)pts.push(X(d*i).toFixed(1)+' '+Y(fn(d*i)).toFixed(1));
  pts.push(X(d*m).toFixed(1)+' '+Y(fn(d*m)).toFixed(1));
  return '<path d="M'+pts.join(' L')+'"/>';
 };
 const main=path(d*joinAt(east),end,roadZ);
 const forks=sideRoads.filter(f=>f.east===east).map(f=>path(f.from,f.to,x=>laneZ(f,x))).join('');
 plans.set(east,{main,forks,path});return plans.get(east);
}
export function mapOf(east,stops,inbound=false,live=false,done=[],readonly=false){
 const {X,Y,d}=projection(east);
 const {main,forks,path}=lines(east);
 const roads=branchList(inbound?stops.slice(-1):stops),last=depot(stops.at(-1));
 const route=last?path(d*(inbound?returnBay(east)[0]:joinAt(east)),d*last.x,x=>laneZ(activeLane(roads,x),x)):'';
 const markers=depots.filter(q=>q.east===east).map(p=>{
  const selected=stops.includes(p.id),served=done.includes(p.id);
  const fill=served?'#547667':selected?'#ffcd6e':'#e7f0cf';
  const badge=live?`<circle r="${selected?6:2.65}" fill="${selected?'#fbcb68':'#95b295'}" stroke="#24493f" stroke-width="2"/>`:
   `<rect x="-15" y="-11" width="30" height="22" rx="5" fill="${fill}" stroke="#153932" stroke-width="2"/>
   <text y="5" fill="#153932" font-size="15" text-anchor="middle" font-weight="bold">${served?'✓':p.code}</text>`;
  return `<g transform="translate(${X(p.x)} ${Y(p.z)})" ${!live&&!served&&!readonly?'data-c="dropPoint/'+p.id+'"':''}>${badge}</g>`;
 }).join('');
 return `<svg class="county-chart" viewBox="0 0 406 112" aria-hidden="true">
  <g stroke-linejoin="round" stroke-linecap="round" fill="none">
  <g stroke="#779c89" stroke-width="3.4">${main}${forks}</g>
  <g stroke="#ced8ad" stroke-width="2.1" stroke-dasharray="3 6">${main}</g>
  <g stroke="${inbound?'#66daf5':'#efae47'}" stroke-width="5.5">${route}</g></g>
  <path d="M8 55l12-9 12 9v12H8Z" fill="#cde8ce" stroke="#254c40" stroke-width="2"/>
  ${markers}
  ${live?'<circle id="routeDot" cx="20" cy="53" r="7.8" stroke="#123d35" stroke-width="2.9" fill="#fff5c1"/>':''}
 </svg>`;
}
function manifest(s,u){
 const date=s.day+'-'+completed(s).join('.');
 if(u.waybill?.date!==date){
  const east=!(s.day%2===0);
  const pick=todayPick(s,east),done=completed(s);
  u.waybill={date,east,stops:done.includes(pick)?[]:[pick]};
 }
 return u.waybill;
}
export function dispatchChange(app,op,id){
 const {game:s,ranch:u}=app;
 if(u.page!=='gas'||app.overlay!=='ranch'||app.net)return;
 const route=manifest(s,u),done=completed(s);
 if(op==='haulSide'){
  const east=id==='east';
  if(route.east===east)return;
  const pick=todayPick(s,east);
  route.east=east;route.stops=done.includes(pick)?[]:[pick];
 }else if(op==='emptyOrder')route.stops=[];
 else{
  const p=depot(id);
  if(!p||route.east!==p.east)return;
  if(route.stops.includes(id))route.stops=route.stops.filter(q=>q!==id);
  else{
   const parallel=route.stops.find(v=>conflict(depot(v),p));
   const revised=arrange([...route.stops.filter(q=>q!==parallel),id]);
   const why=issue(s,revised);
   if(why)return app.toast(why,true);
   if(parallel)app.toast('同一岔口只能走一侧，已换下'+depot(parallel).name);
   route.stops=revised;
  }
 }
 app.redraw(true);
}
function selectedJob(s,stops){
 if(!stops.length)return '<div class="no-order">点地图标号或下方货签，选 1 至 '+(3-completed(s).length)+' 个收货点。</div>';
 const {metres,need,needBack,back,limit,returnPay,base,list}=plan(stops);
 const latest=list.at(-1),quota=premium(s,stops);
 const cold=list.some(v=>v.kind==='chill'),glass=list.some(v=>v.kind==='glass');
 const msg=[cold?'冷藏交货 ≤ 8°C':'',glass?'易碎品入弯前减速':''].filter(Boolean);
 const full=s.fuel>=need,round=s.fuel>=need+needBack;
 return `<div class="bill-details">
  <div class="bill-summary"><b>${list.map(d=>d.code).join(' → ')}　${loadCount(stops)}/8 箱</b><button type="button" data-c="emptyOrder" class="empty-order">清空</button></div>
  <div>去程 ${metres} m · ${need} L 起 · ${limit} 秒内另奖 $16</div>
  <div>可接回程 ${back} m · 再带 ${needBack} L · +${money(returnPay)} 和${foodName[latest.back]}</div>
  ${msg.length?'<div class="cold-note">'+msg.join('　·　')+'</div>':''}
  ${!round&&full?'<div class="cold-note">余油够单程，想拉回程货可先加油。</div>':''}
  ${b('startHaul/'+stops.join('.'),full?'接单出发　'+money(base)+' 起'+(quota?' ＋ $12 加急':''):'先加油，至少需要 '+need+' L','Truck','hot full',!full)}
 </div>`;
}
export function countyPlanner(s,u){
 const jobs=customOrders(s),done=completed(s);
 const head=title('七号公路 · 自选货单',b('manual/haul','怎么送货','CircleHelp','clear tiny'));
 const last=jobs.length?'<div class="already">'+jobs.map(j=>kv(j.stops.map(id=>depot(id).code).join(' → ')+' · '+(j.back?'已返程':'已交货'),'+'+money(j.pay))).join('')+'</div>':'';
 if(noMore(s)||s.minute>1260)return head+last+tip(s.minute>1260?'21:00 后收工，明天再来。':jobs.length?'今天的自驾单已结清。明早会有新的加急货。':'今日委托已结清，明天可重新选线。','PackageCheck');
 const {east,stops}=manifest(s,u);
 const hot=priority(s);
 const card=p=>{
  const n=stops.indexOf(p.id),selected=n>=0,delivered=done.includes(p.id);
  const note=products[p.kind],place=p.road?link(p.road):null;
  const number=place?place.code:'07';
  const premium=hot.includes(p.id);
  return `<button type="button" data-c="dropPoint/${p.id}" class="postage ${selected?'checked':''}" aria-pressed="${selected}" ${delivered?'disabled':''}>
   <b><i>${p.code}</i>${p.name}<em>${delivered?'✓':selected?n+1:'＋'}</em></b>
   <small>${ico(note.icon,13)}${p.freight} ×${p.amount}${premium&&!delivered?'<strong>急</strong>':''}</small>
   <small>${number} 号 · ${people[p.who].name} · ${note.label}</small>
  </button>`;
 };
 return head+last+`<div class="carriage">
  <div class="regions">${[true,false].map(d=>b('haulSide/'+(d?'east':'west'),(d?'东 · 白松湖':'西 · 红岩谷'),null,east===d?'selected':'')).join('')}</div>
  <div class="dispatch-map">${mapOf(east,stops,false,false,done)}
   <div><span>今日剩 ${2-jobs.length} 趟 · ${3-done.length} 站</span><span>加急 +$12</span></div>
  </div>
  ${selectedJob(s,stops)}
  <div class="postboard">${depots.filter(p=>p.east===east).map(card).join('')}</div>
  <p>再点一次可取消。每车同向送 1 至 3 站，最多 8 箱。岔口两侧互换，自动按远近排好。</p>
 </div>`;
}
export function dispatchSlip(f){
 const {limit}=plan(f.stops);
 const heading=f.back?'回程到镇':'货物签收';
 return dialog(heading+' · '+f.stops.length+' 站','COUNTY   /   07 '+(f.east?'EAST':'WEST'),
  '<div class="revenue">'+ico('PackageCheck',32)+'<b>+'+money(f.pay)+'</b><small>已计入今天的运费收入</small></div>'+
  f.stops.map((id,i)=>{
   const v=depot(id);
   return kv(v.code+'　'+v.name,v.freight+' ×'+v.amount+' · '+f.grade[i]+' 分');
  }).join('')+
  (f.yielded?tip('礼让牛群过街，名气 +1。汤姆记住了这件事。','HandHeart'):'')+
  (f.back?tip('已把'+foodName[f.item]+'送回七号街。'+(f.qty?'餐厅分到 '+f.qty+' 份，已入库。':'餐厅库存已满。'),'ShoppingBasket'):'')+
  title('行车记录')+kv('总里程 / 用油',f.metres+' m　/　'+f.litres.toFixed(1)+' L')+
  kv('去程 / 准时目标',f.outbound+' 秒　/　'+limit+' 秒')+(f.back?kv('往返用时',f.seconds+' 秒'):'')+
  kv('基础运费 / 加急',money(f.base)+'　/　'+money(f.priority))+
  kv('货物保管 / 平稳 / 准时',money(f.care)+'　/　'+money(f.smooth)+'　/　'+money(f.prompt))+
  (f.back?kv('返程运费',money(f.back)):'')+
  tip('镇上的委托人收到了消息。去七号街串门，约他们来店里吃饭。','Store'),
  {cls:'small',dismiss:'back',foot:b('back','收好回执','Check','prime full')});
}

export const cargoTags=r=>r.stops.slice(Math.max(0,r.step-2)).map(depot).sort((a,b)=>a.code.localeCompare(b.code));
export function needsTag(r){
 return !r.busy&&canUnload(r)&&r.parked&&!returning(r)&&r.step<r.stops.length+1;
}
function tagChoices(r){
 const expected=nextDrop(r),tags=cargoTags(r);
 return `<b>收货牌 ${expected.code}　·　${expected.name}</b><small>核对货签，把这站的货卸下</small>
 <div class="drop-choices">${tags.map((p,i)=>b('wayTag/'+(i+1),`<kbd>${i+1}</kbd><span>${p.code}　${p.freight}<small>${p.name} · ${p.amount} 箱</small></span>`,null,'tag-'+p.kind)).join('')}</div>`;
}
function offerBack(r,fuel){
 const {needBack,back,returnPay}=plan(r.stops);
 const stocked=fuel>=needBack;
 const food=foodName[finalDepot(r).back];
 return `<b>去程全部签收 · 接一趟回程货吗？</b>
 <small>把${food}带回七号街，餐厅可分到最多 4 份</small>
 <small>${back} m　·　至少 ${needBack} L　·　余油 ${fuel.toFixed(1)} L</small>
 <div class="drop-choices">
 ${b('finishHaul','<kbd>1</kbd> 结算回车库',null,'prime')}
 ${b('backload',stocked?'<kbd>2</kbd> 装货 ＋'+money(returnPay):'余油不足',null,'hot',!stocked)}
 </div>`;
}
export function runHUD(r){
 return `<div class="haul glass run-gps${r.hot?' courier':''}">
  <div class="directions"><span id="turn">${ico('ArrowRight',25)}</span><div class="flex"><b id="waypoint"></b><small id="metres"></small></div>
   ${ib('quitTrip','X','取消送货','tiny clear')}</div>
  <div id="runMap"></div>
  <div class="haul-foot"><span id="cargo"></span><span id="tripTime"></span></div>
  <div class="cargo-care">
   ${b('pilot','<kbd>G</kbd><span id="pilot"></span>','Route','tiny')}
   ${b('compressor','<kbd>C</kbd><span id="coldAir"></span>',r.hot?'Wind':'Snowflake','tiny')}
   <span id="padding"></span>
  </div>
  <span class="drive-help"><span class="key-help">按 W 沿线开车，A / D 接管方向，空格制动</span><span class="pad-help">推摇杆向前循迹 · 左右转向 · 点制动停车</span></span>
 </div>
 <div id="unloading" class="glass" hidden></div>`;
}
function airAndSteering(r,panel){
 const shift=panel.querySelector('[data-c="pilot"]'),cold=panel.querySelector('[data-c="compressor"]'),padding=document.getElementById('padding');
 const steering=assistOn(r);
 shift.classList.toggle('on',steering);
 shift.setAttribute('aria-pressed',steering);
 set('pilot',steering?'辅助转向':'手动转向');
 if(r.hot){
  cold.hidden=false;const active=r.vent;
  cold.setAttribute('aria-pressed',active);
  cold.classList.toggle('on',active);
  cold.classList.toggle('alarm',active?r.steam<20||r.temperature<62:r.steam>=60);
  set('coldAir',active?'关口保温':'开口排湿');
  padding.hidden=false;set('padding','酥脆 '+Math.round(r.condition)+'%');
  return;
 }
 const milk=carries(r,'chill');
 cold.hidden=!milk;
 if(milk){
  const active=r.chiller;
  cold.setAttribute('aria-pressed',active);
  cold.classList.toggle('on',active);cold.classList.toggle('alarm',r.temperature>7.2&&!active);
  set('coldAir',r.temperature.toFixed(1)+'° '+(active?'制冷中':'开制冷'));
 }
 padding.hidden=!carries(r,'glass');
 if(!padding.hidden)set('padding','完好 '+Math.round(r.condition)+'%');
}
const gauges=new WeakMap();
export function updateRun(r,world,fuel){
 const panel=document.querySelector('.run-gps');
 if(!panel)return '';
 let gauge=gauges.get(r);
 if(!gauge){gauge={...projection(r.east),...plan(r.stops)};gauges.set(r,gauge)}
 const nav=navigation(r,world.speed);
 const back=returning(r),inbound=back||collecting(r),offer=!r.hot&&atEnd(r),loading=loadingCrates(r),bay=canUnload(r);
 const tag=needsTag(r);
 const reason=offer?'offer':tag?'tag'+r.step:'';
 const area=document.getElementById('unloading');
 if(area.dataset.state!==reason){
  area.dataset.state=reason;
  area.hidden=!reason;
  area.innerHTML=offer?offerBack(r,fuel):tag?tagChoices(r):'';
  area.classList.toggle('bill-return',offer);
 }
 const map=document.getElementById('runMap');
 const stage=inbound?'back':'out';
 if(map.dataset.stage!==stage){
  map.dataset.stage=stage;
  map.innerHTML=mapOf(r.east,r.stops,inbound,true);
 }
 const dot=document.getElementById('routeDot');
 dot.setAttribute('cx',Math.min(397,Math.max(9,gauge.X(r.x))).toFixed(2));
 dot.setAttribute('cy',Math.min(103,Math.max(9,gauge.Y(r.z))).toFixed(2));
 const arrow=document.getElementById('turn');
 arrow.style.transform='rotate('+nav.angle+'rad)';
 arrow.hidden=!!(r.busy||!r.step||bay||offer);
 set('waypoint',offer?finalDepot(r).name+' · 已签收':nav.name);
 const arrived=offer||backHome(r);
 const info=!fuel?'油已耗尽 · 退出委托去加油':nav.hint+' · '+Math.ceil(nav.left)+' m';
 const stock=openCrossing(r);
 panel.classList.toggle('stock-cross',stock);
 set('metres',!r.step||bay||arrived||r.busy||stock?nav.hint:info);
 if(r.hot){
  set('cargo',r.busy?'提餐下车…':'餐盒 '+r.temperature.toFixed(1)+'°C　湿度 '+Math.round(r.steam)+'%');
  set('tripTime',people[nextDrop(r).who].name);
  panel.classList.toggle('damp',r.steam>=60);
  panel.classList.toggle('cool',r.temperature<61);
 }else{
 set('cargo',r.busy?(loading?'装车 ':'卸货 ')+Math.floor((1-r.busy/transferTime)*100)+'%':
  !r.step?loadCount(r.stops)+' 箱 · '+gauge.metres+' m':r.cargo+' 箱　平稳奖 $'+(18-r.bumps*6));
 set('tripTime',inbound?'往返 '+Math.floor(r.elapsed)+' 秒':Math.floor(r.elapsed)+' / '+gauge.limit+' 秒');
 }
 const help=panel.querySelector('.drive-help');
 help.hidden=r.step>1||r.manual;
 if(r.hot&&r.step>1&&(!r.vent&&r.steam>=60||r.vent)){
  help.hidden=false;
  const line=!r.vent?'水汽积起来了，打开透气口':r.steam<20||r.temperature<62?'及时关口保温':'透气中 · 湿度降到 20% 就关口';
  if(help.textContent!==line)help.textContent=line;
 }
 panel.querySelector('.cargo-care').hidden=offer||!!r.busy;
 panel.querySelector('[data-c="quitTrip"]').hidden=offer;
 airAndSteering(r,panel);
 if(r.busy||arrived||tag)return '';
 if(!r.step)return '装车 · '+loadCount(r.stops)+' 箱';
 if(!fuel&&!bay)return '退单回车库';
 if(stock&&!waitingAtGrid(r))return '礼让牛群 · 制动';
 if(bay)return r.parked?r.hot?'下车交餐':(back?'交回程货':'卸货 · '+dropCount(r)+' 箱'):'制动停车';
 return '';
}
