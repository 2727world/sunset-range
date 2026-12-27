import {knifePlan,millPlan,teeth} from '../core/handwork.js';
import {clamp} from '../core/catalog.js';
import {wrapAngle} from '../core/steering.js';

export function handAction(app,op){
 const w=app.game?.prep,u=app.ranch;
 if(!w)return;
 const id=w.lot.id;
 if(op==='knife'&&w.step==='slicing'){
  const p=knifePlan(w);
  return app.do({op:'slice',id,task:p.axis,i:p.done,value:p.aim});
 }
 if(op==='mill'&&w.step==='cut')return app.do({op:'mill',i:u.passes,value:u.mill});
 if(w.step!=='milling')return;
 const p=millPlan(w);
 if(op==='loadHopper'&&!p.loaded)return app.do({op,id,i:p.feeds});
 if(op==='crank'&&p.loaded)return app.do({op,id,i:p.turns+1});
}

const distance=(e,p)=>Math.hypot(e.clientX-p.x,e.clientY-p.y);
const angle=(e,p)=>Math.atan2(e.clientY-p.y,e.clientX-p.x);
function along(e,line){
 const {p,q,size,k}=line;
 const dx=(q.x-p.x)/size,dy=(q.y-p.y)/size,x=e.clientX-p.x,y=e.clientY-p.y;
 const cross=(x*dy-y*dx)*(k.axis==='x'?1:-1);
 return {progress:(x*dx+y*dy)/size,cross};
}

