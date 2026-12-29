import {tripRemaining,wayfinding} from './pilot.js';
import {communityWork} from './community.js';
import {beginTransfer,dispatch,dispatchFare,packageStep,settleDispatch,validDispatch,canUnload,fuelRate,transferTime,stopRadius} from './dispatch.js';
import {custom,atEnd,backHome,dockOf} from './freight.js';
import {flow} from './accounts.js';
import {clamp} from './catalog.js';
import {trip,joinAt,direction,chainage,roadZ,routeLength,streetLimit,bay,countyNorth,countySouth} from './highway.js';

export {fuelRate,transferTime,stopRadius};
export const fuelNeeded=e=>Math.ceil(routeLength(e)*fuelRate*1.18);
export const legacy=r=>r.v==null;
export function startHaul(s,choice){
 if(s.today.load)return '装车委托正在进行，先去交接或清空货斗';
 if(choice!=null&&!['east','west'].includes(choice))return dispatch(s,choice);
 if(s.state!=='ranch'||s.today.job||s.today.route||s.minute>1260)return '今天没有新的送货委托';
 const east=choice?choice==='east':s.day%2===1,need=fuelNeeded(east);
 if(s.fuel<need)return '这条路线建议至少带 '+need+' 升油，请先给皮卡加油';
 s.today.route={v:2,east,step:0,x:joinAt(east),z:10.8,angle:0,elapsed:0,start:s.minute,
  parked:true,busy:0,cargo:0,bumps:0,metres:0,litres:0};
 return '';
}
export function targetOf(r){
 if(custom(r)&&r.step>=2)return dockOf(r);
 if(legacy(r))return r.step?[r.east?44:-49,23]:[joinAt(r.east),23];
 return r.step<2?[joinAt(r.east),r.step?23:10.8]:bay(r.east,Math.min(1,r.step-2));
}
export function distance(r){
 const [x,z]=targetOf(r);
 return Math.hypot(r.x-x,r.z-z);
}
export function remaining(r){
 if(custom(r))return tripRemaining(r);
 if(legacy(r)||r.step<2)return distance(r);
 const [x]=targetOf(r);
 return Math.max(distance(r),Math.abs(chainage(x)-chainage(r.x)));
}
export const loading=r=>!legacy(r)&&(r.busy>0||!r.step||(custom(r)?atEnd(r)||backHome(r):r.step===4));
export const atBay=r=>custom(r)?canUnload(r):r.step>=2&&r.step<4&&distance(r)<stopRadius;
// The first job starts in the yard with an empty bed. All transfers need
// a deliberate interaction while stationary. No frame tick awards money.
export function transferHay(s,id){
 const r=s.today.route;
 if(custom(r))return beginTransfer(r,id);
 if(!r||legacy(r)||r.busy>0||r.step===4)return '当前无法装卸';
 if(r.step&&!atBay(r))return '先把车开进收货区';
 if(!r.parked)return '刹车停稳再卸货';
 r.busy=transferTime;
 return '';
}
export function haulStep(s,x,z,heading,speed,dt,travel=0,hardHit=false){
 const r=s.today.route;
 if(!r||![x,z,heading,speed,dt,travel].every(Number.isFinite))return '';
 const a=heading-r.angle,turn=Math.atan2(Math.sin(a),Math.cos(a));
 r.x=clamp(x,-streetLimit(-1),streetLimit(1));r.z=clamp(z,countyNorth,countySouth);r.angle=heading;
 r.parked=Math.abs(speed)<.85;
 if(legacy(r)){
  r.elapsed+=Math.max(0,dt);
  if(!r.step&&distance(r)<5.8){r.step=1;return 'turn'}
  return r.step===1&&distance(r)<5.1&&r.parked?'park':'';
 }
 const delta=clamp(dt,0,.5);
 if(custom(r))return packageStep(s,r,delta,speed,travel,hardHit,turn);
 if(r.step===4)return 'park';
 if(r.step&&r.busy===0)r.elapsed+=delta;
 r.metres+=Math.abs(travel);r.litres+=Math.abs(travel)*fuelRate;
 if(r.busy){
  if(!r.parked||distance(r)>=stopRadius){r.busy=0;return 'retry'}
  r.busy=Math.max(0,r.busy-delta);
  if(r.busy>0)return '';
  if(!r.step){r.cargo=8;r.step=1;return 'loaded'}
  r.cargo-=4;r.step++;
  return r.step===4?'park':'receipt';
 }
 if(hardHit){r.bumps=Math.min(3,r.bumps+1);return 'bump'}
 if(r.step===1&&distance(r)<6.1){r.step=2;return 'turn'}
 return '';
}
export function freight(r,s){
 if(custom(r))return dispatchFare(r,s);
 if(legacy(r))return {pay:r.elapsed<=75?96:78};
 const road=trip(r.east),prompt=r.elapsed<=road.limit?18:0,smooth=6*(3-r.bumps);
 return {pay:road.base+prompt+smooth,prompt,smooth,base:road.base};
}
export function endHaul(s){
 const r=s.today.route;
 if(custom(r))return settleDispatch(s,r);
 if(!r||!r.parked||(legacy(r)?r.step!==1||distance(r)>=5.1:r.step!==4||r.cargo!==0||r.busy||distance(r)>=stopRadius))return '请在最后一站停稳并卸完货';
 const fare=freight(r);
 if(!legacy(r))s.today.freight={...fare,east:r.east,metres:Math.round(r.metres),seconds:Math.ceil(r.elapsed),litres:Math.round(10*r.litres)/10};
 if(!legacy(r))communityWork(s,r.east?'ray':'tom','delivery');
 s.today.job=true;s.today.route=null;flow(s,'freight',fare.pay);
 return '';
}
export function navigation(r,speed=0){
 if(custom(r))return wayfinding(r,speed);
 const d=direction(r.east),road=trip(r.east),[x,z]=targetOf(r);
 const left=remaining(r);
 let name,point=[x,z],hint='';
 if(legacy(r))name=r.step?(r.east?'东边货站':'西边货站'):'公路路口';
 else if(!r.step){name='牧场装货区';hint=r.busy?'正在装车':'装上 8 捆干草'}
 else if(r.step===1){name=r.east?'路口左转 · 向东':'路口右转 · 向西';hint='先直行'}
 else{
  name=(Math.min(2,r.step-1))+'/2  '+road.stops[Math.min(1,r.step-2)][1];
  if(r.busy)hint='正在卸货';
  else if(atBay(r))hint=r.parked?'停稳 · 可以卸货':'制动停车';
  else if((x-r.x)*d<-1)hint='已驶过 · 倒车或脱困';
  else if(left<38)hint='靠右驶入黄框';
  else{
   const ahead=r.x+d*Math.max(20,Math.abs(speed)*2.5);
   const delta=(roadZ(ahead)-roadZ(r.x))*d;
   hint=Math.abs(delta)>6?(delta>0?'前方右弯':'前方左弯'):'沿公路行驶';
   point=[ahead,roadZ(ahead)];
  }
 }
 const a=Math.atan2(point[0]-r.x,point[1]-r.z)-r.angle;
 return {name,hint,left,angle:-Math.PI/2-a};
}
export function validRoute(r){
 if(!r||typeof r!=='object'||Array.isArray(r)||typeof r.east!=='boolean'||
  ![r.x,r.z,r.angle,r.elapsed].every(Number.isFinite)||Math.abs(r.angle)>1e8||r.elapsed<0||
  !Number.isInteger(r.step)||r.step<0)return false;
 if(legacy(r))return r.step<=1&&Math.abs(r.x)<=63&&r.z>=-30&&r.z<=36;
 if(Math.abs(r.x)>streetLimit(r.x)||r.z<countyNorth||r.z>countySouth||typeof r.parked!=='boolean'||
  ![r.busy,r.metres,r.litres].every(v=>Number.isFinite(v)&&v>=0)||
  r.busy>transferTime||!Number.isInteger(r.bumps)||r.bumps<0||r.bumps>3)return false;
 if(custom(r))return validDispatch(r);
 if(r.v!==2||r.step>4||r.cargo!==[0,8,8,4,0][r.step])return false;
 if((r.busy||r.step===4)&&(!r.parked||distance(r)>=stopRadius||r.step===1))return false;
 if(r.step===4&&r.busy)return false;
 return !!r.step||distance(r)<.01;
}
