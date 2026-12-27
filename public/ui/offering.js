import {rations,clamp} from '../core/catalog.js';
import {feedPlan} from '../core/herd.js';
import {feeder,offerStep,bitesPerFeed} from '../core/offering.js';
import {button as b,iconBtn as ib,ico,esc,set} from './kit.js';

export function feedSource(s,c,value){
 if(c.manger)return (c.manger.home?'有自收干草 · ':'')+'已领日粮，继续手喂不再扣料';
 if(c.fed)return '今天已经喂过了';
 const p=feedPlan(s,c,value);
 if(p.milk)return '代乳料 · 料仓 1 份';
 return [p.home?'自收干草 1 份':'',p.stock?'料仓 '+p.stock+' 份':'',p.grass?'本栏鲜草 '+p.grass+' 份':''].filter(Boolean).join(' · ');
}
function draw(app,c,u){
 const name=u.milk?'代乳料':rations[u.val].name;
 return '<section class="feeding"><div class="glass care-header">'+ico(u.milk?'Milk':'Wheat',22)+
  '<div><b>'+esc(c.name)+' · <span id="mealType">'+name+'</span></b><small id="feedSource">'+feedSource(app.game,c,u.val)+'</small></div></div>'+
  ib('endFeed','X','结束手喂 · Esc','glass care-exit')+
  '<div class="glass feed-dock"><div class="feed-instruction"><b id="feedTask"></b><small id="feedHint"></small>'+
  '<div class="feed-line">'+Array.from({length:bitesPerFeed},(_,j)=>'<i><span id="mouth'+j+'"></span></i>').join('')+'</div></div>'+
  b('offerUp',u.milk?'举起奶瓶':'端起料盆','HandHeart','hot')+
  b('endFeed','回围场','Check','prime')+'</div></section>';
}
export function startFeed(app){
 const c=app.game.herd.find(v=>v.id===app.ranch.cow);
 if(!c||c.fed&&!c.manger)return;
 const u=feeder(c,app.ranch.ration);
 if(!c.manger){
  const p=feedPlan(app.game,c,u.val);if(p.error)return app.toast(p.error,true);
 }
 if(app.game.minute>=1440)return app.toast('已经午夜，回屋休息吧',true);
 app.clearModal();app.resetKeys();
 app.offer=u;app.scene='feed';
 document.getElementById('hud').innerHTML=draw(app,c,u);
 offerFrame(app,0);
}
export function endFeed(app){
 const partial=app.offer?.bites>0&&!app.offer.done;
 app.offer=null;app.draw();app.open('ranch');
 if(partial)app.toast('剩下的日粮已放好，今天随时能接着喂');
}
export function releaseOffer(app){
 const u=app.offer;
 if(u&&!u.pull&&!app.keys.has('Space')&&!app.keys.has('KeyE'))u.lower=false;
}
export function offerFrame(app,dt){
 const u=app.offer;
 if(!u)return;
 const c=app.game.herd.find(v=>v.id===u.tag);
 if(!c||app.game.minute>=1440&&!u.done){
  app.offer=null;app.draw();app.toast(!c?'队友已转移这头牛':'天太晚了，回屋休息吧');return;
 }
 if(!c.manger&&!c.fed&&feedPlan(app.game,c,u.val).error){
  app.offer=null;app.draw();app.open('ranch');app.toast('存量已改变，请重新选择日粮',true);return;
 }
 const hold=app.keys.has('Space')||app.keys.has('KeyE')?1:u.pull;
 const last=u.bites,cmd=offerStep(u,c,hold,dt);
 if(cmd)app.do(cmd);
 if(last!==u.bites){
  if(c.fed&&!c.manger&&last<2){
   app.offer=null;app.draw();app.open('ranch');app.toast('队友已把这头牛喂好了');return;
  }
  app.audio.fx(u.done?'bell':u.milk?'pour':'feed');
 }
 const item=u.milk?'奶瓶':'料盆';
 set('mealType',u.milk?'代乳料':rations[u.val].name);
 set('feedSource',u.done?'饱腹 '+Math.round(c.food)+' · 信任 '+Math.round(c.trust)+' · 心情 '+Math.round(c.calm):feedSource(app.game,c,u.val));
 const msg=u.done?'喂好了 · 信任和心情提升':u.lower?'松开，让它慢慢吃':u.queued?'正在递给它':u.chew>0?(u.milk?'它正在吞咽':'它正在咀嚼'):u.contact>0?
  (u.milk?'它在喝奶，保持一会儿':'正在吃，稳住料盆'):'第 '+(u.bites+1)+' 口 · '+(u.bites?'再递一次':'慢慢靠近');
 set('feedTask',msg);
 set('feedHint',u.done?'这份日粮已经记到牛只档案':u.lower?'放下'+item+'再递下一口':
  '向上拖动'+item+'，或按住按钮 / 空格');
 for(let j=0;j<bitesPerFeed;j++){
  const step=document.getElementById('mouth'+j);
  if(step)step.style.transform='scaleX('+(j<u.bites?1:j===u.bites?u.queued?1:u.contact:0)+')';
 }
 const hud=document.querySelector('.feeding');if(!hud)return;
 // Keep the original button under the last finger until its synthetic
 // mobile click has passed. Otherwise the up event also leaves the pen.
 if(u.done&&!hold)u.released??=u.time;
 hud.classList.toggle('meal-done',u.done&&u.time-u.released>.32);
 hud.classList.toggle('meal-held',!!hold);
}

export function offerInput(app){
 const root=document.getElementById('game'),canvas=document.getElementById('view');
 document.addEventListener('pointerdown',e=>{
  const u=app.offer;
  if(!u||app.scene!=='feed'||app.overlay||u.finger!=null||e.button!==0||u.done)return;
  const button=e.target.closest('[data-c="offerUp"]');
  if(!button&&e.target!==canvas)return;
  u.finger=e.pointerId;u.origin=e.clientY;u.onButton=!!button;u.pull=button?1:0;
  if(button){root.setPointerCapture(e.pointerId);e.preventDefault()}
 });
 document.addEventListener('pointermove',e=>{
  const u=app.offer;
  if(u?.finger!==e.pointerId||u.onButton)return;
  u.pull=clamp((u.origin-e.clientY)/Math.max(42,canvas.clientHeight*.133),0,1);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
  const u=app.offer;if(u?.finger!==e.pointerId)return;
  u.finger=null;u.pull=0;releaseOffer(app);
 });
}
