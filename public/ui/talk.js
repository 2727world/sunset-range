import {people} from '../core/catalog.js';
import {topicFor,salutation,talkLines} from '../core/dialogue.js';
import {locals} from '../core/community.js';
import {whichPorch} from '../core/outposts.js';
import {openBoard} from './tasks.js';
import {speakVisible} from '../voice.js';
import {dialog,button as b,esc} from './kit.js';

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
 const voice=app.prefs.sound&&app.prefs.voice;
 const next=v.note?b('receiveNote/'+v.field,'收下便签','Send','prime'):
  v.invite&&u.topic==='dinner'?b('askDinner/'+v.id,'约好今晚来吃饭','Utensils','prime'):
  work&&!work.done&&u.topic!=='where'?b('seeJob/'+work.key,'查看'+work.title,'Route','prime'):
  v.field&&app.game.outing&&!v.here&&(!app.game.outing.seek||app.game.outing.seek.mode==='home')?b('goMeet/'+v.field,'带路去牧站','MapPin','prime'):'';
 const copy=`<div class="talk-name"><b>${esc(v.name)}</b><span>${esc(v.job)}</span>${b('repeatVoice',voice?'重听':'语音关',voice?'Volume2':'VolumeX','tiny clear')}</div>
  <div class="talk-bubble"><p lang="zh-CN" aria-live="polite" data-speaker="${v.id}">${esc(v.line)}</p></div>
  <div class="talk-options">
   ${v.work?option('work','这件事怎么做？','ClipboardList'):option('life','路上有新鲜事吗？','Sunrise')}
   ${option('dinner','今晚想吃什么？','Utensils')}
   ${option('tip','教我一招吧','Leaf')}
   ${option(v.here?'life':'where',v.here?'最近怎么样？':'去哪儿找你？',v.here?'Coffee':'MapPin')}
  </div>`;
 return dialog(v.place,contact?'当面交谈':'山谷频道　 /　 连线中',copy,{cls:'chat-panel'+(contact?' in-person':''),icon:contact?'UserRound':'PhoneCall',
  foot:b('back',contact?'回头见':'挂断',contact?'Hand':'PhoneCall')+next});
}
export const voiceOps=new Set(['talk','ask','receiveNote','askDinner','seeJob','goMeet','repeatVoice','voice']);
export function voiceCommand(app,op,id){
 if(op==='voice'||op==='repeatVoice'){
  const p=app.prefs;
  if(op==='voice'){p.voice=!p.voice;app.setPrefs();app.voices.stop();return app.redraw(true)}
  if(!p.sound||!p.voice)return app.toast('请在设置里开启音效和人物语音');
  return speakVisible(app,true);
 }
 if(!app.live||app.game.state!=='ranch')return;
 if(op==='talk'){
  if(!Object.hasOwn(locals,id))return;
  const radio=app.overlay==='orders',key=radio?app.boardKey:topicFor(app.game,id);
  app.chat={id,key,topic:radio?'work':'hello'};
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
  app.clearModal();app.click('porch/'+id);
 }else if(op==='seeJob'&&v.task?.key===id){
  app.path.pop();openBoard(app,id,v.task.field);
 }
}
export function porchGreeting(app,r){
 const s=app.game,p=s.outing,t=whichPorch(r);
 if(!t||s.minute>=1380||p.seek&&p.seek.mode!=='home'){
  app.lastPorch=null;return;
 }
 if(app.overlay||r.speed>.45)return;
 const text=salutation(s,t.owner,true);
 const stamp=[s.day,t.owner,text].join(':');
 if(stamp!==app.lastPorch){
  app.lastPorch=stamp;
  app.greetUntil=performance.now()+Math.max(5100,text.length*243);
  app.voices.say(t.owner,text,app.prefs,true);
 }
 if(performance.now()<app.greetUntil)return people[t.owner].name+'　“'+text+'”';
}
