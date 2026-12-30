import {clamp} from './catalog.js';
import {dist,gateLift} from './range.js';
import {credit,skill} from './staff.js';

export function startHelper(s,p){
 if(!s.today.hands?.cole)return;
 p.helper={x:6.99,z:28.99,angle:Math.PI,speed:0,tag:0,delay:0,call:-8,task:'rear'};
}
export function patrol(s,p,dt,stride){
 const h=p.helper;if(!h)return;
 const v=s.today.hands.cole;
 h.speed=0;
 if(v.paused||gateLift(p)<.86||p.fold||p.drive)return;
 // A player calling the dog, setting a stay or training a particular
 // animal always has priority. Never transfer ownership to an NPC.
 const eligible=b=>{
  const r=p.riders[b.leader];
  return !b.parked&&!r.rest&&!r.hello&&!r.race&&r.cut?.tag!==b.id&&p.dog.tag!==b.id;
 };
 const herd=p.herd.filter(eligible);
 const old=herd.find(c=>c.id===h.tag);
 let target=old?.missed?old:herd.find(c=>c.missed);
 let task='bring';
 if(!target&&v.mode==='patrol'){
  task='calm';
  const next=c=>c.visited&&!v.seen.includes(c.id);
  target=old&&next(old)?old:herd.filter(next).sort((a,b)=>dist(h,a)-dist(h,b))[0];
 }
 if(!target){
  task='rear';
  const gap=c=>dist(c,p.riders[c.leader]);
  target=herd.reduce((u,c)=>!u||gap(c)>gap(u)+.2?c:u,old);
 }
 if(!target){h.tag=0;h.delay=0;h.task='rear';return}
 if(h.tag!==target.id||task!==h.task)h.delay=0;
 h.task=task;h.tag=target.id;
 const d=dist(h,target),lead=p.riders[target.leader];
 const bearing=task==='rear'?Math.atan2(target.x-lead.x,target.z-lead.z):Math.atan2(h.x-target.x,h.z-target.z);
 const offset=task==='rear'?3.82:1.91;
 const x=target.x+offset*Math.sin(bearing),z=target.z+offset*Math.cos(bearing);
 const level=skill(s,'cole');
 const pace=clamp(1.68+(d-1.85)*.72,1.47,4.75+.39*level);
 if(Math.hypot(h.x-x,h.z-z)>.34)stride(p,h,x,z,pace,dt);
 else{
  const diff=Math.atan2(target.x-h.x,target.z-h.z)-h.angle;
  h.angle+=clamp(Math.atan2(Math.sin(diff),Math.cos(diff)),-dt*5.5,dt*5.5);
 }
 if(task==='rear')return;
 if(d>3.19){h.delay=0;return}
 h.delay+=dt;
 if(h.delay<1.68-.236*level)return;
 h.delay=0;h.call=p.time;
 if(task==='bring'){
  target.missed=target.waiting=false;h.brought=target.id;h.until=p.time+12;
  credit(s,'cole','bring',1,2);
 }else{
  const c=s.herd.find(q=>q.id===target.id);
  c.calm=clamp(c.calm+6);c.trust=clamp(c.trust+2);
  v.seen.push(c.id);
  credit(s,'cole','calm');
 }
}
export const catchingUp=(p,v)=>p.helper?.brought===v.id&&p.time<p.helper.until;
