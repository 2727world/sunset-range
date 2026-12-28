import {taskAt,cleanCost} from '../core/utility.js';
import {clamp} from '../core/catalog.js';
import {button as b,iconBtn as ib,ico,set,money} from './kit.js';

const $=id=>document.getElementById(id);
const duration={lather:.53,rinseRack:1.06,scrapeGrid:.72,torque:.64};
const sound={lather:'soap',rinseRack:'spray',scrapeGrid:'scrape',torque:'ratchet'};
const eligible=(u,i)=>i>=0&&i<u.q.count&&!(u.q.bits&(1<<i))&&!u.pending[i];
const next=u=>u.q.marks.findIndex((v,i)=>eligible(u,i));
const key=q=>[q.key,q.op,q.done].join('/');
export function openUtility(app,id){
 const s=app.game;if(s.state!=='ranch'||s.outing||s.today.route)return;
 const q=taskAt(s,id);
 if(q.done)return app.toast(id==='wash'?'餐具和台面都很干净':'烤台状态良好');
 app.clearModal();app.ranch.land=null;
 app.utility={id,q,start:q.raw.first??s.dishes,x:0,z:0,progress:[0,0,0,0],pending:[0,0,0,0],level:0,
  down:false,grip:null,focus:-1,entry:0,tone:0};
 app.draw();
}
export function utilityClick(app,op){
 if(op!=='utilExit')return;
 app.utility=null;if(!app.net)app.store(true);app.draw();return app.go('sink',true);
}
export function utilityScreen(app){
 const wash=app.utility.id==='wash';
 return `<section class="utility-screen">
  <div class="util-head glass">${ico(wash?'ShowerHead':'Hammer',22)}<div><strong id="utilTitle"></strong><small id="utilCounter"></small></div></div>
  <div class="util-nav">${app.net?ib('team','Users','协作','glass'):ib('pause','Pause','暂停','glass')}${b('utilExit','回到后厨','ArrowLeft','glass')}</div>
  <div class="util-signs">${Array.from({length:4},(_,i)=>'<i id="utilZone'+i+'"><em></em></i>').join('')}</div>
  <div class="util-dock glass">
   <div><b id="utilStep"></b><small id="utilHint"></small></div>
   <button class="btn hot" id="utilHold" type="button"><span id="utilAction"></span><i></i></button>
  </div>
 </section>`;
}
export function clearUtility(app){
 const u=app.utility;if(!u)return;
 u.grip=null;u.down=false;u.level=0;
}
function sync(u,s){
 const before=u.q,q=u.q=taskAt(s,u.id);
 if(key(q)!==key(before)){
  u.pending.fill(0);u.progress.fill(0);u.level=0;u.down=false;u.focus=-1;
  if(u.grip)u.grip.locked=true;
 }
 for(let i=0;i<q.count;i++)if(q.bits&(1<<i)){u.progress[i]=1;u.pending[i]=0}
 if(q.op!=='rinseRack'&&!eligible(u,u.focus)&&!u.down)u.focus=next(u);
}
function submit(app,i){
 const u=app.utility,q=u.q;
 if(q.done||q.op!=='rinseRack'&&!eligible(u,i)||u.pending[i])return;
 if(q.op==='torque'&&q.bits&&app.game.money<cleanCost){
  u.progress[i]=0;clearUtility(app);return app.toast('套件需要 $'+cleanCost+'，可先去车库接单',true);
 }
 u.pending[i]=2;
 if(q.op!=='lather'||u.grip?.auto){
  u.down=false;if(u.grip)u.grip.locked=true;
 }
 app.do({op:q.op,i,to:q.serial});
 sync(u,app.game);
}
function begin(app,id,target){
 const u=app.utility,q=u.q;
 if(u.grip||q.done)return;
 const auto=!target;
 let i=q.op==='rinseRack'?0:eligible(u,u.focus)?u.focus:next(u);
 if(i<0)return;
 if(target){
  const {x,z}=target;
  if(q.op==='rinseRack'){
   if(Math.abs(x)>.51||z<-.72||z>.41)return;
  }else if(q.op==='scrapeGrid'){
   i=Math.round(x/.247)+1;
   if(!eligible(u,i)||z<-.44||z>.29)return;
  }else if(q.op==='torque'){
   i=x>0?1:0;
   if(!eligible(u,i)||Math.hypot(x-q.marks[i][0],z-.25)>.23)return;
  }else if(Math.abs(x)>.81||Math.abs(z)>.62)return;
  u.x=x;u.z=z;
 }
 u.grip={id,auto:automatic(q,auto),locked:false,progress:u.progress[i]||0,
  x:u.x,z:u.z,i,angle:target?Math.atan2(u.z-.25,u.x-q.marks[i][0]):0};
 u.level=0;u.focus=i;u.down=true;u.tone=.29;
 app.audio.fx(sound[q.op]);
}
const automatic=(q,auto)=>auto||q.op==='rinseRack';
// Integrate short line segments so fast strokes on a low refresh-rate phone
// cannot jump over small grease marks between two pointer events.
function scrub(app,px,pz){
 const u=app.utility,q=u.q;
 const count=Math.ceil(Math.hypot(px-u.x,pz-u.z)/.02);
 if(!count)return;
 const dx=(px-u.x)/count,dz=(pz-u.z)/count;
 for(let n=0;n<count;n++){
  u.x+=dx;u.z+=dz;
  for(let i=0;i<q.count;i++){
   if(!eligible(u,i)||Math.hypot(u.x-q.marks[i][0],u.z-q.marks[i][1])>.117)continue;
   u.focus=i;
   u.progress[i]=clamp(u.progress[i]+Math.hypot(dx,dz)/.17,0,1);
   if(u.tone<=0){app.audio.fx('soap');u.tone=.18}
   if(u.progress[i]>=1){submit(app,i);if(u.q.op!=='lather')return}
  }
 }
}
function drag(app,p){
 const u=app.utility,m=u.grip,q=u.q;
 if(!p||m.auto||m.locked)return;
 const x=clamp(p.x,-.44,.44),z=clamp(p.z,-.36,.36);
 if(q.op==='lather')return scrub(app,clamp(p.x,-.71,.71),z);
 if(!eligible(u,m.i))return;
 const i=m.i;
 if(q.op==='scrapeGrid'){
  if(Math.abs(x-q.marks[i][0])<.194){
   u.progress[i]=Math.max(u.progress[i],clamp(m.progress+(z-m.z)/.413,0,1));
  }
 }else{
  const cx=q.marks[i][0],r=Math.hypot(x-cx,z-.25);
  const b=Math.atan2(z-.25,x-cx),delta=b-m.angle;m.angle=b;
  // A sweep from the bolt to the right works on small touch screens too.
  if(r>.047&&r<.271)u.progress[i]=clamp(u.progress[i]+clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),0,.37)/1.89,0,1);
  u.progress[i]=Math.max(u.progress[i],clamp(m.progress+(p.x-m.x)/.21,0,1));
 }
 if(u.progress[i]>=1)submit(app,i);
}
export function bindUtility(app){
 const live=()=>app.scene==='utility'&&app.utility&&!app.overlay;
 document.addEventListener('keydown',e=>{
  if(!live()||e.ctrlKey||e.altKey||e.metaKey)return;
  if(/^Digit[1-4]$/.test(e.code)){
   const i=+e.code.at(-1)-1;
   if(!app.utility.grip&&eligible(app.utility,i))app.utility.focus=i;
  }
  if(e.code==='Space'){
   e.preventDefault();if(!e.repeat)begin(app,'space');
  }
 });
 document.addEventListener('keyup',e=>{if(e.code==='Space'&&app.utility?.grip?.id==='space')clearUtility(app)});
 document.addEventListener('pointerdown',e=>{
  if(!live()||e.button!==0||!app.stage.utility||app.utility.grip)return;
  const on=e.target.closest('#utilHold');if(!on&&e.target.id!=='view')return;
  e.preventDefault();$('game').setPointerCapture(e.pointerId);
  begin(app,e.pointerId,on?null:app.stage.utility.hit(e.clientX,e.clientY));
 });
 document.addEventListener('pointermove',e=>{
  if(live()&&app.utility.grip?.id===e.pointerId)drag(app,app.stage.utility.hit(e.clientX,e.clientY));
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
  if(app.utility?.grip?.id===e.pointerId)clearUtility(app);
 });
}
export function utilityStep(app,dt){
 const s=app.game,u=app.utility;
 sync(u,s);u.tone-=dt;
 const {q,grip:m}=u;
 for(let i=0;i<4;i++)if(u.pending[i]>0){
  u.pending[i]=Math.max(0,u.pending[i]-dt);
  if(!u.pending[i])u.progress[i]=0;
 }
 if(!m||app.overlay||q.done||m.locked)return;
 if(q.op!=='rinseRack'&&m.auto&&!eligible(u,m.i)){clearUtility(app);return}
 if(!m.auto)return;
 if(q.op==='rinseRack'){
  u.level=clamp(u.level+dt/duration.rinseRack,0,1);
  if(u.tone<=0){app.audio.fx('spray');u.tone=.27}
  if(u.level>=1)submit(app,0);
 }else{
  const i=m.i;
  const f=u.progress[i]=clamp(u.progress[i]+dt/duration[q.op],0,1);
  if(q.op==='lather'){
   const [x,z]=q.marks[i];u.x=x+Math.cos(f*14)*.062;u.z=z+Math.sin(f*14)*.046;
  }
  if(f>=1)submit(app,i);
 }
}
export function utilityFrame(app){
 const u=app.utility,q=u.q,s=app.game,wash=u.id==='wash';
 const rinsing=q.op==='rinseRack',turn=q.op==='torque',scrape=q.op==='scrapeGrid';
 const room=app.stage.utility;
 const help=wash?rinsing?'按住水龙头或画面冲洗':'在油渍上来回擦，可一笔连擦':turn?'绕螺栓顺时针转动，或向右推':'从上往下刮开焦垢';
 const label=wash?rinsing?'按住冲净':'按住擦洗':turn?'按住紧固':'按住刮除';
 set('utilTitle',wash?q.done?'洗消完成':q.raw.first?'餐盘 · 第 '+(q.raw.pass+1)+' / '+q.total+' 筐':'清洗备餐板':'烤台保养');
 set('utilCounter',wash?'卫生 '+Math.round(s.hygiene)+'　脏盘 '+s.dishes+' 只':'状态 '+Math.round(s.condition)+'　余额 '+money(s.money));
 const left=q.marks.filter((a,i)=>!(q.bits&(1<<i))).length;
 set('utilStep',q.done?wash?'洗净归位 · 卫生已恢复':'保养完成 · 蓄热已恢复':help+(rinsing?'':' · 剩 '+left+' 处'));
 set('utilHint',q.done?wash?'可以回去备餐了':'已支付套件费 $'+cleanCost:
  (wash?rinsing&&q.units?'本筐 '+q.units+' 只':'拖动操作':turn?'拧紧后支付 $'+cleanCost:'清完再紧固两颗螺栓')+' · 也可按住空格，每次一处');
 set('utilAction',q.done?'已完成':u.grip?.locked?'请松开':label);
 const hold=$('utilHold');hold.disabled=q.done;
 hold.querySelector('i').style.transform='scaleX('+(rinsing?u.level:u.progress[u.focus]||0)+')';
 for(let i=0;i<4;i++){
  const el=$('utilZone'+i),exists=q.marks[i]&&!(q.bits&(1<<i));
  el.hidden=q.done||(!rinsing&&!exists)||(rinsing&&i!==0);
  if(el.hidden)continue;
  const [x,z]=rinsing?[0,-.324]:q.marks[i];
  const pos=room.point(x,scrape?-.224+(u.progress[i]||0)*.433:z);
  el.style.left=pos[0]+'px';el.style.top=pos[1]+'px';
  el.className=(u.focus===i||rinsing?'chosen ':'')+(rinsing?'tap':scrape?'blade':turn?'bolt':'soap');
  const glyph=rinsing?'↓':scrape?'↓':turn?'↻':String(i+1);
  if(el.firstChild.textContent!==glyph)el.firstChild.textContent=glyph;
  el.style.setProperty('--wet',((rinsing?u.level:u.progress[i])*360)+'deg');
 }
}
