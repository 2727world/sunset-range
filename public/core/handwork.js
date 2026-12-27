// Knife positions are integer thousandths of the original slab. Rendering,
// saved games, recipes and the room authority share this coordinate system.
import {clamp,one,sum} from './catalog.js';

export function layout(w){
 const g=sum(w.take);
 const cols=g<=360?3:g<=1120?4:g<=2800?5:6;
 const rows=g<=1120?2:g<=4200?3:4;
 return {cols,rows,total:cols+rows-2};
}
export function knifePlan(w){
 const {cols,rows,total}=layout(w);
 const {x,z}=w.knife;
 const done=x.length+z.length;
 const axis=x.length<cols-1?'x':'z';
 const count=axis==='x'?cols:rows;
 const n=w.knife[axis].length+1;
 const pitch=1000/count,aim=Math.round(pitch*n);
 return {axis,cols,rows,done,total,aim,pitch,
  min:Math.round(aim-pitch*.389),max:Math.round(aim+pitch*.389)};
}
export function uniformity(w){
 const {cols,rows}=layout(w);
 const {x,z}=w.knife;
 let error=0,steps=0;
 for(const [cuts,count] of [[x,cols],[z,rows]]){
  if(!cuts.length)continue;
  for(let i=0;i<cuts.length;i++){
   error+=Math.abs((cuts[i]-(cuts[i-1]||0))*count-1000);
   steps++;
  }
  if(cuts.length===count-1){
   error+=Math.abs((1000-cuts.at(-1))*count-1000);
   steps++;
  }
 }
 return steps?Math.round(clamp(100-error*.155/steps)):100;
}
export function slice(w,a,minutes){
 const k=knifePlan(w);
 if(a.id!==w.lot.id||a.i!==k.done||a.task!==k.axis)return '这刀已切过，请看下一条刀线';
 if(!Number.isInteger(a.value)||a.value<k.min||a.value>k.max)return '刀口太偏，靠近金色刀线再切';
 w.knife[k.axis].push(a.value);
 const time=Math.floor(minutes*(k.done+1)/k.total)-Math.floor(minutes*k.done/k.total);
 if(k.done+1<k.total)return {minutes:time};
 const l=w.lot;
 l.even=uniformity(w);
 const grade=clamp(Math.round((l.even-80)/10),-4,2);
 l.tender=one(clamp(l.tender+grade));
 l.quality=Math.round(clamp(l.quality+grade));
 w.step='cut';
 return {minutes:time,text:'分切 '+k.cols*k.rows+' 块 · 均匀度 '+l.even+'% · '+l.grams+' g 待绞'};
}
export const teeth=4;
// A scoop takes one complete revolution. The number of scoops grows
// sublinearly so catering orders do not need dozens of identical rotations.
export function millPlan(w){
 const grams=w.lot.grams;
 const {mesh=w.lot.grind,passes=1,feeds=0,turns=0}=w.crank||{};
 const scoops=clamp(Math.ceil(Math.sqrt(grams/500)),1,4);
 const total=scoops*passes,capacity=teeth*feeds;
 const loaded=capacity>turns;
 const pass=Math.min(passes,Math.floor(turns/(scoops*teeth))+1);
 const n=turns-(pass-1)*scoops*teeth;
 const portion=Math.min(scoops,Math.floor(n/teeth)+1);
 const start=Math.floor((portion-1)*grams/scoops),end=Math.floor(portion*grams/scoops);
 const milled=start+Math.floor((end-start)*(n%teeth)/teeth);
 return {scoops,mesh,passes,pass,portion,feeds,turns,total,capacity,loaded,milled,
  remaining:grams-(loaded?end:start),next:end-start,inHopper:loaded?end-milled:0,
  complete:turns===total*teeth};
}

export function validHandwork(w){
 const {knife,crank}=w;
 // A 0.3 tray may have been cut before knife positions existed.
 if(!knife&&w.step==='slicing')return false;
 if(knife){
  if(!Array.isArray(knife.x)||!Array.isArray(knife.z))return false;
  const {cols,rows,total}=layout(w);
  if(knife.x.length>=cols||knife.z.length>=rows||knife.z.length&&knife.x.length!==cols-1)return false;
  const cursor={take:w.take,knife:{x:[],z:[]}};
  for(const axis of ['x','z'])for(const v of knife[axis]){
   const k=knifePlan(cursor);
   if(!Number.isInteger(v)||v<k.min||v>k.max)return false;
   cursor.knife[axis].push(v);
  }
  const done=knife.x.length+knife.z.length;
  if(w.step==='slicing'?done>=total:done!==total||w.lot.even!==uniformity(w))return false;
 }
 if(w.step!=='milling')return crank==null;
 if(!crank)return false;
 const {mesh,passes,feeds,turns}=crank;
 if(![mesh,passes,feeds,turns].every(Number.isInteger)||mesh<3||mesh>10||![1,2].includes(passes))return false;
 const {total,capacity}=millPlan(w);
 return feeds>0&&feeds<=total&&turns>=capacity-teeth&&turns<=capacity&&turns<total*teeth;
}
