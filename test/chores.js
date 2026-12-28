import {taskAt} from '../public/core/utility.js';
import {standAt,barnBounds,barnTargets,barnReport} from '../public/core/barn.js';

export function barnInput(s,op=barnReport(s).next,order=0){
 const q=barnTargets(s).filter(p=>p.op===op)[order];
 if(!q)throw new Error('No barn station for '+op);
 const a={op,...(q.i==null?standAt(q):barnBounds(q.x,q.z+.73))};
 if(q.i!=null)a.i=q.i;
 return a;
}
export function cleanBarn(s,send){
 let count=0;
 while(barnReport(s).next!=='done'){
  if(++count>24)throw new Error('Cannot complete bedding');
  send(barnInput(s));
 }
}
export function pump(s,send){
 while(s.waterTank<24){
  const previous=s.waterTank;send(barnInput(s,'pumpWell'));
  if(s.waterTank<=previous)throw new Error('Water level did not rise');
 }
}

export function feedHerd(s,send,food='hay'){
 for(const c of s.herd){
  if(c.fed&&!c.manger)continue;
  for(let i=c.manger?.bites??0;i<3;i++)send({op:'cow',tag:c.id,task:'offer',value:c.age<3?'hay':food,i});
 }
}
export function waterHerd(s,send){
 let count=0;
 while(barnReport(s).thirst){
  if(++count>14)throw new Error('Herd is still thirsty');
  send(barnInput(s,s.waterTank?'fillTrough':'pumpWell'));
 }
}

export function maintain(s,send,id){
 for(let n=0;n<24;n++){
  const q=taskAt(s,id);
  if(q.done)return;
  const i=q.marks.findIndex((_,i)=>!(q.bits&(1<<i)));
  send({op:q.op,i,to:q.serial});
 }
 throw Error('Unfinished '+id);
}
