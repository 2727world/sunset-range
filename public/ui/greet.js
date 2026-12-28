import {centerTrail} from './lens.js';
import {companion,greeting,gentle,strokes} from '../core/greet.js';
import {button as b,ico,set} from './kit.js';

const me=app=>app.net?.seat||0;
const current=app=>app.scene==='pasture'&&!app.overlay&&!app.lens&&app.game?.outing?.riders[me(app)];
export const petControls=()=>`<div class="pet-summary glass" hidden id="petInfo">
 ${ico('HandHeart',24)}<div><b id="petTitle"></b><small id="petDetail"></small></div></div>
 <div class="pet-controls" hidden id="petBar">
  <div id="petHint" class="glass"></div>
  <div><button class="btn hot" id="petHold" type="button">${ico('Hand')}按住轻抚</button>${b('greet','挥手告别','Footprints','glass')}</div></div>
 <div id="petAim" hidden aria-hidden="true">${ico('Hand',19)}</div>`;

export function callCow(app,tag){
 const r=current(app);if(!r)return;
 const pick=tag??companion(app.game,me(app))?.id;
 app.resetKeys();app.holding=false;app.trailAim=null;app.windup=null;
 centerTrail(app);
 app.petHold=app.petTrace=null;app.petNext=0;
 app.do({op:'greet',tag:r.hello?.tag??pick??0});
}
export function petControlsStep(app,now){
 const s=app.game,q=greeting(s,me(app));
 if(!q?.ready||q.h.n>=strokes||s.outing.time-q.h.last<gentle+.04)return;
 if(app.petNext>now||!app.keys.has('Space')&&!app.petHold&&!(app.petTrace?.length>=31))return;
 if(app.petTrace)app.petTrace.length=0;
 app.petNext=now+680;
 app.do({op:'stroke',tag:q.v.id,i:q.h.n});
}
function aimAt(stage){
 if(!stage?.greetAim)return;
 const v=stage.greetAim.clone().project(stage.camera);
 return {x:innerWidth*(v.x+1)*.5,y:innerHeight*(1-v.y)*.5};
}
export function petFrame(s,r,seat,stage,el){
 const q=greeting(s,seat),header=el('petInfo'),dot=el('petAim'),bar=el('petBar');
 header.closest('.trail-screen').classList.toggle('calling',!!q);
 header.hidden=bar.hidden=!q;dot.hidden=true;
 if(!q)return false;
 const {h,c,ready,gap,known}=q,done=h.n>=strokes;
 set('petTitle',c.name+'　·　#'+c.id);
 set('petDetail','信任 '+Math.round(c.trust)+'　心情 '+Math.round(c.calm)+(known?'　今天摸过了':''));
 set('petHint',done?c.name+' 放松下来了，耳朵也在跟着动':ready?'轻轻来回摸额头　'+h.n+' / '+strokes:
   (gap>1?c.name+' 正向你走来 · '+Math.ceil(gap)+' 米':'伸出手，等它靠近'));
 const hold=el('petHold');hold.hidden=done;hold.disabled=!ready;
 const aim=aimAt(stage);
 if(ready&&!done&&aim){
  dot.hidden=h.n>0;dot.style.left=aim.x+'px';dot.style.top=aim.y-28+'px';
 }
 return true;
}
// A short tap still parks a cow. A long press calls it. Capture the
// pointer so that a moving nameplate never steals or loses the release.
export function petInput(app){
 let press;
 document.addEventListener('pointerdown',e=>{
  const r=current(app);if(!r||r.picnic||e.button!==0)return;
  if(!r.hello){
   const btn=e.target.closest('.trail-cow');
   if(!btn||press||r.horse&&r.horse.mode!=='stay')return;
   const tag=Number(btn.dataset.c.split('/')[1]);
   const hold=press={pointer:e.pointerId,x:e.clientX,y:e.clientY,tag,btn};
   btn.setPointerCapture(e.pointerId);btn.classList.add('calling-cow');
   hold.timer=setTimeout(()=>{
    if(press!==hold||!current(app))return;
    app.ignoreStay={tag,until:performance.now()+1350};
    callCow(app,tag);
   },510);
   return;
  }
  const button=e.target.closest('#petHold');
  if(button&&!button.disabled){
   e.preventDefault();button.setPointerCapture(e.pointerId);app.petHold={pointer:e.pointerId};return;
  }
  if(e.target.id!=='view')return;
  const aim=aimAt(app.stage.meadow);if(!aim)return;
  if(Math.hypot(e.clientX-aim.x,e.clientY-aim.y)<Math.max(104,innerHeight*.2)){
   app.petTrace={x:e.clientX,y:e.clientY,length:0,pointer:e.pointerId};
  }
 });
 const cancel=()=>{
  if(!press)return;
  clearTimeout(press.timer);press.btn.classList.remove('calling-cow');press=null;
 };
 document.addEventListener('pointermove',e=>{
  if(press?.pointer===e.pointerId&&Math.hypot(press.x-e.clientX,press.y-e.clientY)>19)cancel();
  const tr=app.petTrace;
  if(!tr||e.pointerId!==tr.pointer||!current(app)?.hello)return;
  const aim=aimAt(app.stage.meadow);
  if(aim&&Math.hypot(e.clientX-aim.x,e.clientY-aim.y)<Math.max(104,innerHeight*.2)){
   tr.length+=Math.min(19,Math.hypot(e.clientX-tr.x,e.clientY-tr.y));
  }
  tr.x=e.clientX;tr.y=e.clientY;
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(type,e=>{
   if(app.petHold?.pointer===e.pointerId)app.petHold=null;
   if(app.petTrace?.pointer===e.pointerId)app.petTrace=null;
   if(press?.pointer===e.pointerId)cancel();
  });
 }
 window.addEventListener('blur',()=>{app.petHold=app.petTrace=null;cancel()});
}
