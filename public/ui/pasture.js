import {escortFrame,escortScreen,escortClick} from './escort.js';
import {foldFrame,foldScreen,foldClick} from './nightpen.js';
import {atCamp} from '../core/nightpen.js';
import {miniCountry} from './atlas.js';
import {countryKit,countryFrame,stayOnPrints,expeditionOp,expeditionClick,gateOptions} from './expedition.js';
import {grazingNote,grazingLine} from '../core/lease.js';
import {highland,farFromHome,nextGrazing} from '../core/country.js';
import {stockCount} from '../core/droving.js';
import {runButton,raceHud,runKeys,runClick} from './barrels.js';
import {porchGreeting} from './talk.js';
import {trailTasks,updateTasks} from './tasks.js';
import {trailHint} from './journal.js';
import {recenter,showCenter} from './passage.js';
import {centerTrail} from './lens.js';
import {petControls,petControlsStep,petFrame,callCow} from './greet.js';
import {breakControls,ridgeFrame} from './picnic.js';
import {cutInfo,nearby,flowerTitle,settle} from '../core/stockwork.js';
import {mounted,boarding,mounts} from '../core/horse.js';
import {toyButton} from './disc.js';
import {waypoint,safeTarget,gateLift,near as inside} from '../core/range.js';
import {assignment,grounds,herdReport,near,availableCow,forage} from '../core/pasture.js';
import {steer} from '../core/steering.js';
import {clock,weatherTable} from '../core/catalog.js';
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
// Match the resume action and only count animals that may leave the barn.
export function resumeAdvice(s){
 if(!s.today.pasture||s.today.pasture.full||s.today.camp||s.minute>1230)return '';
 const herd=s.herd.filter(availableCow),hungry=herd.filter(c=>!c.fed);
 if(!hungry.length){
  const dry=herd.filter(c=>c.water<90).length;
  return dry?dry+' 头要喝水，带去白石溪，不重复扣草':'';
 }
 const portions=hungry.map(forage);
 const need=Math.round(portions.reduce((a,b)=>a+b,0)*10)/10,smallest=Math.min(...portions);
 const near=Math.max(...s.grass);
 const f=nextGrazing(s,grounds.gate,{need,smallest});
 const choice=near>=need?(s.grass[0]>=need?'东坡':'西坡'):f?.title;
 if(choice)return hungry.length+' 头还要 '+need+' 份草 · 去'+choice;
 if(near>=smallest)return '近坡还够一部分牛吃，带上干草补足';
 return stockCount(s)?'草场休养中，可随身带 '+stockCount(s)+' 份干草铺网':'草地和料仓都空了，先收草或买干草';
}
export function herdPlan(s){
 const n=s.herd.length,day=s.today.pasture,ramble=s.today.ramble;
 const checked=s.herd.filter(c=>c.checked).length,fed=s.herd.filter(c=>c.fed).length,wet=s.herd.filter(c=>c.water>=90).length;
 const ready=s.herd.filter(availableCow),left=s.herd.filter(c=>!availableCow(c)&&(!c.fed||c.water<90));
 const hungry=ready.filter(c=>!c.fed),infant=left.find(c=>c.age<3&&!c.fed);
 const need=Math.round(10*hungry.reduce((a,c)=>a+forage(c),0))/10;
 const first=Math.min(...hungry.map(forage)),dry=hungry.length>0&&Math.max(...s.grass)<first;
 const camp=s.today.camp;
 const care=infant||s.herd.find(c=>!atCamp(s,c.id)&&needsCare(c))||left.find(c=>!c.fed)||s.herd.find(c=>!c.fed);
 const weather=weatherTable[s.weather],out=ready.length>0&&s.minute<=1230;
 const resume=!!day&&!day.full&&ready.some(c=>!c.fed||c.water<90);
 const walk=!resume&&(!!day||!hungry.length),offer=grazingNote(s);
 const outer=Math.floor(s.range.reduce((sum,p)=>sum+p.left,0));
 const summary=camp?'有 '+camp.tags.length+' 头在'+highland(camp.id).title+'过夜。可以回店，打烊后决定从哪里出发。':resume?(resumeAdvice(s)||'天色已晚，留在牛舍补餐或饮水。'):
  day?'今天有 '+(day.fresh??day.ate)+' 头吃鲜草 · 近坡用草 '+(day.used[0]+day.used[1]).toFixed(1)+' · 外牧地 '+(day.cropped||[]).reduce((a,b)=>a+b,0).toFixed(1):
  walk?'今天出门不扣草量，慢走陪伴能增加信任。':
  dry?'两坡缺草，远牧地图上还剩 '+outer+' 份。也可以带着干草就地补饲。':
  '约需 '+need+' 份鲜草，可省 '+hungry.length+' 份干草。'+(s.weather==='heat'?'热天记得去松林歇脚。':'西坡更添风味，东坡采食快。');
 const feed=care?b('cowSelect/'+care.id,infant?'去喂奶':'去照料','HandHeart','slim prime'):
  wet<n?b('enterBarn/fillTrough','去水槽','Waves','slim prime'):b('feedDesk','看牛只','HandHeart','slim');
 const step=out&&!walk?0:fed<n||wet<n||care?1:s.barn<78?2:3;
 const trip=camp?b('recallCamp','请带回 · 15 分','Fence','slim'):out?b(resume?'turnout/resume':walk?'turnout/walk':'turnout',resume?'继续放牧':walk?'带群散步':'开门放牧','Footprints',walk?'slim':'prime'):b('feedDesk','去手喂','Milk','slim');
 const desk=[
  [camp?'驻牧中':walk?'陪牛走走':'山谷放养',camp?'扎牢 '+camp.firm+'/6 根桩 · 牧手加固 $'+camp.fee:out?'可出门 '+ready.length+' 头 · 近坡 '+Math.floor(s.grass[0]+s.grass[1])+' / 外牧地 '+outer+' 份':ready.length?'天色已晚，留栏护理':'今天牛只需要留栏照料',!!day?.full||!!ramble?.full,trip],
  ['围场护理','饲喂 '+pair(fed,n)+'　饮足 '+pair(wet,n)+'　巡检 '+pair(checked,n),fed===n&&wet===n&&!care,feed],
  ['牛舍换草','清洁度 '+Math.round(s.barn)+'% · 堆肥 '+s.farm.compost+' 袋',s.barn===100,
    b('enterBarn',s.barn===100?'去牛舍':s.today.bedding?'继续整理':'亲手打扫','Shovel','slim'+(step===2?' prime':''))],
  ['备肉开店',s.prep?'制饼台还有半成品。':s.shipments.length?'已有 '+s.shipments.length+' 批在途。':'在冷库按耳标查库存和口碑。',false,
    s.prep?b('go/prep','继续制饼','Beef','slim prime'):s.record.length?b('coldTab/road','查耳标','ClipboardList','slim'):b('coldTab/plan','看供给','Calculator','slim'+(step===3?' prime':''))]
 ];
 const photo=assignment(s);
 return `<div class="husbandry"><div class="h-title"><strong>今天的牧场</strong><small>第 ${s.day} 天 · ${weather.name} ${weather.temp}°C · ${n} 头</small></div>
  ${desk.map(([name,sub,ok,cta],i)=>`<div class="h-step ${i===step?'next':''} ${ok?'done':''}">
   <i>${ok?ico('Check',15):i+1}</i><div><b>${name}</b><small>${sub}</small></div>${cta}</div>`+
   (i===0?`<div class="h-trip">${summary}
    ${b('orders','今日牧务 · 找人和带路','ClipboardList','tiny work-plan')}
    ${offer&&(!walk||offer.done)?'<br><b class="offer-note">'+grazingLine(offer)+'</b>':''}
    ${ramble?'<br>散步 '+ramble.distance+' 米 · '+ramble.bonds+' 头结伴同行。':''}
    ${out?'<br>'+(s.today.picture?'报社已付 $'+s.today.picture.pay:'报社约拍「'+photo.title+'」 · $12–22'):''}
    </div>`:'')+(i===1&&left.length?tip('留栏 · '+left.map(c=>esc(c.name)+'（'+(!c.fed&&c.age<3?'喂代乳料':c.fed?'补清水':c.vet?'今日就诊':'体弱')+'）').join('、'),'Milk'):'')).join('')}
 </div>`;
}
export function advice(c,s){
 const notes=[];
 if(c.health<60&&!c.vet)notes.push('健康偏低，可预约兽医');
 if(c.age<3)notes.push(c.fed?'幼犊今天已喝奶':'不足 3 月龄，留栏喂代乳料');
 else if(c.vet)notes.push('今天就诊，留栏休养');
 else if(!c.fed)notes.push(s.today.pasture?'可继续放牧或选一份日粮':'可随队出牧或选日粮舍饲');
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
const stations={west:'Leaf',east:'Wheat',spring:'Droplets',shade:'Sun',gate:'Fence'};
const pinCoords={west:[-22.4,-9.6],east:[4.65,-22.8],spring:[20.3,6.1],shade:[-21,-27],gate:[-4.9,27.3]};
function compass(p){
 return `<div class="trail-atlas"><svg viewBox="-39 -34 70 70" role="img" aria-label="草场位置、牛群与行进方向">
  ${miniCountry()}
  ${p.herd.map(v=>`<circle id="ox-dot${v.id}" r="1.16" stroke="#201a14" stroke-width=".49"/>`).join('')}
  <circle id="dest-dot" r="3.24" fill="#f3a32989" stroke="#ffdc79" stroke-width=".84" visibility="hidden"/>
  <circle id="flank-dot" r="1.9" fill="#86ffef" stroke="#174c46" stroke-width=".49" visibility="hidden"/>
  <circle id="track-dot" r="3.3" stroke="#ffeb9b" stroke-width=".67" fill="#fda13569" visibility="hidden"/>
  <circle id="dog-dot"  r=".91" fill="white"/>
  <path id="rider-dot" fill="#fff6c8" stroke="#322011" stroke-width=".43" d="M0 -3.1L2.02 2.41L0 1.03L-2.02 2.41Z"/>
 </svg><button type="button" class="map-hit" data-c="atlas" title="远牧地图 · M" aria-label="远牧地图"><span>牧区图 <kbd>M</kbd></span></button><small id="sidePace"></small>
 <button type="button" id="ride" data-c="saddle" class="glass" title="唤马或下马 · X">
 <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 27c7-7 6-9 7-13l-4-1c-1-5 4-8 10-8l3-3 1 6 6 9c2 3-2 6-5 4l-6-3c-1 4 0 6 2 9Z"/><path d="M12 6 5 8 2 16l4-1-2 5m16-9-6 6m11-2-6 5M4 27h16"/><circle cx="19" cy="12" r=".8"/></svg>
 <span><b id="rideTitle"></b><small id="rideTip"></small></span></button>${runButton()}</div>`;
}
export function trailScreen(s,net,close){
 const seat=net?.seat||0,host=!seat,p=s.outing,trip=p.walk?'林间散步':'山谷放牧';
 if(p.drive)return escortScreen(p,net);
 if(p.fold)return foldScreen(p,net);
 const loc=Object.entries(grounds);
 const actions=b('whistle','短哨','Volume2','glass')+b('roam','<span id="freeLabel">自由放养</span>','Leaf','glass')+
  b('fetch','<span id="dogLabel">派麦粒</span>','Dog','glass')+
  b('waitHerd','<span id="waitLabel">停队</span>','Hand','glass wait-herd')+
  (net?b('roundUp','<span id="groupLabel">集群</span>','Users','glass'):'')+(host?b('stable','清点归栏','CheckCheck','prime'):'');
 return `<section class="trail-screen">
  ${recenter()}
  <div class="trail-status glass"><div class="trail-day">${ico('Fence',22)}<span>${trip} <b id="trTime"></b></span></div>
   <div id="trCounts">${[p.walk?'同行':'饱腹','饮足','入栏'].map((label,i)=>'<span>'+label+' <b id="trNum'+i+'"></b></span>').join('')}</div>
  </div>
  ${passage()}<div class="trail-tools">${host?b('abandonTrail','收队','DoorOpen','glass') : ''}
  ${b('journal','山谷手记','NotebookPen','glass',false,'山谷手记 · N')+ib('trailView','Map','切换跟随与全景 · V','glass')+ib('guide','BookOpen','放牧说明 · H','glass')+
   (net?ib('team','Users','协作与分工','glass'):ib('pause','Menu','暂停','glass'))}</div>
  <button aria-label="报社约拍 · P" hidden id="pressJob" data-c="lens" class="glass">${ico('Camera',22)}<span><strong id="pressTitle"></strong><small id="pressHelp"></small></span></button>
  ${petControls()}${toyButton()}${compass(p)}
  <button data-c="cutCow" hidden id="sortHerd" class="glass">${ico('Footprints',21)}<span><b id="sortLabel"></b><small id="sortHint"></small></span></button>
  <div id="flowerGoal" class="glass" hidden></div><span id="hoofTarget" hidden>站到这里</span>
  <div class="trail-pins">
   <button hidden type="button" id="sighting" class="pin" data-c="lens">${ico('PawPrint',16)}<b id="sightingText"></b></button>${loc.map(([id,point])=>`<button class="pin" id="trPin-${id}" data-c="way/${id}">${ico(stations[id],15)}${point.title}</button>`).join('')}
  ${p.herd.map(v=>`<button type="button" id="trOx${v.id}" data-c="stayCow/${v.id}" class="trail-cow" title="点一下停留或跟随，长按呼唤它"><b></b><i></i></button>`).join('')}
  <span id="trHand" style="--tone:#b4edd2" hidden></span>
  ${p.riders.map((r,i)=>r?`<span id="trLeader${i}" style="--tone:${colors[i]}">${i===seat?'我':esc(net?.players[i]?.name||'领队')}</span>`:'').join('')}</div>
  ${countryKit()}${trailTasks()}
  <div class="trail-dock">
   ${breakControls()}
   <div id="trAdvice" class="glass" role="status"></div>
   <div id="openRange">${gateOptions(s)}</div>
   <div class="trail-row" id="trailControl" ${p.opened==null?'hidden':''}>
    <div class="trail-zones glass">${['west','east','spring','shade','gate'].map(id=>b('way/'+id,'<span>'+grounds[id].title+'<small id="tr'+id+'"></small></span>',stations[id],'clear')).join('')}</div>
    <div class="trip-bar glass" id="tripBar" hidden></div>
    <div class="trail-actions">${actions}</div>
   </div>
  </div>
  ${raceHud()}
  <div id="stick" aria-label="移动摇杆"><i></i></div>
 </section>`;
}
function suggest(s,seat){
 const p=s.outing,me=p.riders[seat],r=herdReport(s,seat),all=herdReport(s);
 const mine=p.herd.filter(v=>v.leader===seat);
 const at=key=>near(me,grounds[key]);
 if(p.opened==null)return ['unlatch',mounted(me)?'坐稳了 · 开门后按方向键移动，按住 Shift 快跑':p.walk?'散步不扣草量 · 跟牛一起慢走，培养信任':'开门让牛自由找草、喝水。你也可以亲自带路。'];
 if(me.horse?.mode==='call')return ['','牧马正在赶来 · 停下脚步，等它靠近就能上马'];
 if(boarding(me))return ['',me.horse.mode==='up'?'踩上马镫，握好缰绳':'松开马镫，落地站稳'];
 if(gateLift(p)<.88)return ['','门闩已拉开 · 让牛群依次出门'];
 const driving=cutInfo(p,me);
 if(driving){
  const {arrived,d,v,flank}=driving,name=s.herd.find(c=>c.id===v.id).name;
  const text=arrived?d<2.32?'往回退两步，给它留点空间':'停在圈外，等它站稳':
    flank?'绕到蓝色蹄印上，别挡在牛前面':d>5.62?'点蓝色蹄印靠近牛，再慢慢跟上':d<2.21?'离得太近了，向旁边让一点':'慢慢跟着蓝色蹄印，把牛赶向黄旗';
  return ['',name+' · '+text];
 }
 const urgent=mine.find(v=>v.missed);
 if(p.dog.tag)return ['', '麦粒正在接 '+s.herd.find(c=>c.id===p.dog.tag).name+' · 在前面等它们'];
 if(urgent)return ['fetch',s.herd.find(c=>c.id===urgent.id).name+' 掉队了，派麦粒去接，或吹哨召回'];
 if(all.inside===all.total&&all.out===all.total&&at('gate'))return ['stable',seat?'全群到齐，等房主清点归栏':'全群到齐，按 E 清点归栏'];
 if(!r.total){
  if(canSplit(p))return ['splitHerd','队友正在领牛，点「分队」可重新分工'];
  return ['','牛比领队少，点「集群」可接手带牛'];
 }
 const held=mine.filter(v=>v.parked);
 if(held.length){
  const first=s.herd.find(c=>c.id===held[0].id).name;
  return ['whistle',(held.length===1?first:held.length+' 头牛')+' 在原地等候，再点牛跟上或吹哨集齐'];
 }
 if(me.rest)return ['waitHerd','牛群停下了，点「跟上」或选个目的地'];
 if(me.free&&p.time-p.opened<9)return ['','自由放养 · WASD 跟上去，或点下方地点亲自带路'];
 const east=s.grass[0],west=s.grass[1],stock=Math.min(...mine.filter(v=>!v.ate).map(v=>forage(s.herd.find(c=>c.id===v.id))));
 const food=!p.walk&&r.ate<r.total,water=r.drank<r.total;
 const out=food&&Math.max(east,west)<stock;
 const following=me.free?'自由放养':'我在带队';
 if(at('shade')&&r.ridge<r.total)return ['','林荫小憩 · 与牛一起停留，'+r.ridge+'/'+r.total+' 头已歇好'];
 if(at('shade')&&r.ridge===r.total)return ['gate',mounted(me)?'按 X 下马，铺开野餐毯歇歇脚':'牛群歇好了 · 可以坐下喝杯茶，或带队归栏'];
 if(food&&!out){
  const eating=mine.filter(v=>v.munch&&!v.ate).length;
  if(eating)return ['',eating+' 头正在吃草 · 试着用相机记录这一刻'];
  if(at('spring')&&water)return ['','牛群正走向浅滩，等它们饮足'];
  const recommend=west>=r.need&&s.weather!=='heat'?'west':east>=stock?'east':'west';
  if(at('west')&&west<stock||at('east')&&east<stock)return [recommend,'这片草不够了，换到'+grounds[recommend].title];
  return [me.free?'':recommend,following+(me.free?' · 点地面跟上牛群，空格吹哨叫回':' · 慢走等一等小牛，牛会跟到你身边')];
 }
 if(water){
  if(at('spring'))return ['','给牛群留点时间，等它们喝足再走'];
  if(!mounted(me)&&!out&&!s.today.petted&&mine.some(v=>v.visited&&Math.hypot(v.x-me.x,v.z-me.z)<10.8)&&Math.floor(p.time/6)%2===0)
   return ['spring','长按牛名，叫它来摸摸头 · 或去白石溪饮水'];
  return ['spring',(out?'草不够可以在牧区图换地，':following+' · ')+'带牛群去白石溪喝水'];
 }
 if(!at('gate'))return ['gate',out?'打开牧区图，换牧地或原地铺草网':p.walk?'慢走同行增进信任，或回到木门':'已吃饱喝足 · 可以带去松林歇脚，或回到木门'];
 if(me.free)return ['gate','点「木门归栏」集合牛群，等它们全部回来'];
 if(all.inside<all.total)return ['whistle',r.inside<r.total?'吹哨叫回牛群，也可派麦粒去接最远的一头':'等队友把剩余的牛带回来'];
 return ['','选个目的地，或吹哨后往门外走'];
}
import {passage,crowdHint} from './passage.js';
export function trailFrame(s,stage,net,close,app){
 const p=s.outing,me=net?.seat||0,all=herdReport(s),r=p.riders[me];
 if(p.drive)return escortFrame(app,stage,me);
 if(p.fold)return foldFrame(app,stage,me);
 // The herd can reach the grass before the last rider mounts.
 if(!el('trTime')&&el('reins')){
  app.resetKeys();app.draw();app.toast('已经接近牧地，继续带队去吃草');return;
 }
 if(!r||!el('trTime'))return;
 crowdHint(!r.hello&&!r.race&&!r.picnic&&!r.cut&&!['up','down','call'].includes(r.horse?.mode)&&r,p.herd,r.spaceUntil>p.time);
 set('trTime',clock(s.minute));
 showCenter(close&&!r.cut&&!r.picnic&&!r.hello&&Math.abs(stage.pan||0)+Math.abs(stage.tilt||0)>.09);
 if(ridgeFrame(s,r,el)||petFrame(s,r,me,stage,el))return;
 const closed=p.opened==null,story=assignment(s);
 el('trailControl').hidden=closed;el('openRange').hidden=!closed;
 el('pressJob').hidden=closed||!!r.cut;
 set('pressTitle',s.today.picture?'已登报 +$'+s.today.picture.pay:'报社约拍 · '+story.title);
 set('pressHelp',s.today.picture?'P 拍照留念':story.hint+' · P');
 const hint=trailHint(s,stage,r);
 el('pressJob').classList.toggle('tracking',!!hint);
 const horse=r.horse,mode=horse?.mode;
 const driving=cutInfo(p,r),cut=el('sortHerd');
 const wanted=driving?.v||(mounted(r)&&nearby(s,me));
 const name=wanted?s.herd.find(c=>c.id===wanted.id).name:'';
 cut.hidden=!mounted(r)||closed||!driving&&(r.z>15.8||farFromHome(r.x,r.z));
 cut.disabled=!wanted||!!p.dog.tag;
 cut.classList.toggle('working',!!driving);
 set('sortLabel',driving?'结束赶牛':wanted?'赶牛 · '+name:p.herd.some(v=>v.leader===me&&!s.today.herded?.includes(v.id))?'靠近牛再赶':'今日已练完');
 set('sortHint',driving?flowerTitle(driving.dest.field)+' · '+Math.ceil(driving.left)+' m':'B 赶进花甸 · 可选');
 for(const [id,c] of [['dest-dot',driving?.dest],['flank-dot',driving?.behind]]){
  const dot=el(id);dot.setAttribute('visibility',c?'visible':'hidden');
  if(c){dot.setAttribute('cx',c.x);dot.setAttribute('cy',c.z)}
 }
 const last=s.today.herded?.at(-1)||0;
 if(stage.lastDrive&&s.today.herded?.includes(stage.lastDrive)){
  const cow=s.herd.find(c=>c.id===stage.lastDrive);
  stage.goodDrive={until:p.time+5,name:cow?.name||'这头牛'};
  stage.lastDrive=0;
 }else stage.lastDrive=r.cut?.tag||0;
 if(!last||stage.goodDrive?.until-p.time>6)stage.goodDrive=null;
 for(const [id,mark,h] of [['flowerGoal',driving?.dest,1.72],['hoofTarget',driving?.behind,.63]]){
  const o=el(id),pt=mark&&stage.project(mark.x,h,mark.z);
  o.hidden=!pt||pt.x<.1||pt.x>.9||pt.y<.1||pt.y>.817||id==='hoofTarget'&&(driving.arrived||Math.hypot(mark.x-r.x,mark.z-r.z)<1.2);
  if(!o.hidden&&id==='flowerGoal'){
   const atlas=el('ride').getBoundingClientRect();
   if(pt.x*innerWidth<atlas.right+53&&pt.y*innerHeight<atlas.bottom+24)o.hidden=true;
  }
  if(!o.hidden){
   o.style.left=pt.x*100+'%';o.style.top=pt.y*100+'%';
   if(id==='flowerGoal')set(id,(driving.arrived?'站稳 '+Math.round(r.cut.still*100/settle)+'%':flowerTitle(driving.dest.field)+' · '+Math.round(driving.left)+' 米'));
  }
 }

 const travel=mounted(r);
 el('ride').disabled=boarding(r);
 set('rideTitle',boarding(r)?mode==='up'?'正在上马':'正在下马':travel?'下马':mode==='call'?'取消唤马':'唤马 · '+mounts[me]);
 set('rideTip',travel?(horse.speed>5?'跑步':horse.speed>.45?'快步':'驻足')+' · '+Math.round(horse.metres)+' m':mode==='call'?'停下等它靠近':document.querySelector('.touch')?'骑马巡牧':'X 骑马巡牧');
 set('freeLabel',r.free?'跟我走':'自由放养');
 set('dogLabel',p.dog.tag?'接牛中':'派麦粒');
 const xy=(id,v)=>el(id).setAttribute('transform','translate('+v.x.toFixed(2)+' '+v.z.toFixed(2)+') rotate('+(180-v.angle*180/Math.PI)+')');
 for(const v of p.herd){
  const dot=el('ox-dot'+v.id);
  dot.setAttribute('cx',v.x);dot.setAttribute('cy',v.z);dot.setAttribute('fill',v.missed?'#ff4f35':colors[v.leader]);
 }
 xy('dog-dot',p.dog);xy('rider-dot',r);
 set('sidePace',closed?'木门内':(r.free?'自由放养':'带队')+' · 同行 '+all.close+'/'+all.total);
 const stable=el('trailControl').querySelector('[data-c=stable]');
 if(stable)stable.disabled=all.out<all.total||all.inside<all.total||!inside(r,grounds.gate);

 const [key,msg]=suggest(s,me),mine=herdReport(s,me);
 const good=stage.goodDrive;
 const field=countryFrame(app,s,stage,me,net,closed,r);
 const advice=updateTasks(app,stage,r);
 set('trAdvice',porchGreeting(app,r)||hint||(!mine.lost&&advice)||field||(!driving&&good?.until>p.time?good.name+' 进了花甸 · 信任 +9，心情 +8':(net?'我带 '+mine.total+' 头　·　':'')+msg));
 set('waitLabel',r.rest?'跟上':'停队');
 const group=el('groupLabel');
 if(group){
  const split=canSplit(p),btn=group.closest('button');
  btn.hidden=p.riders.filter(Boolean).length<=1;
  btn.dataset.c=split?'splitHerd':'roundUp';
  set('groupLabel',split?'分队':'集群');
 }
 const active=key in grounds?'way/'+key:key;
 for(const item of document.querySelectorAll('.trail-dock button'))item.classList.toggle('now',item.dataset.c===active&&!closed);
 for(const [i,count] of [p.walk?all.close:all.ate,all.drank,all.inside].entries()){
  set('trNum'+i,pair(count,all.total));el('trNum'+i).classList.toggle('ok',count===all.total);
 }
 for(const [id,k] of Object.entries(grounds)){
  const label=el('trPin-'+id),[x,z]=pinCoords[id];
  const pt=stage.project(x,.48,z);
  label.hidden=closed||close||!pt||pt.x<.086||pt.x>.914||pt.y<.165||pt.y>.78;
  if(!label.hidden){
   label.style.left=pt.x*100+'%';label.style.top=pt.y*100+'%';
   label.classList.toggle('now',key===id);
  }
  set('tr'+id,id==='gate'?'收队地点':id==='spring'?'饮水':id==='shade'?s.today.lunch&&!s.today.lunch.eaten?'野餐':'歇脚':(id==='west'?'风味':'快食')+' · '+Math.floor(s.grass[k.field]));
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
  label.hidden=!v||i===me&&close||!place(label,v.x,mounted(v)?2.91:2.08,v.z,23);
 });
 const h=p.helper,hand=el('trHand');
 hand.hidden=!h||!stage.hand?.root.visible||!place(hand,h.x,2.18,h.z,47);
 if(!hand.hidden){
  const state=s.today.hands.cole.paused?'歇工':h.task==='bring'?'接牛':h.task==='calm'?'巡群':'收尾';
  set('trHand','科尔 · '+state);
 }
 for(const v of [...p.herd].sort((a,b)=>Number(b.missed)-Number(a.missed))){
  const label=el('trOx'+v.id),cow=stage.cows.get(v.id);
  if(!label||!cow)continue;
  if(driving&&driving.v!==v){label.hidden=true;continue}
  const c=s.herd.find(c=>c.id===v.id),progress=v.drinking?v.sip:v.munch?v.graze:0;
  const active=v.drinking||v.munch&&!v.ate;
  const word=driving?.v===v?'赶往花甸':v.missed?'掉队！':v.parked?(active?v.drinking?'留·饮水':'留·吃草':'停留'):v.drinking?'饮水':active?'吃草':v.rested>=4.8?'歇好了':v.ate&&v.drank?'✓':v.ate?'饱':v.drank?'饮足':'';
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
 if(app.game.outing?.fold||app.game.outing?.drive)return;
 const seat=app.net?.seat||0,r=app.game.outing?.riders[seat];if(!r||r.picnic)return;
 stayOnPrints(app,move,now);
 if(r.race)return runKeys(app,r,move,now);
 if(r.hello)return petControlsStep(app,now);
 const dx=move.right||0,dz=-move.forward||0,n=Math.hypot(dx,dz);
 if(r.cut&&app.closeTrail&&n>.071){
  if(app.holding&&app.nextLead>now)return;
  app.holding=true;app.nextLead=now+89;
  const a=r.cut.angle,inc=(move.run?1.95:1.17)/Math.max(.64,n);
  app.do({op:'lead',move:true,...safeTarget(app.game.outing,
   r.x+(dx*Math.cos(a)+dz*Math.sin(a))*inc,r.z+(dz*Math.cos(a)-dx*Math.sin(a))*inc),run:!!move.run});
  return;
 }
 if(app.closeTrail&&n>.071){
  const a=steer(app.holding&&app.trailAim!=null?app.trailAim:r.angle-Math.PI,{...move,side:0},dt);
  app.trailAim=a.angle;
  if(app.holding&&app.nextLead>now)return;
  app.holding=true;app.nextLead=now+(app.net?74:30);
  const inc=mounted(r)?move.run?2.18:1.25:move.run?1.65:.93;
  app.do({op:'lead',move:true,value:a.angle,...safeTarget(app.game.outing,r.x+a.x*inc,r.z+a.z*inc),run:!!move.run});
  return;
 }
 if(n>.071){
  if(app.holding&&app.nextLead>now)return;
  app.holding=true;app.nextLead=now+92;
  const inc=(mounted(r)?move.run?2.18:1.25:move.run?1.65:.93)/Math.max(.62,n);
  app.do({op:'lead',move:true,...safeTarget(app.game.outing,r.x+dx*inc,r.z+dz*inc),run:!!move.run});
 }else if(app.holding){
  app.holding=false;app.do({op:'lead',x:r.x,z:r.z,value:app.closeTrail&&!r.cut?app.trailAim:null});
 }
}
export function trailClick(app,op,id){
 const s=app.game;
 if(s.outing.drive)return op==='stock'?escortClick(app,id):undefined;
 if(s.outing.fold)return foldClick(app,op,id);
 if(s.outing.riders[app.net?.seat||0]?.race||op==='barrel'||op==='course')return runClick(app,op,id);
 if(expeditionOp(op))return expeditionClick(app,op,id);
 if(['greet','picnic','cutCow','way','whistle','roundUp','splitHerd','waitHerd','fetch','roam'].includes(op))app.track=null;
 if(op==='greet')return callCow(app);
 if(s.outing.riders[app.net?.seat||0]?.hello)return;
 if(op==='picnic'||op==='enjoy'){
  app.holding=false;app.trailAim=null;app.windup=null;
  centerTrail(app);
  return app.do({op,id});
 }
 if(op==='cutCow'){
  app.holding=false;app.trailAim=null;centerTrail(app,false);
  const seat=app.net?.seat||0,r=s.outing.riders[seat];
  return app.do({op,tag:r.cut?.tag||nearby(s,seat)?.id});
 }
 if(op==='saddle'){
  app.holding=false;app.trailAim=null;app.windup=null;
  return app.do({op});
 }
 if(op==='way'&&Object.hasOwn(grounds,id)){
  const {x,z}=waypoint(s.outing,app.net?.seat||0,id);
  app.holding=false;centerTrail(app);return app.do({op:'lead',id:'guide',x,z});
 }
 if(op==='stayCow'){
  const tag=Number(id),v=s.outing.herd.find(c=>c.id===tag);
  if(!v||app.ignoreStay?.tag===tag&&performance.now()<app.ignoreStay.until)return;
  if(v.leader!==(app.net?.seat||0))return app.toast(app.net.players[v.leader].name+' 正在带这头牛');
  if(v.missed)return app.toast('它掉队了，先吹短哨召回');
  if(s.outing.riders[v.leader].rest)return app.toast('队伍停下了，先点「跟上」再单独留牛');
  return app.do({op,tag});
 }
 if(op==='centerView'){
  centerTrail(app);app.stage.meadow.faceForward=true;return;
 }
 if(op==='trailView'){
  const r=s.outing.riders[app.net?.seat||0];
  if(app.holding&&r)app.do({op:'lead',x:r.x,z:r.z,value:app.closeTrail&&!r.cut?app.trailAim:null});
  app.holding=false;
  app.closeTrail=!app.closeTrail;app.trailAim=null;centerTrail(app);
  app.toast(app.closeTrail?'近景跟拍 · 左右转身，上下前后走':'牧场全景 · 按地图方向移动');return;
 }
 if(op==='abandonTrail'){
  if(s.outing.opened==null)return app.do({op});
  return app.confirm('提前收队？',s.outing.walk?'放弃这次同行奖励，牛群会被带回。':'牛群会被带回，已经吃掉的草不会恢复。不够饱可以继续出牧或直接铺草网。',()=>app.do({op}),'收队');
 }
 if(op==='stable'){
  if(app.net?.seat)return app.toast('全群回到木门后，由房主清点归栏');
  const r=herdReport(s);
  if(!s.outing.walk&&r.inside===r.total&&(r.ate<r.total||r.drank<r.total))
   return app.confirm('还没吃饱喝足','采食 '+pair(r.ate,r.total)+'，饮足 '+pair(r.drank,r.total)+'。今天还能继续出牧，也可以在外面就地补草。',()=>app.do({op}),'确认归栏');
 }
 if(['unlatch','fetch','roam','whistle','roundUp','splitHerd','waitHerd','stable'].includes(op))return app.do({op});
}
