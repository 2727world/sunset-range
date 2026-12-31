import {has,clamp} from './core/catalog.js';
import {soundscapes,length} from './core/soundwalk.js';

// Deterministic Foley, not microphone input. A tape carries the location,
// so another device can rebuild the sound without storing a PCM recording.
export const fieldRate=24000;
const tau=Math.PI*2,{sin,cos,exp}=Math;
export function renderSound(site){
 if(!has(soundscapes,site))return;
 const rate=fieldRate,track=new Float32Array(rate*length);
 let seed=99603;
 function white(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/2147483648-1;
 }
 function layer(at,time,fn){
  const start=Math.round(at*rate),n=Math.round(time*rate);
  for(let i=0;i<n&&start+i<track.length;i++)track[start+i]+=fn(i/rate,i/n);
 }
 // Crosswind through grass, with one slower gust under each take.
 let dark=0,tree=0,rush=0;
 layer(0,length,(t)=>{
  const v=white();dark+=.031*(v-dark);tree+=.139*(v-tree);rush+=.004*(dark-rush);
  const gust=.67-.24*cos(t*1.57)+.087*sin(t*5.21);
  return ((dark-rush)*.13+(tree-dark)*.023)*gust;
 });
 function ring(at,freq,amp,body,hardness){
  let knock=0;
  const partials=body?[[1,.85,.48],[1.46,.65,.34],[2.34,.43,.23],[3.08,.31,.2],[4.76,.18,.08]]:
   [[1,1,1.16],[2.72,.43,.53],[5.2,.21,.32],[8.26,.1,.19]];
  layer(at,.077,(t)=>{
   knock+=.65*(white()-knock);
   return amp*.59*knock*exp(-72*t);
  });
  for(const [ratio,level,decay] of partials){
   const hz=tau*freq*ratio;
   layer(at,Math.min(3.5,decay*5.5),(t)=>amp*level*exp(-t/(decay*hardness))*
     (sin(hz*t)+.24*sin(hz*1.004*t))*(1-exp(-780*t)));
  }
 }
 function goose(at,scale,level){
  let phase=0,air=0;
  layer(at,.57/scale,(t,u)=>{
   const a=sin(Math.PI*u);
   air+=.38*(white()-air);
   phase+=(244+179*exp(-((u-.39)**2)*9)+6*sin(t*41)+air*8)*scale*tau/rate;
   const call=sin(phase)*.42+sin(phase*2)*.91+sin(phase*3)*.56+sin(phase*4)*.23+.15*sin(phase*5);
   return level*a**1.16*(call+.19*air);
  });
 }
 function low(at,amount){
  let phase=0,rasp=0;
  layer(at,2.46,(t,u)=>{
   rasp+=.07*(white()-rasp);
   phase+=tau*(76+34*sin(Math.PI*u)+3.1*sin(15*t)+13*rasp)/rate;
   const sound=(sin(phase)+.47*sin(phase*2)+.35*sin(phase*3)+sin(phase*4)*.47+sin(phase*5)*.33+.15*sin(phase*10));
   return amount*sin(u*Math.PI)**1.4*(sound+rasp*.87);
  });
 }
 for(let i=0;i<3;i++){
  const at=4*i;
  if(site==='barn'){
   const f=[616,518,722][i];
   ring(at+.93,f,.22,true,1);ring(at+1.13,f*.988,.12,true,.82);
   ring(at+1.96,f,.17,true,1.35);ring(at+2.64,f*1.006,.1,true,1.1);
   ring(at+2.79,f,.075,true,.94);
   if(i!==1)low(at+1.24,i?.052:.072);
  }else if(site==='porch'){
   const f=[1023,833,1261][i];
   for(let j=0;j<7;j++)ring(at+.81+j*.341+.14*white(),f*(1+.167*white()),(.081+.025*white())*(j===0?1.54:1),false,1+.3*white());
  }else if(site==='sky'){
   goose(at+.74,1.04-i*.028,.126);goose(at+1.32+.12*white(),.93,.066);
   goose(at+2.04,.96+i*.041,.102);goose(at+2.53,.79,.041);
   let noise=0,high=0;
   layer(at,4,(t,u)=>{
    const v=white();noise+=.31*(v-noise);high+=.087*(v-high);
    return .13*(noise-high)*sin(Math.PI*u)**2*Math.max(0,.47+.52*sin(t*18));
   });
  }else{
   // A V8 rolls past the listener. Phase and tyre hiss depend on the
   // same relative speed and distance as the moving car in the scene.
   let phase=0,wheel=0,pavement=0,bass=0;
   layer(at,4,(t,u)=>{
    const x=(t-2)*1.43,dist=Math.hypot(1,x),pitch=1-.096*x/dist;
    phase+=tau*(27+i*2+1.7*t)*pitch/rate;
    const v=white();wheel+=.21*(v-wheel);pavement+=.025*(v-pavement);bass+=.038*(pavement-bass);
    const motor=sin(phase*4)*.34+sin(phase*2)*.28+sin(phase*6.03)*.157+.18*sin(phase)+.1*sin(phase*11);
    return .22*(motor+(pavement-bass)*3.9+wheel*.37+v*.038)*(sin(Math.PI*u)**1.18)/(dist*dist);
   });
  }
 }
 // A short slap off the barn wall and a softer reflection from the road.
 const delay=site==='porch'?.031:site==='sky'?.152:.086;
 let sum=0,peak=0;
 for(let i=0;i<track.length;i++){
  const v=track[i]+.152*(track[i-Math.round(delay*rate)]||0)+.064*(track[i-4903]||0);
  track[i]=v;sum+=v*v;peak=Math.max(peak,Math.abs(v));
 }
 const scale=Math.min(.076/Math.sqrt(sum/track.length),.79/peak);
 for(let i=0;i<track.length;i++)track[i]*=scale*Math.min(1,i/1200,(track.length-i)/4500);
 return track;
}
export function warmSample(audio,id){
 const c=audio.ctx;
 if(!audio.enabled||!c||!has(soundscapes,id))return;
 audio.fieldClips??=new Map();
 if(!audio.fieldClips.has(id)){
  const pcm=renderSound(id),clip=c.createBuffer(1,pcm.length,fieldRate);
  clip.copyToChannel(pcm,0);audio.fieldClips.set(id,clip);
 }
 return audio.fieldClips.get(id);
}
export function fieldSound(audio,id,{preview=false,seconds=length}={}){
 const clip=warmSample(audio,id);
 if(!clip)return;
 const c=audio.ctx;
 const src=c.createBufferSource(),level=c.createGain(),filter=c.createBiquadFilter();
 const pan=c.createStereoPanner?.(),now=c.currentTime;
 src.buffer=clip;
 filter.frequency.value=preview?7600:5900;
 filter.type='lowpass';filter.Q.value=.62;
 src.connect(filter).connect(level);
 const output=pan?level.connect(pan):level;
 output.connect(audio.dialogue);
 const duration=clamp(seconds,.45,length);
 level.gain.setValueAtTime(0,now);
 level.gain.linearRampToValueAtTime(preview?.47:.34,now+.11);
 if(!preview){
  level.gain.setValueAtTime(.34,now+duration-.29);
  level.gain.linearRampToValueAtTime(0,now+duration);
 }
 const startAt=preview?0:.63;
 src.start(now,startAt,Math.min(length-startAt,duration));
 let ended=false;
 src.onended=()=>{ended=true;src.disconnect();filter.disconnect();level.disconnect();pan?.disconnect()};
 return {
  aim(x,error,tracking){
   if(ended)return;
   const time=c.currentTime;
   const signal=1/(1+error*error*5.6);
   level.gain.setTargetAtTime(.28+signal*(tracking?.96:.56),time,.05);
   filter.frequency.setTargetAtTime(1090+signal*7800,time,.035);
   pan?.pan.setTargetAtTime(clamp(x*1.12,-.91,.91),time,.04);
  },
  stop(){
   if(ended)return;
   const t=c.currentTime;
   level.gain.cancelScheduledValues(t);level.gain.setTargetAtTime(0,t,.027);
   try{src.stop(t+.124)}catch{}
  }
 };
}
