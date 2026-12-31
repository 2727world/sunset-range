import {stories} from './stories.js';
import {has} from './catalog.js';
import {picks,soundSites,sampleBonus} from './soundwalk.js';
import {crowd} from './community.js';

// A plate, not a conversation button, chooses the flavour passed down
// the counter. Every link has at least one natural route at the next table.
export const passing={
 sam:[['ray','crisp'],['jo','cream']],
 jo:[['tom','pepper'],['ida','green']],
 ben:[['mae','smoke'],['sam','sweet']],
 ida:[['lyn','green'],['mae','toast']],
 tom:[['ray','hearty'],['sam','tang']],
 mae:[['ben','hot'],['ida','earth']],
 ray:[['lyn','stretch'],['ben','hot']],
 lyn:[['jo','pepper'],['ray','stretch']]
};
export const atDesk=(d,n=0)=>n?d.relay?.[n-1]:d.radio;
export const program=d=>[d?.broadcast,...(d?.relay||[]).map(item=>item.result)].filter(Boolean);
export const fieldTrack=(s,n)=>{
 const d=s.today;
 if(!n)return d.recording;
 return picks(s).filter(id=>id!==d.recording?.source&&d.samples?.[id]).map(id=>d.samples[id])[n-1];
};
export function passOffer(s){
 const d=s.today,n=d.scores.length,prev=s.review?.air;
 if(!prev||prev.cut==null||s.state!=='open'||s.minute>=1380||n>=d.orders||!d.line||
  n>2||n!==1+(d.relay?.length||0)||n>1&&!prev.bridge)return;
 const [friend,via]=passing[prev.id][prev.cut];
 const line=d.line.slice(),queued=line[n],dest=line.indexOf(friend);
 // Respect an explicit invite, a day job, a waiting regular or a prior
 // reservation. In those cases the queued neighbour takes up the flavour.
 const fixed=queued===d.invited||crowd(s).some(x=>x.id===queued)||
   s.regulars[queued]?.promise?.ready&&!s.regulars[queued].promise.gift;
 if(!fixed&&(dest<0||dest>=n)){
  if(dest>=n)line[dest]=queued;
  line[n]=friend;
  // Preserve the six-table separation of any walk-ins on a full night.
  for(let i=8;i<line.length;i++)line[i]=line[i-7];
 }
 return {line,id:line[n],from:prev.id,via,n,prize:n*4};
}
export function addPass(s,offer){
 const {id,from,via,line}=offer;
 s.today.line=line;
 (s.today.relay??=[]).push({id,from,via});
}
export function finishSide(s,n,note){
 const d=s.today;
 if(!n)d.broadcast=note;
 else d.relay[n-1].result=note;
 if(n!==2||!note.bridge)return;
 const sides=program(d);
 const reward=sides.reduce((total,v)=>total+v.bonus,0);
 if(!s.showcase||s.showcase.reward<reward){
  // A later rerun may change a single tape's backing track. The best
  // three-table performance keeps the exact mix (including silence).
  const beds=sides.map((v,i)=>v.extra?fieldTrack(s,i).source:null);
  s.showcase={day:s.day,keys:sides.map(v=>v.id+v.cut),beds,reward};
 }
}
export function validRelay(s,d,ok){
 if(!d||d.relay===undefined)return true;
 const chain=d.relay;
 if(!Array.isArray(chain)||!chain.length||chain.length>2||!Array.isArray(d.line)||!d.radio||
    d.line[0]!==d.radio.id||d.orders<=chain.length||new Set(d.line.slice(0,chain.length+1)).size!==chain.length+1)return false;
 let prev=d.broadcast;
 for(const [i,link] of chain.entries()){
  const n=i+1;
  if(!link||prev?.cut==null||i>0&&!prev.bridge||link.from!==prev.id||link.id!==d.line[n]||
    !has(stories,link.id)||link.via!==passing[prev.id]?.[prev.cut]?.[1]||d.scores.length<n)return false;
  if(link.result===undefined){
   if(d!==s.today||s.state!=='open'||s.ticket?.id!==n||!s.ticket.air||d.scores.length!==n)return false;
  }else if(!ok(link.result,link.id)||d.scores.length<=n||
    link.result.cut!=null&&(link.result.via!==link.via||link.result.turn!==n+1||
     link.result.extra!==sampleBonus(fieldTrack({...s,day:d.day??s.day,today:d},n))))return false;
  prev=link.result;
 }
 return true;
}
export function validShowcase(s){
 const v=s.showcase;
 if(v===undefined)return true;
 if(!v||!Array.isArray(v.keys)||v.keys.length!==3||
  !v.keys.every(k=>typeof k==='string'&&has(s.tapes||{},k)&&s.tapes[k].day<=v.day&&s.tapes[k].last>=v.day)||
  new Set(v.keys.map(k=>k.slice(0,-1))).size!==3||!Number.isInteger(v.day)||v.day<1||v.day>s.day||
  !Number.isInteger(v.reward)||v.reward<36||v.reward>87)return false;
 if(v.beds!==undefined){
  if(!Array.isArray(v.beds)||v.beds.length!==3||v.beds.some(k=>k!==null&&!soundSites.includes(k)))return false;
  const clips=v.beds.filter(Boolean);
  if(new Set(clips).size!==clips.length||clips.some((k,i)=>k!==v.beds[i]))return false;
 }
 const d=v.day===s.day?s.today:v.day===s.summary?.day?s.summary:null;
 if(!d)return true;
 const sides=program(d);
 const day={...s,day:v.day,today:d};
 return sides.length===3&&!!sides[2].bridge&&v.reward===sides.reduce((sum,x)=>sum+x.bonus,0)&&
  sides.every((x,i)=>v.keys[i]===x.id+x.cut&&(!v.beds||v.beds[i]===(fieldTrack(day,i)?.source??null)));
}
