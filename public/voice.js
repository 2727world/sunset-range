// Dialogue is always captioned. Only use voices installed locally. If a
// device has no Mandarin voice, use a short, nonverbal greeting instead.
const profiles={
 tom:[.92,.81],jo:[.98,1.13],ben:[1.06,.94],lyn:[1.05,1.09],
 sam:[.88,.87],ida:[.94,1.04],mae:[.96,.98],ray:[1.1,.85],
 luz:[1.06,1.12],cole:[.92,.87],pip:[1,1.02]
};
let speaking=null;
function face(id,length){
 speaking={id,start:performance.now(),length:1000*length};
}
// The authored lips are centred on the mouth pivot. Keep the closed
// shape, and pulse vertically with pauses instead of changing expressions.
export function speakingPose(h,id,t){
 const rig=h.rig,live=speaking?.id===id;
 const time=live?performance.now()-speaking.start:0;
 const syllable=t&&live&&time>=0&&time<speaking.length?
  Math.max(0,Math.sin(time*.027)+.23*Math.cos(time*.012))*Math.min(1,(speaking.length-time)/120):0;
 for(const part of [rig.Smile,rig.Frown]){
  part.scale.y=1+syllable*.61;
  part.scale.x=1-syllable*.064;
 }
 rig.Face.rotation.x+=syllable*.029;
}
function localVoice(list,id){
 const chinese=list.filter(v=>v.localService&&/^(zh$|zh[-_](CN|Hans|SG)|cmn)(-|_|$)/i.test(v.lang)&&!/[-_](TW|HK|Hant)/i.test(v.lang));
 const male=['tom','ben','sam','ray','cole'].includes(id);
 const deep=v=>/Kangkang|Yunxi|Yunjian|Male\b|Xiaogang|Li-mu/i.test(v.name)&&!/female/i.test(v.name);
 const preferred=chinese.filter(v=>deep(v)===male);
 const voices=preferred.length?preferred:chinese;
 return voices[Object.keys(profiles).indexOf(id)%voices.length];
}
function cue(audio,pitch){
 // Brief voiced vowels: one glottal pulse train through three formant
 // bands. There is no tune, external file or recording.
 if(!audio.enabled||!audio.ctx||audio.ctx.state!=='running')return;
 const c=audio.ctx,gain=c.createGain(),now=c.currentTime;
 const voice=c.createOscillator();voice.type='sawtooth';
 const f=151*pitch*pitch;
 voice.frequency.setValueAtTime(f,now);
 voice.frequency.linearRampToValueAtTime(f*1.19,now+.086);
 voice.frequency.exponentialRampToValueAtTime(f*.88,now+.28);
 gain.gain.setValueAtTime(0,now);
 for(const [t,v] of [[.021,.21],[.1,.025],[.16,.174],[.3,0]])gain.gain.linearRampToValueAtTime(v,now+t);
 gain.connect(audio.bus);
 for(const [a,b] of [[614,330],[1250,1540],[2470,2330]]){
  const filter=c.createBiquadFilter();filter.type='bandpass';filter.Q.value=6;
  filter.frequency.setValueAtTime(a*pitch,now);filter.frequency.linearRampToValueAtTime(b*pitch,now+.26);
  voice.connect(filter).connect(gain);
 }
 voice.start(now);voice.stop(now+.31);
}
export class Voices{
 constructor(audio){
  this.audio=audio;
  this.engine=globalThis.speechSynthesis;
  // Chrome populates this list asynchronously after the first query.
  try{this.engine?.getVoices()}catch{this.engine=null}
 }
 stop(){
  speaking=null;
  const old=this.line;
  this.line=null;
  if(old?.utterance)try{this.engine.cancel()}catch{}
 }
 say(id,text,prefs,force=false){
  if(!id||!text||!Object.hasOwn(profiles,id))return;
  if(!force&&this.line?.id===id&&text===this.line.text)return;
  this.stop();
  const line=this.line={id,text};
  const length=Math.min(12,Math.max(1.4,text.length*.224));
  face(id,length);
  if(!prefs.sound||!prefs.voice)return;
  const [rate,pitch]=profiles[id],engine=this.engine;
  const short=()=>{
   if(this.line!==line||line.short)return;
   line.short=true;
   cue(this.audio,pitch);
  };
  try{
   const voice=engine&&localVoice(engine.getVoices(),id);
   if(!voice||!globalThis.SpeechSynthesisUtterance)return short();
   const utterance=line.utterance=new SpeechSynthesisUtterance(text.replace(/[“”「」]/g,'').replace(/\$(\d+)/g,'$1 美元').replace(/ · /g,'，'));
   utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=rate;utterance.pitch=pitch;utterance.volume=.79;
   utterance.onstart=()=>{if(this.line===line)face(id,length)};
   utterance.onend=()=>{if(this.line===line)speaking=null};
   utterance.onerror=short;
   engine.speak(utterance);
  }catch{short()}
 }
}
export function speakVisible(app,repeat=false){
 const root=document.getElementById(app.overlay?'overlay':'hud');
 const node=root?.querySelector('[data-speaker]');
 if(!node)return app.voices.stop();
 const id=node.dataset.speaker,text=node.textContent.trim();
 app.voices.say(id,text,app.prefs,repeat);
 if(repeat&&app.prefs.sound&&app.prefs.voice&&app.voices.line?.short)app.toast('当前设备没有可用的本地普通话语音，已保留字幕和应答声');
}
