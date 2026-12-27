import {grounds,herdReport,near,availableCow,forage} from '../core/pasture.js';
import {steer} from '../core/steering.js';
import {clamp,clock,weatherTable} from '../core/catalog.js';
import {button as b,iconBtn as ib,esc,ico,set,tip,row} from './kit.js';
export const colors=['#ffcb65','#8beddd','#ff9781','#d2bbff'];
const pair=(n,total)=>n+'/'+total;
const el=id=>document.getElementById(id);

export const needsCare=c=>(!c.vet&&c.health<60)||c.clean<38||(!c.fed&&c.age<3);
export function dailyNote(c){
 if(!c.fed&&c.age<3)return '待喂奶';
 if(!c.vet&&c.health<60)return '需就诊';
 if(c.water<30)return '缺水';
 if(!c.checked)return '待巡检';
 if(!c.fed)return '待喂';
 if(c.water<90)return '待补水';
 if(c.clean<38)return '待刷毛';
 return '已照料';
}
export function herdPlan(s){
 const n=s.herd.length,day=s.today.pasture;
 const count=fn=>s.herd.filter(fn).length;
 const checked=count(c=>c.checked),fed=count(c=>c.fed),wet=count(c=>c.water>=90);
 const ready=s.herd.filter(availableCow),out=ready.length;
 const need=Math.ceil(ready.reduce((a,c)=>a+forage(c),0));
 const left=s.herd.filter(c=>!availableCow(c)&&(!c.fed||c.water<90));
 const care=s.herd.filter(needsCare);
 const missed=s.herd.find(c=>!c.fed||c.water<90);
 const show=left[0]??care[0]??missed;
 const step=checked<n?0:fed<n||wet<n?1:care.length||s.barn<43?2:3;
 const outdoor=!day&&out>0&&s.minute<=1230;
 const busy=day?day.full?'已归栏':day.abort?'提前收队':'已收队':!out?'全群留栏':'已入夜';
 const first=ready.length?Math.min(...ready.map(forage)):0;
 const dry=Math.max(...s.grass)<first;
 const w=weatherTable[s.weather],weather=w.name+' '+w.temp+'°C';
 const climate=s.weather==='heat'?'热天可先去溪边饮水。':s.weather==='rain'?'雨天走慢些，归栏后查看被毛。':s.weather==='frost'?'霜冻时草恢复慢，可改喂干草。':'';
 const ration=day?'东坡用草 '+day.used[0]+' · 西坡 '+day.used[1]:outdoor?
  '带 '+out+' 头，约需 '+need+' 份草。'+(dry?'两片草场都不够吃，建议舍饲优质干草。':s.grass[0]+s.grass[1]<need?'鲜草不足，归栏后补饲干草。':'东坡采食快，西坡更添风味。')+climate:
  out?'天已晚，留在牛舍喂一份日粮并补水。':'幼犊、身体虚弱或今天看过兽医的牛需要舍饲。';
 const feed=missed?b('cowSelect/'+(left[0]||missed).id,'去补给','Wheat','slim prime'):b('feedDesk','查看饲喂','Wheat','slim');
 const action=outdoor?b('turnout','牵牛放牧','Footprints',dry?'slim':'prime'):feed;
 const summary=day?(left.length?'还有 '+left.length+' 头留栏牛需要补给。':day.full?'全群吃饱喝足，信任和心情上升。':'漏喂的牛仍可在围场补饲、补水。'):'选择一片草场，等牛吃完，再去溪边、回木门。';
 const plan=[
  ['早晨巡栏',checked===n?'已检查 '+n+' 头，今晚生病风险降低':'查看病弱牛、孕牛与新生幼犊',checked===n,
   b('all/check',checked===n?'已巡检':'巡检全群','ClipboardCheck','slim'+(!step?' prime':''),checked===n)],
  ['放牧或舍饲','饲喂 '+pair(fed,n)+'　饮足 '+pair(wet,n),fed===n&&wet===n,action],
  ['归栏护理',care.length?care.length+' 头需照料，先看'+esc(care[0].name):s.barn<43?'牛舍需要清扫':step<2?'全群吃饱喝足后，复查清洁与健康':'体况平稳，可刷毛或查看肉质',step===3,
   care.length?b('cowSelect/'+care[0].id,'去照料','HandHeart','slim'):s.barn>=43?b('feedDesk','查看牛只','HandHeart','slim'):b('go/barn','去清扫','Brush','slim')],
  ['备肉开店',s.prep?'制饼台还有一批肉，装盘后可开店。':s.shipments.length?'已有 '+s.shipments.length+' 批在途，冷库可查到货日。':s.record.length?'在冷库按耳标查库存和顾客评分。':'开局有自养肉。达标牛可签约，两天后交货。',false,
    s.prep?b('go/prep','继续制饼','Beef','slim prime'):s.record.length?b('coldTab/road','查耳标','ClipboardList','slim'):b('coldTab/plan','看供给','Calculator','slim'+(step===3?' prime':''))]
 ];
 return `<div class="husbandry"><div class="h-title"><strong>今日养牛流程</strong><small>第 ${s.day} 天 · ${weather} · ${n} 头</small></div>
  ${plan.map(([name,sub,ok,cta],i)=>`<div class="h-step ${i===step?'next':''} ${ok?'done':''}">
   <i>${ok?ico('Check',15):i+1}</i><div><b>${name}</b><small>${sub}</small></div>${cta}</div>`+
   (i===1?`<div class="h-trip">
    <div>${day?'<strong>'+busy+'　'+day.ate+' 头采食 · '+day.drank+' 头饮足</strong>':
     '东坡 '+Math.floor(s.grass[0])+'　西坡 '+Math.floor(s.grass[1])+'　·　'+(outdoor?dry?'草场待恢复':'可放牧':busy)}</div>
    ${ration}${outdoor||day?'<br>'+summary:''}
    ${outdoor?'<br>'+b('feedDesk',dry?'前往舍饲补给':'赶时间？直接舍饲','Wheat','clear tiny'):''}</div>`:'')).join('')}
 </div>`+
 (left.length?tip('留栏照料 · '+left.map(c=>esc(c.name)+'（'+(!c.fed&&c.age<3?'喂代乳料':c.fed?'补清水':c.vet?'今日就诊':'体弱')+'）').join('、'),'Milk'):'')+
 (show&&step>=1&&(!outdoor||care.length||left.length)?row(esc(show.name)+' · #'+show.id,advice(show,s),b('cowSelect/'+show.id,'去照料','','tiny'),'HeartPulse'):'');
}
export function advice(c,s){
 const notes=[];
 if(c.health<60&&!c.vet)notes.push('健康偏低，可预约兽医');
 if(c.age<3)notes.push(c.fed?'幼犊今天已喝奶':'不足 3 月龄，留栏喂代乳料');
 else if(c.vet)notes.push('今天就诊，留栏休养');
 else if(!c.fed)notes.push(s.today.pasture?'还有一餐没吃，选一份日粮':'可随队出牧或选日粮舍饲');
 if(c.water<40)notes.push(s.weather==='heat'?'热天缺水，尽早补满':'缺水，需尽快补水');
 else if(c.water<90&&(c.fed||c.age<3||!availableCow(c)))notes.push('饮水还没补满');
 if(c.pregnant)notes.push(c.pregnant<=3?'临近产犊，注意清洁和饮水':'孕期，保留犊牛栏');
 if(c.clean<45)notes.push('被毛较脏，建议刷毛');
 if(c.calm<42)notes.push('有些紧张，刷毛或散步可放松');
 return notes.join('。')||'状态平稳，可查看体重、油花和风味变化。';
}
function canSplit(p){
 if(p.herd.length<2)return false;
 const seats=p.riders.flatMap((r,i)=>r?[i]:[]);
 const sizes=seats.map(i=>p.herd.filter(v=>v.leader===i).length);
 return Math.max(...sizes)-Math.min(...sizes)>1;
}
const stations={west:'Leaf',east:'Wheat',spring:'Droplets',gate:'Fence'};
const pinCoords={west:[-10.4,-3.6],east:[3.65,-8.8],spring:[10.3,3.1],gate:[-3.9,8.3]};
export function trailScreen(s,net,close){
 const seat=net?.seat||0,host=!seat;
 const loc=Object.entries(grounds);
 const actions=b('whistle','短哨','Volume2','glass')+b('waitHerd','<span id="waitLabel">停队</span>','Hand','glass')+
   (net?b('roundUp','<span id="groupLabel">集群</span>','Users','glass'):'')+(host?b('stable','清点归栏','CheckCheck','prime'):'');
 return `<section class="trail-screen">
  <div class="trail-status glass"><div class="trail-day">${ico('Fence',24)}<span>放牧中 <b id="trTime"></b></span></div>
   <div id="trCounts">${['采食','饮足','入栏'].map((label,i)=>'<span>'+label+' <b id="trNum'+i+'"></b></span>').join('')}</div>
  </div>
  <div class="trail-tools">${host?b('abandonTrail','收队','DoorOpen','glass') : ''}
  ${ib('trailView','Camera','切换跟随与全景 · V','glass')+ib('guide','BookOpen','放牧说明 · H','glass')+
   (net?ib('team','Users','协作与分工','glass'):ib('pause','Menu','暂停','glass'))}</div>
  <div class="trail-pins">${loc.map(([id,p])=>`<button class="pin" id="trPin-${id}" data-c="way/${id}">${ico(stations[id],15)}${p.title}</button>`).join('')}
  ${s.outing.herd.map(v=>`<button type="button" id="trOx${v.id}" data-c="stayCow/${v.id}" class="trail-cow" title="单独停留或跟上"><b></b><i></i></button>`).join('')}
  ${s.outing.riders.map((r,i)=>r?`<span id="trLeader${i}" style="--tone:${colors[i]}">${i===seat?'我':esc(net?.players[i]?.name||'领队')}</span>`:'').join('')}</div>
  <div class="trail-dock">
   <div id="trAdvice" class="glass" role="status"></div>
   <div class="trail-row">
    <div class="trail-zones glass">${loc.map(([id,p])=>b('way/'+id,'<span>'+p.title+'<small id="tr'+id+'"></small></span>',stations[id],'clear')).join('')}</div>
    <div class="trail-actions">${actions}</div>
   </div>
  </div>
  <div id="stick" aria-label="移动摇杆"><i></i></div>
 </section>`;
}
function suggest(s,seat){
 const p=s.outing,me=p.riders[seat],r=herdReport(s,seat),all=herdReport(s);
 const mine=p.herd.filter(v=>v.leader===seat);
 const at=key=>near(me,grounds[key]);
 const urgent=mine.find(v=>v.missed);
 if(urgent)return ['whistle',s.herd.find(c=>c.id===urgent.id).name+' 掉队了，吹短哨召回'];
 if(!r.total){
  if(seat===0&&all.inside===all.total&&all.ate===all.total&&all.drank===all.total)return ['stable','全群到齐，点「清点归栏」完成放牧'];
  if(canSplit(p))return ['splitHerd','队友正在领牛，点「分队」可重新分工'];
  return ['','牛比领队少，点「集群」可接手带牛'];
 }
 const held=mine.filter(v=>v.parked);
 if(held.length){
  const first=s.herd.find(c=>c.id===held[0].id).name;
  return ['whistle',(held.length===1?first:held.length+' 头牛')+' 在原地等候，再点牛跟上或吹哨集齐'];
 }
 if(me.rest)return ['waitHerd','牛群停下了，点「跟上」或选个目的地'];
 const east=s.grass[0],west=s.grass[1],stock=Math.min(...mine.filter(v=>!v.ate).map(v=>forage(s.herd.find(c=>c.id===v.id))));
 const food=r.ate<r.total,water=r.drank<r.total;
 const out=food&&Math.max(east,west)<stock;
 if(food&&!out){
  if((at('west')&&west>=stock)||(at('east')&&east>=stock)){
   const eating=mine.filter(v=>v.munch&&!v.ate).length;
   return ['',eating?eating+' 头吃草中　·　点牛可让它单独留在这里':'在草场中央停留，等牛群靠近'];
  }
  if(at('spring')&&water)return ['','先等牛群饮足，再带它们去吃草'];
  const recommend=west>=r.need&&s.weather!=='heat'?'west':east>=stock?'east':'west';
  if(at('west')||at('east'))return [recommend,'这片草不够了，换到'+grounds[recommend].title];
  return [recommend,'① 点草场带队吃草　·　也可点地面自由移动'];
 }
 if(water){
  if(at('spring'))return ['','等牛群来到浅滩，饮足后再回木门'];
  return ['spring',(out?'草量不足，回栏后可补饲。':'② ')+'去溪边饮水'];
 }
 if(!at('gate'))return ['gate',(out?'牧草不足，回栏补饲':'③ 带牛回木门，走慢些别落下小牛')];
 if(all.inside<all.total)return ['whistle',r.inside<r.total?'等待掉队的牛，可吹哨加快归队':'等队友把剩余的牛带回来'];
 return ['stable',seat?'全群到齐，等房主清点归栏':'全群到齐，点「清点归栏」完成放牧'];
}
export function trailFrame(s,stage,net,close){
 const p=s.outing,me=net?.seat||0,all=herdReport(s),r=p.riders[me];
 if(!r||!el('trTime'))return;
 set('trTime',clock(s.minute));
 const [key,msg]=suggest(s,me),mine=herdReport(s,me);
 set('trAdvice',(net?'我带 '+mine.total+' 头　·　':'')+msg);
 set('waitLabel',r.rest?'跟上':'停队');
 const group=el('groupLabel');
 if(group){
  const split=canSplit(p),btn=group.closest('button');
  btn.hidden=p.riders.filter(Boolean).length<=1;
  btn.dataset.c=split?'splitHerd':'roundUp';
  set('groupLabel',split?'分队':'集群');
 }
 const active=key in grounds?'way/'+key:key;
 for(const item of document.querySelectorAll('.trail-dock button'))item.classList.toggle('now',item.dataset.c===active);
 for(const [i,count] of [all.ate,all.drank,all.inside].entries()){
  set('trNum'+i,pair(count,all.total));el('trNum'+i).classList.toggle('ok',count===all.total);
 }
 for(const [id,k] of Object.entries(grounds)){
  const label=el('trPin-'+id),[x,z]=pinCoords[id];
  const pt=stage.project(x,.48,z);
  label.hidden=close||!pt||pt.x<.086||pt.x>.914||pt.y<.165||pt.y>.78;
  if(!label.hidden){
   label.style.left=pt.x*100+'%';label.style.top=pt.y*100+'%';
   label.classList.toggle('now',key===id);
  }
  set('tr'+id,id==='gate'?'收队地点':id==='spring'?'补满水分':(id==='west'?'风味':'快食')+' · '+Math.floor(s.grass[k.field]));
 }
 const boxes=[];
 function place(o,x,y,z,width){
  const pt=stage.project(x,y,z);
  if(!pt)return false;
  const left=pt.x*innerWidth,top=pt.y*innerHeight;
  if(top<66||top>innerHeight-83||left<width||left>innerWidth-width||
   boxes.some(([u,v,w])=>Math.abs(left-u)<width+w&&Math.abs(top-v)<24))return false;
  boxes.push([left,top,width]);o.style.left=left+'px';o.style.top=top+'px';return true;
 }
 p.riders.forEach((v,i)=>{
  const label=el('trLeader'+i);if(!label)return;
  label.hidden=!v||!place(label,v.x,2.08,v.z,23);
 });
 for(const v of [...p.herd].sort((a,b)=>Number(b.missed)-Number(a.missed))){
  const label=el('trOx'+v.id),cow=stage.cows.get(v.id);
  if(!label||!cow)continue;
  const c=s.herd.find(c=>c.id===v.id),progress=v.drinking?v.sip:v.munch?v.graze:0;
  const active=v.drinking||v.munch&&!v.ate;
  const word=v.missed?'掉队！':v.parked?(active?v.drinking?'留·饮水':'留·吃草':'停留'):v.drinking?'饮水':active?'吃草':v.ate&&v.drank?'✓':v.ate?'饱':v.drank?'饮足':'';
  label.hidden=(!close&&!word&&p.herd.length>6)||!place(label,v.x,cow.ox.scale.y*1.7+.16,v.z,word?32:21);
  if(label.hidden)continue;
  label.classList.toggle('lost',v.missed);label.classList.toggle('parked',!!v.parked);label.style.setProperty('--tone',colors[v.leader]);
  const str=(close||v.missed||!active&&p.herd.length<=6?c.name+' ':'')+word;
  const tag=label.firstElementChild;
  if(tag.textContent!==str)tag.textContent=str;
  label.lastElementChild.hidden=!active;
  if(active)label.lastElementChild.style.width=progress*100+'%';
 }
}
export function trailKeys(app,move,now,dt){
 const seat=app.net?.seat||0,r=app.game.outing?.riders[seat];if(!r)return;
 const dx=move.right||0,dz=-move.forward||0,n=Math.hypot(dx,dz);
 if(app.closeTrail&&n>.071){
  const a=steer(app.holding&&app.trailAim!=null?app.trailAim:r.angle-Math.PI,{...move,side:0},dt);
  app.trailAim=a.angle;
  if(app.holding&&app.nextLead>now)return;
  app.holding=true;app.nextLead=now+92;
  const inc=move.run?1.65:.93;
  app.do({op:'lead',value:a.angle,x:clamp(r.x+a.x*inc,-13.5,13.5),z:clamp(r.z+a.z*inc,-10.9,10.9),run:!!move.run});
  return;
 }
 if(n>.071){
  if(app.holding&&app.nextLead>now)return;
  app.holding=true;app.nextLead=now+92;
  const inc=(move.run?1.65:.93)/Math.max(.62,n);
  app.do({op:'lead',move:true,x:clamp(r.x+dx*inc,-13.5,13.5),z:clamp(r.z+dz*inc,-10.9,10.9),run:!!move.run});
 }else if(app.holding){
  app.holding=false;app.do({op:'lead',x:r.x,z:r.z,value:app.closeTrail?app.trailAim:null});
 }
}
export function trailClick(app,op,id){
 const s=app.game;
 if(op==='way'&&Object.hasOwn(grounds,id)){
  let {x,z}=grounds[id];
  if(app.net){
   const team=s.outing.riders.flatMap((v,i)=>v?[i]:[]),i=team.indexOf(app.net.seat);
   const a=i*Math.PI*2/team.length+.215;
   if(team.length>1){
    // Spread the leaders that choose the same destination without moving
    // the target outside the grazing or drinking radius.
    x+=.73*Math.cos(a);z+=.86*Math.sin(a);
   }
  }
  app.holding=false;return app.do({op:'lead',x,z});
 }
 if(op==='stayCow'){
  const tag=Number(id),v=s.outing.herd.find(c=>c.id===tag);
  if(!v)return;
  if(v.leader!==(app.net?.seat||0))return app.toast(app.net.players[v.leader].name+' 正在带这头牛');
  if(v.missed)return app.toast('它掉队了，先吹短哨召回');
  if(s.outing.riders[v.leader].rest)return app.toast('队伍停下了，先点「跟上」再单独留牛');
  return app.do({op,tag});
 }
 if(op==='trailView'){
  app.closeTrail=!app.closeTrail;app.trailAim=null;
  app.toast(app.closeTrail?'近景跟拍 · 左右转身，上下前后走':'牧场全景 · 按地图方向移动');return;
 }
 if(op==='abandonTrail')return app.confirm('提前收队？','牛群会被带回，已经吃掉的草不会恢复。未吃饱、喝足的牛可在围场补给。',()=>app.do({op}),'结束放牧');
 if(op==='stable'){
  if(app.net?.seat)return app.toast('全群回到木门后，由房主清点归栏');
  const r=herdReport(s);
  if(r.inside===r.total&&(r.ate<r.total||r.drank<r.total))
   return app.confirm('还没吃饱喝足','采食 '+pair(r.ate,r.total)+'，饮足 '+pair(r.drank,r.total)+'。现在收队后今天不能再次放牧。',()=>app.do({op}),'确认归栏');
 }
 if(['whistle','roundUp','splitHerd','waitHerd','stable'].includes(op))return app.do({op});
}
