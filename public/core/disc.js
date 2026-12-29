import {clamp,one} from './catalog.js';
import {clearOfTimber} from './terrain.js';
import {mouth,bounds,creek,dist,heightAt,allowed} from './range.js';

export const trainedAt=3;
export const discTallies=()=>({throws:0,caught:0,streak:0,record:0,meters:0});
const lane=(x,z)=>z>bounds.top+1.42&&z<mouth-1.42&&x>bounds.left+1.4&&x<creek(z)-2.18;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// A released disc holds its line, then banks downwind. Clip the entire
// track, not just the landing point, to the playable side of the creek.
export function planThrow(s,seat,power,side=0){
 const p=s.outing,d=p.dog,r=p.riders[seat];
 if(!r||p.opened==null||r.z>mouth-2)return {error:'先走到木门外的草地'};
 if(r.horse&&r.horse.mode!=='stay')return {error:'先下马，再陪麦粒抛飞盘'};
 if(d.tag)return {error:'麦粒还在接牛'};
 if(d.disc)return {error:'等麦粒把飞盘送回来'};
 if(![side,power].every(Number.isFinite)||Math.abs(side)>1||power<0||power>1)return {error:'重新握住飞盘'};
 const length=5.7+power*15.7,start=r.angle-2.38*side;
 const wind=(s.weather==='wind'?1.31:s.weather==='rain'?.68:.37)*Math.cos(.24*p.time+s.seed);
 // If facing the fence, turn the projected throw toward open grass.
 for(let i=0;i<23;i++){
  const bearing=start+Math.ceil(i/2)*(i%2?-1:1)*Math.PI/11;
  const sx=r.x+.34*Math.sin(bearing)-.22*Math.cos(bearing),sz=r.z+.34*Math.cos(bearing)+.22*Math.sin(bearing);
  const f={sx,sz,angle:wrap(bearing),wind,length:one(length),duration:1.065+.92*power,start:p.time,phase:'air',picked:-1,caught:false};
  for(let q=1;q<=44;q++){
   const v=discAt(f,q/44);
   if(!lane(v.x,v.z)||!clearOfTimber(v.x,v.z,.62))break;
   if(q===44)return {...f,x:v.x,z:v.z};
  }
 }
 return {error:'离围栏或溪水远一点再抛'};
}
export function discAt(f,u){
 const t=clamp(u,0,1),ahead=f.length*(1.11*t-.11*t*t),bend=f.wind*t*t+.68*Math.sin(Math.PI*t);
 const x=f.sx+Math.sin(f.angle)*ahead+Math.cos(f.angle)*bend;
 const z=f.sz+Math.cos(f.angle)*ahead-Math.sin(f.angle)*bend;
 const elevation=heightAt(f.sx,f.sz)+1.18;
 const y=Math.max(heightAt(x,z)+.049,elevation+(heightAt(x,z)-elevation)*t+4*t*(1-t)*(.97+.048*f.length));
 return {x,y,z};
}
export function throwDisc(s,a,seat){
 const f=planThrow(s,seat,a.value,a.x??0);if(f.error)return f.error;
 const d=s.outing.dog;
 d.seat=seat;d.disc=f;d.stats??=discTallies();d.stats.throws++;
 return '';
}
export function chase(p,dt,stride){
 const d=p.dog,f=d.disc,r=p.riders[d.seat],stats=d.stats;
 const u=(p.time-f.start)/f.duration;
 if(f.phase==='return'){
  stride(p,d,r.x,r.z,8.87,dt,.27);
  if(dist(d,r)<1.44||p.time-f.picked>15){
   d.last=p.time;d.success=f.caught;d.bark=p.time;delete d.disc;
  }
  return;
 }
 const lead=discAt(f,Math.min(.94,u+.48));
 stride(p,d,u>=.87?f.x:lead.x,u>=.87?f.z:lead.z,10.68,dt,.27);
 const v=discAt(f,u),near=dist(v,d),height=v.y-heightAt(d.x,d.z);
 if(u>=1)f.phase='ground';
 const caught=u>.71&&u<1&&near<1.05&&height>.33&&height<1.73;
 if(caught||u>=1&&near<.83){
  f.phase='return';f.picked=p.time;f.caught=caught;
  stats.meters=f.length;
  if(caught){
   stats.streak++;stats.caught++;stats.record=Math.max(stats.record,f.length);
  }else stats.streak=0;
 }else if(p.time-f.start>8){
  // A mountain edge or a rider changing seats cannot strand the dog.
  stats.streak=0;d.last=p.time;d.success=false;delete d.disc;
 }
}
export function validDisc(d,time){
 const f=d.disc,s=d.stats;
 if(s!=null&&(!['throws','streak','caught'].every(k=>Number.isSafeInteger(s[k])&&s[k]>=0&&s[k]<1e8)
  ||s.caught>s.throws||s.streak>s.caught||![s.meters,s.record].every(v=>Number.isFinite(v)&&v>=0&&v<=21.5)))return false;
 if(d.last!=null&&(!Number.isFinite(d.last)||d.last>time||typeof d.success!=='boolean'||!s))return false;
 if(f===undefined)return true;
 return !!f&&!!s&&!d.tag&&typeof f.caught==='boolean'&&['air','ground','return'].includes(f.phase)&&
  ['sx','sz','x','z','angle','wind','length','start','duration','picked'].every(k=>Number.isFinite(f[k]))&&
  f.start>=0&&f.start<=time&&f.duration>=1&&f.duration<2.1&&Math.abs(f.angle)<=Math.PI&&Math.abs(f.wind)<=1.4&&
  f.length>5&&f.length<=21.5&&allowed(f.sx,f.sz)&&lane(f.x,f.z)&&dist(discAt(f,1),f)<.02;
}
