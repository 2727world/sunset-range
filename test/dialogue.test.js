import assert from 'node:assert/strict';
import test from 'node:test';
import {createSave,action} from '../public/core/life.js';
import {talkLines,topicFor} from '../public/core/dialogue.js';
import {communityWork,addresses} from '../public/core/community.js';
import {outposts,porchPoint} from '../public/core/outposts.js';
import {highland} from '../public/core/country.js';
import {Voices} from '../public/voice.js';

test('radio explains who needs the work, a porch note needs an in-person visit and a visit is not a dinner reservation',()=>{
 const s=createSave(18);
 assert.equal(topicFor(s,'tom'),'calf');
 assert.equal(topicFor(s,'jo'),'lease');
 assert.match(talkLines(s,'tom','work').line,/白杨湾/);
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
