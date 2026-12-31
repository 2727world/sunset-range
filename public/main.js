import {micCommand,micOps,recordPanel,sitePanel,stopRecording,recordFrame,micRunning} from './ui/soundwalk.js';
import {broadcast,radioFrame,nightPanel,airOps,namePanel,announce} from './ui/broadcast.js';
import {staffCommand,staffOps,staffPanel} from './ui/staff.js';
import {doorstep} from './core/takeaway.js';
import {callsBoard,mealSlip,callCommand,doorstepScreen,passMeal,handoverFrame} from './ui/takeaway.js';
import {cleaningOps} from './core/utility.js';
import {openUtility,utilityClick,utilityScreen,clearUtility,utilityStep,utilityFrame} from './ui/utility.js';
import {yardOps} from './core/yard.js';
import {openYard,yardClick,yardScreen,clearYard,yardStep,yardFrame} from './ui/yard.js';
import {updateToy} from './ui/disc.js';
import {barnOps} from './core/barn.js';
import {enterBarn,barnStep,barnAction,barnScreen,barnFrame,releaseShed} from './ui/barn.js';
import {takeDown} from './core/prints.js';
import {entries,barrelFrame} from './ui/barrels.js';
import {fieldBook,trackAnimal} from './ui/journal.js';
import {album,lensCommand,lensFrame,finder,expose} from './ui/lens.js';
import {receipt} from './ui/freight.js';
import {needsTag,cargoTags} from './ui/runs.js';
import {custom,atEnd,nextDrop} from './core/freight.js';
import {openCrossing} from './core/crossing.js';
import {atBay,legacy,distance} from './core/route.js';
import {ledgerMap} from './ui/atlas.js';
import {waterPanel} from './ui/pump.js';
import {ordersPanel,taskOps,taskCommand} from './ui/tasks.js';
import {travelRate} from './ui/expedition.js';
import {herding} from './core/muster.js';
import {musterScreen,musterFrame,dogKeys,callDog} from './ui/muster.js';
import {trailClick,trailScreen,trailFrame,trailKeys} from './ui/pasture.js';
import {controls} from './core/steering.js';
import {startFeed,endFeed,offerFrame} from './ui/offering.js';
import {fieldOps,plantOps} from './core/farm.js';
import {landScreen,landAction,landMove,landFrame,enterLand,notifyLand} from './ui/farm.js';
import {createSave,action,tick} from './core/life.js';
import {clamp,idName,clock} from './core/catalog.js';
import {read,write,readSave,resumeSave,validSave,MAX_BYTES} from './core/save.js';
import {validCode} from './core/coop.js';
import {sendPose,crewNames,receiveTeam} from './ui/team.js';
import {platform} from '#platform';
import {Voices,speakVisible} from './voice.js';
import {directory,visitPanel,voiceCommand,voiceOps} from './ui/talk.js';
import {Sound} from './audio.js';
import {home,guide,loading,pause,settings,accountBox} from './ui/home.js';
import {fieldScreen,updateField,mapPanel,updateGoal,brushScreen} from './ui/field.js';
import {mantelInput,cabinetDrag} from './ui/neighbors.js';
import {mirrorDrag,fittingNews} from './ui/wardrobe.js';
import {panel,ranchState,ranchInput,ranchCommand,report,refreshGrind} from './ui/ranch.js';
import {counter,review,cutScreen,counterFrame,kitchenState,firstStation,kitchenCommand} from './ui/counter.js';
import {meet,lobby,waiting,teamBoard} from './ui/session.js';
import {neighborAt} from './core/street.js';
import {esc,set,tip,dialog,button as b} from './ui/kit.js';
import {bindInput} from './input.js';

