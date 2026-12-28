import {clamp,roll} from './catalog.js';
import {flow} from './accounts.js';

export const cleaningOps=new Set(['lather','rinseRack','scrapeGrid','torque']);
export const cleanCost=12;
const racks=n=>clamp(Math.ceil(n/5),1,3);
const int=(n,lo,hi)=>Number.isSafeInteger(n)&&n>=lo&&n<=hi;
const dirty=(first,rack)=>first-Math.floor(rack*first/racks(first));
const mask=n=>(1<<n)-1;
export function validUtility(s){
 const {washing,service}=s.today;
 return (s.today.repaired===undefined||s.today.repaired===true)&&(s.today.rinses===undefined||int(s.today.rinses,0,1024))&&
  (washing===undefined||!!washing&&int(washing.first,0,1000)&&int(washing.pass,0,racks(washing.first)-1)&&
   int(washing.bits,0,mask(washing.first?3:4))&&s.dishes>=dirty(washing.first,washing.pass))&&
  (service===undefined||!!service&&int(service.burn,0,7)&&int(service.bolts,0,2)&&(!service.bolts||service.burn===7));
}
// The marks are positions on the actual work surface, in the same space as the tools.
// The first day starts with an oily prep board. Later on we group plates in racks.
export function taskAt(s,id){
 const wash=id==='wash';
 if(!wash){
  const v=s.today.service||{burn:0,bolts:0};
  const turn=v.burn===7;
  return {id,done:s.condition>=100,op:turn?'torque':'scrapeGrid',raw:v,
   bits:turn?v.bolts:v.burn,count:turn?2:3,
   marks:turn?[[-.393,.25],[.393,.25]]:[[-.247,0],[0,0],[.247,0]],key:turn?'turn':'char'};
 }
 const v=s.today.washing||{first:s.dishes,pass:0,bits:0};
 const count=v.first?3:4,rinse=v.bits===mask(count),total=racks(v.first);
 const serial=s.today.rinses||0,seed=s.seed*.09+43*serial+s.day*16;
 const marks=Array.from({length:count},(_,i)=>{
  if(!v.first)return [(i%2?.181:-.181)+(roll(seed+i)-.5)*.094,
   (i>1?.122:-.115)+(roll(seed+i+8)-.5)*.093];
  const a=roll(seed)*6.283+i*2.094;
  return [Math.cos(a)*(.149+roll(seed+3+i)*.051),Math.sin(a)*.169];
 });
 const units=dirty(v.first,v.pass)-dirty(v.first,v.pass+1);
 return {id,done:!s.dishes&&s.hygiene>=100,op:rinse?'rinseRack':'lather',raw:v,
  count,bits:v.bits,marks,serial,units,total,key:(v.first?'plates':'board')+'/'+serial};
}
export function utilityGuard(s,a){
 const wash=a.op==='lather'||a.op==='rinseRack',q=taskAt(s,wash?'wash':'repair');
 return [q.key,q.op,q.done,a.op==='rinseRack'?q.bits:q.bits&(1<<a.i)].join('/');
}
export function utilityWork(s,a){
 const wash=a.op==='lather'||a.op==='rinseRack',q=taskAt(s,wash?'wash':'repair');
 if(q.done)return wash?'餐具和台面已洗净':'烤台已保养';
 if(a.op!==q.op)return wash?'擦净全部污渍再冲洗':'先刮除三道焦垢，再紧固螺栓';
 const v=q.raw;
 if(wash&&a.to!==q.serial)return '这筐已洗过，看看下一筐';
 if(a.op==='rinseRack'){
  s.dishes-=q.units;
  s.today.rinses=q.serial+1;
  const last=v.pass+1===q.total;
  s.hygiene=last?100:clamp(s.hygiene+(100-s.hygiene)/(q.total-v.pass));
  if(last){
   delete s.today.washing;s.today.clean=!s.dishes;
  }else s.today.washing={...v,pass:v.pass+1,bits:0};
  return {minutes:12/q.total,text:last?(v.first?'餐具已归架，台面已洗净':'台面与砧板已洗净'):'洗好 '+q.units+' 只餐盘，还有 '+s.dishes+' 只'};
 }
 if(!int(a.i,0,q.count-1)||q.bits&(1<<a.i))return '这一处已处理';
 if(a.op==='lather'){
  s.today.washing={...v,bits:v.bits|(1<<a.i)};
  return {minutes:0};
 }
 if(a.op==='scrapeGrid'){
  s.today.service={...v,burn:v.burn|(1<<a.i)};
  return {minutes:4};
 }
 if(v.bolts){
  if(s.money<cleanCost)return '保养套件需要 $'+cleanCost+'，可先去车库接单';
  flow(s,'upkeep',-cleanCost);s.condition=100;s.today.repaired=true;delete s.today.service;
  return {minutes:8,text:'烤台保养完成 · 蓄热恢复，套件 −$'+cleanCost};
 }
 s.today.service={...v,bolts:1<<a.i};
 return {minutes:8};
}
