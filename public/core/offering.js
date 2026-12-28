import {clamp,rations,has} from './catalog.js';
import {feedPlan,tend} from './herd.js';

export const bitesPerFeed=3;
// The first mouthful places the entire paid ration in this animal's care.
// A player can leave the remainder there without losing a meal or paying twice.
export function serveBite(s,c,val,i){
 if(!c||!Number.isInteger(i)||!has(rations,val))return '请选择一头牛和日粮';
 if(c.fed&&!c.manger)return '这头牛已经吃饱了';
 if(i!==(c.manger?.bites??0)||c.manger&&val!==c.feed)return '饲喂进度已更新';
 if(!i){
  const plan=feedPlan(s,c,val);
  if(plan.error)return plan.error;
  const error=tend(s,c,'feed',val);
  if(error)return error;
  c.manger={bites:0,home:!!plan.home};
  s.today.fed++;
 }
 c.manger.bites++;
 c.trust=clamp(c.trust+3);c.calm=clamp(c.calm+2);
 if(c.manger.bites===bitesPerFeed){
  c.checked=true;delete c.manger;
  s.today.handFed=(s.today.handFed||0)+1;
  s.totals.handFed=(s.totals.handFed||0)+1;
 }
 return '';
}
export function feeder(c,val){
 const milk=c.age<3;
 return {tag:c.id,milk,val:milk?'hay':c.manger?c.feed:val,bites:c.manger?.bites||0,chew:0,
  lifted:0,contact:0,pull:0,finger:null,queued:0,lower:false,done:false,time:0};
}
// Approach and release are continuous, independent of the frame rate.
// Never auto-repeat a held key, including while awaiting a network echo.
export function offerStep(u,c,hold,dt){
 u.time+=dt;
 const bites=c.manger?.bites??(c.fed?bitesPerFeed:0);
 if(bites!==u.bites){
  u.bites=bites;u.contact=0;
  // A release can arrive between two animation frames or before the room
  // acknowledges our bite. Only a partner's unsolicited bite needs a new latch.
  if(!u.queued)u.lower=true;
  u.queued=0;u.chew=u.milk?.64:.93;u.val=c.feed;
  u.done=bites===bitesPerFeed;
 }
 u.chew=Math.max(0,u.chew-dt);
 u.queued=Math.max(0,u.queued-dt);
 if(!hold)u.lower=false;
 const aim=u.chew||u.queued||u.lower||u.done?0:clamp(hold,0,1);
 u.lifted+=(aim-u.lifted)*(1-Math.exp(-dt*(aim>u.lifted?7.8:5.3)));
 if(u.lifted>.82&&aim>.82){
  u.contact+=dt/(u.milk?1.13:.61+.49*(1-c.trust/100));
 }else u.contact=Math.max(0,u.contact-dt*2.8);
 if(u.contact>=1){
  u.queued=3.2;u.contact=0;u.lower=true;
  return {op:'cow',task:'offer',tag:c.id,value:u.val,i:bites};
 }
}
