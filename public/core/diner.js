import {clamp} from './catalog.js';

// Positions are in the same space as the Blender door, kick rail, coffee
// stand and upholstered booths. Path times are visual only: accepting a
// ticket remains immediate, and loading a review skips the walk entirely.
export const till={x:.09,z:.181};
const queue={x:-1.13,z:2.29};
const turn=Math.atan2(till.x-queue.x,till.z-queue.z);
const soft=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const mix=(x,y,k)=>x+(y-x)*k;
const arrive=t=>t>=1?1:t<0?0:t<=.82?t/.91:1-(1-t)**2/.3276;
// A short establishing shot for the first table only. Accepting the
// order always skips it. The second person keeps a full stride of space.
export const crossingTime=2.04;
export function walkOver(second,age){
 return {x:second?-.939:.132,z:(second?33.081:31.914)-1.63*age,yaw:Math.PI};
}
export function approach(first,age){
 const a=first?2.94:1.97;
 const k=arrive((age-(first?0:.69))/(first?a:a-.69));
 return {
  x:first?till.x:mix(queue.x,till.x,k),
  z:mix(first?5.995:queue.z,till.z,k),
  yaw:first?Math.PI:mix(turn,Math.PI,soft((k-.7)/.3)),
  stop:soft((age-a+.08)/.28),nod:Math.sin(Math.PI*soft((age-a-.11)/.74)),
  wave:Math.sin(Math.PI*soft((age-a+1.39)/1.12))
 };
}
export function lineUp(first,age){
 const k=arrive((age-(first?.37:.08))/2.94);
 const z=mix(first?7.284:6.124,queue.z,k);
 const side=soft((3.98-z)/1.69);
 return {x:mix(-.09,queue.x,side),z,yaw:Math.PI+.64*Math.sin(side*Math.PI)+(turn-Math.PI)*soft((side-.685)/.315)};
}
// Leave the counter sideways, pass in front of the stools, then turn
// into the aisle. Sit at the open end before sliding along the bench.
export function toBooth(slot,age){
 const sign=slot%2?1:-1,far=slot>=2;
 const bench=far?3.889:2.611;
 const y=far?Math.PI:0;
 const end=far?4.56:3.84;
 const rise=soft((age-end)/.51);
 const slide=soft((age-end-.51)/1.29);
 const u=clamp(age/.91,0,1),v=clamp((age-.91)/1.46,0,1);
 const turn=clamp((age-2.37)/.68,0,1);
 const last=arrive((age-3.05)/(end-3.05));
 const angle=turn*Math.PI*.5;
 return {
  x:mix(till.x,sign*1.39,u)+sign*(2.03*v+.712*Math.sin(angle)+1.423*slide),
  z:mix(till.z,1.022,u)+.712*(1-Math.cos(angle))+(bench-1.734)*last,
  yaw:mix(Math.PI,sign===1?.999:Math.PI*2-.999,soft(age/.36))+
   sign*((Math.PI*.5-.999)*soft((age-.69)/.43)-angle+y*soft((last-.54)/.46)),
  sit:rise,slide,sign
 };
}
export function diningRoom(s){
 const current=s.ticket?.person||s.review?.person;
 if(s.state!=='open'||!current)return [];
 const n=s.today.scores.length-Number(!!s.review);
 const next=s.today.line?.[n+1]||(!s.today.line&&s.day===1&&n+1<s.today.orders?
  ['sam','jo','tom'][n+Number(!s.today.group&&!s.today.letter)]:null);
 const row=[{id:current,kind:'till',first:!n}];
 if(next&&next!==current)row.push({id:next,kind:'queue',first:!n});
 const past=s.reviews.slice(Number(!!s.review)).filter(r=>r.day===s.day);
 let i=0;
 for(const [j,r] of past.entries()){
  if(!r.accepted)continue;
  if(i>=3)break;
  const slot=(s.today.good-Number(!!s.review?.accepted)-1-i+4)%4;
  if(!row.some(h=>h.id===r.person))row.push({id:r.person,kind:'booth',slot,justLeft:j===0});
  i++;
 }
 return row;
}
