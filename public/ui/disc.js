import {planThrow,trainedAt} from '../core/disc.js';
import {clamp} from '../core/catalog.js';
import {mouth} from '../core/range.js';
import {ico,set} from './kit.js';

export const toyButton=()=>'<button type="button" hidden id="toy" class="glass" aria-label="按住蓄力，松手抛飞盘 · T">'+ico('Disc3',21)+
 '<span><b id="toyLabel">抛飞盘</b><small id="toyHint">按住 T，松手抛</small><i><em id="toyPower"></em></i></span></button>';
const possible=app=>app.scene==='pasture'&&!app.lens&&!app.overlay&&app.game?.outing&&!app.game.outing.riders[player(app)]?.race&&!app.game.outing.riders[player(app)]?.picnic&&!app.game.outing.riders[player(app)]?.hello;
const player=app=>app.net?.seat||0;
function start(app,id,x){
 if(!possible(app)||app.windup)return;
 const check=planThrow(app.game,player(app),0);
 if(check.error)return app.toast(check.error);
 app.windup={id,x,side:0,time:performance.now(),power:0};
}
function release(app,id){
 const u=app.windup;
 if(!u||u.id!==id)return;
 app.windup=null;
 if(!possible(app))return;
 app.do({op:'throwDisc',value:u.power,x:u.side});
}
export function discInput(app){
 document.addEventListener('keydown',e=>{
  if(e.code!=='KeyT'||!possible(app)||e.ctrlKey||e.metaKey||e.altKey)return;
  e.preventDefault();if(!e.repeat)start(app,'T',0);
 });
 document.addEventListener('keyup',e=>{if(e.code==='KeyT')release(app,'T')});
 document.addEventListener('pointerdown',e=>{
  const btn=e.target.closest('#toy');
  if(!btn||!possible(app)||e.button!==0)return;
  e.preventDefault();btn.setPointerCapture(e.pointerId);start(app,e.pointerId,e.clientX);
 });
 document.addEventListener('pointermove',e=>{
  const u=app.windup;
  if(u?.id===e.pointerId)u.side=clamp((e.clientX-u.x)/138,-1,1);
 });
 document.addEventListener('pointerup',e=>release(app,e.pointerId));
 for(const type of ['pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
  if(e.pointerId===app.windup?.id)app.windup=null;
 });
}
export function updateToy(app,now){
 const el=document.getElementById('toy'),p=app.game.outing;
 if(!el||!p)return null;
 const seat=player(app),r=p.riders[seat],d=p.dog,stats=d.stats,f=d.disc;
 const u=app.windup;
 el.hidden=!r||!!r.picnic||!!r.hello||!!r.horse&&r.horse.mode!=='stay'||p.opened==null||!f&&!u&&r.z>mouth-2.12;
 if(el.hidden)return null;
 const pad=document.querySelector('.touch');
 el.classList.toggle('charging',!!u);
 let caption='抛飞盘',hint=pad?'按住蓄力 · 横拖瞄准':'按住 T 蓄力 · 松手抛',aim=null;
 if(u){
  u.power=1-Math.abs(((now-u.time)/1280)%2-1);
  u.power=clamp(u.power,0,1);
  aim=planThrow(app.game,seat,u.power,u.side);
  if(aim.error){caption='换个方向';hint=aim.error;aim=null}
  else{
   caption='松手抛出 '+aim.length+' m';
   hint=aim.length>16?'远抛 · 留意麦粒的位置':'短抛更容易接住';
  }
  document.getElementById('toyPower').style.transform='scaleX('+u.power+')';
 }else if(d.tag){caption='正在接牛';hint='等麦粒回来再玩'}
 else if(f){
  caption=f.phase==='return'?(f.caught?'凌空接住！':'捡到飞盘'):'麦粒在追';
  hint=f.phase==='return'?'正在送回 · '+f.length+' m':'抛出 '+f.length+' m';
 }else if(stats?.throws){
  caption=stats.caught>=trainedAt?'飞盘 · 默契搭档':'飞盘 · 接住 '+stats.caught+'/'+trainedAt;
  hint=stats.caught>=trainedAt?'接牛加速 · 最远 '+stats.record+' m':d.success===false?'近一点试试 · 按住再松手':'接到 3 次，今天接牛更快';
 }
 set('toyLabel',caption);set('toyHint',hint);return aim;
}
