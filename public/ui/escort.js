import {incident,driveMiles,spot} from '../core/escort.js';
import {highland} from '../core/country.js';
import {people} from '../core/catalog.js';
import {button as b,iconBtn,ico,set} from './kit.js';

const el=id=>document.getElementById(id);
export const escortKeys={KeyA:'left',ArrowLeft:'left',KeyQ:'behind',KeyD:'right',ArrowRight:'right',KeyW:'jog',ArrowUp:'jog',KeyS:'ease',ArrowDown:'ease',Space:'ease',KeyE:'dog'};
export function escortClick(app,id){
 const d=app.game.outing.drive;
 if(!d)return;
 if(d.phase==='arrived')return !app.net?.seat&&app.do({op:'escort',task:'finish'});
 if(id==='leave')return app.do({op:'escort',task:'leave'});
 if(!id||d.phase!=='trail')return;
 if(id===d.pace)id='walk';
 return app.do({op:'escort',task:id});
}
const key=(task,label,letter,icon)=>b('stock/'+task,'<span>'+label+'</span><kbd>'+letter+'</kbd>',icon,'clear');
export function escortScreen(p,net){
 const f=highland(p.drive.id);
 return `<section class="riding">
  <div class="herder-head glass">
   <div>${ico('Footprints',20)} <strong>亲自赶场 · ${f.title}</strong><b id="lineLeft"></b></div>
   <div class="drive-scale"><i></i></div>
   <div><span>${p.herd.length} 头</span><span id="driveSpeed"></span><span id="driveSaved"></span></div>
  </div>
  <div class="fold-menu">${net?.seat?'':b('stock/leave','改为带队','Route','glass',false,'退出护送，普通带队到牧地')}
   ${net?iconBtn('team','Users','伙伴与分工','glass'):iconBtn('pause','Menu','暂停','glass')}</div>
  <span id="straying" hidden></span>
  <div class="drive-deck">
   <div class="ride-call glass"><strong id="driveTask"></strong><span id="driveHint"></span><i id="driveCount" hidden></i></div>
   <div id="reins" class="glass" hidden>
    ${key('left','左翼','A','ArrowLeft')+key('behind','压后','Q','Footprints')+key('right','右翼','D','ArrowRight')}
    <em></em>
    ${key('jog','小跑','W','ArrowUpRight')+key('ease','缓行','S','Hand')+key('dog','麦粒','E','Dog')}
   </div>
   ${net?.seat?'':b('stock/finish','领路费 · 让牛吃草 <kbd>E</kbd>','CheckCheck','prime')}
  </div></section>`;
}
export function escortFrame(app,stage,seat){
 const s=app.game,p=s.outing,d=p.drive,root=el('reins');
 if(!root)return;
 const f=highland(d.id),here=d.phase==='arrived',on=d.phase==='trail',e=incident(d);
 const hand=d.crew[seat],last=d.stops[d.passed-1];
 const alarm=e?.at!=null,scared=alarm&&e.kind==='birds',time=alarm?p.time-e.at:0;
 const pin=el('straying'),meter=el('driveCount');
 root.hidden=!on;
 const pay=document.querySelector('[data-c="stock/finish"]');
 if(pay)pay.hidden=!here;
 const leave=document.querySelector('[data-c="stock/leave"]');
 if(leave)leave.hidden=here;
 set('lineLeft',here?'到了':driveMiles(d)+' m');
 set('driveSpeed',on?({jog:'小跑',ease:'缓行',walk:'慢走'})[d.pace]:here?'已到齐':'集群');
 set('driveSaved',d.stops.length?'照应 '+d.helped+'/'+d.stops.length:'跟着大队');
 document.querySelector('.drive-scale i').style.width=Math.max(1,100*d.along/d.length)+'%';
 let call='',hint='';
 const side=e?.side>0?'右':'左',name=e&&s.herd.find(c=>c.id===p.herd[e.index].id).name;
 const feedback=last&&p.time-last.end<2.96;
 if(here){
  call=p.herd.length+' 头到齐 · 领路费 $'+(7+5*d.helped);
  hint=seat?'等领队交接，牛群已在采食':people[f.neighbor].name+'在'+f.title+'接你 · '+(d.helped===d.stops.length?'全程照应，整群放松下来了':'牛都安全抵达，信任提升');
 }else if(!on){
  call=d.phase==='settling'?'队尾正走进草地':'等牛群走到你前面';
  hint=d.phase==='settling'?'牛群到齐后可以交接':'牛往两侧走散，就去那侧拢牛。惊鸟飞起时放慢脚步。';
 }else if(alarm){
  if(scared){
   call=d.pace==='ease'?'轻一点，等它们缓过来':'草丛惊起飞鸟，别追着牛跑';
   hint=d.pace==='ease'?'保持缓行一会儿':'点缓行，牛群平静后会继续走';
  }else{
   call=name+(e.kind==='grass'?'去'+side+'边啃草了':'落在'+side+'边，没跟上大伙儿');
   hint=e.dog!=null?'麦粒正在从外面绕过去':hand.side===e.side?'站在牛的外侧，别惊动它':'移到'+side+'翼把它拢回来，或派麦粒';
  }
 }else if(feedback){
  call=last.handler<0?'已经归队了，下次早点接它':last.kind==='birds'?'牛群安静下来了 · +$5':
   (last.dog!=null?'麦粒把它领回来了':last.handler===seat?'拢回队伍了':'伙伴赶上了')+' · +$5';
  hint=d.passed===d.stops.length?'前面就是'+f.title:'让牛群保持在你前面';
 }else if(e&&e.atDistance-d.along<10){
  call=e.kind==='birds'?'前面草丛里有动静':e.kind==='grass'?side+'边草长得正嫩':name+'脚步慢了下来';
  hint=e.kind==='birds'?'留意鸟群，别吓到牛':'留意'+side+'边的'+name;
 }else{
  call=d.passed===d.stops.length?'往'+f.title+'走，队尾跟上':d.pace==='jog'?'赶场途中 · 留意两边的动静':'和麦粒一起守住队尾';
  hint=d.pace==='jog'?'再点小跑恢复慢走，点缓行让牛群喘口气':'左右换位拢牛。路上平稳时可以小跑。';
 }
 set('driveTask',call);set('driveHint',hint);
 meter.hidden=!alarm;
 if(alarm)meter.style.width=(scared?e.calm/1.06:Math.max(0,1-time/10.2))*100+'%';
 meter.classList.toggle('settle',scared);
 const eventKey=d.at+'-'+d.passed+'-'+alarm+'-'+d.phase;
 if(eventKey!==app.driveSound){
  if(alarm)app.audio.fx(scared?'covey':'strayBell');
  else if(feedback&&last.handler>=0)app.audio.fx('bell');
  app.driveSound=eventKey;
 }
 root.previousElementSibling.classList.toggle('alarm',alarm);
 const cow=e&&p.herd[e.index],point=scared?spot(d,e.atDistance+4,e.side*3):cow;
 const xy=alarm&&stage.project(point.x,scared?2.5:2.18,point.z);
 pin.hidden=!xy||xy.y<.12||xy.y>.735||xy.x<.074||xy.x>.926;
 if(!pin.hidden){
  set('straying',scared?'惊鸟':name);pin.style.left=100*xy.x+'%';pin.style.top=100*xy.y+'%';
 }
 if(!on)return;
 const wing=['left','behind','right'][hand.side+1];
 for(const item of root.querySelectorAll('button')){
  const task=item.dataset.c.slice(6);
  item.classList.toggle('held',task===d.pace||task===wing);
  item.classList.toggle('prompt',alarm&&(scared?task==='ease':task===(e.side>0?'right':'left')||task==='dog'));
  if(task==='dog')item.disabled=!alarm||scared||e.dog!=null;
 }
}
