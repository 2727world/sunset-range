import assert from 'node:assert/strict';
import test from 'node:test';
import {createSave,action} from '../public/core/life.js';
import {talkLines,topicFor,contacts} from '../public/core/dialogue.js';
import {communityWork,addresses} from '../public/core/community.js';
import {outposts,porchPoint} from '../public/core/outposts.js';
import {highland} from '../public/core/country.js';
import {Voices} from '../public/voice.js';

test('radio explains who needs the work, a porch note needs an in-person visit and a visit is not a dinner reservation',()=>{
 const s=createSave(18);
 assert.equal(topicFor(s,'tom'),'calf');
 assert.equal(topicFor(s,'jo'),'lease');
 const reply=talkLines(s,'tom','work').line;
 assert.match(reply,/榛子.*白杨湾.*白鼻梁.*麦粒/);
 assert.doesNotMatch(reply,/汤姆/);
 assert.match(talkLines(s,'jo','work').line,/3 头牛.*白杨湾.*归栏.*夜栏/);
 for(const id of addresses){
  const topics=['tip','life','where','dinner'].map(topic=>talkLines(s,id,topic).line);
  assert.equal(new Set(topics).size,topics.length);
  assert(!topics.some(q=>!q||q.includes('undefined')));
  assert(!talkLines(s,id,'hello').invite);
  assert(talkLines(s,id,'hello',0,true).invite);
 }
 action(s,{op:'turnout'});action(s,{op:'unlatch'});
 for(const post of outposts){
  const id=post.owner,r=s.outing.riders[0];
  communityWork(s,id,'wind');
  assert(!talkLines(s,id,'hello').note);
  Object.assign(r,porchPoint(post));
  const hello=talkLines(s,id,'hello');
  assert.equal(hello.place,post.name);
  assert(hello.here&&hello.note);
  assert.match(hello.line,/水/);
  assert.equal(hello.field,highland(post.id).id);
 }
 const last=outposts.at(-1);
 assert.equal(action(s,{op:'postNote',id:last.id}),'');
 assert.match(talkLines(s,last.owner,'dinner').line,/食客来信/);
 assert(!talkLines(s,last.owner,'hello').note);
 assert(!s.today.invited);
});

test('use only a local Mandarin voice, deduplicate redraws and cancel on mute or leaving a conversation',()=>{
 const speech=new Voices({enabled:false}),queue=[];
 speech.engine={
  getVoices:()=>[{lang:'zh-CN',localService:false,name:'network'},{lang:'en-US',localService:true,name:'english'},
   {lang:'zh-CN',localService:true,name:'Kangkang'}],
  cancel(){queue.length=0},speak(v){queue.push(v)}
 };
 const old=globalThis.SpeechSynthesisUtterance;
 try{
  globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
  const prefs={voice:true,sound:true};
  for(let i=0;i<6;i++)speech.say('tom','会付你 $36。',prefs);
  assert.equal(queue.length,1);
  assert.equal(queue[0].voice.name,'Kangkang');
  assert.equal(queue[0].text,'会付你 36 美元。');
  speech.say('ben','风车修好了。',prefs);
  assert.equal(queue.length,1);
  assert.equal(queue[0].text,'风车修好了。');
  speech.stop();assert.equal(queue.length,0);
  speech.say('jo','明天见。',{...prefs,sound:false});assert.equal(queue.length,0);
  speech.engine.getVoices=()=>[];
  speech.say('jo','明天见。',prefs,true);assert(speech.line.short);
  speech.stop();
 }finally{
  if(old)globalThis.SpeechSynthesisUtterance=old;else delete globalThis.SpeechSynthesisUtterance;
 }
});

test('directory separates a lost animal from its owner and only routes to real destinations during visiting hours',()=>{
 const s=createSave(48);
 const rows=()=>contacts(s,'calf','willow');
 assert.equal(rows().length,8);
 assert.equal(rows()[0].id,'tom');
 assert.match(rows()[0].message,/白杨湾/);
 assert.match(rows()[0].place,/七号街/);
 assert(rows().every(q=>q.canVisit));
 assert.equal(action(s,{op:'turnout'}),'');
 let list=rows();
 assert.equal(list.filter(q=>q.canVisit).length,7);
 assert.ok(!list.find(q=>q.id==='sam').canVisit);
 assert.match(list[0].place,/燕麦谷仓/);
 assert.equal(list[0].field,'oats');
 for(const post of outposts){
  Object.assign(s.outing.riders[0],porchPoint(post));
  list=rows();
  assert.equal(list.filter(q=>q.close).length,1);
  assert.equal(list.find(q=>q.close).id,post.owner);
 }
 s.minute=1381;
 assert(rows().every(q=>!q.canVisit));
});
