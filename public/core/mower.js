import {clamp} from './catalog.js';
import {finished,lanes,plotX,plotZ,pastureReady} from './farm.js';
import {followAngle,wrapAngle} from './steering.js';

export function alignRow(u,i){
 u.row=i;u.x=plotX(i);u.z=3.49;u.yaw=0;u.speed=0;u.follow=0;u.turn=0;
}
export function newDriver(s,seat){
 const field=s.farm.rows;
 const ready=field.flatMap((r,i)=>pastureReady(r)?[i]:[]);
 const driver={kind:'tractor',low:false,wide:false,showBundle:field.findIndex(v=>v.mask===finished),cooldown:[],hit:false};
 alignRow(driver,ready.length?ready[seat%ready.length]:0);
 if(driver.showBundle>=0)faceBundle(driver,s,driver.showBundle);
 return driver;
}
export function faceBundle(u,s,i){
 alignRow(u,i);
 u.z=plotZ(s.farm.rows[i].end)+1.55;
 u.showBundle=i;u.low=false;
}
export function mowerStep(u,s,move,dt,now){
 u.hit=false;
 if(u.showBundle>=0&&s.farm.rows[u.showBundle]?.mask!==finished)u.showBundle=-1;
 if(u.showBundle>=0||!move||s.minute>=1200||s.fuel<.1){u.speed=0;u.turn=0;return}
 const r=move.right||0,f=move.forward||0;
 u.turn=r;
 const goal=f*(f<0?2.16:u.low?3.27:4.08);
 u.speed+=(goal-u.speed)*(1-Math.exp(-dt*(f?5.9:12)));
 if(!f&&Math.abs(u.speed)<.041)u.speed=0;
 // The mower is a compact zero-turn machine. Straighten into a lane after
 // a steering input, while keeping the headlands available for U turns.
 u.yaw=wrapAngle(u.yaw-dt*r*2.09);
 const straight=Math.abs(u.yaw)<Math.PI*.5?0:Math.PI;
 if(!r&&f&&Math.abs(wrapAngle(u.yaw-straight))<.224)u.yaw=followAngle(u.yaw,straight,dt,6);
 const dx=-Math.sin(u.yaw),dz=-Math.cos(u.yaw);
 const sx=u.x+u.speed*dt*dx,sz=u.z+u.speed*dt*dz;
 u.x=clamp(sx,20.05,28.20);u.z=clamp(sz,-15.73,4.31);
 if(u.x!==sx||u.z!==sz)u.speed=0;
 if(!u.speed||!u.low)return;
 const x=u.x+dx*1.527,z=u.z+dz*1.527;
 const i=clamp(Math.round((x-plotX(0))/(plotX(1)-plotX(0))),0,3);
 const j=Math.floor((plotZ(0)-z)/1.75+.5);
 u.row=i;
 const row=s.farm.rows[i];
 if(!pastureReady(row)||j<0||j>=lanes||Math.abs(x-plotX(i))>1||Math.abs(z-plotZ(j))>.84)return;
 const index=i*lanes+j;
 if(row.mask&(1<<j)||u.cooldown[index]>now)return;
 u.cooldown[index]=now+950;u.hit=true;
 return {op:'mow',i,to:j};
}
