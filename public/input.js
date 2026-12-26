import {benchClick} from './ui/counter.js';
import {clamp} from './core/catalog.js';
const fieldKeys={KeyE:'interact',KeyV:'view',KeyM:'map',KeyH:'guide'};
const kitchenKeys={Digit1:'slot/0',Digit2:'slot/1',Digit3:'slot/2',KeyF:'quickFire',KeyP:'press',KeyL:'lid',KeyT:'probe',KeyR:'lift',
 KeyS:'season/salt',KeyB:'season/black',KeyQ:'inspect',KeyV:'burger',KeyZ:'undo',KeyC:'close',Enter:'deliver',KeyH:'guide'};
const isField=el=>['INPUT','SELECT','TEXTAREA'].includes(el?.tagName);
export function bindInput(app){
 const dispatch=cmd=>app.click(cmd).catch(e=>{console.error(e);app.toast('这次操作没有完成，请重试',true)});
 const root=document.getElementById('game'),canvas=document.getElementById('view');
 let drag,stick,prevHit=0;
 function active(){return app.mode==='play'&&!app.overlay||app.mode==='net'&&!app.overlay}
 const wake=()=>app.audio.unlock();
 document.addEventListener('pointerdown',wake,{passive:true});
 document.addEventListener('click',e=>{
  const target=e.target.closest('[data-c]');
  if(!target||target.disabled||!root.contains(target))return;
  if(app.overlay&&!target.closest('#overlay'))return;
  const cmd=target.dataset.c;
  if(cmd!=='sound')app.audio.fx('click');
  dispatch(cmd);
 });
 document.addEventListener('input',e=>{if(e.target.type!=='file'&&!e.target.matches('select'))app.input(e.target)});
 document.addEventListener('change',e=>{if(e.target.type==='file'||e.target.matches('select'))app.input(e.target)});
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(!e.repeat)wake();
  if(e.code==='Escape'){
   e.preventDefault();
   if(e.repeat)return;
   if(app.overlay)dispatch('back');
   else if(app.scene==='brush')dispatch('stopBrush');
   else if(app.scene==='counter'&&app.station.inspect>=0)dispatch('backZoom');
   else if(app.mode==='net'&&['judged','counter'].includes(app.scene))dispatch('end');
   else if(app.mode==='net')dispatch('leave');
   else if(app.mode==='play'&&app.scene!=='report')dispatch('pause');
   return;
  }
  if(isField(e.target)){
   if(e.code==='Enter'&&e.target.id==='roomCode')dispatch('join');
   return;
  }
  if(!active()){
   if(!app.overlay&&app.mode==='home'&&e.code==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();dispatch('start')}
   return;
  }
  if(e.code==='Enter'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
  app.keys.add(e.code);
  if(e.repeat)return;
  let cmd;
  if(app.scene==='field')cmd=fieldKeys[e.code];
  if(app.scene==='counter')cmd=kitchenKeys[e.code];
  if(app.mode==='net'&&cmd==='guide')cmd=null;
  if(e.code==='Enter'){
    if(app.scene==='guest')cmd=app.s.review?'next':'accept';
    if(app.scene==='report')cmd='morning';
    if(app.scene==='judged'&&!app.net.players[app.net.seat].done)cmd='next';
  }
  if(cmd||['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space'].includes(e.code))e.preventDefault();
  if(cmd)dispatch(cmd);
 });
 document.addEventListener('keyup',e=>app.keys.delete(e.code));
 canvas.addEventListener('pointerdown',e=>{
  if(!active()||drag||e.button!==0)return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,move:0};
 });
 canvas.addEventListener('pointermove',e=>{
  if(app.scene==='brush'&&active()){
   const rect=canvas.getBoundingClientRect();
   app.brush(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height,!!drag&&drag.id===e.pointerId);
   return;
  }
  if(!active()||!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  drag.x=e.clientX;drag.y=e.clientY;drag.move+=Math.abs(dx)+Math.abs(dy);
  const sens=app.prefs.sensitivity*(e.pointerType==='touch'?1.42:1);
  if(app.scene==='field')app.world.look(dx*sens,dy*sens);
  else if(app.scene==='counter'&&app.station.inspect>=0)app.stage.bench.angle-=dx*.009;
 });
 canvas.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const click=drag.move<7;drag=null;
  if(app.scene==='brush'){app.world.care.last=null;return}
  if(!click||!active())return;
  const r=canvas.getBoundingClientRect();
  const nx=2*(e.clientX-r.left)/r.width-1,ny=1-2*(e.clientY-r.top)/r.height;
  if(app.scene==='counter'){
   const slot=app.stage.bench.hit(nx,ny),now=performance.now();
   benchClick(app,slot,now-prevHit<310);prevHit=now;
  }else if(app.scene==='field'){
   const near=app.world.near();
   if(near&&Math.hypot(nx,ny)<.21)dispatch('interact');
  }
 });
 canvas.addEventListener('pointercancel',()=>drag=null);
 function moveStick(e){
  if(!stick||stick.id!==e.pointerId)return;
  const x=e.clientX-stick.x,y=e.clientY-stick.y,d=Math.max(32,Math.hypot(x,y));
  app.stick.x=x/d;app.stick.y=y/d;
  stick.elem.firstElementChild.style.transform='translate('+(x/d*30)+'px,'+(y/d*30)+'px)';
 }
 document.addEventListener('pointerdown',e=>{
  const knob=e.target.closest('#stick');
  if(!knob||!active())return;
  const r=knob.getBoundingClientRect();knob.setPointerCapture(e.pointerId);
  stick={elem:knob,id:e.pointerId,x:r.left+r.width/2,y:r.top+r.height/2};moveStick(e);
 });
 document.addEventListener('pointermove',moveStick,{passive:true});
 for(const type of ['pointercancel','pointerup','lostpointercapture'])document.addEventListener(type,e=>{
  if(stick&&stick.id===e.pointerId){stick=null;app.resetKeys()}
 });
 window.addEventListener('resize',()=>{app.setPrefs();app.stage?.resize();app.redrawStage=true});
 window.addEventListener('blur',()=>{app.resetKeys();drag=null;stick=null});
 document.addEventListener('visibilitychange',()=>{
  app.time=performance.now();app.audio.muteAmbience();app.resetKeys();
  if(document.hidden&&app.mode==='play'){
   app.store(true);
   if(!app.overlay&&!['report','guest'].includes(app.scene))app.open('pause');
  }
 });
 window.addEventListener('pagehide',()=>{app.store();app.disconnect()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();app.store();app.problem(new Error('WebGL context lost'))});
}
