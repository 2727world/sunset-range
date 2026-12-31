import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {Voices,take,durationOf,levelOf,mouthEnvelope,speakingPose} from '../public/voice.js';
import {reels,reelRate,transcriptHash} from '../public/voice-index.js';
import {script,quote,handCue} from '../public/core/script.js';
import {talkLines} from '../public/core/dialogue.js';
import {askKey,spoken} from '../public/ui/speech.js';
import {createSave} from '../public/core/life.js';

const digest=v=>createHash('sha256').update(v).digest('hex');
test('shipped voice cues have the same transcript as all captions and distinct non-overlapping cuts',async()=>{
 assert.equal(digest(JSON.stringify(script)),transcriptHash);
 assert.deepEqual(Object.keys(reels),Object.keys(script));
 const reelsUsed=new Map();
 for(const id of Object.keys(script)){
  assert.deepEqual(Object.keys(reels[id]).sort(),Object.keys(script[id]).sort());
  for(const key of Object.keys(script[id])){
   const [name,offset,n]=take(id,key);
   assert.ok(name.startsWith(id+'-'));
   assert.ok(spoken(id,key).includes(quote(id,key)));
   assert.match(name,/^[a-z]+-[0-9a-f]{12}\.mp3$/);
   assert.ok(durationOf(id,key)>.4&&durationOf(id,key)<18);
   assert.ok(offset-(reelsUsed.get(name)||0)>.11*reelRate);
   reelsUsed.set(name,offset+n);
  }
 }
 const path=new URL('../public/voices/',import.meta.url);
 assert.deepEqual((await readdir(path)).sort(),[...reelsUsed.keys()].sort());
 for(const [file,end] of reelsUsed){
  const bytes=await readFile(new URL(file,path));
  assert.ok(file.endsWith(digest(bytes).slice(0,12)+'.mp3'));
  assert.equal(bytes.subarray(0,3).toString(),'ID3');
  assert.ok(Math.abs(bytes.length/10000-end/reelRate)<.4);
 }
 assert.equal(take('__proto__','hello'),null);
 assert.equal(take('sam','toString'),null);
});
test('first search gets the right voiced calf and the instructions stay in the subtitle panel',()=>{
 const s=createSave(48);
 const v=talkLines(s,'tom','work',0,false,'calf');
 assert.equal(askKey(s,v,'work'),'hazel');
 for(const id of Object.keys(reels).slice(0,8))for(const topic of ['hello','life','dinner','where','tip','work']){
  const v=talkLines(s,id,topic);
  assert.ok(take(id,askKey(s,v,topic)));
 }
});
function fixture(){
 const nodes=[],gains=[],duck=[],requests=[],wait=[];
 const node=()=>({connect(dest){return dest},disconnect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},cancelScheduledValues(){},setTargetAtTime(){}}});
 const ctx={currentTime:0,state:'running',
  createBufferSource(){const item={...node(),start(...args){this.args=args},stop(){this.stopped=true}};nodes.push(item);return item},
  createGain(){const item=node();gains.push(item);return item},
  createBiquadFilter(){return {...node(),frequency:{},Q:{}}},
  async decodeAudioData(){
   return {sampleRate:100,length:48000*125,numberOfChannels:1,duration:125,getChannelData(){return new Float32Array(12500).fill(.2)}};
  }};
 const audio={ctx,enabled:true,dialogue:node(),duck:v=>duck.push(v)};
 const prefs={sound:true,voice:true};
 const v=new Voices(audio,url=>new Promise(resolve=>{
  requests.push(url);wait.push((ok=true)=>resolve({ok,arrayBuffer:async()=>new ArrayBuffer(1)}));
 }));
 return {v,nodes,duck,prefs,ctx,requests,wait};
}
test('cancel stale speakers, share in-flight downloads, reheat from cache, duck once and drive the mouth from PCM',async()=>{
 const {v,ctx,prefs,nodes,duck,requests,wait}=fixture();
 const first=v.say('sam','call',prefs),second=v.say('jo','life',prefs),third=v.say('jo','tip',prefs,false,'radio');
 assert.equal(requests.length,2);wait[1]();await second;await third;
 wait[0]();await first;assert.equal(nodes.length,1);
 assert.equal(nodes[0].args[1],take('jo','tip')[1]/reelRate);
 for(let j=0;j<6;j++)await v.say('jo','tip',prefs,false,'radio');
 assert.equal(nodes.length,1);
 ctx.currentTime=.21;assert.ok(levelOf(v.line)>.8);
 const part=()=>({scale:{x:1,y:1}});
 const h={rig:{Smile:part(),Frown:part(),Face:{rotation:{x:0}}}};
 speakingPose(h,'jo',1);assert.ok(h.rig.Smile.scale.y>1.5);speakingPose(h,'sam',1);assert.equal(h.rig.Smile.scale.y,1);
 await v.say('jo','tip',prefs,true,'radio');
 assert.equal(requests.length,2);assert.ok(nodes[0].stopped);
 nodes[0].onended();assert.ok(!v.line.done);
 nodes[1].onended();assert.ok(v.line.done);assert.deepEqual(duck,[true,false,true,false]);
 assert.ok(v.bytes<=36*1024*1024);
});
test('a silent pause looks silent even inside a word',()=>{
 const pcm=new Float32Array(24000);pcm.fill(.21,1900,6400);
 const env=mouthEnvelope({sampleRate:24000,getChannelData:()=>pcm},0,1);
 assert.ok(env[0]===0&&env[7]>.9&&env[44]<.001);
});
test('no fetch when muted, no speech on a late load, missing clips can be retried without any speech engine',async()=>{
 const {v,prefs,nodes,requests,wait}=fixture();
 for(const opts of [{sound:false},{voice:false}]){
  v.warm('sam','call',{...prefs,...opts});
  await v.say('sam','call',{...prefs,...opts});
 }
 assert.equal(requests.length,0);
 const late=v.say('sam','call',prefs);v.stop();wait[0]();await late;assert.equal(nodes.length,0);
 const failed=v.say('tom','life',prefs);wait[1](false);await failed;assert.ok(v.line.failed);
 const retry=v.say('tom','life',prefs,true);wait[2]();await retry;
 assert.equal(nodes.length,1);v.stop();assert.ok(nodes[0].stopped);
});

