import {clamp,has} from '../core/catalog.js';
import {picks,soundscapes,eligibleMic,walkScale,marker,encodeAim,reception,pointScore,rateSample,length,interval,points,sampleBonus,minimum,hiFi,startDelay} from '../core/soundwalk.js';
import {warmSample,fieldSound} from '../field-audio.js';
import {button as b,ico,dialog,set,esc} from './kit.js';

const $=id=>document.getElementById(id);
const localTake=app=>app.game?.today.mics?.[app.net?.seat||0];
const grade=r=>r.clean?'高清':'清楚';
const mixLabel=r=>soundscapes[r.source].label+'　·　'+grade(r)+' +$'+sampleBonus(r);
export const micRunning=app=>app.overlay==='record'&&['pending','recording','sending'].includes(app.mic?.step);
export function siteLink(s){
 const mix=s.today.recording;
 return '<button class="site-link" data-c="airMap">'+ico('Mic',21)+'<span>'+(mix?'今晚的现场声　'+mixLabel(mix):'户外拾音　·　12 秒')+'</span>'+
  '<small>'+(mix?'更换':'额外 $5～8')+'</small>'+ico('ChevronRight',17)+'</button>';
}
export function sitePanel(app){
 const s=app.game,guest=!!app.net?.seat,d=s.today,mix=d.recording;
 const list=picks(s).map(id=>{
  const v=soundscapes[id],err=eligibleMic(s,id),rec=d.samples?.[id],chosen=mix?.source===id;
  const by=rec&&app.net?.players[rec.seat]?.name;
  return '<div class="site-option '+id+(chosen?' selected':'')+'"><div><i>'+ico(v.icon,24)+'</i>'+
   '<div><small>'+v.place+'</small><b>'+v.title+'</b></div></div><p>'+(rec?grade(rec)+' · 录到 '+rec.caught+'/3 段　+$'+sampleBonus(rec)+(by?'　'+esc(by):''):err||v.tip)+'</p>'+
   '<div>'+b('visitSound/'+id,rec?'再录':'去看看',rec?'RotateCcw':'Headphones','slim',!!err,err)+
   (chosen?'<span>'+ico('Check',16)+' 已选</span>':rec&&!guest?b('useSound/'+id,'选这段','','prime slim'):'')+'</div></div>';
 }).join('');
 return dialog('户外拾音','FIELD RECORDINGS　/　DAY '+s.day,
  '<p class="sound-lede">按住追随发声的目标，录到三段里的任意两段，就能给今晚的故事配上现场声。<b>做出夜台客人想要的味道，再多收 $5，高清 $8。</b></p>'+
  '<div class="sound-spots">'+list+'</div><p class="sound-foot">'+(guest?'可以分头去录，房主选用。':'每天每处保留最好的版本，第一段自动选用。')+'只收集游戏里的声音，不用设备麦克风。</p>',
  {cls:'air-map',icon:'Mic',foot:b('micRadio',mix?'回夜台 · '+soundscapes[mix.source].label:'去七号夜台','Radio','prime')});
}
function intro(u){
 const title=u.step==='ready'?'按住亮圈，跟着声音走':u.step==='error'?'录音中断':'';
 return '<div class="mic-intro"><small>'+ico('AudioLines',17)+' 12 秒　/　录到两段即可</small><b>'+title+'</b><p>'+
  esc(u.error||soundscapes[u.id].tip)+'</p>'+b('recordNow',u.error?'再试一次':'开始拾音','Mic','prime')+'</div>';
}
function result(app,u){
 const r=u.result,d=app.game.today,rec=d.samples?.[u.id],selected=d.recording?.source===u.id;
 const best=rec&&(!r.done||rec.clean&&!r.clean||rec.caught>r.caught);
 const title=!r.done?'声音断了，再靠近一点':r.clean?'每一段都很清楚':'录到了，收进磁带盒';
 const detail=best?'原来那段更清楚，已为你保留。':!r.done?'亮圈变绿后再坚持一秒，点亮两格就够了。':
  selected?'已选用。今晚做对夜台订单，额外 +$'+sampleBonus(rec)+'。':app.net?.seat?'录音已交给房主。':'已存好。可以选这段给今晚的客人听。';
 return '<div class="mic-intro take-result"><small>'+ico('CassetteTape',19)+' '+soundscapes[u.id].label+'　/　录到 '+r.caught+' 段'+(r.clean?'　/　高清':'')+'</small>'+
  '<b>'+title+'</b><p>'+detail+'</p><div>'+b('recordNow','再录','RotateCcw','slim')+
  (rec&&!selected&&!app.net?.seat?b('useSound/'+u.id,'用这段','Check','prime slim'):r.done?b('micRadio','回夜台','Radio','prime slim'):b('back','换地点','MapPin','slim'))+'</div></div>';
}
export function recordPanel(app){
 const u=app.mic,v=soundscapes[u.id],ready=['ready','error'].includes(u.step),done=u.step==='result';
 return '<section class="record-ui '+u.step+'" role="dialog" aria-modal="true" aria-label="户外拾音">'+
  '<div class="mic-field" id="micField"><i id="waveSource"><i></i></i><i id="micReticle"><s></s></i></div>'+
  '<div class="mic-heading"><div><small>FIELD　/　0'+(picks(app.game).indexOf(u.id)+1)+'　·　'+v.place+'</small><b>'+v.title+'</b></div>'+
  b('back','换地点','X','slim')+'</div>'+
  '<div class="take-meter"><span id="micTime">'+(done?'完成':'12.0')+'</span><div>'+
  [0,1,2].map(i=>'<i id="micBar'+i+'"><s></s></i>').join('')+'</div><span id="micCount">0 / 3</span></div>'+
  (ready?intro(u):done?result(app,u):'<div class="mic-help"><b id="micHint" role="status">准备好…</b><span class="mic-keys">鼠标按住拖动　/　方向键 + 空格</span></div>')+'</section>';
}
function setup(app,id){
 app.mic={id,step:'ready',time:id==='road'?1.53:id==='sky'?4.98:1.5,score:[0,0,0],x:0,y:0,held:false,strength:0,keys:new Set()};
 app.audio.muteAmbience();app.open('record');
 warmSample(app.audio,id);
}
export const micOps=new Set(['airMap','visitSound','useSound','recordNow','micRadio']);
export function micCommand(app,op,id){
 const s=app.game;
 if(!s||s.state!=='ranch'||app.ranch.land||app.world.driving||s.outing||s.today.route)return;
 if(op==='airMap'&&(app.overlay==='night'||!app.overlay&&app.scene==='field'))return app.open('airMap');
 if(op==='visitSound'&&app.overlay==='airMap'&&has(soundscapes,id)){
  const err=eligibleMic(s,id);
  if(err)return app.toast(err,true);
  return setup(app,id);
 }
 if(!['record','airMap'].includes(app.overlay))return;
 if(op==='useSound'&&!app.net?.seat&&s.today.samples?.[id]){
  app.do({op:'soundwalk',task:'mix',id});
  if(app.overlay==='record')app.back();
  app.audio.fx('tune');return;
 }
 if(op==='micRadio'){
  if(app.overlay==='record')app.back();
  if(app.overlay==='airMap')app.back();
  if(app.overlay!=='night')app.click('night');
  return;
 }
 const u=app.mic;
 if(op==='recordNow'&&u&&!micRunning(app)){
  const err=eligibleMic(s,u.id);
  if(err)return app.toast(err,true);
  release(u);
  Object.assign(u,{step:'pending',warm:0,prev:localTake(app)?.serial||0,time:0,error:'',score:[0,0,0],trace:'',x:0,y:0,strength:0,
   result:null,serial:null,deadline:performance.now()+8500});
  app.redraw();
  app.do({op:'soundwalk',id:u.id,task:'start'});
 }
}
function release(u){
 u.player?.stop();u.player=null;u.held=false;u.keys.clear();u.finger=null;
}
function abandon(app,why){
 const u=app.mic;
 release(u);
 const take=localTake(app);
 if(take&&!take.closed&&take.source===u.id&&take.serial!==(u.prev||0)&&
  (take.serial===u.serial||u.step==='pending')&&app.game.state==='ranch'&&!app.game.outing&&!app.game.today.route){
  app.do({op:'soundwalk',task:'cancel',id:u.id,serial:take.serial});
 }
 u.step='error';u.error=why;u.strength=0;
 if(why)app.redraw();
}
export function stopRecording(app){
 if(!app.mic)return;
 if(micRunning(app))abandon(app,'');else release(app.mic);
 app.mic=null;app.redrawStage=true;app.world?.positionCamera(0);
}
function refresh(u,m){
 const scale=walkScale(innerWidth,innerHeight);
 const field=$('micField'),ring=$('waveSource'),aim=$('micReticle');
 const live=u.step==='recording',show=live||u.step==='ready'||u.step==='pending';
 const xy=(el,x,y)=>{el.style.transform='translate(-50%,-50%) translate('+Math.round(x*scale)+'px,'+Math.round(y*scale)+'px)'};
 field.style.setProperty('--hit',Math.max(46,Math.round(.362*scale))+'px');
 ring.hidden=!show;aim.hidden=!live;
 if(show){
  xy(ring,m.x,m.y);xy(aim,u.x,u.y);
  ring.className=(m.active?'calling ':'')+(u.held&&u.strength?'on':'');
  aim.className=u.held?'down':'';
 }
 for(const [i,v] of u.score.entries()){
  const e=$('micBar'+i);
  e.style.setProperty('--progress',Math.min(100,v*100/hiFi)+'%');
  e.className=v>=hiFi?'clean':v>=minimum?'hit':m.part===i&&live?'live':'';
 }
 const n=u.score.filter(v=>v>=minimum).length;
 set('micCount',n+' / 3');
 if(live){
  set('micTime',Math.max(0,length-u.time).toFixed(1));
  set('micHint',!m.active?m.phase<.67?'找亮圈':'听下一声':!u.held?'按住亮圈，跟着它走':u.strength>=1?'稳住，继续跟随':u.strength?'再靠近一点':'跟上亮圈');
 }else if(u.step==='sending')set('micHint','正在存入磁带…');
}
function aimByKeys(u,dt){
 if(u.finger!=null)return;
 const hit=(a,b)=>u.keys.has(a)||u.keys.has(b);
 const kx=Number(hit('ArrowRight','KeyD'))-Number(hit('ArrowLeft','KeyA'));
 const ky=Number(hit('ArrowDown','KeyS'))-Number(hit('ArrowUp','KeyW'));
 const rate=dt*(u.keys.has('ShiftLeft')?.61:1.68)/Math.max(1,Math.hypot(kx,ky));
 u.x=clamp(u.x+kx*rate,-1.2,1.2);u.y=clamp(u.y+ky*rate,-.65,.65);
 u.held=u.keys.has('Space');
}
function gather(app,u,dt){
 const s=app.game;
 aimByKeys(u,dt);
 u.time=Math.min(length,u.time+dt);
 const target=marker(s,u.id,u.time),offset=target.x-u.x;
 u.strength=u.held?reception(target,u.x,u.y)/2:0;
 u.player?.aim(offset,Math.hypot(offset,target.y-u.y),u.held);
 for(let i=u.trace.length/2;i<points&&(i+.5)*interval<=u.time;i++){
  const pair=encodeAim(u.x,u.y,u.held);
  u.trace+=pair;u.score[Math.floor(i/32)]+=pointScore(s,u.id,i,pair);
 }
 if(u.time<length)return;
 release(u);u.step='sending';u.deadline=performance.now()+9000;u.sent=false;
 u.result=rateSample(s,u.id,u.trace);
}
export function recordFrame(app,now,raw){
 const u=app.mic,s=app.game,take=localTake(app);
 if(!u||s.state!=='ranch'||s.outing||s.today.route)return app.clearModal();
 const dt=Math.min(raw,.2);
 if(u.step==='pending'&&take?.source===u.id&&!take.closed&&take.serial>u.prev){
  u.serial=take.serial;
  if(!u.warm)u.warm=now+650;
  if(now>=u.warm){
   u.step='recording';u.warm=0;
   $('micField').parentElement.className='record-ui recording';
   u.player=fieldSound(app.audio,u.id,{preview:true});
  }
 }
 if(u.step==='recording')gather(app,u,dt);
 if(u.step==='sending'&&u.serial===take?.serial&&take.source===u.id){
  if(!u.sent&&s.minute-take.start>=startDelay){
   u.sent=true;app.do({op:'soundwalk',task:'finish',id:u.id,serial:u.serial,value:u.trace});
  }
  if(u.sent&&take.closed){
   u.step='result';u.strength=0;
   if(u.result.done)u.player=fieldSound(app.audio,u.id,{seconds:4});
   app.redraw();
  }
 }
 if(['pending','sending'].includes(u.step)&&now>u.deadline)abandon(app,'还没收到录音确认，请检查连接后再试。');
 refresh(u,marker(s,u.id,u.time));
 app.stage.record(s,u,Math.min(.08,dt));
}
export function bindRecorder(app){
 const keys=['ArrowLeft','ArrowRight','ArrowDown','ArrowUp','KeyW','KeyS','KeyD','KeyA','Space','ShiftLeft'];
 function position(u,e){
  const scale=walkScale(innerWidth,innerHeight);
  u.x=clamp((e.clientX-innerWidth/2)/scale,-1.26,1.26);
  u.y=clamp((e.clientY-innerHeight/2)/scale,-1.26,1.26);
 }
 document.addEventListener('pointerdown',e=>{
  const u=app.mic;
  if(!micRunning(app)||!e.isPrimary||e.button!==0||e.target.id!=='micField')return;
  e.preventDefault();u.finger=e.pointerId;u.held=true;position(u,e);
  e.target.setPointerCapture(e.pointerId);
 });
 document.addEventListener('pointermove',e=>{
  const u=app.mic;
  if(u&&u.finger===e.pointerId)position(u,e);
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
  const u=app.mic;
  if(u&&u.finger===e.pointerId){u.finger=null;u.held=false}
 });
 for(const type of ['keydown','keyup'])document.addEventListener(type,e=>{
  const u=app.mic;
  if(!micRunning(app)||!keys.includes(e.code)||e.ctrlKey||e.altKey||e.metaKey)return;
  e.preventDefault();
  if(type==='keydown')u.keys.add(e.code);else u.keys.delete(e.code);
 });
 window.addEventListener('blur',()=>{
  const u=app.mic;
  if(u){u.finger=null;u.held=false;u.keys.clear()}
 });
 document.addEventListener('visibilitychange',()=>{
  if(!document.hidden||!app.mic)return;
  if(micRunning(app))abandon(app,'离开页面后已停止拾音，可以重新开始。');
  else release(app.mic);
 });
}
