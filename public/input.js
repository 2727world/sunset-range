import {bindRecorder} from './ui/soundwalk.js';
import {tuneRange} from './ui/broadcast.js';
import {pushPlate} from './ui/takeaway.js';
import {escortKeys} from './ui/escort.js';
import {penPoint} from './ui/muster.js';
import {ridePoint} from './ui/barrels.js';
import {canSit} from './core/picnic.js';
import {bindUtility} from './ui/utility.js';
import {yardInput} from './ui/yard.js';
import {patchInput} from './ui/gardening.js';
import {petInput,callCow} from './ui/greet.js';
import {discInput} from './ui/disc.js';
import {bindShed,groundWalk} from './ui/barn.js';
import {stationGestures} from './ui/deli.js';
import {landKey,gardenHit} from './ui/farm.js';
import {offerInput,releaseOffer} from './ui/offering.js';
import {benchClick} from './ui/counter.js';
import {clamp} from './core/catalog.js';
const dispatchKeys={Digit1:'wayTag/1',Digit2:'wayTag/2',Digit3:'wayTag/3',KeyC:'compressor',KeyG:'pilot'};
const fieldKeys={KeyY:'airMap',KeyT:'night',Home:'centerView',KeyJ:'orders',KeyK:'staff',KeyZ:'makeWay',KeyE:'interact',KeyV:'view',KeyM:'map',KeyH:'guide',KeyU:'rescue'};
import {startFollow,endFollow} from './ui/expedition.js';
const trailCodes={KeyJ:'orders',KeyK:'staff',Home:'centerView',KeyZ:'makeWay',KeyM:'atlas',KeyL:'course',KeyN:'journal',KeyC:'greet',KeyB:'cutCow',KeyX:'saddle',Digit1:'way/west',Digit2:'way/east',Digit3:'way/spring',Digit4:'way/gate',Digit5:'way/shade',KeyF:'roam',KeyR:'fetch',KeyP:'lens',Space:'whistle',KeyV:'trailView',KeyE:'stable',KeyH:'guide',KeyQ:'waitHerd'};
const kitchenKeys={Digit1:'slot/0',Digit2:'slot/1',Digit3:'slot/2',KeyF:'quickFire',KeyP:'press',KeyL:'lid',KeyT:'probe',KeyR:'lift',
 KeyS:'season/salt',KeyB:'season/black',KeyQ:'inspect',KeyV:'burger',KeyZ:'undo',KeyC:'close',Enter:'deliver',KeyH:'guide'};