test('workers only report a job they actually finished, and rest and missing feed take priority',()=>{
 const s={today:{},herd:[{age:1,fed:false}],feedStock:2};
 const a={mode:'care',work:{}},b={mode:'patrol',work:{}};
 const nurse=()=>handCue(s,'luz',a,a.mode),herder=()=>handCue(s,'cole',b,b.mode);
 assert.equal(nurse(),'care');s.today.mucked=true;assert.equal(nurse(),'care');
 a.work.bedStall=2;assert.equal(nurse(),'done');s.feedStock=0;assert.equal(nurse(),'empty');
 a.paused=true;assert.equal(nurse(),'rest');
 b.work.calm=1;s.outing={};assert.equal(herder(),'trail');
 s.outing=null;s.today.pasture={abort:true};assert.equal(herder(),'patrol');
 s.today.pasture.abort=false;assert.equal(herder(),'done');
});

test('mouth shapes follow the original voice spectrum and close again on a pause',()=>{
 const shape=(hz,rate)=>{
  const pcm=new Float32Array(rate);
  for(let i=0;i<rate*.4;i++)pcm[i]=.17*Math.sin(i*2*Math.PI*hz/rate);
  return mouthEnvelope({sampleRate:rate,getChannelData:()=>pcm},0,1);
 };
 for(const rate of [24000,44100,48000]){
  const dark=shape(280,rate),bright=shape(2550,rate);
  assert.ok(dark[14]>.5&&bright[14]>.5);
  assert.ok(dark.spread[14]<.05&&bright.spread[14]>.94);
  assert.ok(dark[45]<.01&&bright[45]<.01);
 }
});
