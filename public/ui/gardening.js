import {bedIssue,plantAt,gardenAt,sameWork,crops,worked,positions} from '../core/farm.js';
import {clamp} from '../core/catalog.js';
import {button as b,iconBtn as ib,ico,set} from './kit.js';
const prompts={
 plant:['播种','Sprout','按住种子袋，划过两排土穴','种下'],
 pickCrop:['采收','ShoppingBasket','从植株向上拔，逐株装入菜筐','采摘'],
 waterBed:['浇水','Droplets','按下水壶，沿两排菜苗缓慢扫过','浇水'],
 compost:['施肥','Shovel','把堆肥撒到每株菜的根部','撒肥']
};
const el=id=>document.getElementById(id);
const tiles=Array.from({length:positions},(_,i)=>i);
export const patchNow=app=>app.ranch.land?.hands;
export const taskName=h=>prompts[h.op][0];
export function resumeTask(b,i){
 const h=b.hands;
 return {op:h.op,i,...(h.op==='plant'?{id:h.key}:h.op==='pickCrop'?{task:h.key}:{})};
}
export function beginPatch(app,a){
 const s=app.game,bed=s.farm.beds[a.i];
 const problem=bedIssue(s,a);
 if(problem||s.minute>=1200)return app.toast(problem||'天色太暗，明天再来',true);
 const mask=bed.hands?.mask||0;
 app.ranch.land.hands={a,mask,target:tiles.find(i=>!(mask&1<<i)),pointer:null,level:0,sweep:0,
  pending:0,crop:a.id||bed.crop,queue:[],tags:[]};
 app.draw();
}
export function closePatch(app){
 const u=app.ranch.land;if(!u)return;
 u.hands=null;app.draw();
}
export function patchScreen(app){
 const h=patchNow(app),a=h.a,[name,icon,hint,verb]=prompts[a.op];
 const crop=crops[h.crop],n=a.i+1;
 const task=a.op==='pickCrop'?(a.task==='store'?' · 入厨':' · 出售'):'';
 return `<section class="field-screen patch-ui">
 <div class="patch-info glass">${ico(icon,23)}<div><strong>第 ${n} 畦 · ${name}${crop.name}${task}</strong><small id="patchCount"></small></div></div>
 <div class="patch-exit">${app.net?ib('team','Users','协作','glass'):ib('pause','Pause','暂停','glass')}${b('patchBack','看全园','ArrowLeft','glass')}</div>
 <div id="patchTags">${tiles.map(i=>'<div id="patch'+i+'"><b>'+(i+1)+'</b></div>').join('')}</div>
 <div class="glass patch-dock"><div><b>${hint}</b><small><span class="key-help">按 1–6 选位置 · 空格每次${verb}一株</span><span class="pad-help">也可用右侧按钮逐株${verb}</span></small></div>
 ${b('patchDo',verb,'Hand','hot')}<i id="patchBar"></i></div></section>`;
}
function next(h){
 return tiles.find(i=>!(h.mask&(1<<i)));
}
function queued(h,i){
 return !!(h.mask&(1<<i))||i===h.pendingIndex||h.queue.includes(i);
}
function stage(h,i){
 if(Number.isInteger(i)&&i>=0&&i<positions&&!queued(h,i))h.queue.push(i);
}
export function patchClick(app,op,id){
 const h=patchNow(app);
 if(!h)return;
 if(op==='exitLand'||op==='patchBack')return closePatch(app);
 if(op==='patchChoose'&&!queued(h,+id)){h.target=+id;h.level=0}
 if(op==='patchDo'&&h.pendingIndex==null&&!h.queue.length)stage(h,h.target);
}
function spotNear(h,x,y){
 let best=Infinity,hit;
 for(const [i,p] of h.tags.entries()){
  if(!p||queued(h,i))continue;
  const d=Math.hypot(x-p.x,y-p.y);
  if(d<p.radius&&d<best){hit=i;best=d}
 }
 return hit;
}
export function patchInput(app){
 const canvas=el('view');
 canvas.addEventListener('pointerdown',e=>{
  const h=patchNow(app);
  if(app.scene!=='field'||!h||app.overlay||h.pointer||e.button!==0)return;
  const i=spotNear(h,e.clientX,e.clientY);
  if(i!=null){h.target=i;h.level=0}
  h.pointer={id:e.pointerId,i,x:e.clientX,y:e.clientY,lastX:e.clientX,lastY:e.clientY};
  canvas.setPointerCapture(e.pointerId);
 });
 canvas.addEventListener('pointermove',e=>{
  const h=patchNow(app),m=h?.pointer;
  if(!m||e.pointerId!==m.id||app.overlay)return;
  if(h.a.op==='pickCrop'){
   if(m.i==null)return;
   h.level=clamp((m.y-e.clientY)/Math.min(94,innerHeight*.092),0,1);
   if(h.level>=.92){stage(h,m.i);m.i=null;h.level=0}
   return;
  }
  // Interpolate a fast touch sweep between frames so no seed hole is
  // skipped on a low-refresh display or a coalesced trackpad event.
  const steps=Math.min(50,Math.ceil(Math.hypot(e.clientX-m.lastX,e.clientY-m.lastY)/11));
  for(let j=1;j<=steps;j++){
   const i=spotNear(h,m.lastX+(e.clientX-m.lastX)*j/steps,m.lastY+(e.clientY-m.lastY)*j/steps);
   if(i!=null)stage(h,i);
  }
  m.lastX=e.clientX;m.lastY=e.clientY;
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
  const h=patchNow(app);
  if(h?.pointer?.id!==e.pointerId)return;
  if(type==='pointerup'&&h.a.op!=='pickCrop')stage(h,h.pointer.i);
  h.pointer=null;h.level=0;
 });
}
export function patchMove(app,dt){
 const h=patchNow(app),a=h.a,s=app.game,bed=s.farm.beds[a.i],work=bed.hands;
 const mask=work?.mask||0;
 if(work&&!sameWork(a,work)||!work&&h.mask||s.minute>=1200||bedIssue(s,a)){
  if(!work&&h.mask&&app.net)app.audio.fx('bell');
  closePatch(app);return;
 }
 if(mask!==h.mask){
  h.mask=mask;
  h.queue=h.queue.filter(i=>!(mask&(1<<i)));
  if(h.pendingIndex!=null&&mask&(1<<h.pendingIndex)){h.pending=0;h.pendingIndex=null}
  h.level=0;
  if(mask&(1<<h.target))h.target=next(h);
 }
 if(h.pendingIndex!=null){
  h.pending-=dt;
  if(h.pending<=0){h.pendingIndex=null;h.queue=[];app.toast('这一步还没同步，请再试一次',true)}
  return;
 }
 if(app.overlay)return;
 if(h.pointer?.i!=null&&h.a.op!=='pickCrop'&&!h.queue.length){
  h.level+=dt*4.3;
  if(h.level>=1){stage(h,h.pointer.i);h.pointer.i=null;h.level=0}
 }
 if(h.queue.length){
  h.target=h.queue[0];
  h.sweep+=dt/(a.op==='pickCrop'?.317:.204);
  h.level=clamp(h.sweep,0,1);
  if(h.sweep>=1){
   const to=h.queue.shift();h.sweep=0;h.level=0;
   h.pendingIndex=to;h.pending=3;
   app.do({...a,to});
  }
 }
}
export function patchFrame(app){
 const h=patchNow(app);if(!h||!el('patchCount'))return;
 const {world:w}=app,[x,z]=gardenAt(h.a.i),mask=h.mask;
 const task=h.a.op,harvest=task==='pickCrop',count=worked(mask);
 for(const i of tiles){
  const loc=plantAt(i);
  const point=w.project(x+loc.x,.303+(harvest?(h.crop==='tomato'?.46:.19):0),z+loc.z);
  const tag=el('patch'+i);
  tag.hidden=!point;
  if(!point)continue;
  const v=h.tags[i]={x:point.x*innerWidth,y:point.y*innerHeight,radius:clamp(Math.min(innerWidth,innerHeight)*.147,39,136)};
  tag.style.left=v.x+'px';tag.style.top=v.y+'px';
  tag.classList.toggle('marked',!!(mask&(1<<i)));
  tag.classList.toggle('next',i===h.target);
 }
 set('patchCount',count+'/6 处 · '+(task==='plant'?'种子 $'+crops[h.crop].cost:task==='pickCrop'?'整畦入筐后结算':task==='waterBed'?'一畦用 1 份水':'一畦用 1 袋堆肥'));
 el('patchBar').style.transform='scaleX('+clamp((count+h.level)/6,0,1)+')';
}
