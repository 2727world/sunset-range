import {fieldSummary} from './farm.js';
import {teamStrip,teamButton} from './session.js';
import {needsCare} from './pasture.js';
import {availableCow} from '../core/pasture.js';
import {distance,targetOf} from '../core/route.js';
import {clock,dateOf,weatherTable,breeds} from '../core/catalog.js';
import {currentEvent,volume} from '../core/life.js';
import {button as b,iconBtn as ib,esc,set,ico,dialog,tip,weatherIcons,money} from './kit.js';
const locations={
 farm:['农场','Tractor','割草与菜园'],garden:['菜园','Leaf','播种与采收'],
 barn:['牛舍','Warehouse','牛舍与料仓'],herd:['围场','Fence','照料牛群'],water:['风车井','Droplets','蓄水与灌溉'],
 prep:['制饼台','Beef','分切与制饼'],cold:['冷库','Snowflake','冷库库存'],start:['餐厅','Store','开店准备'],
 cook:['铁板','Flame','进入厨房'],sink:['水槽','ShowerHead','清洗与维护'],house:['木屋','Home','回屋休息'],
 gas:['油泵','Fuel','加油与送货'],road:['公路','Route','集市与订货'],office:['账房','NotebookPen','账本与设备'],
 truck:['皮卡','Truck','驾驶皮卡']
};
const go=(id,cls='',description='',name='')=>b('go/'+id,'<span>'+(name||locations[id][0])+(description?'<small>'+description+'</small>':'')+'</span>',locations[id][1],cls);
export function agenda(s){
 if(s.today.route)return ['truck','运送干草','前往乡道货站'];
 const n=s.herd.length,fed=s.herd.filter(c=>c.fed).length,watered=s.herd.filter(c=>c.water>=90).length;
 if(s.arrears)return ['office','今晚还清欠费','破产预警 · 查看账单和补救办法'];
 if(s.minute>=1380)return ['house','今天该收工了','回木屋休息，查看今日账单'];
 if(s.minute>=1020&&volume(s)&&s.hygiene>=20&&s.dishes<=11)return ['start','餐厅营业时间','今晚的菜单已经可以开门'];
 const checked=s.herd.filter(c=>c.checked).length;
 if(checked<n)return ['herd','早晨巡栏',checked+' / '+n+' 头已检查　·　点开查看今天的流程'];
 if(!s.today.pasture&&s.minute<=1230&&s.herd.some(availableCow)&&(fed<n||watered<n))return ['herd','带牛群去放牧','选草场 → 溪边饮水 → 木门归栏'];
 const infant=s.herd.find(c=>c.age<3&&!c.fed);
 if(infant)return ['herd','给牛犊喂奶',infant.name+' 在栏里等你喂代乳料'];
 if(fed<n)return ['herd','给牛群喂食',fed+' / '+n+'　今天已喂食'];
 if(watered<n&&!s.waterTank)return ['water','去风车井打水','水罐已空'];
 if(watered<n)return ['herd','给牛群补水',watered+' / '+n+'　饮水充足'];
 const care=s.herd.find(needsCare);
 if(care)return ['herd','归栏护理',care.name+(care.health<60&&!care.vet?' 健康偏低，预约兽医':' 被毛较脏，去刷毛')];
 if(s.barn<43)return ['barn','清扫牛舍','打扫干净，降低晚间患病风险'];
 if(s.hygiene<32||s.dishes>9||s.condition<12)return ['sink','整理厨房','洗手、清洗餐具和养护炉具'];
 if(s.prep)return ['prep','制饼台还有半成品',s.prep.lot.name+' · 剩 '+s.prep.lot.grams+' g'];
 const {ripe,ready,packed,dry}=fieldSummary(s);
 if(s.minute<1020&&(ripe||packed||ready||dry)&&!s.today.bales&&!s.today.picked)
  return ['farm','白天农活 · 自选',ripe+' 畦可收，'+ready+' 垄可割 · 点开去农场'];
 if(volume(s)<580)return [s.cuts.length?'prep':'cold',s.cuts.length?'分切和制饼':s.freezer.length?'取回自养冻肉':'查看供给计划','可售肉馅 '+volume(s)+' g'];
 return ['start','准备晚间营业','食材已备好，可以直接到傍晚'];
}
// A teammate's actions can change the objective during a walk. Keep the
// joystick and held keys alive by only updating this button's contents.
export function updateGoal(s){
 const button=document.querySelector('.field-screen .goal');if(!button)return;
 const [place,name,desc]=agenda(s),cmd='go/'+place;
 if(button.dataset.c!==cmd){
  button.dataset.c=cmd;button.firstElementChild.innerHTML=ico(locations[place][1],20);
 }
 set('goalTitle',name);set('goalDetail',desc);
}
export function fieldScreen(s,world,prefs,net){
 const w=weatherTable[s.weather],date=dateOf(s.day);
 const [place,objective,desc]=agenda(s);
 return `<section class="field-screen ${s.today.route?'on-route':''}">
  <div class="skyline">
   <div class="clockbox glass"><div class="sunclock">${ico(weatherIcons[s.weather],25)}<b id="time">${clock(s.minute)}</b></div><i></i><div><b>第 ${s.day} 天 · ${date.season}</b><small>${w.name}　${w.temp}°C</small></div></div>
   <div class="sky-right"><button class="wallet glass ${s.arrears?'cash-alert':''}" data-c="go/office">${ico('Wallet',19)}<span id="cash">${money(s.money)}</span><i></i>${ico('Star',16)}<b id="rep">${Math.round(s.rep)}</b></button>
    ${ib('guide','BookOpen','经营手册 · H','glass help')}${net?teamButton(net):ib('pause','Menu','暂停 · Esc','glass')}</div>
  </div>
  <div id="crewBar">${net?teamStrip(net):''}</div><div id="partnerTags"></div>
  <button class="goal glass" data-c="go/${place}"><span class="target">${ico(locations[place][1],20)}</span><span><b id="goalTitle">${esc(objective)}</b><small id="goalDetail">${esc(desc)}</small></span>${ico('ChevronRight',17)}</button>
  ${s.today.route?'<button class="haul glass" data-c="interact"><span id="turn">'+ico('ArrowRight',26)+'</span><span><b id="waypoint"></b><small id="metres"></small></span></button>':''}
  <div id="markers"></div><div id="reticle"></div><div id="context"></div>
  <div class="driver glass" id="driving" hidden>${ico('Truck',21)}<b id="speed"></b> km/h　${ico('Fuel',18)} <b id="fuel"></b> L${b('brake','制动','','tiny hot')}${b('rescue','脱困','','tiny clear')}</div>
  <div class="field-bottom">
    <button class="needs glass" data-c="go/house"><span>${ico('Utensils',17)} <b title="饱腹" id="hunger"></b></span><span>${ico('HeartPulse',17)} <b title="体力" id="energy"></b></span><span>${ico('Droplets',17)} <b title="卫生" id="clean"></b></span></button>
    <div class="shortcuts glass">
     ${b('map','地图 <kbd>M</kbd>','Map','clear')}${go('herd','clear')}${go('farm','clear farm-entry')}${b('stockBook','牛肉账','Scale','clear stock-short')}${go('prep','clear')}${go('start','dinner')}
    </div>
    ${b('view','<span id="pov">'+(world.view===1?'第一人称':'第三人称')+'</span> <kbd>V</kbd>','Camera','glass switch-view')}
  </div>
  <div id="stick" aria-label="移动摇杆"><i></i></div>
  <div id="introHint" class="glass"><span class="key-help"><kbd>W S</kbd> 前后　<kbd>A D</kbd> 转身跟拍　<kbd>E</kbd> 交互</span><span class="pad-help">摇杆上下走动，左右转身 · 镜头自动跟随</span></div>
 </section>`;
}
export function updateField(s,world,markers=true){
 set('time',clock(s.minute));set('cash',money(s.money));set('rep',Math.round(s.rep));
 set('hunger',Math.round(s.hunger));set('energy',Math.round(100-s.fatigue));set('clean',Math.round(s.hygiene));
 set('pov',world.view===1?'第一人称':'第三人称');
 const box=document.getElementById('context');if(!box)return;
 const driving=world.driving;
 const dash=document.getElementById('driving');dash.hidden=!driving;
 if(driving){set('fuel',s.fuel.toFixed(1));set('speed',Math.round(Math.abs(world.speed)*3.6))}
 const near=world.near(),c=s.herd.find(c=>'cow'+c.id===near);
 const mission=s.today.route;
 if(mission){
   const [x,z]=targetOf(mission);
   const a=Math.atan2(x-mission.x,z-mission.z)-world.truck.rotation.y;
   const n=document.getElementById('turn');
   if(n)n.style.transform='rotate('+(-Math.PI/2-a)+'rad)';
   set('waypoint',mission.step?(mission.east?'东边货站':'西边货站'):'驶向公路交叉口');
   set('metres',Math.round(distance(mission))+' m　·　'+(mission.step&&distance(mission)<7?'制动停车':Math.floor(mission.elapsed)+' 秒'));
 }
 const task=mission?(mission.step&&distance(mission)<5.1?'制动交货':'取消送货'):driving?'停车下车':c?'照料 '+c.name:locations[near]?.[2]||'';
 if(box.dataset.text!==task){
  box.dataset.text=task;
  box.innerHTML=task?b('interact','<kbd>E</kbd><span>'+esc(task)+'</span>',null,'glass action'):'';
 }
 const layer=document.getElementById('markers');
 if(!markers||driving){if(layer.children.length)layer.replaceChildren();return}
 const items=[];
 for(const [id,cow] of world.cows){
  const p=cow.ox.position,d=world.person.distanceTo(p);
  if(d>9.3)continue;
  const v=world.project(p.x,p.y+1.67*cow.ox.scale.y,p.z);
  if(!v||v.x<.055||v.x>.945||v.y<.12||v.y>.8)continue;
  const c=cow.c;
  items.push({x:v.x,y:v.y,d,id,text:esc(c.name),ok:c.fed&&c.water>=90,sub:breeds[c.breed].name});
 }
 const seen=new Set(),placed=[];
 for(const it of items.sort((a,b)=>a.d-b.d)){
  const {id,x,y}=it;
  if(placed.some(p=>Math.abs(x-p.x)*innerWidth<110&&Math.abs(y-p.y)*innerHeight<50))continue;
  if(innerWidth<650&&x<.48&&y<.32)continue;
  let el=document.getElementById('tag'+id);
  if(!el){el=document.createElement('button');el.id='tag'+id;el.className='animal-tag';el.dataset.c='cowSelect/'+id;layer.append(el)}
  if(el.dataset.name!==it.text+it.ok){
   el.dataset.name=it.text+it.ok;el.innerHTML='<b>#'+id+'</b> '+it.text+(it.ok?' '+ico('Check',13):'');
  }
  el.style.left=x*100+'%';el.style.top=y*100+'%';seen.add(el);placed.push(it);
 }
 for(const el of [...layer.children])if(!seen.has(el))el.remove();
}
function chart(world){
 const et=(Math.abs(world.person.x)<70?((world.person.x+34)/63)*100:50);
 const nt=((world.person.z+23)/55)*100;
 const mark=(id,x,y)=>`<button class="pin" style="left:${x}%;top:${y}%" data-c="go/${id}">${ico(locations[id][1],16)}${locations[id][0]}</button>`;
 const tx=(world.truck.position.x+34)/63*100,tz=(world.truck.position.z+23)/55*100;
 return `<div class="mapchart">
 <svg viewBox="0 0 630 550" preserveAspectRatio="none" style="width:100%;height:100%" aria-label="牧场平面地图">
  <defs><pattern id="grid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" stroke="#8c8551" opacity=".16" stroke-width="2" fill="none"/></pattern>
  <pattern id="trees" width="37" height="37" patternUnits="userSpaceOnUse"><path d="M19 4L8 27H30Z" fill="#547348" stroke="#324d2d" stroke-width="2"/><path d="M19 27V34" stroke="#916739" stroke-width="3"/></pattern></defs>
  <rect width="630" height="550" fill="#d5d5a2"/><path d="M0 283L248 310L290 250L630 255V460H0Z" fill="#cbad75" opacity=".6"/>
  <path d="M0 2H630V358L573 381L561 92L372 110L300 137L223 47L60 33L18 376L110 462H0Z" fill="url(#trees)"/>
  <path d="M0 451H630" stroke="#837660" stroke-width="70"/><path d="M0 451H630" stroke="#f4d79d" stroke-width="4" stroke-dasharray="23 13"/>
  <path d="M161 153L151 348L329 339L348 450M335 344L488 260L486 203" stroke="#f0d8aa" stroke-width="34" fill="none"/>
  <g stroke="#806238" stroke-width="4"><rect x="55" y="162" width="172" height="138" rx="7" fill="#afc27c"/><path d="M140 165V300" stroke-dasharray="9 7"/>
  <rect x="69" y="71" width="118" height="86" rx="3" fill="#aa5535"/><path d="M69 115H185"/>
  <rect x="266" y="167" width="148" height="115" rx="5" fill="#428477"/><rect x="450" y="110" width="82" height="87" fill="#9c703f"/>
  <circle cx="451" cy="292" r="14" fill="#bd4425"/><circle cx="194" cy="184" r="17" fill="#7ba6ba"/></g>
  <rect width="630" height="550" fill="url(#grid)"/>
 </svg>
 ${mark('barn',19,19)}${mark('herd',20,46)}${mark('start',54,42)}${mark('house',78,28)}${mark('gas',76,54)}${mark('road',48,82)}${mark('farm',91,39)}
 ${tx>0&&tx<100&&tz>0&&tz<100?'<span class="truck-pin" style="left:'+tx+'%;top:'+tz+'%">'+ico('Truck',22)+'</span>':''}
 <i class="you" style="left:${Math.min(98,Math.max(2,et))}%;top:${Math.min(98,Math.max(2,nt))}%"></i>
 <span class="north">↑ N</span></div>`;
}
export function mapPanel(s,world){
 const event=currentEvent(s);
 return dialog('暮野牧场地图','SUNSET RANGE · ROUTE 07',`
 <div class="map-flex"><div>${chart(world)}<div class="legend"><i></i> 你的位置　　${ico('Truck',16)} 皮卡</div></div><div class="map-links">
 ${Object.keys(locations).map(id=>go(id,'',locations[id][2])).join('')}${b('rescue','脱困 <kbd>U</kbd>','Map','')}</div></div>
 ${tip('<b>'+event.title+'</b>　'+esc(event.text),'Sunrise')}`,{cls:'atlas'});
}

export function brushScreen(cow){
 return '<div class="care-screen"><div class="glass care-header">'+ico('Brush',22)+'<div><b>'+esc(cow.name)+'　·　亲手刷毛</b><small>按住并沿牛身往返拖动，清理三处被毛。</small></div></div>'+
  '<div class="glass care-zones">'+['肩部','背腹','后胯'].map((v,i)=>'<div><span>'+v+'</span><b id="zone'+i+'">0%</b></div>').join('')+'</div>'+
  ib('stopBrush','X','结束刷毛','glass care-exit')+'</div>';
}
