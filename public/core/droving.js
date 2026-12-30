import {near,grounds,dist,waypoint,mouth,creek} from './range.js';
import {highlands,highland,byField,grassAt,bestGrazing,pastureUnits,besidePool,poolEdge} from './country.js';
import {station,porchPoint} from './outposts.js';
import {tend} from './herd.js';
const boarding=r=>['up','down'].includes(r.horse?.mode);
import {roll,clamp} from './catalog.js';

// A visit is a detour, not a request to turn the herd out at the
// caller's home. Encode it in the existing saved / replicated route.
// Deliberately choosing a field or stopping the drive replaces it.
export const visiting=route=>typeof route==='string'&&route.startsWith('visit:')?highland(route.slice(6)):undefined;
export const driveField=route=>visiting(route)||highland(route);

export const grazeNeed=c=>c.fed?0:c.age<6?3.3:6.2;
export function travelTo(p,r,seat,a){
 if(p.opened==null)return '拉开门闩，再选放牧路线';
 const f=highland(a.id);
 const approach=f&&a.task==='pump'?{x:f.wind.x+Math.sign(f.pool.x-f.wind.x)*3.96,z:f.wind.z}:null;
 const visit=f&&a.task==='visit';
 const porch=f&&(visit||a.task==='porch')?porchPoint(station(f),seat):null;
 const goal=porch|| (a.id==='home'?waypoint(p,seat,'gate'):f&&(approach|| (a.task==='pool'?f.pool:f)));
 if(!goal)return '没有找到这条牧道';
 const waiting=boarding(r)||r.horse?.mode==='call';
 // Do not park several mounts across the line from pasture to water.
 // Leave a fan of clear approaches, with the horses on the dry side.
 const team=f&&goal===f&&p.riders.filter(Boolean).length>1;
 const ang=team?Math.atan2(f.z-f.pool.z,f.x-f.pool.x)+(seat-1.5)*.416:seat*Math.PI*.5+.29;
 const offset=porch?0:team?17.46:approach?1.18:f?1.53:0;
 const x=goal.x+offset*Math.cos(ang),z=goal.z+offset*Math.sin(ang);
 delete r.cut;delete r.hay;delete r.camp;
 Object.assign(r,{drove:visit?'visit:'+f.id:a.id,free:false,rest:false,heading:null,pace:0,call:p.time});
 if(waiting)r.horse.route={x,z};
 else {r.tx=x;r.tz=z}
 for(const v of p.herd)if(v.leader===seat){v.parked=v.missed=v.waiting=false}
 return '';
}
// Trot just ahead of the last calf instead of losing a hundred metres on
// steep country. Riders can still spur or steer out of the line at any time.
export function drivePace(p,r){
 if(!r.drove||r.free||r.pace||r.heading!=null||r.z>mouth-2)return;
 const leader=p.riders.indexOf(r);
 const far=p.herd.reduce((n,v)=>v.leader!==leader||v.parked||v.missed?n:Math.max(n,dist(r,v)),0);
 const mount=r.horse?.mode==='ride';
 const spread=p.herd.length>10?13:p.herd.length>5?10:8;
 let speed=clamp((mount?3.84:3.37)-Math.max(0,far-spread)*.32,1.91,mount?3.84:3.37);
 // Riding the same leg in separate strings should not put a fast adult
 // eighty metres ahead of a partner with a young calf. Leave unrelated
 // journeys, a different windmill destination and free riders alone.
 const left=Math.hypot(r.tx-r.x,r.tz-r.z);
 for(const q of p.riders){
  if(!q||q===r||q.drove!==r.drove||q.free||q.rest||q.pace||q.heading!=null||Math.hypot(q.tx-r.tx,q.tz-r.tz)>16)continue;
  const gap=Math.hypot(q.tx-q.x,q.tz-q.z)-left;
  if(gap>6)speed=Math.min(speed,Math.max(1.36,3.74-(gap-6)*.27));
 }
 return speed;
}
export function releaseTarget(s,v,c){
 const f=byField(v.field),here=grassAt(v);
 if(v.ate&&f)return f;
 if(!v.ate&&here&&pastureUnits(s,here.field)>=grazeNeed(c))return here;
 if(!v.ate)return bestGrazing(s,v,grazeNeed(c));
}
// A leader reaches the centre of a parcel. Animals fan out, eat, then
// find their own place along the water's edge. No four-legged teleport.
export function countryTarget(s,p,r,v,c,site,a,i){
 if(!v.visited)return;
 const free=!!site;
 const stop=!free&&visiting(r.drove);
 if(stop){
  // Wait on the meadow side of the porch. Keep both the path to the
  // speaker and the spot where the player turns round clear.
  const t=station(stop);
  if(dist(r,t)>22)return;
  const u=Math.sin(t.yaw),w=Math.cos(t.yaw);
  const ahead=16+(i%3)*3.18,side=(i-(p.herd.length-1)/2)*Math.min(2.96,25/p.herd.length);
  return {x:t.x+u*ahead+w*side,z:t.z+w*ahead-u*side};
 }
 const f=free?highland(site):highland(r.drove);
 if(!f||!free&&dist(r,f)>f.r-.5&&dist(r,f.wind)>12.5&&dist(r,f.pool)>10&&dist(r,station(f))>24)return;
 const {pool}=f;
 const toWater=!free&&dist(r,pool)<6&&(v.ate||p.walk||!v.drank)||
   !v.drank&&(v.ate||p.walk||c.water<30||s.weather==='heat'||pastureUnits(s,f.field)<grazeNeed(c));
 // Allocate a place on the near half-circle for each ear tag.
 if(toWater){
  const bearing=Math.atan2(f.x-pool.x,f.z-pool.z);
  const angle=bearing+((i*17)%p.herd.length-(p.herd.length-1)*.5)*Math.min(.72,4.94/p.herd.length);
  const d=poolEdge(pool,pool.x+Math.sin(angle),pool.z+Math.cos(angle))+.12;
  return {x:pool.x+d*Math.sin(angle),z:pool.z+d*Math.cos(angle),pool};
 }
 const spread=5.7+Math.sqrt(i/p.herd.length)*7.4;
 const angle=a+(v.ate||p.walk?Math.floor(p.time*(.036+.022*roll(v.id*143))+roll(v.id*87)*4)*.77:0);
 return {x:f.x+Math.sin(angle)*spread,z:f.z+Math.cos(angle)*spread};
}
export function fieldAt(v){
 if(near(v,grounds.east))return 0;
 if(near(v,grounds.west))return 1;
 return grassAt(v)?.field??-1;
}
export const springBank=v=>Math.abs(v.z-grounds.spring.z)<12.9&&v.x>creek(v.z)-2.27;
export const drinkingPlace=v=>springBank(v)||!!besidePool(v);
export const stockCount=s=>s.feedStock+s.farm.hay;
export const hayRange=10;
export function hayNet(s,p,r,seat){
 if(p.walk)return '散步时不补饲，开门放牧时可展开草网';
 if(p.opened==null||r.z>mouth-3)return '走出木门，在草场一起停下再铺草';
 if(boarding(r))return '等站稳再展开草网';
 if(!p.herd.some(v=>v.leader===seat&&!v.ate))return '你带的牛都已饱腹';
 if(!stockCount(s))return '没有备用干草，打开牧区图选一片还有草的地';
 const sign=Math.sin(r.angle);
 const x=clamp(r.x+3*sign,-381,creek(r.z)-6),z=clamp(r.z+3*Math.cos(r.angle),-353,14);
 delete r.cut;delete r.drove;
 r.hay={x,z};r.free=r.rest=false;r.call=p.time;r.tx=r.x;r.tz=r.z;r.heading=null;
 for(const v of p.herd)if(v.leader===seat)v.missed=v.parked=false;
 return '';
}
export function eatHay(s,p,r,v,c,dt){
 if(!r.hay||v.ate||p.walk||!stockCount(s)||!v.visited||dist(v,r.hay)>hayRange)return false;
 if(v.plot!==-2){v.plot=-2;v.graze=0}
 if(v.speed>.66)return true;
 v.munch=true;
 v.graze=Math.min(1,v.graze+dt/4.25);
 if(v.graze<1)return true;
 if(tend(s,c,'feed','hay'))return false;
 v.ate=true;v.field=-2;v.forageX=v.x;v.forageZ=v.z;
 s.today.fed++;p.hayFed=(p.hayFed||0)+1;
 return true;
}
export const countryCheck=(v,p)=>(v.camp===undefined||!!highland(v.camp))&&(v.drove===undefined||v.drove==='home'||!!driveField(v.drove))&&
 (v.hay===undefined||!p.walk&&Number.isFinite(v.hay?.x)&&Number.isFinite(v.hay.z)&&
   v.hay.x>=-381&&v.hay.x<=24&&v.hay.z>=-353&&v.hay.z<=14);
export const plotNumber=j=>Number.isInteger(j)&&j>=-2&&j<highlands.length+2;
