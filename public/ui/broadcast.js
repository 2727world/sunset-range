import {siteLink} from './soundwalk.js';
import {program} from '../core/relay.js';
import {soundscapes,mixName} from '../core/soundwalk.js';
import {people,has} from '../core/catalog.js';
import {applicants} from '../core/staff.js';
import {neighborAt} from '../core/street.js';
import {locals} from '../core/community.js';
import {handCue,quote,guestQuote} from '../core/script.js';
import {stories,dial} from '../core/stories.js';
import {tapeTitle,onAir,listenerList,tapesOf,heard,faceName,tapeKey,toneList,recipeText} from '../core/radio.js';
import {durationOf,levelOf} from '../voice.js';
import {button as b,iconBtn as ib,esc,ico,dialog,tip} from './kit.js';
import {greetingKey,spoken} from './speech.js';

const active=s=>s.state==='ranch'&&!s.outing&&!s.today.route;
const caller=s=>s.today.radio?.id||onAir(s).sort((a,b)=>heard(s,a)-heard(s,b))[0];
const station=id=>stories[id].station.toFixed(1);
const tuning=s=>dial.filter(id=>listenerList(s).includes(id));
const color={sam:'#ac412d',jo:'#217568',ben:'#a2571b',ida:'#356389',ray:'#984c27',tom:'#856538',mae:'#39714d',lyn:'#74465b'};
const clocked=(s,id,i)=>s.tapes?.[tapeKey(id,i)];
const mood=(id,cut)=>stories[id].paths[cut];
const seatName=(s,id=s.today.radio?.id)=>id?people[id].name+' · '+stories[id].title:'';
const repeat=(app,key='重听')=>b('repeatVoice',app.prefs.voice&&app.prefs.sound?key:'语音关',app.prefs.voice&&app.prefs.sound?'Volume2':'VolumeX','tiny clear');
export function frontStation(s){
 if(s&&(!active(s)||s.minute>=1380))return '';
 const id=s?caller(s):'sam',book=s?.today.radio;
 return '<button type="button" class="front-radio" data-c="radioStart" aria-label="进入牧场，收听'+people[id].name+'的故事">'+
  '<i>'+ico('Radio',23)+'</i><span><small>FM '+station(id)+'　/　七号夜台</small><b>'+people[id].name+' · '+(book?'今晚的预订':stories[id].title)+'</b></span>'+ico('ChevronRight',18)+'</button>';
}
export function stationButton(s){
 return b('night','<span>夜台</span> <kbd>T</kbd>','Radio','clear station-open'+(s.today.radio?' booked':''),false,'七号夜台 · '+(seatName(s)||'听一段来电，留一张桌子'));
}
export function radioLink(s){
 const id=s.today.radio?.id;
 return '<button type="button" data-c="night" class="night-menu">'+ico(id?'CassetteTape':'Radio',25)+
  '<span><b>'+(id?'首桌 · '+seatName(s)+(mixName(s)?'　♪ '+mixName(s):''):'七号夜台 · 用汉堡换一段故事')+'</b><small>'+
  (id?'正常营业可玩三桌接力。只想做一次，选下方「只做预订」。':'今日连线　'+onAir(s).map(k=>people[k].name).join(' / ')+'　·　已收录 '+tapesOf(s)+'/16')+'</small></span>'+ico('ChevronRight')+'</button>';
}
export function radioReport(s){
 const sides=program(s.summary),r=sides.findLast(v=>v.cut!=null)||s.summary.broadcast;
 if(!r&&!tapesOf(s))return '';
 const id=r?.id,cut=r?.cut,record=cut!=null&&clocked(s,id,cut);
 return '<button class="night-menu" data-c="'+(record?'tapes/'+id+cut:'tapes')+'">'+ico('CassetteTape',25)+'<span><b>'+
   (record?people[id].name+' · '+faceName(cut)+' 面「'+esc(record.title)+'」':'七号夜台 · 磁带架 '+tapesOf(s)+'/16')+
   '</b><small>'+(sides.length>1?sides.map(v=>people[v.id].name).join(' → ')+'　·　共 $'+sides.reduce((v,n)=>v+n.bonus,0)+'　':'明早连线　'+onAir(s).map(k=>people[k].name).join(' / ')+'　')+'·　点开回听</small></span>'+ico('Headphones')+'</button>';
}
function meters(){
 return '<i class="air-vu" aria-hidden="true">'+Array.from({length:13},(_,i)=>'<s style="--h:'+(25+Math.round(75*Math.abs(Math.sin(i*1.73+.39))))+'%"></s>').join('')+'</i>';
}
function face(i){return '<i class="face-tag">'+faceName(i)+'</i>'}
function rolls(){return '<span class="reel-pair"><i></i><b></b><i></i></span>'}
function display(s,id){
 const choice=tuning(s);
 const pct=f=>(f-87.5)/20.5*100;
 return '<div class="receiver" style="--tune:'+pct(+station(id))+'%"><div class="receiver-grille"><i>SR</i></div>'+
 '<div class="fm-window"><div class="air-glass"><div class="air-frequency"><i></i>FM <b>'+station(id)+'</b> MHz</div>'+meters()+
 '<strong>Nº 7</strong></div><div class="tuner-rail">'+
 [88,92,96,100,104,108].map(n=>'<small style="left:'+pct(n)+'%">'+n+'</small>').join('')+
 choice.map(k=>'<i style="left:'+pct(+station(k))+'%"></i>').join('')+
 '<span></span><input aria-label="滑动调台" type="range" id="airRange" min="87.5" max="108" step=".1" value="'+station(id)+'"></div></div>'+
 '<div class="radio-jog">'+ib('airJog/-1','SkipBack','上个电台 · ←','clear')+'<i></i>'+ib('airJog/1','SkipForward','下个电台 · →','clear')+'</div></div>';
}
function airwaves(app){
 const s=app.game,u=app.tuner,id=u.id,book=s.today.radio;
 const list=onAir(s),current=book?.id===id;
 const key=u.cue||'request';
 const cast=list.map(k=>'<button class="show-preset" data-c="tune/'+k+'" style="--dye:'+color[k]+'" aria-pressed="'+(id===k)+'"><span>'+station(k)+'</span><b>'+people[k].name+'</b><small>'+stories[k].tag+'</small>'+ico(book?.id===k?'CheckCircle2':'Radio',15)+'</button>').join('');
 const title=(list.includes(id)?'':people[id].name+' · ')+stories[id].title;
 const paths=stories[id].paths.map((p,i)=>'<div class="side-hint">'+face(i)+'<span>'+toneList(p)+'</span>'+ico(clocked(s,id,i)?'Check':'Lock',14)+'</div>').join('');
 return display(s,id)+'<div class="radio-presets">'+cast+'</div>'+
 '<section class="caller-copy"><div class="air-title"><b>'+title+'</b><div>'+
 b('tune/'+id,key==='request'?'听来电':'听心愿','AudioLines','tiny clear')+repeat(app)+'</div></div>'+
 '<p>'+spoken(id,key,'radio')+'</p><div class="side-lines">'+paths+'</div>'+
 '<div class="air-directions">'+ico('ChefHat',17)+'<span>'+(current?'首桌已留给'+people[id].name+'。做出一面后，还能把味道传给下一桌。':'先留首桌，夜里亲手做一个汉堡。成品的味道决定故事往哪边走。')+'</span></div></section>'+siteLink(s);
}
function cassette(s,id,cut,large=false){
 const rec=clocked(s,id,cut);
 const title=rec?rec.title:stories[id].title;
 return '<span class="cassette'+(large?' xl':'')+(!rec?' uncut':'')+'" style="--dye:'+color[id]+'"><i></i><i></i><i></i><i></i>'+
  '<span class="tape-paper">'+face(cut)+'<b>'+esc(title)+'</b><small>SR '+station(id)+'</small>'+rolls()+'</span><span class="cassette-lip"></span></span>';
}
const roster=x=>x.keys.map(k=>people[k.slice(0,-1)].name).join(' → ');
function anthology(s){
 const v=s.showcase;
 if(!v)return '<p class="set-hint">'+ico('AudioLines',15)+' 试试三桌接力。把上一桌的一味传给下一位，成功后这里会留下整晚的录音。</p>';
 return '<button data-c="bestSet/0" class="pass-invite anthology">'+ico('Trophy',23)+
  '<span><small>第 '+v.day+' 天　/　最佳接力　$'+v.reward+'</small><b>'+roster(v)+'</b></span><strong>'+ico('Play',16)+' 连播</strong></button>';
}
function playSet(app,i,auto=true){
 const record=app.game.showcase,k=record?.keys[i];
 if(!k||!app.game.tapes[k])return;
 app.tuner={mode:'play',id:k.slice(0,-1),cut:+k.at(-1),index:i,auto:auto&&app.prefs.voice&&app.prefs.sound};
 app.redraw();
}
function playlist(s,u){
 if(u.index==null)return '';
 return '<div class="set-list"><strong>'+ico('AudioLines',16)+' 最佳接力</strong><div>'+s.showcase.keys.map((k,i)=>
  b('bestSet/'+i,people[k.slice(0,-1)].name,i===u.index?'Play':'','tiny '+(i===u.index?'selected':''))).join('')+
  b('autoSet',u.auto?'取消连播':'从头连播','','tiny clear')+'</div>';
}
function shelf(app){
 const s=app.game;
 return '<div class="air-collection"><div><b>磁带架</b><span>'+tapesOf(s)+' / 16 面</span></div><p>点磁带回听，翻到背面看另一种口味。收录过的客人，每晚都能再约。</p>'+anthology(s)+'<div class="air-library">'+
 dial.map(id=>{
  const n=heard(s,id),cut=clocked(s,id,0)?0:1;
  return '<button data-c="listen/'+id+(n?cut:0)+'">'+cassette(s,id,n?cut:0)+'<span><b>'+people[id].name+'</b><small>'+(n?n+'/2 面':onAir(s).includes(id)?'今日连线':'未收录')+'</small></span></button>';
 }).join('')+'</div></div>';
}
function player(app){
 const s=app.game,u=app.tuner,{id,cut}=u,rec=clocked(s,id,cut),story=stories[id];
 const bed=u.index!=null&&s.showcase?.beds?s.showcase.beds[u.index]:rec?.ambience;
 const hint=mood(id,cut),selectable=listenerList(s).includes(id),canName=!app.net?.seat;
 const control=rec?b('flipTape','翻到 '+faceName(1-cut)+' 面','RotateCw','slim')+(canName?b('titleTape','起菜名','NotebookPen','slim'):''):b('flipTape','翻到 '+faceName(1-cut)+' 面','RotateCw','slim');
 return playlist(s,u)+'<section class="air-player"><div><div class="tape-slot">'+cassette(s,id,cut,true)+'</div><div class="tape-actions">'+control+'</div></div>'+
 '<div class="tape-inside"><small>'+people[id].name+'　/　'+story.title+'</small><div class="air-title"><b>'+faceName(cut)+' 面 · '+(rec?esc(rec.title):'未收录')+'</b>'+repeat(app)+'</div>'+
 '<p>'+spoken(id,rec?(cut?'b':'a'):'request',rec?'tape':'radio',bed||'')+'</p><div class="side-hint">'+face(cut)+'<span>'+toneList(hint)+'</span></div>'+
 (rec?'<small>第 '+rec.day+' 天首录　·　出餐 '+rec.plays+' 次　·　最高 '+rec.best+' 分'+(bed?'　·　现场声　'+soundscapes[bed].label:'')+'</small><div class="air-recipe"><b>最初的配方</b><span>'+esc(recipeText(rec.recipe))+'</span></div>':
  tip(selectable?'留给这位客人一桌，做出上面这两种味道，就能听到这一面。':'等今天的节目轮换。每四天会有八位街坊全部来电一次。','Radio'))+
 '</div></section>';
}
function footer(app){
 const s=app.game,{mode,id,cut}=app.tuner,book=s.today.radio,host=!app.net?.seat;
 if(mode==='shelf')return active(s)?b('toDial','回到调频','Radio','prime'):b('back','返回','ArrowLeft','prime');
 const back=mode==='dial'?b('tapes','磁带架 '+tapesOf(s)+'/16','CassetteTape'):b('tapes','磁带架','ArrowLeft');
 if(!active(s))return back+b('back','返回','Check','prime');
 if(!host)return back+'<span class="air-note">由房主决定今晚的首桌</span>';
 if(s.today.group||s.today.letter)return back+b('airDinner','首桌已预订 · 去餐厅调整','Store','prime');
 if(s.minute>=1380)return back+'<span class="air-note">今夜已收台</span>';
 if(!listenerList(s).includes(id))return back+b('toDial','去听今日来电','Radio','prime');
 const rerun=mode==='play'&&clocked(s,id,cut);
 if(book?.id===id&&(!rerun||book.rerun===cut)){
  return back+b('unbook','取消留桌','','slim')+b('airDinner','去餐厅开店','Store','prime');
 }
 return back+b('reserveAir',rerun?'复刻 '+faceName(cut)+' 面 · 留首桌':book?'改约'+people[id].name:'首桌留给'+people[id].name,'Utensils','prime');
}
export function nightPanel(app){
 const {mode}=app.tuner,s=app.game;
 if(mode==='dial'&&!listenerList(s).includes(app.tuner.id))app.tuner.id=caller(s);
 const {id}=app.tuner;
 const body=mode==='dial'?airwaves(app):mode==='shelf'?shelf(app):player(app);
 const who=id||Object.keys(s.tapes||{}).sort((a,b)=>s.tapes[b].last-s.tapes[a].last)[0]?.slice(0,-1)||s.today.radio?.id||'sam';
 const intro='<aside class="tv-space"><div id="airMonitor"></div><div class="tv-id"><small>CHANNEL 7　/　'+(mode==='play'?'ARCHIVE':'SUNSET RANGE')+'</small><b>'+people[who].name+'　·　'+people[who].job+'</b></div></aside>';
 return dialog('七号夜台','SUNSET RADIO　 /　'+(mode==='dial'?'ON AIR':'TAPE DECK'),body,
  {cls:'night-radio '+mode,outside:intro,icon:'Radio',foot:footer(app),side:'<span class="dial-day">DAY　'+String(s.day).padStart(2,'0')+'</span>'});
}
export function namePanel(app){
 const s=app.game,key=app.tuner.id+app.tuner.cut;
 return dialog('给这道汉堡起个名','SIDE '+faceName(app.tuner.cut),'<label class="field"><span>名字会写到磁带上，最多十二个字。</span>'+
  '<input id="tapeName" maxlength="24" value="'+esc(s.tapes[key].title)+'" autocomplete="off"></label>',{cls:'small',foot:b('back','先不改')+b('writeTape','写到磁带上','Check','prime')});
}
const initial=(s,id=caller(s))=>({mode:'dial',id,cut:0,cue:'call'});
function tune(app,id){
 if(!tuning(app.game).includes(id))return;
 if(id!==app.tuner.id)app.audio.fx('tune');
 const next=initial(app.game,id);
 if(next.id===app.tuner.id&&app.tuner.mode==='dial')next.cue=app.tuner.cue==='call'?'request':'call';
 app.tuner=next;app.redraw();
}
export function tuneRange(app,el,finish){
 if(app.overlay!=='night'||app.tuner.mode!=='dial')return;
 const d=+el.value;
 const id=tuning(app.game).sort((a,b)=>Math.abs(d-station(a))-Math.abs(d-station(b)))[0];
 if(finish){if(id!==app.tuner.id)tune(app,id);else app.redraw();return}
 el.closest('.receiver').style.setProperty('--tune',(d-87.5)/20.5*100+'%');
 el.closest('.receiver').querySelector('.air-frequency b').textContent=d.toFixed(1);
}
export const airOps=new Set(['night','bestSet','autoSet','passAir','airJog','tune','tapes','toDial','listen','flipTape','titleTape','writeTape','airDinner','reserveAir','unbook','dismissAir','repeatNotice']);
export function broadcast(app,op,id){
 const s=app.game;
 if(!app.live||!s)return;
 if(op==='passAir'&&s.review&&!app.net?.seat&&!app.overlay)return app.do({op:'next',id:'relay'});
 if(op==='dismissAir')return silence(app);
 if(op==='repeatNotice'&&app.notice)return announce(app,app.notice.id,app.notice.key,app.notice.kind);
 if(op==='night'){
  if(!active(s)||app.ranch.land||app.world.driving)return app.toast('回牧场、下车后再打开电台');
  const current=app.notice?.key==='call'&&app.notice.id;
  app.lastRadioDay=[app.mode,s.run||0,s.day].join(':');
  app.tuner=initial(s);
  if(!current&&!s.today.radio)app.tuner.nextCue=true;
  if(current===app.tuner.id&&app.voices.line?.key==='call'&&!app.voices.line.done){
   // Opening the receiver halfway through a sentence continues the same take.
   app.notice=null;document.getElementById('radioNotice')?.remove();
   app.tuner.nextCue=true;
  }else{
   silence(app);
   if(current===app.tuner.id||s.today.radio)app.tuner.cue='request';
  }
  return app.open('night');
 }
 if(op==='tapes'){
  if(!active(s)&&s.state!=='report'&&!s.review)return;
  const key=id?.slice(0,-1);
  app.tuner=has(stories,key)&&s.tapes?.[id]?{id:key,cut:+id.at(-1),mode:'play'}:{mode:'shelf'};
  return app.open('night');
 }
 const u=app.tuner;
 if(op==='writeTape'&&app.overlay==='tapeName'){
  const value=tapeTitle(document.getElementById('tapeName').value);
  if(!value)return app.toast('先写下一个名字');
  app.back();app.do({op:'nameTape',id:u.id+u.cut,value});return;
 }
 if(app.overlay!=='night'||!u)return;
 const list=tuning(s);
 if(op==='bestSet')return playSet(app,Number(id));
 if(op==='autoSet'&&u.index!=null){
  if(!app.prefs.sound||!app.prefs.voice)return app.toast('开启音效和人物语音后即可连播');
  if(u.auto){u.auto=false;return app.redraw(true)}
  app.voices.stop();return playSet(app,0);
 }
 if(op==='airJog'&&u.mode==='dial')return tune(app,list[(list.indexOf(u.id)+Number(id)+list.length)%list.length]);
 if(op==='tune')return tune(app,id);
 if(op==='toDial'){app.tuner=initial(s);return app.redraw()}
 if(op==='listen'&&has(stories,id?.slice(0,-1))){
  app.tuner={mode:'play',id:id.slice(0,-1),cut:+id.at(-1)};return app.redraw();
 }
 if(op==='titleTape'&&s.tapes?.[u.id+u.cut]&&!app.net?.seat){
  app.open('tapeName');document.getElementById('tapeName').select();return;
 }
 if(op==='flipTape'){delete u.index;u.auto=false;u.cut=1-u.cut;app.audio.fx('tune');return app.redraw()}
 if(op==='reserveAir'){
  const a={op:'air',id:u.id};
  if(u.mode==='play'&&clocked(s,u.id,u.cut))a.i=u.cut;
  u.cue='request';app.do(a);return;
 }
 if(op==='unbook'){u.cue='call';app.do({op:'air',id:'cancel'});return}
 if(op==='airDinner')return app.go('start');
}