// Capture on the persistent overlay. Both an acknowledged quarter-turn
// and a partner restocking a shelf may replace the sheet under the pointer.
export function handGestures(app,dispatch){
 const overlay=document.getElementById('overlay');
 const atBench=()=>app.overlay==='ranch'&&app.ranch.page==='prep'&&app.game?.state==='ranch';
 let drag=null;
 function clear(){
  if(!drag)return;
  const u=drag.u;
  u.stroke=null;u.scoop=null;u.wind=null;
  drag=null;
 }
 function live(e){
  if(!drag||drag.id!==e.pointerId)return false;
  const w=app.game?.prep;
  if(!atBench()||drag.u!==app.ranch||w?.lot.id!==drag.lot||w.step!==drag.step||
    drag.kind==='knife'&&knifePlan(w).done!==drag.line.k.done||
    drag.feed!==w.crank?.feeds){
   clear();return false;
  }
  return true;
 }
 document.addEventListener('keydown',e=>{
  if(!atBench()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.matches('input,textarea,select'))return;
  const w=app.game?.prep;
  if(!w||!['Space','KeyE'].includes(e.code))return;
  const cmd=w.step==='slicing'?'knife':w.step==='cut'?'mill':w.step==='milling'?millPlan(w).loaded?'crank':'loadHopper':null;
  if(!cmd||e.code==='KeyE'&&!['mill','loadHopper'].includes(cmd))return;
  e.preventDefault();
  if(!e.repeat&&!drag)dispatch(cmd);
 });
 document.addEventListener('pointerdown',e=>{
  const area=e.target.closest('.prep-surface');
  if(!area||drag||!atBench()||e.button!==0||+area.dataset.step>1)return;
  const w=app.game.prep,board=app.stage?.butcher,line=board?.points;
  if(!w||line?.key!==w.lot.id)return;
  const base={id:e.pointerId,lot:w.lot.id,step:w.step,u:app.ranch,feed:w.crank?.feeds,line,x:e.clientX,y:e.clientY};
  e.preventDefault();
  if(w.step==='slicing'&&line.k){
   const k=line.k;
   if(k.done!==knifePlan(w).done)return;
   const start=along(e,line);
   if(start.progress<-.32||start.progress>1.32||Math.abs(start.cross)>Math.max(66,line.size*.49))return;
   drag={...base,kind:'knife',start,max:0,min:1};
  }else if(line.from&&['cut','milling'].includes(w.step)){
   const p=millPlan(w);
   if(!p.loaded){
    if(distance(e,line.from)>Math.max(36,line.r*1.32)&&distance(e,line.to)>Math.max(30,line.r))return;
    drag={...base,kind:'scoop',moved:0};
   }else{
    const r=distance(e,line.hub);
    if(r<line.r*.27||r>line.r*1.84)return;
    drag={...base,kind:'wheel',old:angle(e,line.hub),base:p.turns,cap:p.capacity,sent:p.turns,acc:0,moved:0};
   }
  }
  if(!drag)return;
  overlay.setPointerCapture(e.pointerId);advance(e);
 });
 function advance(e){
  if(!live(e))return;
  const d=drag,{line,u}=d;
  if(d.kind==='knife'){
   const {k,size}=line,at=along(e,line);
   const depth=k.axis==='x'?1.88/2.84:2.98/1.69;
   const diff=(.56*d.start.cross+.44*at.cross)*1000*depth/size;
   // Touching within a finger-width of the line gets some knife guidance.
   const miss=Math.sign(diff)*Math.max(0,Math.abs(diff)-7)*.72;
   d.raw=miss;
   const value=clamp(Math.round(k.aim+miss),k.min,k.max);
   d.min=Math.min(d.min,at.progress);d.max=Math.max(d.max,at.progress);
   u.stroke={index:k.done,value,progress:clamp(at.progress,0,1),reverse:d.start.progress>.5};
  }else if(d.kind==='scoop'){
   d.moved=Math.max(d.moved,Math.hypot(e.clientX-d.x,e.clientY-d.y));
   if(d.moved>8)u.scoop=app.stage.butcher.inFront(e.clientX,e.clientY);
  }else{
   d.moved=Math.max(d.moved,Math.hypot(e.clientX-d.x,e.clientY-d.y));
   const r=distance(e,line.hub);
   const a=angle(e,line.hub);
   const diff=wrapAngle(a-d.old);d.old=a;
   if(r<line.r*.27||r>line.r*2.5||Math.abs(diff)>1.49)return;
   const w=app.game.prep;
   d.acc=clamp(d.acc+diff*teeth/(Math.PI*2),d.sent-d.base,d.cap-d.base);
   const dial=d.base+d.acc;
   u.wind={feed:d.lot+'-'+d.feed,dial};
   // Touch-end events repeat the last touch-move coordinate. Snap the
   // final 14 degrees to the latch so a full swipe always seats the handle.
   const i=dial>=d.cap-.16?d.cap:Math.floor(dial+.055);
   if(i>d.sent&&i>w.crank.turns){d.sent=i;app.do({op:'crank',id:d.lot,i})}
  }
 }
 document.addEventListener('pointermove',advance);
 document.addEventListener('pointerup',e=>{
  if(!live(e))return;
  advance(e);if(!live(e))return;
  const d=drag,line=d.line,u=d.u,value=u.stroke?.value;
  clear();
  if(d.kind==='knife'){
   const {k}=line;
   if(d.max-d.min<.49||d.min>.43||d.max<.57)return app.toast('从刀线一端划到另一端，横贯肉面');
   if(Math.abs(d.raw)>k.pitch*.57)return app.toast('刀口偏离太远，贴近金线再试');
   app.do({op:'slice',id:d.lot,task:k.axis,i:k.done,value});
  }else if(d.kind==='scoop'){
   if(d.moved<10||distance(e,line.to)<Math.max(41,line.r*1.47))dispatch(d.step==='cut'?'mill':'loadHopper');
   else app.toast('把这一勺拖到上方的料斗再松手');
  }else if(d.sent===d.base){
   if(d.moved<7&&distance(e,line.knob)<Math.max(34,line.r*.52))dispatch('crank');
   else app.toast('顺时针沿轮缘转动，每 ¼ 圈留住一次进度');
  }
 });
 for(const type of ['pointercancel','lostpointercapture'])document.addEventListener(type,e=>{if(drag?.id===e.pointerId)clear()});
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',clear);
}
