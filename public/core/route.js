import {flow} from './accounts.js';
import {clamp} from './catalog.js';

// Truck is modelled facing +Z. The same coordinate system drives the compass,
// rigid pickup bed, cabin camera and the save slot across reloads.
export function startHaul(s){
 if(s.state!=='ranch'||s.today.job||s.today.route||s.minute>1260)return '今天没有新的送货委托';
 if(s.fuel<4)return '请先给皮卡加油，完成送货至少需要 4 升油';
 const east=s.day%2===1;
 s.today.route={east,step:0,x:east?-12:4,z:10.8,angle:0,elapsed:0,start:s.minute};
 return '';
}
export function targetOf(route){
 if(!route.step)return [route.east?-12:4,23];
 return [route.east?44:-49,23];
}
export function distance(route){
 const [x,z]=targetOf(route);
 return Math.hypot(route.x-x,route.z-z);
}
export function haulStep(s,x,z,heading,speed,dt){
 const r=s.today.route;
 if(!r||![x,z,heading,speed,dt].every(Number.isFinite))return '';
 r.x=clamp(x,-63,63);r.z=clamp(z,-30,36);r.angle=heading;
 r.elapsed+=Math.max(0,dt);r.parked=Math.abs(speed)<.95;
 if(!r.step&&distance(r)<5.8) {r.step=1;return 'turn'}
 if(r.step===1&&distance(r)<5.1&&Math.abs(speed)<.95)return 'park';
 return '';
}
export function endHaul(s){
 const r=s.today.route;
 if(!r||!r.parked||r.step!==1||distance(r)>=5.1)return '需要停在收货点附近';
 const reward=r.elapsed<=75?96:78;
 s.today.job=true;s.today.route=null;flow(s,'freight',reward);
 return '';
}