const isField=el=>['INPUT','SELECT','TEXTAREA'].includes(el?.tagName);
export function bindInput(app){
 bindRecorder(app);
 const dispatch=cmd=>app.click(cmd).catch(e=>{console.error(e);app.toast('这次操作没有完成，请重试',true)});
 stationGestures(app,dispatch);
 offerInput(app);bindShed(app);discInput(app);petInput(app);patchInput(app);yardInput(app);bindUtility(app);
 const root=document.getElementById('game'),canvas=document.getElementById('view');
 let drag,stick,prevHit=0,prevSlot=-1;
 app.cancelStick=()=>{stick=null};
 const at=e=>{
  const r=canvas.getBoundingClientRect();
  return [2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height];
 };
 function clearGrip(){
  if(drag?.timer)clearTimeout(drag.timer);
  if(app.stage?.bench)app.stage.bench.grip=null;
  if(app.stage?.side)app.stage.side.drag=null;
  drag=null;
 }
 function onMeat(grip){
  return grip?.serial&&active()&&app.scene==='counter'&&app.station.inspect<0&&
   app.game?.k?.pans[grip.slot]?.serial===grip.serial&&app.game.ticket?.id===grip.ticket;
 }
 function transfer(i,to){
  const k=app.game.k;
  if(!k.pans[i])return app.toast('先选中一块肉饼',true);
  if(!k.pans[to]&&!k.pans[i].lid)app.station.i=to;
  app.do({op:'transfer',i,to});
 }
 function active(){return app.mode==='play'&&!app.overlay||app.mode==='net'&&!app.overlay}
 const wake=()=>app.audio.unlock();
 let pour=null;
 const pull=(id,light=false)=>{
   const cup=app.game?.k?.cup;
   if(pour||!cup||cup.running||!active()||app.scene!=='counter'||app.station.bay!=='drink')return;
   pour={id,serial:cup.serial};
   app.do({op:'pour',value:true,light,serial:cup.serial});
 };
 app.releasePour=()=>{
   if(!pour)return;
   const {serial}=pour;pour=null;
   const c=app.game?.k?.cup;
   if(!app.game?.review&&c?.serial===serial&&(app.net||c.running))app.do({op:'pour',value:false,serial});
 };
 // Capture on the stable game root: a teammate may change the order panel
 // (and replace its buttons) while the player is still holding the lever.
 document.addEventListener('pointerdown',e=>{
   const btn=e.target.closest('[data-c="pourHandle"],[data-c="topUp"]');
   if(!active()||e.button!==0||!btn||btn.disabled)return;
   e.preventDefault();root.setPointerCapture(e.pointerId);pull(e.pointerId,btn.dataset.c==='topUp');
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
   document.addEventListener(type,e=>{if(pour?.id===e.pointerId)app.releasePour()});
 }

 document.addEventListener('pointerdown',wake,{passive:true});
 // The trail button becomes "call softly" under a held finger. Capture
 // on a stable parent so releasing a long press cannot also call the calf.
 let tracker=null;
 document.addEventListener('pointerdown',e=>{
  if(e.button||!active()||app.scene!=='pasture')return;
  app.ignoreTrailTap=0;
  if(tracker||!e.target.closest('[data-c="trailTarget"],#guideAct[data-hold="yes"]'))return;
  startFollow(app,e.pointerId);
  if(app.followPrint?.key!==e.pointerId)return;
  tracker={id:e.pointerId,x:e.clientX,y:e.clientY};
  root.setPointerCapture(e.pointerId);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,e=>{
  if(tracker?.id!==e.pointerId)return;
  const short=event==='pointerup'&&app.followPrint?.key===e.pointerId&&!app.followPrint.moved&&
   Math.hypot(e.clientX-tracker.x,e.clientY-tracker.y)<24;
  tracker=null;endFollow(app,e.pointerId);
  app.ignoreTrailTap=performance.now()+290;
  if(short&&active()&&app.scene==='pasture')dispatch('trailTarget');
 });
 document.addEventListener('click',e=>{
  const target=e.target.closest('[data-c]');
  if(!target||target.disabled||!root.contains(target))return;
  if(app.overlay&&!target.closest('#overlay'))return;
  const cmd=target.dataset.c;
  if((cmd==='trailTarget'||cmd==='soothe'||cmd==='guideStep')&&e.detail&&performance.now()<app.ignoreTrailTap)return;
  if(cmd!=='sound')app.audio.fx('click');
  dispatch(cmd);
 });
 for(const type of ['input','change'])document.addEventListener(type,e=>{if(e.target.id==='airRange')tuneRange(app,e.target,type==='change')});
 document.addEventListener('input',e=>{if(e.target.type!=='file'&&!e.target.matches('select'))app.input(e.target)});
 document.addEventListener('change',e=>{if(e.target.type==='file'||e.target.matches('select'))app.input(e.target)});
 document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  if(!e.repeat)wake();
  if(app.overlay==='night'&&!isField(e.target)){
   const cmd=e.code==='KeyT'?'back':app.tuner.mode==='dial'?({ArrowLeft:'airJog/-1',ArrowRight:'airJog/1'})[e.code]:
    app.tuner.mode==='play'&&['ArrowLeft','ArrowRight'].includes(e.code)?'flipTape':null;
   if(cmd){e.preventDefault();if(!e.repeat)dispatch(cmd);return}
  }
  if((e.code==='KeyK'&&app.overlay==='staff')||(e.code==='KeyJ'&&app.overlay==='orders')||e.code==='KeyM'&&app.overlay==='atlas'){e.preventDefault();if(!e.repeat)dispatch('back');return}
  if(e.code==='Escape'){
   e.preventDefault();
   if(e.repeat)return;
   if(app.overlay)dispatch('back');
   else if(app.scene==='field'&&app.ranch.land)dispatch('exitLand');
   else if(app.scene==='utility')dispatch('utilExit');
   else if(app.scene==='yard')dispatch('yardExit');
   else if(app.scene==='shed')dispatch('shedExit');
   else if(app.scene==='muster')dispatch('pen/leave');
   else if(app.scene==='pasture'&&app.game.outing.riders[app.net?.seat||0]?.race)dispatch('barrel/stop');
   else if(app.scene==='pasture'&&app.lens)dispatch('lens');
   else if(app.scene==='pasture'&&app.game.outing.riders[app.net?.seat||0]?.hello)dispatch('greet');
   else if(app.scene==='pasture'&&app.game.outing.riders[app.net?.seat||0]?.picnic)dispatch('picnic');
   else if(app.scene==='slice')dispatch('closeSlice');
   else if(app.scene==='brush')dispatch('stopBrush');
   else if(app.scene==='feed')dispatch('endFeed');
   else if(app.scene==='counter'&&app.station.bay)dispatch('bay/grill');
   else if(app.scene==='counter'&&app.station.inspect>=0)dispatch('backZoom');
   else if(app.mode==='net')dispatch(app.net?.phase==='playing'?'team':'leave');
   else if(app.mode==='play'&&app.scene!=='report')dispatch('pause');
   return;
  }
  if(isField(e.target)){
   if(e.code==='Enter'&&e.target.id==='roomCode')dispatch('join');
   if(e.code==='Enter'&&e.target.id==='tapeName')dispatch('writeTape');
   return;
  }
  if(!active()){
   if(!app.overlay&&app.mode==='home'&&e.code==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();dispatch('start')}
   return;
  }
  if(e.code==='Enter'&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible'))return;
  if(app.scene==='counter'&&app.station.bay){
   if(e.code==='KeyH'||e.code==='KeyG'&&app.net){
     e.preventDefault();
     if(!e.repeat)dispatch(e.code==='KeyH'?'guide':'team');
     return;
   }
   if(['Space','Enter'].includes(e.code)&&!(e.code==='Enter'&&e.target.tagName==='BUTTON')){
     e.preventDefault();
     if(e.repeat)return;
     if(app.station.bay==='drink')pull(e.code,e.shiftKey);
     else if(app.game.k.fryer)dispatch(app.game.k.fryer.down?'raise':'lower');
   }
   return;
  }
  app.keys.add(e.code);
  if(e.repeat)return;
  let cmd;
  if(app.scene==='field'){
   cmd=app.ranch.land?landKey(app,e.code):fieldKeys[e.code];
   if(app.game.today.route?.v===3)cmd=dispatchKeys[e.code]||cmd;
  }
  if(app.scene==='door'&&['KeyE','Space','Enter'].includes(e.code))cmd=app.game.takeaway.opened?'pushMeal':'unbox';
  if(app.scene==='muster')cmd=({KeyE:'pen/flank',Space:'pen/bark',KeyQ:'pen/down'})[e.code];
  if(app.scene==='shed')cmd=({KeyK:'staff/luz',KeyE:'shedGo/next',KeyV:'shedWide',Digit1:'shedGo/pumpWell',Digit2:'shedGo/fillTrough',KeyH:'guide'})[e.code];
  if(app.scene==='feed'&&app.offer?.done&&['Space','KeyE','Enter'].includes(e.code))cmd='endFeed';
  if(app.scene==='pasture'){
   if(app.lens)cmd=({KeyN:'journal',KeyP:'lens',Space:'shutter',Enter:'shutter',KeyA:'lensStep/-1',KeyD:'lensStep/1',KeyW:'zoom/-1',KeyS:'zoom/1'})[e.code];
   else {
    const rider=app.game.outing.riders[app.net?.seat||0];
    if(app.game.outing.drive)cmd=escortKeys[e.code]?'stock/'+escortKeys[e.code]:null;
    else if(app.game.outing.fold)cmd=e.code==='KeyE'?app.pasturePrimary:null;
    else if(rider?.race)cmd=({KeyV:'trailView',KeyL:'barrel/stop',KeyH:'guide',KeyE:rider.race.mode==='finish'?'reRun':''})[e.code];
    else if(rider?.hello)cmd=({KeyC:'greet',KeyE:'greet',KeyH:'guide'})[e.code];
    else if(rider?.picnic)cmd=({Space:'enjoy/sip',KeyF:'enjoy/bite',KeyE:'picnic',KeyH:'guide'})[e.code];
    else cmd=e.code==='KeyE'?(app.pasturePrimary??(app.game.outing.opened==null?'unlatch':canSit(rider)?'picnic':'stable')):trailCodes[e.code];
   }
  }
  if(app.scene==='counter'&&e.shiftKey&&/^Digit[123]$/.test(e.code)){
   e.preventDefault();transfer(app.station.i,Number(e.code.at(-1))-1);return;
  }
  if(app.scene==='counter')cmd=kitchenKeys[e.code];
  if(app.net&&e.code==='KeyG')cmd='team';
  if(e.code==='Enter'){
    if(app.scene==='guest'&&!app.net?.seat)cmd=app.game.review?'next':'accept';
    if(app.scene==='report'&&!app.net?.seat)cmd='morning';
  }
  if(cmd||['ArrowUp','ArrowLeft','ArrowDown','ArrowRight','Space','Home','PageUp','PageDown'].includes(e.code))e.preventDefault();
  if(cmd==='trailTarget'&&e.code==='KeyE')startFollow(app,e.code);
  if(cmd)dispatch(cmd);
 });
 document.addEventListener('keyup',e=>{
  if(e.code==='KeyE')endFollow(app,e.code);
  app.keys.delete(e.code);
  if(pour?.id===e.code)app.releasePour();
  if(app.offer)releaseOffer(app);
 });
 // Do not let a fast spatula swipe turn into a browser fling. A fling can
 // swallow the next tap on the plating controls. Pointer events drive the game.
 canvas.addEventListener('touchstart',e=>{
  if(e.cancelable&&active()&&(app.scene==='counter'||
   app.scene==='pasture'&&app.game?.outing?.riders[app.net?.seat||0]?.hello))e.preventDefault();
 },{passive:false});
 canvas.addEventListener('pointerdown',e=>{
  if(!active()||drag||e.button!==0||app.ranch.land?.hands||app.scene==='yard'||app.scene==='utility')return;
  if(app.scene==='pasture'&&(app.game?.outing?.fold||app.game?.outing?.drive))return;
  canvas.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,move:0};
  if(app.scene==='door'){drag.tray=true;return}
  if(app.scene==='muster'){drag.pen=true;return}
  if(app.scene==='pasture'&&!app.lens){
   const r=app.game.outing.riders[app.net?.seat||0];
   if(r?.race){drag.race=true;ridePoint(app,...at(e));return}
   if(!r?.hello&&!r?.picnic&&(!r.horse||r.horse.mode==='stay')){
    const tag=app.stage.meadow?.pickCow(...at(e)),hold=drag;
    if(tag)hold.timer=setTimeout(()=>{
     if(hold!==drag||hold.move>=13||!active()||app.lens||app.scene!=='pasture')return;
     hold.pressed=true;callCow(app,tag);
    },510);
   }
  }
  if(app.scene==='field'&&app.ranch.land?.kind==='garden'){
   drag.bed=gardenHit(app,...at(e));return;
  }
  if(app.scene==='counter'&&app.station.bay){
   const side=app.stage.side,c=app.game.k.cup,f=app.game.k.fryer;
   const hit=side?.hit(...at(e));
   drag.bay=app.station.bay;drag.hit=hit;
   drag.ticket=app.game.ticket?.id;
   if(drag.bay==='fry'){
    drag.serial=f?.serial;drag.down=f?.down;return;
   }
   drag.serial=c?.serial;
   if(c?.type===hit&&hit){
    if(!c.running&&!c.liquid&&side.touchCup(...at(e)))drag.slide=true;
    else{drag.handle=true;pull(e.pointerId,e.shiftKey)}
   }
   return;
  }
  if(app.scene==='counter'&&app.station.inspect<0){
   const slot=app.stage.bench.hit(...at(e)),p=app.game.k.pans[slot];
   if(!p)return;
   const grip=Object.assign(drag,{slot,serial:p.serial,ticket:app.game.ticket?.id});
   if(!p.pressed&&!p.lid)grip.timer=setTimeout(()=>{
    if(drag!==grip||grip.move>=11||!onMeat(grip))return;
    grip.pressed=true;app.station.i=slot;app.do({op:'press',i:slot});
   },480);
  }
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
  if(drag.tray){pushPlate(app,(drag.y0-drag.y)/Math.min(140,innerHeight*.215));return}
  if(drag.pen){if(drag.move>=9)penPoint(app,...at(e),true);return}
  if(drag.race){if(app.scene==='pasture')ridePoint(app,...at(e),true);return}
  if(drag.bay){
   const side=app.stage?.side;
   if(!side||!drag.hit||app.scene!=='counter'||drag.bay!==app.station.bay||drag.ticket!==app.game.ticket?.id)return;
   if(drag.bay==='fry'&&drag.hit==='basket'){
    const range=Math.max(46,canvas.clientHeight*.149);
    side.drag={serial:drag.serial,x:clamp((drag.x-drag.x0)/range,-1,1),y:clamp((drag.y-drag.y0)/range,-1,1)};
   }else if(drag.slide)side.drag={serial:drag.serial,slide:side.slide(...at(e))};
   return;
  }
  const sens=app.prefs.sensitivity*(e.pointerType==='touch'?1.42:1);
  if(app.scene==='pasture'&&app.petTrace?.pointer===e.pointerId)return;
  if(app.scene==='pasture')app.stage.meadow?.drag(app.lens,dx*sens,dy*sens);
  else if(app.scene==='slice')app.stage.board.drag(dx*sens,dy*sens);
  else if(app.scene==='field'&&!app.ranch.land)app.world.look(dx*sens,dy*sens);
  else if(app.scene==='counter'&&app.station.inspect>=0)app.stage.bench.angle-=dx*.009;
  else if(onMeat(drag)&&!drag.pressed&&drag.move>=11){
   clearTimeout(drag.timer);
   const bench=app.stage.bench;
   const slot=bench.hit(...at(e));
   bench.grip={i:drag.slot,serial:drag.serial,dx:clamp((drag.x-drag.x0)/132,-1,1),
    dy:clamp((drag.y-drag.y0)/132,-1,1),to:slot};
  }
 });
 canvas.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const grip=drag,click=grip.move<9;clearGrip();
  if(grip.tray){
   if(!active()||app.scene!=='door')return;
   if(!app.game.takeaway.opened&&click)dispatch('unbox');
   else if(app.handing.slide>.67)dispatch('pushMeal');
   else pushPlate(app,0);
   return;
  }
  if(grip.pen){if(active())penPoint(app,...at(e),!click,true);return}
  if(app.scene==='field'&&app.ranch.land){
   if(active()&&grip.bed>=0&&app.ranch.land.kind==='garden'){
    if(click)dispatch('bed/'+grip.bed);
    else if(grip.y0-e.clientY>28&&app.game.farm.beds[grip.bed]?.crop){
     app.ranch.land.i=grip.bed;dispatch('crop/store');
    }
   }
   return;
  }
  if(grip.handle)return;
  if(grip.bay){
   if(!active()||grip.bay!==app.station.bay||app.scene!=='counter'||!grip.hit)return;
   if(grip.ticket!==app.game.ticket?.id)return;
   const f=app.game.k.fryer,c=app.game.k.cup;
   if(grip.bay==='drink'&&grip.serial===c?.serial){
    if(grip.slide&&!click){
     const id=app.stage.side.flavourAt(...at(e));
     if(c&&id!==c.type)dispatch('flavour/'+id);
    }else if(click&&grip.hit!==c?.type)dispatch('flavour/'+grip.hit);
   }
   if(grip.bay==='fry'&&grip.serial===f?.serial){
    if(grip.hit!=='basket'){if(click)dispatch(grip.hit);return}
    if(!f){if(click)dispatch('loadFry');return}
    if(f.down!==grip.down)return;
    const dy=e.clientY-grip.y0,dx=e.clientX-grip.x0;
    if(click)dispatch(f.down?'raise':'lower');
    else if(Math.abs(dy)>22&&Math.abs(dy)>Math.abs(dx))dispatch(dy>0?'lower':'raise');
    else if(Math.abs(dx)>23||grip.move>48)dispatch('shake');
   }
   return;
  }
  if(grip.race||grip.pressed)return;
  if(!click&&onMeat(grip)){
   const i=grip.slot,to=app.stage.bench.hit(...at(e));
   const dx=e.clientX-grip.x0,dy=e.clientY-grip.y0;
   app.station.i=i;
   if(to===4)return app.do({op:'lift',i});
   if(dy< -Math.max(22,canvas.clientHeight*.055)&&-dy>Math.abs(dx)*.91)return app.do({op:'flip',i});
   if(to>=0&&to<3&&to!==i)return transfer(i,to);
   return;
  }
  if(app.scene==='brush'){app.world.care.last=null;return}
  if(!click||!active())return;
  const r=canvas.getBoundingClientRect();
  const nx=2*(e.clientX-r.left)/r.width-1,ny=1-2*(e.clientY-r.top)/r.height;
  if(app.scene==='counter'){
   const slot=app.stage.bench.hit(nx,ny),now=performance.now();
   benchClick(app,slot,slot===prevSlot&&now-prevHit<310);prevHit=now;prevSlot=slot;
  }else if(app.scene==='shed')groundWalk(app,nx,ny);
  else if(app.scene==='pasture'){
   if(app.lens||app.game.outing.riders[app.net?.seat||0]?.picnic||app.game.outing.riders[app.net?.seat||0]?.hello)return;
   const tag=!app.game.outing.riders[app.net?.seat||0]?.cut&&app.stage.meadow?.pickCow(nx,ny);
   if(tag)return dispatch('stayCow/'+tag);
   const point=app.stage.meadow?.point(nx,ny,app.game.outing);
   if(point){app.holding=false;app.do({op:'lead',...point})}
  }else if(app.scene==='field'){
   const near=app.world.near();
   if(near&&Math.hypot(nx,ny)<.21)dispatch('interact');
  }
 });
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>{
  if(drag?.id===e.pointerId)clearGrip();
 });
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
  if(stick&&stick.id===e.pointerId){
   stick=null;app.stick.x=app.stick.y=0;
   const dot=document.querySelector('#stick i');if(dot)dot.style.transform='';
  }
 });
 window.addEventListener('resize',()=>{app.setPrefs();app.stage?.resize();app.redrawStage=true});
 window.addEventListener('blur',()=>{tracker=null;app.releasePour();app.resetKeys();clearGrip();stick=null;});
 document.addEventListener('visibilitychange',()=>{
  app.releasePour();app.time=performance.now();app.audio.muteAmbience();app.resetKeys();clearGrip();
  if(document.hidden)app.voices.stop();
  if(document.hidden&&app.mode==='play'){
   app.store(true);
   if(!app.overlay&&!['report','guest','slice'].includes(app.scene))app.open('pause');
  }
 });
 window.addEventListener('pagehide',()=>{app.voices.stop();app.releasePour();app.store();app.disconnect()});
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();app.store();app.problem(new Error('WebGL context lost'))});
}