const $=id=>document.getElementById(id);
const gesture=()=>new Promise(ok=>requestAnimationFrame(ok));
const compact=()=>matchMedia('(pointer:coarse)').matches||innerWidth<=760;
const defaults={quality:compact()?'medium':'high',sensitivity:1,sound:true,voice:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,touch:'auto'};
const defaultName=()=>['牛仔','小厨','牧场主','店长'][Math.floor(Math.random()*4)]+String(Math.floor(10+Math.random()*90));
function note(err,alt='暂时无法连接，请稍后重试'){
 const m=String(err?.message||'');
 return /[\u4e00-\u9fa5]/.test(m)&&m.length<120?m:alt;
}
class RangeApp{
 constructor(){
  this.mode='home';this.scene='home';this.s=null;this.prefs={...defaults,...read('prefs',{})};
  this.path=[];this.ranch=ranchState();this.station=kitchenState();
  this.keys=new Set();this.stick={x:0,y:0};this.motionTime=0;
  this.crewName=read('nickname')||defaultName();this.net=null;this.matchKey=0;this.history=read('crewHistory',[]);
  this.platform=platform();this.audio=new Sound(this.prefs.sound);this.voices=new Voices(this.audio);
  this.closeTrail=true;this.lens=null;this.track=null;this.stage=null;this.savedText='';this.time=performance.now();this.nextUI=0;this.nextSave=0;
  const local=resumeSave(read('slot'));
  if(validSave(local))this.s=local;
  this.setPrefs();this.draw();bindInput(this);
  if(local&&!this.s)this.toast('本机存档不兼容，可从备份文件恢复',true);
  this.connect();requestAnimationFrame(t=>this.frame(t));
 }
 get overlay(){return this.path.at(-1)||''}
 get world(){return this.stage?.world}
 get game(){return this.mode==='net'?this.net?.game:this.s}
 get live(){return this.mode==='play'||this.mode==='net'}
 get paused(){return this.mode==='play'&&(this.scene==='slice'||!!this.overlay&&!micRunning(this)||this.s?.review||this.s?.state==='report'||this.s?.awaitGuest)}
 setPrefs(){
  document.documentElement.classList.toggle('calm',!this.prefs.motion);
  document.documentElement.classList.toggle('touch',this.prefs.touch==='on'||this.prefs.touch==='auto'&&compact());
  write('prefs',this.prefs);
 }
 async connect(){
  const initial=await this.platform.connect(()=>{
   set('accountName',this.platform.info.label);
   if(this.overlay==='account'||this.overlay==='lobby')this.redraw(true);
  },remote=>this.mode==='home'&&(!this.s||JSON.stringify(this.s)===JSON.stringify(remote)));
  if(initial&&!this.s&&this.mode==='home'&&validSave(initial)){
   this.s=initial;write('slot',this.s);this.draw();
  }
 }
 toast(text,warn=false){
  clearTimeout(this.toastTimer);
  const el=$('toast');el.textContent=text;el.className='up'+(warn?' warn':'');
  if(warn)this.audio.fx('error');
  this.toastTimer=setTimeout(()=>el.className='',warn?3500:2350);
 }
 open(key){
  if(this.overlay==='record'&&key!=='record')this.back();
  this.releasePour?.();this.resetKeys();
  if(this.overlay!==key)this.path.push(key);
  this.redraw();
 }
 back(){
  if(!this.overlay)return;
  if(this.overlay==='record')stopRecording(this);
  this.path.pop();this.redraw();this.time=performance.now();
 }
 clearModal(){if(this.mic)stopRecording(this);this.voices.stop();this.path=[];$('hud').inert=false;$('overlay').replaceChildren();this.time=performance.now()}
 confirm(title,message,then,cta='确认'){
  this.question={title,message,then,cta};this.open('confirm');
 }
 redraw(keep=false){
  const target=$('overlay'),which=this.overlay;
  const prev=target.querySelector('.sheet-body'),scroll=keep?prev?.scrollTop||0:0;
  let html='';
  if(which==='record')html=recordPanel(this);
  if(which==='airMap')html=sitePanel(this);
  if(which==='night')html=nightPanel(this);
  if(which==='tapeName')html=namePanel(this);
  if(which==='staff')html=staffPanel(this);
  if(which==='contacts')html=directory(this);
  if(which==='talk')html=visitPanel(this);
  if(which==='orders')html=ordersPanel(this);
  if(which==='atlas')html=ledgerMap(this);
  if(which==='pump')html=waterPanel(this);
  if(which==='course')html=entries(this.game);
  if(which==='journal')html=fieldBook(this);
  if(which==='photos')html=album();
  if(which==='team'&&this.net)html=teamBoard(this.net);
  if(which==='ranch'){this.redrawStage=true;html=panel(this.game,this.ranch,this.net)}
  if(which==='receipt')html=receipt(this.game.today.freight);
  if(which==='map')html=mapPanel(this.game,this.world,this.net);
  if(which==='calls')html=callsBoard(this);
  if(which==='mealSlip')html=mealSlip(this.game);
  if(which==='pause')html=pause(this.s);
  if(which==='guide')html=guide(this.chapter);
  if(which==='settings')html=settings(this.prefs,this.listening);
  if(which==='account')html=accountBox(this.platform,this.s,this.savedText);
  if(which==='lobby')html=lobby(this.platform,this.crewName,this.history);
  if(which==='confirm'){
   const q=this.question;
   html=dialog(esc(q.title),'SUNSET RANGE',tip(esc(q.message),'AlertTriangle'),{cls:'small',dismiss:'back',foot:b('back','取消')+b('confirmed',esc(q.cta),'Check','prime')});
  }
  if(which==='fatal')html=dialog(this.fatalTitle,this.retryWorld?'SUNSET RANGE':'WEBGL 2',tip(esc(this.fatalText),'AlertTriangle'),{cls:'medium',dismiss:null,foot:b('main','返回菜单')+(this.retryWorld?b('retryWorld','继续加载','RefreshCcw','prime'):b('reload','重新载入','RefreshCcw','prime'))});
  target.innerHTML=html;$('hud').inert=!!which;
  if(this.scene==='report')this.showStage(which==='night'&&!!$('airMonitor')?.clientWidth);
  if(which==='night'){
   this.showReelAt=0;
   this.stage?.resize();
  }
  speakVisible(this);
  const next=target.querySelector('.sheet-body');
  if(next)next.scrollTop=scroll;
  if(which==='ranch'){
   if(this.ranch.page==='wardrobe')mirrorDrag(this.ranch.fitting);
   if(this.ranch.page==='regulars')cabinetDrag(this);
   if(this.ranch.page==='prep')refreshGrind(this.game,this.ranch);
   const tags=target.querySelector('.tags'),active=tags?.querySelector('.selected');
   if(active)tags.scrollLeft=active.offsetLeft-tags.clientWidth/2;
  }
 }
 resetKeys(){
  this.petTrace=this.petHold=null;
  clearUtility(this);clearYard(this);releaseShed(this);this.windup=null;
  if(this.ranch.land?.hands)this.ranch.land.hands.pointer=null;
  if(this.offer){this.offer.finger=null;this.offer.pull=0}
  this.followPrint=null;this.keys.clear();this.cancelStick?.();this.stick.x=this.stick.y=0;this.holding=false;
  const knob=document.querySelector('#stick i');if(knob)knob.style.transform='';
 }
 store(server=false){
  if(server)clearTimeout(this.workTimer);
  if(!this.s||this.mode==='net')return;
  if(!validSave(this.s)){this.toast('当前进度无法写入，原有存档已保留',true);return}
  const success=write('slot',this.s);
  this.savedText=success?'本机已保存 · '+new Date().toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit'}):'浏览器存储不可用，请导出备份';
  if(!success&&!this.noSpace){this.noSpace=true;this.toast(this.savedText,true)}
  if(server&&this.platform.info.ready&&this.platform.info.kind==='node'){
   this.platform.put(this.s,true).then(saved=>{
    if(saved)this.savedText='本机与 '+this.platform.info.db+' 已同步';
    else this.savedText='保留本机进度，服务器上有其他存档';
   }).catch(e=>{this.savedText=note(e,'仅保存在本机，服务器写入未完成')});
  }
 }
 storeWork(finished){
  // The workbench pauses the day clock, so periodic saves alone would
  // leave a partial cut or a half-turn out of the server backup indefinitely.
  this.store(finished);
  if(finished||this.mode!=='play'||this.platform.info.kind!=='node')return;
  clearTimeout(this.workTimer);
  const slot=this.s;
  this.workTimer=setTimeout(()=>{
   if(this.mode==='play'&&slot===this.s)this.store(true);
  },400);
 }
 async ensureStage(onlyKitchen=false,needTrail=false){
  const show=(msg,progress)=>{$('hud').innerHTML=loading(msg,progress)};
  this.mode='loading';this.scene='loading';this.clearModal();this.toldOrder=null;this.lastRadioDay=null;this.voiceDay=null;this.notice=null;this.dueRadio=null;
  $('stage').hidden=true;$('cover').hidden=false;$('game').className='';
  document.documentElement.classList.remove('kitchen');
  show('准备进入暮野牧场',6);await gesture();
  const {Stage}=await import('./render/stage.js');
  if(!this.stage)this.stage=new Stage($('view'),this.prefs);
  await this.stage.load(show,onlyKitchen,needTrail);
  this.stage.bench.reset();
  await gesture();
 }
 async start(fresh=false){
  if(this.mode==='loading')return;
  try{
   await this.ensureStage(false,!fresh&&!!this.s?.outing);
   this.world.care.close();
   if(fresh||!this.s){
    this.s=createSave();this.guided=null;write('ranchGuide',null);
   }
   this.clothingNews=null;this.ranch=ranchState();this.station=kitchenState();this.net=null;
   this.lens=null;this.track=null;this.shed=null;this.yard=null;this.utility=null;this.mode='play';this.nextSave=performance.now()+9000;
   this.world.team(null,0,false);this.world.view=read('view',1)===3?3:1;
   this.world.travel(this.s.k?'cook':'herd');
   if(this.s.today.route){this.previousView=this.world.view;this.world.resumeHaul(this.s.today.route)}
   this.hintUntil=performance.now()+11500;
   this.time=performance.now();this.draw();this.store(true);
  }catch(e){this.problem(e);if(e.model){this.retryWorld=()=>this.start(fresh);this.redraw()}}
 }
 problem(e){
  console.error(e?.stack||e?.message||'Rendering error');
  this.disconnect();this.mode='home';this.clearModal();this.draw();
  this.retryWorld=null;this.fatalTitle=e.model?'牧场资源加载中断':'三维场景未能启动';
  this.fatalText=e.model?e.message:'请确认浏览器已开启 WebGL 2 和硬件加速，并检查网络连接。切换省电画质后可以重试。';this.open('fatal');
 }
 home(){
  this.shed=null;this.yard=null;this.utility=null;this.releasePour?.();this.world?.care.close();this.stage?.board?.clear();this.sample=null;
  if(this.mode==='play')this.store(true);
  this.disconnect();this.audio.muteAmbience();this.clearModal();this.mode='home';
  this.resetKeys();this.draw();
 }
 showStage(active,kitchen=false){
  $('cover').hidden=active;$('stage').hidden=!active;
  document.documentElement.classList.toggle('kitchen',kitchen);
 }
 draw(){
  this.offer=null;
  this.resetKeys();const hud=$('hud'),s=this.game;
  if(this.mode==='home'){
    this.scene='home';this.showStage(false);hud.innerHTML=home(this.s,this.prefs,this.platform.info.label);return;
  }
  if(this.mode==='net'){
   if(!this.net||this.net.phase!=='playing'){
    this.scene='room';this.showStage(false);this.audio.muteAmbience();
    hud.innerHTML=waiting(this.net,this.code);return;
   }
  }
  if(!s)return;
  if(!this.overlay&&this.scene==='guest'&&!s.review&&!s.awaitGuest)this.voices.stop();
  if(s.state==='report'){
   this.scene='report';this.showStage(false);this.audio.muteAmbience();
   hud.innerHTML=report(s,this.net);return;
  }
  if(doorstep(s)){
    this.scene='door';this.showStage(true);
    this.handing={slide:0,sent:false,time:0};hud.innerHTML=doorstepScreen(this);
  }else if(this.utility&&s.state==='ranch'&&!s.outing){
    this.scene='utility';this.showStage(true);hud.innerHTML=utilityScreen(this);
  }else if(this.yard&&s.state==='ranch'&&!s.outing){
    this.scene='yard';this.showStage(true);hud.innerHTML=yardScreen(this);
  }else if(this.shed&&s.state==='ranch'&&!s.outing){
    this.scene='shed';this.showStage(true);hud.innerHTML=barnScreen(this);this.shed.signature='!';
  }else if(this.ranch.land&&s.state==='ranch'&&!s.outing){
    this.scene='field';this.showStage(true);
    hud.innerHTML=landScreen(this);landFrame(this);
  }else if(herding(this)){
    this.scene='muster';this.showStage(true);hud.innerHTML=musterScreen(this);
  }else if(s.outing){
    this.scene='pasture';this.showStage(true);this.holding=false;
    hud.innerHTML=this.lens?finder(s,this.lens):trailScreen(s,this.net,this.closeTrail);
  }else if(s.k&&!s.review&&!s.awaitGuest){
    this.scene='counter';this.showStage(true,true);
    firstStation(s,this.station);this.drawCounter(false);
  }else if(s.review||s.awaitGuest){
    this.scene='guest';this.showStage(true);
    this.world.travel('cook');hud.innerHTML=s.review?review(s,this.net):meet(s);speakVisible(this);
  }else{
    this.scene='field';this.showStage(true);
    hud.innerHTML=fieldScreen(s,this.world,this.prefs,this.net);
    updateField(s,this.world);
    if(this.hintUntil<performance.now())$('introHint').hidden=true;
  }
  this.stage?.resize();
  this.time=performance.now();
 }
 drawCounter(keep=true){
  if(!this.game?.k)return;
  const hud=$('hud'),focus=hud.contains(document.activeElement)?document.activeElement.dataset.c:null;
  const pos=new Map();
  if(keep)for(const el of hud.querySelectorAll('[data-scroll]'))pos.set(el.dataset.scroll,el.scrollTop);
  hud.innerHTML=counter(this.game,this.station,this.net);
  for(const el of hud.querySelectorAll('[data-scroll]'))el.scrollTop=pos.get(el.dataset.scroll)||0;
  if(keep&&focus)hud.querySelector('[data-c="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
  this.stage.resize();
 }

 frame(now){
  requestAnimationFrame(t=>this.frame(t));
  const raw=Math.max(0,(now-this.time)*.001);this.time=now;
  if(!this.live||!this.stage||document.hidden)return;
  try{
   const s=this.game;
   if(!s||this.scene==='room')return;
   radioFrame(this,now);
   if(this.overlay==='night'&&this.stage.receiver){
    const box=$('airMonitor'),visible=!!box?.clientWidth;
    if(this.scene==='report'&&$('stage').hidden===visible){
     this.showStage(visible);this.stage.resize();
    }
    if(visible){
     if(this.net)sendPose(this,{},now);
     if(now>=this.showReelAt||this.redrawStage){
      this.audio.muteAmbience();
      this.stage.receiver.show(this.stage,s,this.tuner,Math.min(.1,Math.max(0,now-(this.lastReel??now))/1000),
       box.getBoundingClientRect(),this.voices.line);
      this.lastReel=now;this.showReelAt=now+(this.prefs.quality==='low'?50:33);this.redrawStage=false;
     }
     return;
    }
   }
   if(this.scene==='report')return;
   fittingNews(this,s,now);
   const dt=Math.min(.08,raw),world=this.world;
   // Rendered poses stay smooth, but tools and feeding advance by elapsed
   // contact time even on slow devices. Never finish a hold in one frame.
   const hands=Math.min(.25,raw);
   const rate=this.scene==='pasture'?travelRate(this):1;
   if(this.mode==='play'&&!this.paused&&this.scene!=='brush'&&this.scene!=='feed'&&this.scene!=='door'){
    const prior=!!s.review,cup=s.k?.cup?.serial,staff=s.today.handRev,drinks=s.today.hands?.pip?.work.drink;
    tick(s,Math.min(raw*rate,rate>1?.57:.35));
    if(this.scene==='counter'&&!s.k){
     this.stage.bench.reset();this.world.travel('cook');this.draw();this.store(true);this.toast(s.log[0].text,true);return;
    }
    if(!prior&&s.review){this.store(true);this.draw();return}
    if(staff!==s.today.handRev){
     const ready=drinks!==s.today.hands?.pip?.work.drink;
     if(this.scene==='counter'&&s.k&&(ready||cup!==s.k.cup?.serial))this.drawCounter();
     if(ready){
      this.audio.fx('bell');announce(this,'pip','done');
     }
     this.storeWork(ready||s.today.mucked&&!s.outing);
    }
    // The gate and the camp become available on a simulation tick, between
    // player inputs. Persist that moment once, even on a long automatic ride.
    const trip=s.outing;
    const rested=trip&&!trip.walk&&trip.opened!=null&&trip!==this.restedTrip&&
     trip.herd.every(c=>c.ate&&c.drank);
    if(rested||!trip)this.restedTrip=trip;
    if(rested||now>this.nextSave){this.nextSave=now+12000;this.store(true)}
   }
   if(this.overlay==='record'){
    if(this.net)sendPose(this,{},now);
    recordFrame(this,now,raw);return;
   }
   if(this.overlay==='staff'){
    if(this.net)sendPose(this,{},now);
    this.stage.interview(s,this.recruit.id,dt);return;
   }
   const still=this.overlay&&!['ranch','talk'].includes(this.overlay);
   if(still&&this.mode==='play'){
     this.audio.muteAmbience();
     if(!this.redrawStage)return;
   }
   // Keep the shared clock, labels and room connection live while a
   // static ledger is open. Only the 3D preview can sleep. The cutting
   // board and cold room have interactive cameras and keep animating.
   const snapshot=this.scene==='field'&&this.overlay==='ranch'&&this.prefs.quality==='low'&&
    !this.ranch.land&&!['prep','cold','wardrobe','regulars','town'].includes(this.ranch.page);
   if(snapshot&&!this.redrawStage&&this.stage.lastTarget==='world'){
    if(this.net&&now>=this.nextUI){
     updateGoal(s);updateField(s,world,false);sendPose(this,{},now);this.nextUI=now+125;
    }
    return;
   }
   const moving=!this.paused&&!this.overlay&&['field','pasture','muster','shed'].includes(this.scene);
   const move=moving?controls(this.keys,this.stick):{};
   move.shared=!!this.net;
   move.act=Math.max(0,(this.motionTime-now)/710);
   // Resizing the WebGL drawing buffer clears it. Adapt before painting
   // so even the exact frame that switches resolution reaches the screen.
   this.tune(raw);
   if(this.scene==='slice'){
    this.stage.cut(dt);return;
   }
   if(this.scene==='door'){
    handoverFrame(this,dt);
   }else if(this.scene==='utility'){
    utilityStep(this,hands);this.stage.backroom(s,this.utility,dt);utilityFrame(this);
   }else if(this.scene==='yard'){
    yardStep(this,hands);this.stage.garage(s,this.yard,dt);yardFrame(this);
   }else if(this.scene==='shed'){
    if(moving)barnStep(this,move,this.shed.goal||!move.forward&&!move.right?hands:dt);
    this.stage.shed(s,this.shed,this.net,dt);barnFrame(this);
   }else if(this.scene==='muster'){
    if(moving)dogKeys(this,move,now);
    this.stage.gather(s,dt,this.net?.seat||0);
    if(now>=this.nextUI)musterFrame(this);
   }else if(this.scene==='pasture'){
    if(moving&&!this.lens)trailKeys(this,move,now,dt);
    this.stage.chat=this.overlay==='talk'?this.chat.id:null;
    this.stage.pasture(s,Math.min(.14,dt*rate),this.net?.seat||0,this.closeTrail,this.lens,this.lens?null:updateToy(this,now),this.track,this.holding&&this.closeTrail?this.trailAim:null);
    if(this.lens){if(now>=this.nextUI)lensFrame(this);expose(this)}
    else if(s.outing.fold||s.outing.drive||!barrelFrame(this)&&now>=this.nextUI)trailFrame(s,this.stage.meadow,this.net,this.closeTrail,this);
   }else if(this.scene==='counter'){
    this.stage.cook(s,dt,this.station);
    if(now>=this.nextUI)counterFrame(s,this.stage.bench,this.net);
   }else{
    if(s.today.route&&this.paused)return;
     const land=this.scene==='field'?this.ranch.land:null;
     if(land)landMove(this,moving?move:null,dt,now);
     if(this.scene==='feed'&&!this.overlay)offerFrame(this,hands);
     if(this.net)world.team(this.net,dt,this.scene==='field'&&!this.overlay);
    if(this.overlay==='ranch'&&this.ranch.page==='prep')this.stage.prepare(s,this.ranch,dt);
    else if(this.overlay==='ranch'&&this.ranch.page==='cold')this.stage.chill(s,this.ranch,dt);
    else{
       this.stage.ranch(s,dt,land?{}:move,this.overlay==='ranch'||this.overlay==='talk'&&this.path.includes('ranch')&&this.ranch.page==='town'?this.ranch.page:'',this.ranch.cow,land,this.net,this.offer,this.ranch.page==='wardrobe'?this.ranch.fitting:this.ranch.page==='regulars'?this.ranch.mantel:this.ranch.page==='town'?this.ranch.local:this.ranch.mail);
      if(world.bell&&s.state==='ranch')this.audio.fx('chime');
     }
    if(s.today.route){
     const event=world.routeEvent,route=s.today.route;
     if(event==='turn'){this.toast(s.today.route.east?'左转进入东线':'右转进入西线');this.audio.fx('bell')}
     if(event==='loaded'||event==='receipt'){
      this.toast(event==='loaded'?(custom(route)&&!route.manual?'按住 W 或向前推摇杆，辅助转向已开':'货物已固定，先直行到路口'):
       custom(route)?'已签收 · 余 '+route.cargo+' 箱，下一站 '+nextDrop(route).name:'第一站已签收 · 还剩 4 捆');
      this.audio.fx('bell');this.store(true);
     }
     if(event==='cattle'){this.audio.fx('bell');this.toast('前方有牛过路 · 提前制动，等牛群通过')}
     if(event==='thanks'||event==='clearRoad'){
      this.audio.fx('chime');this.toast(event==='thanks'?'汤姆向你挥手道谢，交货时名气 +1':'牛群已通过，可以走了');this.store(true);
     }
     if(event==='doorstep'){
      this.audio.fx('bell');this.store(true);this.draw();return;
     }
     if(event==='offerBack'||event==='homebound'){
      this.audio.fx('bell');this.resetKeys();this.store(true);
      if(event==='homebound')this.toast('已调头 · 沿蓝线回七号街，靠右停进蓝框');
     }
     if(event==='retry')this.toast('请回到收货区停稳后再卸货',true);
     if(event==='bump')this.toast('发生碰撞，注意减速和转向',true);
     if(world.routeEvent==='park'){this.do({op:'finishHaul'});return}
    }
    if(now>=this.nextUI&&this.scene==='field'){
       if(land)landFrame(this);
       else {updateGoal(s);updateField(s,world,!this.overlay)}
      if(this.net)crewNames(world,this.net);
      if($('introHint'))$('introHint').hidden=now>this.hintUntil||world.driving||!!this.overlay;
    }
   }
   if(this.net)sendPose(this,move,now);
   this.redrawStage=false;
   if(now>=this.nextUI)this.nextUI=now+59;
   if(!still){
    const seat=this.net?.seat||0;
    const actor=this.scene==='shed'?this.stage.barn?.people[seat]:this.scene==='field'?world.player:
     this.scene==='pasture'&&!this.lens?this.stage.meadow?.riders[seat]:null;
    this.audio.frame(s,world,dt,moving&&rate===1&&actor?.cycle,this.ranch.land,seat,this.scene==='shed');
   }
  }catch(e){this.problem(e)}
 }
 tune(dt){
  if(!dt||this.overlay)return;
  // Sustained software rendering can take longer than 400 ms per frame.
  // A single tab switch or the initial shader compile must not lower quality.
  this.slowFrames=dt>.16?(this.slowFrames||0)+1:0;
  if(this.slowFrames>=4&&this.stage.factor>.65){
   this.stage.factor=.65;this.stage.resize();this.frames=null;return;
  }
  if(dt>.4)return;
  if(!this.frames)this.frames={count:0,total:0};
  const f=this.frames;f.count++;f.total+=dt;
  if(f.count>=45){
   const mean=f.total/f.count;
   if(mean>.041&&this.stage.factor>.67){
    this.stage.factor=Math.max(.65,this.stage.factor*.82);this.stage.resize();
   }
   this.frames=null;
  }
 }
 showSample(parts,index=0,tasting=false){
  if(!parts?.length||this.mode!=='play')return;
  this.sample={parts,index,tasting};
  this.resetKeys();this.scene='slice';this.showStage(true);
  this.audio.muteAmbience();
  $('hud').innerHTML=cutScreen(parts[index],index,parts.length,tasting);
  this.stage.showCut(parts[index]);this.time=performance.now();
 }
 startBrush(){
   const cow=this.world.cows.get(this.ranch.cow);
   if(!cow||cow.c.brushed)return;
   this.clearModal();this.scene='brush';this.world.care.start(cow);
   $('hud').innerHTML=brushScreen(cow.c);
 }
 brush(x,y,pressed){
   if(this.scene!=='brush'||this.overlay)return;
   const care=this.world.care,progress=care.touch(this.world.camera,x,y,pressed);
   if(!progress)return;
   const t=performance.now();
   if(care.sweep>0&&(!this.lastBrush||t-this.lastBrush>161)){
    this.audio.burst(2810,530,.215,.104,'noise');this.lastBrush=t;
   }
   progress.forEach((p,i)=>set('zone'+i,p===1?'完成':Math.floor(p*100)+'%'));
   if(progress.every(p=>p>=1))this.stopBrush(true);
 }
 stopBrush(done=false){
   this.world.care.close();this.scene='field';
   if(done){
    this.do({op:'cow',task:'brush',tag:this.ranch.cow},'刷毛完成，亲手护理增加了信任与心情');
    this.audio.fx('groom');
    if(this.net)this.draw();
   }else this.draw();
   this.open('ranch');
 }
 go(id,stay=false){
  this.ranch.mail=null;this.clearModal();this.hintUntil=0;
   if(['tractor','garden'].includes(id))return enterLand(this,id);
   if(this.ranch.land){this.ranch.land=null;this.draw()}
  if(id==='truck'){
   if(this.net)return this.go('gas');
   this.world.besideTruck();this.toast('按 E 或点「驾驶皮卡」上车');return;
  }
  if(!stay)this.world.travel(id);
  if(id==='town')this.ranch.local=stay?neighborAt(this.world.person.x,this.world.person.z):null;
  this.ranch.page=id;this.open('ranch');
 }
 interact(){
  const r=this.game.today.route;
  if(r){
   if(r.busy)return;
   if(legacy(r)){
    if(r.step&&distance(r)<5.1){this.world.speed=0;return}
   }else{
    if(custom(r)&&atEnd(r))return this.toast('选 1 结算，或选 2 接回程货');
    if(openCrossing(r)){this.world.handbrake();return}
    if(atBay(r)&&!r.parked){this.world.handbrake();return}
    if(custom(r)&&needsTag(r))return this.toast('对照收货牌，按数字键或点货签');
    if(!r.step||atBay(r))return this.do({op:'transferHay'});
    if(!this.game.fuel)return this.click('quitTrip');
    return this.toast('跟随导航，到收货区停稳再按 E 卸货');
   }
   return this.click('quitTrip');
  }
  const key=this.world.near();
  if(!key)return this.open('map');
  if(key==='workroom')return enterBarn(this,null,true);
  if(key==='cabinet')return mantelInput(this,'walk');
  if(key==='truck'){
   if(this.net)return this.go('gas');
   const err=this.world.ride();
   if(err)this.toast(err,true);else this.audio.fx('truck');
   return;
  }
  if(key.startsWith('cow')){
   const tag=+key.slice(3),c=this.game.herd.find(v=>v.id===tag);
   if(c&&!c.checked)this.do({op:'cow',task:'check',tag},'靠近巡检 · '+c.name+' '+(c.health<60?'需要兽医':'健康 '+Math.round(c.health)));
   return this.click('cowSelect/'+tag);
  }
  this.go(key,true);
 }
 toggleView(){
  const w=this.world;w.switchView();write('view',w.view);
  set('pov',w.view===1?'第一人称':'第三人称');
 }
 do(a,success=''){
  if(this.mode==='net'){
    if(a.op==='lift')this.station.tab=this.game.ticket?'order':'items';
    if(a.op==='drop')this.station.tab='tools';
    if(a.op==='cow'&&a.task==='rename')this.ranch.animal='detail';
    if(a.op==='contract'||a.op==='buy')this.ranch.animal='care';
    this.connection?.send(a);
    if(!['lead','whistle','roundUp','splitHerd','turnout','stable'].includes(a.op))this.audio.fx(a.op==='cow'?a.task:a.op==='chore'?a.id:a.op);
    return;
  }
  if(!this.s||this.mode!=='play')return;
  const s=this.s,begin=s.state,fromKitchen=!!s.k;
  if((a.op==='turnout'||a.op==='morning'&&a.id==='camp')&&!this.stage.trailReady){
   if(this.valleyWait)return;
   const source=this.ranch,path=this.overlay,page=source.page;
   this.toast('正在备好马鞍和牧犬…');
   const same=()=>this.mode==='play'&&this.s===s&&this.ranch===source&&this.overlay===path&&source.page===page&&!s.outing;
   this.valleyWait=this.stage.trailAssets().then(()=>{
    if(same())this.do(a,success);
   },e=>{if(same())this.toast(e.message,true)}).finally(()=>{this.valleyWait=null});
   return;
  }
  const sample=begin==='tasting'&&a.op==='deliver'?s.k.stack.filter(x=>x.type==='meat'):null;
  const previousTrip=s.outing&&(s.outing.walk?s.today.ramble:s.today.pasture);
  const wasWalk=!!s.outing?.walk,paidRound=!!s.today.penned;
  const former=fieldOps.has(a.op)?structuredClone(s.farm):null;
  const err=action(s,a);
  if(err){this.toast(err,true);return}
  if(a.op==='soundwalk'){
   this.store(true);if(a.task==='mix')this.redraw(true);return;
  }
  if(a.op==='air'||a.op==='nameTape'){
   this.audio.fx(a.op==='nameTape'?'tune':'chime');this.store(true);
   if(!s.k||s.review)this.draw();
   this.redraw(true);return;
  }
  if(a.op==='useCup')announce(this,'pip','handoff');
  if(a.op==='staff'){
   this.audio.fx(a.task==='hire'?'bell':'click');this.store(true);this.redraw(true);return;
  }
  if(a.op==='cow'&&a.task==='offer'){this.store(true);return}
  if(cleaningOps.has(a.op)){
    this.audio.fx(a.op);this.storeWork(a.op==='rinseRack'||a.op==='torque');return;
  }
  if(yardOps.has(a.op)){
    this.audio.fx(a.op);
    if(a.op==='refuel'||a.op==='tieLoad'&&s.today.packed)this.toast(s.log[0].text);
    this.storeWork(a.op==='refuel'||a.op==='tieLoad');return;
  }
  if(barnOps.has(a.op)){
    this.audio.fx(a.op);this.storeWork(a.op==='tipCart'||s.today.mucked);
    if(['tipCart','fillTrough'].includes(a.op)||a.op==='bedStall'&&s.today.mucked)this.toast(s.log[0]?.text);
    return;
  }
  if(former){
   notifyLand(this,former,s.farm);
   if(plantOps.has(a.op)&&s.farm.beds[a.i].hands){
    this.audio.fx(a.op==='pickCrop'?'pluck':a.op==='waterBed'?'spray':'toss');
    this.storeWork(false);return;
   }
   this.audio.fx(a.op);
   if(a.op!=='mow')this.toast(s.log[0]?.text||'已完成');
   this.storeWork(a.op!=='mow'||s.farm.rows[a.i]?.end>=0);
   return;
  }
  if(a.op==='escort'){
   if(a.task==='start'||!s.outing.drive){
    this.resetKeys();this.hurry=false;this.pasturePrimary=null;this.lens=null;this.track=null;
    this.draw();this.store(true);
    if(!s.outing.drive&&s.today.drive){this.audio.fx('chime');this.toast(s.log[0].text)}
   }else{
    this.audio.fx(a.task==='dog'?'fetch':a.task==='ease'?'whistle':'click');
    this.storeWork(false);
   }
   return;
  }
  if(a.op==='nightPen'&&a.task!=='finish'){
   if(['start','cancel'].includes(a.task)){
    this.resetKeys();this.hurry=false;this.pasturePrimary=null;this.draw();
   }else if(a.task==='hit')this.audio.fx(s.outing.fold.marks[a.i]===2?'firmPeg':'peg');
   this.store(true);return;
  }
  if(a.op==='muster'){
   if(['close','leave','start'].includes(a.task)){
    this.resetKeys();this.track=null;this.hurry=false;this.pasturePrimary=null;
    this.draw();this.store(true);
    if(a.task==='close'){this.audio.fx('chime');this.toast(paidRound?'已记下成绩 · 今天的收牛工钱已领':s.log[0].text)}
   }else if(a.task==='flank')this.storeWork(false);
   return;
  }
  if(a.op==='postNote'){
   this.store(true);this.audio.fx('chime');this.toast(s.log[0].text);return;
  }
  if(a.op==='windmill'){
   if(a.task==='stop'){this.store();return}
   this.audio.fx(a.task==='open'?'spray':'torque');this.storeWork(a.task==='open');
   if(a.task==='open'){this.back();this.toast(s.log[0].text)}
   else this.redraw(true);
   return;
  }
  if(['droving','hayNet','searchCalf','soothe','showDam','reunite'].includes(a.op)){
   this.audio.fx(a.op);this.store(true);return;
  }
  if(a.op==='lead'||a.op==='makeWay')return;
  if(a.op==='observe'||a.op==='barrel'){this.store(true);return}
  if(['unlatch','greet','stroke','picnic','enjoy','cutCow','saddle','roam','fetch','throwDisc','picture'].includes(a.op)){
   if(a.op!=='picture')this.audio.fx(a.op);this.store(true);return;
  }
  if(a.op==='stayCow'){
   this.audio.fx('click');this.store(true);return;
  }
  if(['whistle','waitHerd','roundUp'].includes(a.op)){this.audio.fx(a.op);return}
  if(['turnout','stable','abandonTrail'].includes(a.op)||a.op==='nightPen'&&a.task==='finish'){
   this.clearModal();this.hintUntil=0;this.closeTrail=true;this.lens=null;this.track=null;this.hurry=false;this.pasturePrimary=null;
   this.audio.fx(a.op==='nightPen'?'stable':a.op);this.draw();this.store(true);
   if(!s.outing){
    this.go('herd');
    const logged=wasWalk?s.today.ramble:s.today.pasture;
    if(logged&&logged!==previousTrip)this.toast(s.log[0]?.text||'牛群已归栏');
   }
   return;
  }
  this.motionTime=performance.now()+710;
  this.audio.fx(a.op==='cow'?a.task:a.op==='chore'?a.id:a.op);
  if(a.op==='pilot'||a.op==='compressor'){
   this.storeWork(false);
   if(a.op==='pilot')this.toast(s.today.route.manual?'手动转向 · A / D 或摇杆左右':'辅助转向 · 按住 W 或向前推摇杆');
   return;
  }
  if(a.op==='transferHay'||a.op==='backload'){
   this.resetKeys();this.audio.fx('bale');this.store(true);return;
  }
  if(a.op==='unbox'){this.audio.fx('bale');this.store(true);$('hud').innerHTML=doorstepScreen(this);return}
  if(a.op==='handMeal'){
   this.handing=null;this.audio.fx('bell');this.clearModal();this.world.park();
   this.world.view=this.previousView||1;this.world.travel('gas');this.draw();this.store(true);this.open('mealSlip');return;
  }
  if(a.op==='startHaul'||begin==='takeaway'&&s.today.route){
   this.previousView=this.world.view;this.world.resumeHaul(s.today.route);
   this.hintUntil=0;this.clearModal();
   if(s.today.route.hot)success='午餐已装车 · 沿黄线送达，湿度高时开口排湿';
  }
  if(a.op==='finishHaul'||a.op==='abortHaul'){
   if(a.op==='finishHaul'){this.audio.fx('bell');success=s.today.freight?null:s.log[0].text}
   this.world.park();this.world.view=this.previousView||1;this.world.travel('gas');
   this.clearModal();
  }
  if(a.op==='cow'&&a.tag==='all')success=s.log[0]?.text;
  if(sample)success='试煎结果已记入日志';
  if(success)this.toast(success);
  if(s.state==='open'&&['open','next'].includes(a.op)&&s.ticket)s.awaitGuest=true;
  else if(!s.ticket)s.awaitGuest=false;
  if(s.state!==begin||['deliver','refuse','next','end','morning','open','practice'].includes(a.op)){
    this.clearModal();
    this.station=kitchenState();
    if(fromKitchen||s.k)this.stage.bench.reset();
    if(a.op==='restart')this.ranch=ranchState();
    if(s.outing){this.resetKeys();this.closeTrail=true;this.pasturePrimary=null;this.audio.fx('turnout')}
    if(s.state==='ranch'&&!s.today.route&&!s.outing)this.world.travel(['tasting','takeaway'].includes(begin)?'cook':'herd');
    this.draw();this.store(true);
    if(sample)this.showSample(sample,0,true);
  }else if(s.k){
    if(a.op==='takeSide'||a.op==='cap'){this.toast('已放到配餐托盘');this.audio.fx('bell')}
    if(a.op==='lift')this.station.tab=this.game.ticket?'order':'items';
    if(a.op==='drop')this.station.tab='tools';
    this.drawCounter();this.store();
  }else{
    if(['contract','buy'].includes(a.op))this.ranch.animal='care';
    if(a.op==='buy'&&a.value==='heifer'){
      this.ranch.cow=s.herd.at(-1).id;this.ranch.animal='breed';
      this.world.travel('herd');this.ranch.page='herd';
    }
    if(a.op==='grind'||(['pack','packLoose'].includes(a.op)&&!s.prep)){
      this.ranch.page='start';this.ranch.groupTray=s.lots.at(-1)?.id;
    }
    if(a.op==='thaw')this.ranch.cold='chill';
    if(a.op==='cow'&&a.task==='rename')this.ranch.animal='detail';
    const manual=['crank','slice','loadHopper'].includes(a.op);
    if(!manual)this.draw();
    this.redraw(!['invite','buy','thaw','trim','mill','weigh','form','reshape','pack','packLoose'].includes(a.op)&&
     !(manual&&['cut','ground'].includes(s.prep?.step)));
    if(['startHaul','abortHaul','finishHaul'].includes(a.op))this.store(true);
    else this.storeWork(!manual||['cut','ground'].includes(s.prep?.step));
    if(a.op==='finishHaul'&&s.today.freight)this.open('receipt');
  }
 }
 async click(cmd){
  const [op,id]=cmd.split('/');
  if(op==='back'){
   if(this.overlay==='ranch'&&this.ranch.page==='regulars')return mantelInput(this,'back');
   if(this.overlay==='ranch'&&this.ranch.page==='wardrobe')return this.go('house',true);
   if(this.scene==='report'&&!this.overlay)return;
   return this.back();
  }
  if(op==='confirmed'){
    const f=this.question?.then;this.question=null;this.back();
    if(f)await f();return;
  }
  if(op==='radioStart'&&this.mode==='home'){
   await this.start();
   if(this.mode==='play'&&this.scene==='field'&&!this.overlay)this.click('night');
   return;
  }
  if(op==='start')return this.start();
  if(op==='main'||op==='leave')return this.home();
  if(op==='retryWorld')return this.retryWorld?.();
  if(op==='reload')return location.reload();
  if(op==='pause'){if(this.net)return this.open('team');this.store();return this.open('pause')}
  if(op==='team'&&this.net)return this.open('team');
  if(op==='role'&&this.net)return this.connection?.send({op,id});
  if(op==='call'&&this.net){if(this.overlay==='team')this.back();return this.connection?.send({op,id:+id})}
  if(op==='earlyEnd'&&this.net)return this.confirm('一起打烊？','结束今晚所有订单，给大家结算日报。',()=>this.do({op:'end'}),'打烊结账');
  if(op==='quitRoom'&&this.net){
   const host=this.net.seat===0;
   return this.confirm(host?'解散协作牧场？':'离开协作牧场？',host?'所有伙伴都会退出，未结算的进度将丢失。单人存档不受影响。':'其他伙伴仍可继续。离开后本场不能再次加入。',()=>this.home(),host?'解散房间':'离开');
  }
  if(this.mode==='net'&&op==='account')return this.open('team');
  if(micOps.has(op))return micCommand(this,op,id);
  if(airOps.has(op))return broadcast(this,op,id);
  if(op==='autoCalls'){
    this.prefs.calls=this.prefs.calls===false;this.setPrefs();this.redraw(true);return;
  }
  if(voiceOps.has(op))return voiceCommand(this,op,id);
  if(op==='accept'){
    this.voices.stop();this.s.awaitGuest=false;this.station=kitchenState();this.draw();this.store(true);return;
  }
  if(op==='guide'||op==='manual'){
   this.chapter=op==='manual'?id:this.scene==='counter'?'grill':this.scene==='pasture'?
    (this.game.outing.riders[this.net?.seat||0]?.hello||this.game.outing.riders[this.net?.seat||0]?.picnic?'ramble':'trail'):
    this.scene==='shed'||this.scene==='utility'||this.ranch.land?.kind==='garden'?'shed':
    this.scene==='yard'||this.scene==='field'&&this.game?.today.route?'haul':this.scene==='feed'?'ranch':'start';
   return this.open('guide');
  }
  if(op==='settings')this.listening=null;
  if(op==='settings'||op==='account')return this.open(op);
  if(op==='sound'||op==='quality'||op==='motion'||op==='control'){
   const p=this.prefs;
   if(op==='sound'){p.sound=!p.sound;this.audio.enable(p.sound);if(!p.sound)this.voices.stop()}
   if(op==='quality'){p.quality=id;this.stage?.quality();this.redrawStage=true}
   if(op==='motion')p.motion=!p.motion;
   if(op==='control')p.touch=({auto:'on',on:'off',off:'auto'})[p.touch];
   this.setPrefs();if(this.mode==='home')this.draw();
   return this.redraw(true);
  }
  if(op==='full'){
   try{
    if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();
    if(this.mode==='home')this.draw();
   }catch{this.toast('当前浏览器不支持全屏切换',true)}
   return;
  }
  if(op==='retry')return this.connect();
  if(['login','logout','export','import','restart','sendSave','loadSave'].includes(op))return this.accountAction(op);
  if(op==='coop'){
   this.open('lobby');
   if(this.platform.history&&this.platform.info.ready){
    try{
     this.history=await this.platform.history();
     if(this.overlay==='lobby'&&!['roomCode','playerName'].includes(document.activeElement?.id)&&!$('roomCode')?.value)this.redraw(true);
    }catch{}
   }
   return;
  }
  if(op==='join'||op==='create')return this.join(op==='create');
  if(op==='copy'){
   try{await navigator.clipboard.writeText(this.code);this.toast('已复制房间码')}
   catch{this.toast('房间码　'+this.code)}
   return;
  }
  if(op==='ready'){
   const ready=this.net.players[this.net.seat]?.ready;
   this.connection?.send({op:'ready',value:!ready});return;
  }
  if(op==='slice'&&this.mode==='play'&&this.scene==='guest'&&this.s?.review)return this.showSample(this.s.served?.stack.filter(x=>x.type==='meat'));
  if(this.scene==='slice'&&this.sample){
   const {parts,index,tasting}=this.sample;
   if(op==='nextSlice')return this.showSample(parts,(index+1)%parts.length,tasting);
   if(op==='closeSlice'){
    this.stage.board.clear();this.sample=null;this.draw();return;
   }
  }
  if(op==='pen'&&this.scene==='muster')return callDog(this,id);
  if(op==='journal'&&this.scene==='pasture')return this.open('journal');
  if(op==='track'&&this.scene==='pasture')return trackAnimal(this,id);
  if(op==='unframe'&&this.overlay==='photos'){
   takeDown(id);this.redraw(true);return;
  }
  if(op==='makeWay'&&!this.overlay){
   if(this.scene==='field'&&!this.world.driving&&!this.ranch.land){
    this.world.laneUntil=this.world.clock+3.4;
   }else if(this.scene==='pasture'&&!this.lens){
    this.do({op:'makeWay'});
   }else return;
   this.audio.fx('whistle');return;
  }
  if(staffOps.has(op))return staffCommand(this,op,id);
  if(op==='useCup'&&this.scene==='counter')return this.do({op},'这桌的饮料交给你了');
  if(taskOps.has(op))return taskCommand(this,op,id);
  if(op==='photos')return this.open('photos');
  if(this.scene==='utility')return utilityClick(this,op);
  if(op==='chore'&&['wash','repair'].includes(id)&&this.overlay==='ranch')return openUtility(this,id);
  if(this.scene==='yard')return yardClick(this,op,id);
  if(op==='chore'&&['gas','job'].includes(id)&&this.overlay==='ranch')return openYard(this,id);
  if(this.scene==='shed')return barnAction(this,op,id);
  if(op==='enterBarn'&&this.overlay==='ranch')return enterBarn(this,id);
  if(this.scene==='pasture')return this.lens||op==='lens'?lensCommand(this,op,id):trailClick(this,op,id);
  if(op==='stopBrush')return this.stopBrush();
  if(op==='handFeed'&&this.overlay==='ranch')return startFeed(this);
  if(this.scene==='feed')return op==='endFeed'?endFeed(this):undefined;
  if(op==='closePanel'){this.clearModal();return}
  if(this.scene==='door'){
   if(op==='unbox')return this.do({op});
   if(op==='pushMeal')return passMeal(this);
   return;
  }
  if(['calls','callView','callLot','lunchOrder','mealSlip','lunchShop'].includes(op))return callCommand(this,op,id);
  if(this.mode==='play'&&this.s.today.route){
   const r=this.s.today.route;
   if(custom(r)){
    if(['pilot','compressor','finishHaul','backload'].includes(op))return this.do({op});
    if(op==='wayTag'&&['1','2','3'].includes(id)){
     if(atEnd(r)&&id!=='3')return this.do({op:id==='1'?'finishHaul':'backload'});
     if(needsTag(r)){
      const site=cargoTags(r)[Number(id)-1];
      if(site)return this.do({op:'transferHay',id:site.id});
     }
     return;
    }
   }
   if(op==='quitTrip'&&r.hot)return this.confirm('取消这份热餐？','用掉的食材和油不会退还，未收到餐费。截单前可以重新做一单。',()=>this.do({op:'abortHaul'},'餐盒已报损，返回车库'),'取消外送');
   if(op==='quitTrip')return this.confirm('取消送货吗？','退回剩余货物，本次不结算运费。已经消耗的油和时间不会退回。',()=>this.do({op:'abortHaul'},'已返回车库'),'结束委托');
   if(['go','map','cowSelect','stockBook','doorstep','supper','favor'].includes(op))return this.toast('送货中，点导航右上角的 × 可以退单');
  }
  if(op==='rescue'&&this.scene==='field'&&!this.ranch.land){
   this.clearModal();this.resetKeys();
   this.toast(this.world.recover(this.game.today.route));return;
  }
  if(op==='map'){this.clearModal();this.open('map');return}
  if(this.scene==='field'&&this.ranch.land&&op!=='go')return landAction(this,op,id);
  if(op==='interact')return this.interact();
  if(op==='centerView')return this.world.recenter();
  if(op==='view')return this.toggleView();
  if(op==='brake'){this.world.handbrake();return}
  if(op==='mantel'&&this.scene==='guest'&&this.game.review)return mantelInput(this,id);
  if(this.scene==='counter'||this.scene==='guest')return kitchenCommand(this,op,id);
  if(this.live)return ranchCommand(this,op,id);
 }
 accountAction(cmd){
  if(cmd==='login')return this.platform.login?.().catch(e=>this.toast(note(e,'尚未登录'),true));
  if(cmd==='logout')return this.platform.logout?.();
  if(cmd==='export'){
    if(!this.s)return;
    const href=URL.createObjectURL(new Blob([JSON.stringify(this.s)],{type:'application/json'}));
    const a=document.createElement('a');a.href=href;a.download='sunset-range-day-'+this.s.day+'.json';a.click();
    setTimeout(()=>URL.revokeObjectURL(href),3000);return;
  }
  if(cmd==='import')return $('saveFile').click();
  if(cmd==='restart')return this.confirm('新建牧场','新牧场会替换本机进度。需要保留旧牧场时，请先导出备份。',()=>this.start(true),'开始新牧场');
  if(cmd==='sendSave')return this.confirm('上传当前牧场','将本机第 '+this.s.day+' 天的进度写入当前账号，替换同一存档槽。',async()=>{
   try{await this.platform.put(this.s);this.toast('进度已上传')}catch(e){this.toast(note(e,'上传失败'),true)}
  },'上传');
  if(cmd==='loadSave')return this.platform.get().then(value=>{
    if(!value)return this.toast('这个账号暂时没有存档');
    this.restore(value.save,value.accept);
  }).catch(e=>this.toast(note(e,'读取失败'),true));
 }
 restore(s,accept){
  if(!validSave(s))return this.toast('无法读取存档',true);
  this.confirm('恢复存档','使用第 '+s.day+' 天 '+clock(s.minute)+' 的进度替换此浏览器的存档。',()=>{
   this.s=s;accept?.();write('slot',s);this.clearModal();
   if(this.mode==='play')this.start();else this.draw();
   this.toast('已恢复进度');
  },'使用这份存档');
 }
 async importFile(file){
   try{
    if(!file)return;
    if(file.size>MAX_BYTES)throw Error('文件过大');
    this.restore(readSave(await file.text()));
   }catch(e){this.toast(note(e,'请选择有效的游戏存档文件'),true)}
 }
 input(el){
  if(el.id==='saveFile')return this.importFile(el.files[0]);
  if(el.id==='sensitivity'){this.prefs.sensitivity=Number(el.value);set('senseNum',this.prefs.sensitivity.toFixed(1));this.setPrefs()}
  if(el.id==='playerName')this.crewName=el.value;
  if(el.id==='roomCode')el.value=el.value.toUpperCase().trim();
  if(el.id==='lot'||el.id==='style'){this.station[el.id]=el.value;this.drawCounter();return}
  if(this.overlay==='ranch'&&ranchInput(this.game,this.ranch,el)==='reload')this.redraw(true);
 }

 disconnect(){
  this.matchKey++;
  this.connection?.leave();this.connection=null;this.net=null;this.code=null;this.lastResult=null;
 }
 async join(create){
  const code=$('roomCode')?.value?.toUpperCase().trim();
  if(!create&&!validCode(code))return this.toast('请输入正确的六位房间码',true);
  this.crewName=idName($('playerName')?.value,12)||defaultName();write('nickname',this.crewName);
  this.disconnect();const key=this.matchKey;
  try{
   await this.ensureStage(false,true);
   this.world.care.close();this.clothingNews=null;this.ranch=ranchState();this.station=kitchenState();this.world.travel('herd');
   if(this.stage.warmQuality!==this.prefs.quality){
    $('hud').innerHTML=loading('正在准备联机牧场的光照和材质',96);await gesture();
    await this.stage.primeRanch(createSave(42));
   }
  }catch(e){this.problem(e);return}
  if(this.matchKey!==key)return;
  this.mode='net';this.draw();
  try{
   const connection=await this.platform.join({create,code,name:this.crewName},{
     frame:(view,id)=>{if(this.matchKey===key)receiveTeam(this,view,id)},
     closed:why=>{if(key===this.matchKey){this.home();this.toast(why||'本次协作已结束',true)}},
     error:msg=>{if(key===this.matchKey)this.toast(msg,true)}
   });
   if(this.matchKey!==key)connection.leave();else this.connection=connection;
  }catch(e){if(key===this.matchKey){this.home();this.toast(note(e,'房间连接失败，请重试'),true)}}
 }
}
const app=new RangeApp();
