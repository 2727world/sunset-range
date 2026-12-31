import {cast} from './lines.js';
import {stories} from './stories.js';
import {has} from './catalog.js';

// Each key names a take from the speaker's own reel. The small data model
// keeps host messages and save slots independent of audio/asset versions.
export const script=Object.fromEntries(Object.entries(cast).map(([id,speech])=>{
 const s=stories[id],more=s?{call:s.call,request:s.request,a:s.paths[0].reply,b:s.paths[1].reply}:{};
 return [id,{...speech,...more}];
}));
export function quote(id,key){
 return has(script,id)&&has(script[id],key)?script[id][key]:'';
}
export function handCue(s,id,v,mode){
 if(!v)return 'hello';
 if(v.paused)return 'rest';
 if(id==='luz'){
  if(v.mode!=='beds'&&s.feedStock<1&&s.herd.some(c=>c.age<3&&!c.fed))return 'empty';
  if(mode!=='nursery'&&s.today.mucked&&v.work.bedStall)return 'done';
 }
 if(id==='cole'){
  if(s.outing&&mode!=='rear')return 'trail';
  if(!s.outing&&s.today.pasture&&!s.today.pasture.abort&&(v.work.calm||v.work.bring))return 'done';
 }
 return mode;
}
export function guestQuote(s,t){
 const id=t.person;
 if(t.air)return t.rerun?'usual':'request';
 if(t.group)return 'convoy';
 if(t.letter)return 'dinner';
 if(t.matchingHouse||t.repeat)return 'usual';
 if(s.today.contacts?.some(x=>x.id===id))return 'thanks';
 return s.regulars[id]?.visits?'again':'arrive';
}
export function replyQuote(r){
 if(r.air?.cut!=null)return r.air.cut?'b':'a';
 return r.unsafe?'raw':!r.accepted?'miss':r.score>=78?'good':'ok';
}
