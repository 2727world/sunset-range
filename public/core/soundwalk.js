import {clamp,has,roll} from './catalog.js';

export const soundscapes={
 barn:{title:'草尖上的铜铃',place:'围场',label:'牛铃',icon:'Beef',tip:'三头牛轮流抬头。跟着亮圈找响铃的那一头。'},
 sky:{title:'野雁过谷仓',place:'谷仓上空',label:'雁鸣',icon:'Wind',tip:'领头雁带着雁群划过屋脊，顺着它的飞行方向拖动。'},
 porch:{title:'风从门廊来',place:'木屋',label:'风铃',icon:'Home',tip:'风会依次吹响三串铜管，留心下一串晃动的方向。'},
 road:{title:'公路上的晚班车',place:'七号街',label:'车声',icon:'Truck',tip:'盯住车身的光圈。车开过时，按着跟它一起移动。'}
};
export const soundSites=Object.keys(soundscapes);
export const length=12,interval=.125,points=length/interval;
export const minimum=16,hiFi=27,startDelay=length*.95-.56;
export const walkScale=(w,h)=>Math.min(.412*w,.642*h);
const glyphs='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_';
const near=(x,a,b)=>x>=a&&x<=b;
const whole=(n,a,b)=>Number.isSafeInteger(n)&&near(n,a,b);
const object=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
const key=(s,site)=>s.seed*17+s.day*853+soundSites.indexOf(site)*6721;
export function picks(s){
 const n=(s.day-1)%4;
 return [soundSites[n],soundSites[(n+1)%4],soundSites[(n+2)%4],soundSites[(n+3)%4]];
}
export function marker(s,site,t){
 const seed=key(s,site);
 const part=clamp(Math.floor(t/4),0,2),phase=t-part*4,wind=roll(seed+17),rev=roll(seed+92)>.5?1:-1;
 const active=near(phase,.67,3.34);
 let x=0,y=0,slot=0;
 if(site==='sky'){
  const u=t/12;
  x=(u-.5)*1.91*rev;
  y=-.29*Math.sin(2.4*wind+u*8.8)+.1*Math.cos(t*1.3);
 }else if(site==='road'){
  x=(phase-2)*.69;
 }else{
  slot=((3+Math.floor(wind*3)+part*rev)%3)-1;
  x=.716*slot;
  if(site==='porch'){
   x+=swing(t,slot)*.83;y=.095*Math.cos(slot*2.58);
  }
 }
 return {x,y,part,phase,slot,active,rev};
}
export const swing=(time,i)=>.085*Math.sin(time*3.1-i*2.2)+.054*Math.cos(time*2.2+i);
export function reception(target,x,y){
 if(!target.active)return 0;
 const error=Math.hypot(x-target.x,y-target.y);
 return error<.185?2:error<.342?1:0;
}
const digit=v=>glyphs[Math.round((clamp(v,-1.26,1.26)+1.26)*25)];
const decode=c=>glyphs.indexOf(c)/25-1.26;
export function encodeAim(x,y,pressed){return pressed?digit(x)+digit(y):'..'}
export function pointScore(s,site,index,pair){
 if(pair==='..')return 0;
 const m=marker(s,site,(index+.5)*interval);
 return reception(m,decode(pair[0]),decode(pair[1]));
}
export function rateSample(s,site,trace){
 if(!has(soundscapes,site)||typeof trace!=='string'||trace.length!==points*2||!/^([\w-]{2}|\.\.)+$/.test(trace))return;
 const score=[0,0,0];
 for(let i=0;i<points;i++)score[Math.floor(i/32)]+=pointScore(s,site,i,trace.slice(i*2,i*2+2));
 const caught=score.filter(v=>v>=minimum).length,clean=score.every(v=>v>=hiFi);
 return {source:site,done:caught>=2,clean,caught,score};
}
export const sampleBonus=v=>!v?.done?0:v.clean?8:5;
export const mixName=s=>s.today.recording?soundscapes[s.today.recording.source].label:'';
export function eligibleMic(s,site){
 if(!has(soundscapes,site))return '选一个拾音点';
 if(s.state!=='ranch'||s.today.route||s.outing)return '先回到牧场';
 if(s.minute>=1350)return '离打烊太近了，明天再来';
 if(site==='barn'&&s.herd.filter(c=>c.age>=3&&!s.today.camp?.tags.includes(c.id)).length<3)return '围场至少要有三头离乳牛才能录牛铃';
 return '';
}
// Each player may pursue a different scene. The host scores a 192-character
// trace against the day seed and the simulation clock. No result or cash
// amount from a client is trusted, and no audio data goes over the wire.
export function micAction(s,a,seat){
 const d=s.today,site=a.id,prior=d.mics?.[seat];
 if(a.task==='mix'){
  if(seat!==0)return '请房主选定要用的录音';
  if(!has(d.samples||{},site))return '先录好这一段';
  d.recording={...d.samples[site]};return '';
 }
 if(a.task==='start'){
  const err=eligibleMic(s,site);if(err)return err;
  d.mics??={};
  d.mics[seat]={source:site,start:s.minute,serial:(prior?.serial||0)+1};
  return '';
 }
 if(!prior||prior.source!==site||a.serial!==prior.serial||prior.closed)return '拾音已经结束，请重新开始';
 if(a.task==='cancel'){prior.closed=true;return ''}
 if(a.task!=='finish'||s.minute-prior.start<startDelay)return '等待三个声段结束';
 const result=rateSample(s,site,a.value);
 if(!result)return '录音不完整，请重试';
 prior.closed=true;
 if(!result.done)return '';
 const saved={source:site,clean:result.clean,caught:result.caught,done:true,seat};
 const lib=d.samples??={};
 if(!lib[site]||result.clean||!lib[site].clean&&result.caught>=lib[site].caught)lib[site]=saved;
 if(!d.recording||d.recording.source===site)d.recording={...lib[site]};
 return '';
}
function validClip(v,k){
 return object(v)&&has(soundscapes,k)&&v.source===k&&v.done===true&&typeof v.clean==='boolean'&&
  whole(v.caught,v.clean?3:2,3)&&whole(v.seat,0,3);
}
export function validSamples(d){
 if(!d)return true;
 const {mics,samples,recording}=d;
 if(mics!==undefined&&(!object(mics)||Object.entries(mics).some(([seat,v])=>
  !/^[0-3]$/.test(seat)||!object(v)||!has(soundscapes,v.source)||!Number.isFinite(v.start)||!near(v.start,0,1440)||
  !whole(v.serial,1,100000)||v.closed!==undefined&&v.closed!==true)))return false;
 if(samples!==undefined&&(!object(samples)||Object.entries(samples).some(([k,v])=>!validClip(v,k))))return false;
 if(recording===undefined)return !samples||!Object.keys(samples).length;
 if(!validClip(recording,recording?.source))return false;
 const copy=samples?.[recording.source];
 return copy&&['clean','caught','seat'].every(k=>copy[k]===recording[k]);
}
