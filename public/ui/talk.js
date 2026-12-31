import {people} from '../core/catalog.js';
import {spoken,askKey,greetingKey} from './speech.js';
import {quote,script} from '../core/script.js';
import {topicFor,talkLines,contacts} from '../core/dialogue.js';
import {locals} from '../core/community.js';
import {whichPorch} from '../core/outposts.js';
import {openBoard,meetOwner,metOwner} from './tasks.js';
import {speakVisible,durationOf} from '../voice.js';
import {dialog,button as b,esc,ico,tip} from './kit.js';

const entries=app=>contacts(app.game,app.boardKey,app.boardField,app.net?.seat||0);
export function directory(app){
 const list=entries(app);
 const cards=list.map(v=>{
  const paint=locals[v.id].color.toString(16).padStart(6,'0');
  const button=v.close?'talk/'+v.id:'visitOwner/'+v.id;
  return '<article class="radio-entry" style="--dye:#'+paint+'"><div><b>'+v.name+'</b><small>'+v.job+'</small>'+
   (v.goal?'<em>当前联系人</em>':'')+'</div><p>'+ico('MapPin',15)+esc(v.place)+'</p><small>'+
   esc(v.message||(app.game.outing?'镇上 · '+v.shop:locals[v.id].home))+'</small><footer>'+
   b('radio/'+v.id,'通话','PhoneCall','slim')+b(button,esc(v.close?'当面聊聊':v.location),v.close?'Hand':'Route',v.goal?'prime slim':'slim',!v.canVisit)+'</footer></article>';
 }).join('');
 return dialog('找人','山谷通讯录　/　8 位街坊',tip('点「通话」问任务，点「带路」去见本人。走访时牛群跟队不吃草。找小牛请去走失地。','Info')+
 '<div class="radio-grid">'+cards+'</div>',{cls:'radio-list',icon:'PhoneCall',foot:b('back','返回牧务','ArrowLeft')});
}
const lines=app=>{
 const u=app.chat;
 const town=app.path.includes('ranch')&&app.ranch.page==='town'&&app.ranch.local===u.id;
 return talkLines(app.game,u.id,u.topic,app.net?.seat||0,town,u.key);
};
export function visitPanel(app){
 const v=lines(app),u=app.chat;
 const option=(topic,text,icon)=>b('ask/'+topic,text,icon,'reply'+(u.topic===topic?' selected':''));
 const work=v.task;
 const contact=v.here||v.atStreet;
 const cue=askKey(app.game,v,u.topic);
 const note=u.topic==='work'&&work?(cue==='hazel'?work.detail:v.line):
  u.topic==='dinner'&&(v.here||v.atStreet)||u.topic==='hello'&&(v.note||v.work&&u.key==='calf')?v.line:'';
 const voice=app.prefs.sound&&app.prefs.voice;
 const next=v.note&&!(u.topic==='work'&&work&&!work.done&&work.key!=='letter')?b('receiveNote/'+v.field,'收下便签','Send','prime'):
  v.invite&&u.topic==='dinner'?b('askDinner/'+v.id,'约好今晚来吃饭','Utensils','prime'):
  work&&!work.done&&u.topic!=='where'?b('seeJob/'+work.key,'看路线 · '+work.where,'Route','prime'):
  u.topic==='where'&&!app.game.outing&&!v.atStreet&&app.game.minute<1340?b('visitOwner/'+v.id,'去七号街找'+v.name,'MapPin','prime'):
  v.field&&app.game.minute<1380&&app.game.outing&&!v.here&&(!app.game.outing.seek||app.game.outing.seek.mode==='home')?b('goMeet/'+v.field,'带路去牧站','MapPin','prime'):'';
 const copy=`<div class="talk-name"><b>${esc(v.name)}</b><span>${esc(v.job)}</span>${b('repeatVoice',voice?'重听':'语音关',voice?'Volume2':'VolumeX','tiny clear')}</div>
  <div class="talk-bubble"><p aria-live="polite">${spoken(v.id,cue,contact?'room':'radio')}</p>${note?'<small class="talk-note">'+esc(note)+'</small>':''}</div>
  <div class="talk-options">
   ${v.work?option('work','这件事怎么做？','ClipboardList'):option('life','路上有新鲜事吗？','Sunrise')}
   ${option('dinner','今晚想吃什么？','Utensils')}
   ${option('tip','教我一招吧','Leaf')}
   ${option(v.here?'life':'where',v.here?'最近怎么样？':'去哪儿找你？',v.here?'Coffee':'MapPin')}
  </div>`;
 return dialog(v.place,contact?'当面交谈':'山谷频道　 /　 连线中',copy,{cls:'chat-panel'+(contact?' in-person':''),icon:contact?'UserRound':'PhoneCall',
  foot:b('back',contact?'回头见':'挂断',contact?'Hand':'PhoneCall')+next});
}
export const voiceOps=new Set(['contacts','radio','visitOwner','talk','ask','receiveNote','askDinner','seeJob','goMeet','repeatVoice','voice','audition']);
export function voiceCommand(app,op,id){
 if(op==='audition'&&app.overlay==='settings'){
  if(id&&!Object.hasOwn(script,id))return;
  app.listening=id||(!app.listening?'sam':null);return app.redraw(true);
 }
 if(op==='voice'||op==='repeatVoice'){
  const p=app.prefs;
  if(op==='voice'){p.voice=!p.voice;app.setPrefs();app.voices.stop();return app.redraw(true)}
  if(!p.sound||!p.voice)return app.toast('请在设置里开启音效和人物语音');
  return speakVisible(app,true);
 }
 if(!app.live||app.game.state!=='ranch')return;
 if(op==='contacts'&&app.overlay==='orders')return app.open('contacts');
 if(op==='radio'&&app.overlay==='contacts'){
  const v=entries(app).find(q=>q.id===id);if(!v)return;
  app.chat={id,key:v.task||topicFor(app.game,id),topic:v.goal?'work':'hello'};
  return app.open('talk');
 }
 if(op==='visitOwner'&&['talk','contacts'].includes(app.overlay)){
  if(!app.game.outing&&Object.hasOwn(locals,id)&&app.game.minute<1340){
   app.clearModal();return app.click('doorstep/'+id);
  }
  const v=entries(app).find(q=>q.id===id);
  if(v?.canVisit&&v.field)return meetOwner(app,id,v.field,v.task);
  return;
 }
 if(op==='talk'){
  if(!Object.hasOwn(locals,id))return;
  const radio=app.overlay==='orders',requested=metOwner(app,id);
  const key=radio?app.boardKey:requested||topicFor(app.game,id);
  app.chat={id,key,topic:radio||requested?'work':'hello'};
  return app.open('talk');
 }
 if(app.overlay!=='talk')return;
 const v=lines(app);
 if(op==='ask'){
  app.chat.topic=id;
  app.redraw();
 }else if(op==='receiveNote'&&v.note&&id===v.field){
  app.chat.topic='dinner';
  app.do({op:'postNote',id});
  app.redraw(true);
 }else if(op==='askDinner'&&v.invite&&v.id===id){
  app.do({op:'visit',task:'invite',id},'约好了 · 在餐厅菜单确认今晚桌次');
 }else if(op==='goMeet'&&id===v.field&&app.game.outing){
  meetOwner(app,v.id,id,app.chat.key);
 }else if(op==='seeJob'&&v.task?.key===id){
  app.path.pop();if(app.overlay==='contacts')app.path.pop();openBoard(app,id,v.task.field);
 }
}
export function porchGreeting(app,r){
 const s=app.game,p=s.outing,t=whichPorch(r);
 if(!t||s.minute>=1380||p.seek&&p.seek.mode!=='home'){
  app.lastPorch=null;return;
 }
 if(app.overlay||r.speed>.45)return;
 const key=greetingKey(s,t.owner,true),text=quote(t.owner,key);
 const stamp=[s.day,t.owner,text].join(':');
 if(stamp!==app.lastPorch){
  app.lastPorch=stamp;
  app.greetUntil=performance.now()+Math.max(5100,durationOf(t.owner,key)*1000+800);
  app.voices.say(t.owner,key,app.prefs,true);
 }
 if(performance.now()<app.greetUntil)return people[t.owner].name+'　“'+text+'”';
}