function silence(app){
 if(app.notice&&app.voices.line?.id===app.notice.id&&app.voices.line?.key===app.notice.key)app.voices.stop();
 app.notice=null;document.getElementById('radioNotice')?.remove();
}
export function announce(app,id,key,kind='hand'){
 if(app.overlay||document.hidden||!quote(id,key))return;
 silence(app);
 const n=app.notice={id,key,kind,scene:app.scene,time:performance.now(),day:app.game.day};
 app.voices.say(id,key,app.prefs,false,kind==='air'?'radio':'room');
 renderNotice(n);
}
function renderNotice({id,key,kind}){
 const air=kind==='air',name=(people[id]||applicants[id]).name;
 const heading=air?'FM '+station(id)+'　·　'+name+' 来电':name+'　·　'+(kind==='guest'?'客人点单':kind==='street'?locals[id].shop:applicants[id].job);
 const node=document.createElement('aside');
 node.id='radioNotice';node.className='radio-notice '+kind;
 node.innerHTML='<button data-c="'+(air?'night':'repeatNotice')+'"><b><i></i>'+heading+'</b><span>'+esc(quote(id,key))+'</span>'+
   (air?'<small>听心愿，留首桌 '+ico('ChevronRight',14)+'</small>':'')+'</button>'+ib('dismissAir','X','收起','clear tiny');
 // Keep speech inside the 3D viewport. Side-station controls and the
 // receipt can scroll separately, especially on tall touch screens.
 (document.getElementById('lineView')||document.getElementById('hud')).append(node);
}
// A worker speaks after actual work, not after the hire button. Queue
// only changes witnessed in this session so reloading never replays work.
function dayVoices(app,s,day,now){
 let state=app.voiceDay;
 const away=!!s.outing;
 if(state?.day!==day){
  state=app.voiceDay={day,away,laid:!!s.today.mucked,queue:[],said:new Set(),after:now+900};
 }
 if(s.state!=='ranch'){state.queue.length=0;return}
 const check=id=>{
  const v=s.today.hands?.[id];
  if(v&&handCue(s,id,v,v.mode)==='done'&&!state.queue.includes(id))state.queue.push(id);
 };
 if(!state.laid&&s.today.mucked)check('luz');
 if(state.away&&!away)check('cole');
 state.away=away;state.laid=!!s.today.mucked;
 if(app.overlay||away||app.ranch.land||s.today.route||app.world.driving||!['field','shed'].includes(app.scene))return;
 if(app.notice||app.voices.line&&!app.voices.line.done||now<state.after)return;
 if(state.queue.length){
  const id=state.queue.shift();
  announce(app,id,'done');state.after=now+6200;return;
 }
 if(app.scene!=='field'||s.minute>=1340||now<(state.checkAt||0))return;
 state.checkAt=now+180;
 const p=app.world.person,id=neighborAt(p.x,p.z);
 if(!id||state.said.has(id))return;
 const actor=app.world.keepers?.[id];
 if(!actor||Math.hypot(actor.x-p.x,actor.z-p.z)>4.64)return;
 state.said.add(id);state.after=now+11700;
 announce(app,id,greetingKey(s,id,true),'street');
}
export function radioFrame(app,now){
 const s=app.game;
 if(!s)return;
 if(app.overlay==='night'){
  const receiver=document.querySelector('.night-radio');
  const line=app.voices.line;
  const u=app.tuner;
  if(u.mode==='play'&&u.auto&&line?.id===u.id){
   if(!line.done)u.changeAt=0;
   if(line.done&&!u.changeAt)u.changeAt=now+770;
   if(line.done&&now>=u.changeAt){
    if(line.failed||u.index===2){u.auto=false;app.redraw(true)}
    else playSet(app,u.index+1);
   }
  }
  if(u.mode==='dial'&&u.nextCue&&u.cue==='call'&&line?.id===u.id&&line.key==='call'&&line.done){
   if(!u.changeAt)u.changeAt=now+300;
   if(now>=u.changeAt){u.nextCue=false;u.cue='request';app.redraw(true)}
  }
  if(receiver&&now>=(app.vuAt||0)){
   app.vuAt=now+55;
   const playing=!!line?.envelope&&!line.done;
   receiver.classList.toggle('spinning',!!playing&&!!app.prefs.motion);
   if(app.prefs.motion)receiver.style.setProperty('--level',(.08+.92*levelOf(line)).toFixed(2));
  }
 }
 const n=app.notice;
 if(n){
  if(app.overlay||n.day!==s.day||n.scene!==app.scene||n.kind==='street'&&neighborAt(app.world.person.x,app.world.person.z)!==n.id||n.kind==='air'&&(!active(s)||app.world.driving||app.ranch.land)||document.hidden){
   // The new panel may already be playing the same actor.
   if(app.overlay){app.notice=null;document.getElementById('radioNotice')?.remove()}else silence(app);
  }else{
   const line=app.voices.line,loading=line&&!line.done&&now-n.time<14000;
   if(now-n.time>Math.max(4100,durationOf(n.id,n.key)*1000+1200)&&!loading)silence(app);
   else if(!document.getElementById('radioNotice'))renderNotice(n);
  }
 }
 const day=[app.mode,s.run||0,s.day].join(':');
 if(app.scene==='field'&&!app.overlay&&!app.ranch.land&&active(s)&&!app.world.driving&&s.minute<1020&&!s.today.radio&&app.lastRadioDay!==day){
  if(app.dueRadio?.day!==day)app.dueRadio={day,at:now+770};
  if(now>=app.dueRadio.at&&!app.notice){
   app.lastRadioDay=day;
   if(app.prefs.calls!==false)announce(app,caller(s),'call','air');
  }
 }
 dayVoices(app,s,day,now);
 if(app.net&&app.scene==='counter'&&s.ticket&&!app.overlay){
  const order=day+'/'+s.ticket.id;
  if(order!==app.toldOrder){
   app.toldOrder=order;announce(app,s.ticket.person,guestQuote(s,s.ticket),'guest');
  }
 }
}
