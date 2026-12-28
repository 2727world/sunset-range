import {nature,keepsake,petPlaces,paired} from '../core/friend.js';
import {centerTrail} from './lens.js';
import {companion,greeting,gentle,strokes} from '../core/greet.js';
import {button as b,ico,set} from './kit.js';

const me=app=>app.net?.seat||0;
const current=app=>app.scene==='pasture'&&!app.overlay&&!app.lens&&app.game?.outing?.riders[me(app)];
export const petControls=()=>`<div class="pet-summary glass" hidden id="petInfo">
 ${ico('HandHeart',24)}<div><b id="petTitle"></b><small id="petDetail"></small></div></div>
 <div class="pet-controls" hidden id="petBar">
  <div id="petHint" class="glass"></div>
  <div><div id="petSpots" class="glass">${petPlaces.map((label,i)=>`<button id="${i===1?'petHold':'pet'+i}" data-pet="${i}" type="button" disabled><kbd>${i+1}</kbd>${label}</button>`).join('')}</div>
  ${b('greet','挥手告别','Footprints','glass')}</div></div>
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
 const key=petPlaces.findIndex((_,i)=>app.keys.has('Digit'+(i+1)));
 const finger=app.petTrace?.length>=26?app.petTrace.spot:null;
 const place=key>=0?key:app.petHold?.spot??finger??(app.keys.has('Space')?(paired(q.c)?nature(q.c).spot:1):null);
 if(app.petNext>now||place==null)return;
 if(app.petTrace)app.petTrace.length=0;
 app.petNext=now+670;
 app.do({op:'stroke',tag:q.v.id,i:q.h.n,value:place});
}
function aimAt(stage,spot=1){
 const pt=stage?.petPoints?.[spot];
 if(!pt)return;
 const v=pt.clone().project(stage.camera);
 return {x:innerWidth*(v.x+1)*.5,y:innerHeight*(1-v.y)*.5};
}
function onHead(stage,x,y){
 let best=Math.min(155,Math.max(58,innerHeight*.14)),spot;
 for(let i=0;i<3;i++){
  const pt=aimAt(stage,i);if(!pt)continue;
  const d=Math.hypot(pt.x-x,pt.y-y);
  if(d<best){best=d;spot=i}
 }
 return spot;
}
export function petFrame(s,r,seat,stage,el){
 const q=greeting(s,seat),header=el('petInfo'),dot=el('petAim'),bar=el('petBar');
 header.closest('.trail-screen').classList.toggle('calling',!!q);
 header.hidden=bar.hidden=!q;dot.hidden=true;
 if(!q)return false;
 const {h,c,ready,gap,known}=q,done=h.n>=strokes;
 const profile=nature(c),days=paired(c);
 set('petTitle',c.name+'　·　'+profile.name+'　#'+c.id);
 set('petDetail','信任 '+Math.round(c.trust)+'　心情 '+Math.round(c.calm)+(days?'　默契 '+days+' 天':known?'　今天摸过了':''));
 const reply=done?h.found?'放松了 · '+keepsake(c)+'　'+(days>=7?'已经很熟悉你了':days>=3?'认得你的哨声':days+' / 3 天可系铜铃'):
   '放松了 · 它好像还想让你摸摸'+petPlaces[profile.spot]:
   (h.found?profile.reply:profile.cue)+(h.n?'　':' · 滑动或按住　')+h.n+' / '+strokes;
 set('petHint',ready||done?reply:(gap>1?c.name+' 正向你走来 · '+Math.ceil(gap)+' 米':'伸出手，等它靠近'));
 el('petSpots').hidden=done;
 for(let i=0;i<3;i++){
  const b=el(i===1?'petHold':'pet'+i);
  b.disabled=!ready;
  b.classList.toggle('liked',!!(days||h.found)&&i===profile.spot);
  b.classList.toggle('active',h.spot===i&&s.outing.time-h.last<.57);
 }
 const aim=aimAt(stage,profile.spot);
 if(ready&&!done&&aim){
  dot.hidden=h.n>0;dot.style.left=aim.x+'px';dot.style.top=aim.y+'px';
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
  const button=e.target.closest('[data-pet]');
  if(button&&!button.disabled&&!app.petHold){
   e.preventDefault();button.setPointerCapture(e.pointerId);
   app.petHold={pointer:e.pointerId,spot:Number(button.dataset.pet)};
   petControlsStep(app,performance.now());return;
  }
  if(e.target.id!=='view'||app.petTrace)return;
  const spot=onHead(app.stage.meadow,e.clientX,e.clientY);
  if(spot!=null)app.petTrace={x:e.clientX,y:e.clientY,length:0,spot,pointer:e.pointerId};
 });
 const cancel=()=>{
  if(!press)return;
  clearTimeout(press.timer);press.btn.classList.remove('calling-cow');press=null;
 };
 document.addEventListener('pointermove',e=>{
  if(press?.pointer===e.pointerId&&Math.hypot(press.x-e.clientX,press.y-e.clientY)>19)cancel();
  const tr=app.petTrace;
  if(!tr||e.pointerId!==tr.pointer||!current(app)?.hello)return;
  const next=onHead(app.stage.meadow,e.clientX,e.clientY);
  if(next!=null){
   tr.length+=Math.min(21,Math.hypot(e.clientX-tr.x,e.clientY-tr.y));
   tr.spot=next;
   if(tr.length>=26)petControlsStep(app,performance.now());
  }else tr.length=0;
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
