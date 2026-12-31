import {reels,reelRate} from './voice-index.js';
import {quote} from './core/script.js';

const frames=50;
let speaking=null;
export const take=(id,key)=>Object.hasOwn(reels,id)&&Object.hasOwn(reels[id],key)?reels[id][key]:null;
export const durationOf=(id,key)=>(take(id,key)?.[2]||0)/reelRate;
export function mouthEnvelope(buffer,offset,duration){
 const pcm=buffer.getChannelData(0),rate=buffer.sampleRate;
 const values=new Float32Array(Math.ceil(duration*frames)+1);
 const spread=values.spread=new Float32Array(values.length);
 for(let i=0;i<values.length-1;i++){
  const a=Math.round((offset+i/frames)*rate);
  const b=Math.min(pcm.length,Math.round((offset+(i+1)/frames)*rate));
  let power=0,difference=0,prior=pcm[a]||0;
  for(let j=a;j<b;j++){
   const x=pcm[j];power+=x*x;difference+=(x-prior)**2;prior=x;
  }
  // Rate-independent spectral brightness. Darker sustained vowels round
  // the lips while brighter sounds spread them. Silence closes the jaw.
  const brightness=rate*Math.sqrt(difference/Math.max(.000001,power))/(2*Math.PI);
  spread[i]=.59*(spread[i-1]||0)+.41*Math.min(1,Math.max(0,(brightness-485)/1300));
  const rms=Math.sqrt(power/Math.max(b-a,1));
  const open=Math.min(1,Math.pow(Math.max(0,rms-.008)*5.8,.7));
  values[i]=Math.max(open,(values[i-1]||0)*.6);
 }
 return values;
}
export function levelOf(line,series=line?.envelope){
 if(!series||line.done)return 0;
 const frame=(line.ctx.currentTime-line.start)*frames;
 const i=Math.floor(frame),f=frame-i;
 return (series[i]||0)*(1-f)+(series[i+1]||0)*f;
}
export function speakingPose(h,id,t){
 const rig=h.rig;
 const syllable=t&&speaking?.id===id?levelOf(speaking):0;
 if(h.talk)h.talk(syllable,syllable&&speaking?.envelope?.spread?levelOf(speaking,speaking.envelope.spread):0);
 else for(const part of [rig.Smile,rig.Frown]){
  part.scale.y=1+syllable*.84;
  part.scale.x=1-syllable*.068;
 }
 rig.Face.rotation.x+=syllable*.024;
}
// Decode only reels we need. The LRU counts decoded PCM bytes, not the
// much smaller MP3 size. A late response can populate it but never play.
const budget=36*1024*1024;
export class Voices{
 constructor(audio,download=url=>fetch(url)){
  this.audio=audio;this.download=download;this.cache=new Map();this.loading=new Map();this.bytes=0;
 }
 async load(file){
  const c=this.audio.ctx;
  if(this.cache.has(file)){
   const hit=this.cache.get(file);
   this.cache.delete(file);this.cache.set(file,hit);return hit;
  }
  if(this.loading.has(file))return this.loading.get(file);
  const request=(async()=>{
   const response=await this.download('./voices/'+file);
   if(!response.ok)throw Error('Missing reel '+file);
   const buffer=await c.decodeAudioData(await response.arrayBuffer());
   this.cache.set(file,buffer);
   this.bytes+=buffer.length*buffer.numberOfChannels*4;
   while(this.bytes>budget&&this.cache.size>1){
    const first=[...this.cache.keys()].find(k=>k!==this.line?.file),b=this.cache.get(first);
    this.bytes-=b.length*b.numberOfChannels*4;this.cache.delete(first);
   }
   return buffer;
  })();
  this.loading.set(file,request);
  try{return await request}finally{this.loading.delete(file)}
 }
 warm(id,key,prefs){
  const cue=take(id,key);
  if(!cue||!prefs.sound||!prefs.voice||!this.audio.enabled||!this.audio.ctx||globalThis.navigator?.connection?.saveData)return;
  this.load(cue[0]).catch(()=>{});
 }
 stop(){
  const line=this.line;
  if(!line)return;
  this.line=null;
  if(speaking===line)speaking=null;
  line.done=true;
  if(line.source){
   const now=line.ctx.currentTime;
   line.gain.gain.cancelScheduledValues(now);
   line.gain.gain.setTargetAtTime(0,now,.008);
   try{line.source.stop(now+.036)}catch{}
   this.audio.duck(false);
  }
  line.endBed?.();
 }
 async say(id,key,prefs,force=false,channel='room',bed=''){
  const cue=take(id,key),c=this.audio.ctx;
  if(!cue||!prefs.sound||!prefs.voice||!this.audio.enabled||!c||globalThis.document?.hidden){
   this.stop();return;
  }
  const old=this.line;
  if(!force&&old?.id===id&&old.key===key&&old.channel===channel&&old.bed===bed)return;
  this.stop();
  const [file,start,n]=cue;
  const offset=start/reelRate,duration=n/reelRate;
  const line=this.line={id,key,file,channel,bed,duration,ctx:c,text:quote(id,key)};
  try{
   if(c.state==='suspended')c.resume().catch(()=>{});
   const buffer=await this.load(file);
   if(line!==this.line)return;
   if(globalThis.document?.hidden||!this.audio.enabled||!prefs.voice||!prefs.sound){this.stop();return}
   if(buffer.duration+.01<offset+duration)throw Error('Incomplete reel');
   const source=line.source=c.createBufferSource(),gain=line.gain=c.createGain();
   source.buffer=buffer;
   let stage=source;
   if(channel==='radio'){
    const low=c.createBiquadFilter(),high=c.createBiquadFilter();
    high.type='highpass';high.frequency.value=164;high.Q.value=.62;
    low.type='lowpass';low.frequency.value=4650;low.Q.value=.65;
    stage=source.connect(high).connect(low);
   }
   stage.connect(gain).connect(this.audio.dialogue);
   line.envelope=mouthEnvelope(buffer,offset,duration);
   const startAt=line.start=c.currentTime+(bed?.38:.025);
   const volume=channel==='radio'?.96:.89;
   gain.gain.setValueAtTime(0,startAt);
   gain.gain.linearRampToValueAtTime(volume,startAt+.012);
   gain.gain.setValueAtTime(volume,startAt+duration-.015);
   gain.gain.linearRampToValueAtTime(0,startAt+duration);
   source.onended=()=>{
    source.disconnect();gain.disconnect();
    if(line!==this.line)return;
    if(speaking===line)speaking=null;
    line.done=true;line.envelope=null;line.source=null;
    this.audio.duck(false);
    line.endBed?.();
   };
   this.audio.duck(true);
   if(bed)line.endBed=this.audio.playSample?.(bed,duration+.42);
   source.start(startAt,offset,duration);
   speaking=line;
  }catch{
   if(line!==this.line)return;
   this.stop();line.failed=true;line.done=true;this.line=line;
  }
 }
}
export function speakVisible(app,repeat=false){
 const root=document.getElementById(app.overlay?'overlay':'hud');
 const node=root?.querySelector('[data-speaker][data-cue]');
 if(!node)return app.voices.stop();
 const {speaker:id,cue:key,channel,bed}=node.dataset;
 const task=app.voices.say(id,key,app.prefs,repeat,channel,bed);
 if(repeat)task.then(()=>{
  if(app.voices.line?.failed)app.toast('这段录音暂时没载入，字幕仍可看。点重听可重试。');
 });
}
