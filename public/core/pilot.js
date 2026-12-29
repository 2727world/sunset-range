import {clearance,openCrossing,gridGap,waitingAtGrid} from './crossing.js';
import {clamp} from './catalog.js';
import {wrapAngle} from './steering.js';
import {direction,joinAt,highwayStart,laneZ,laneSlope,nearestLane,sideRoads} from './highway.js';
import {custom,plannedRoads,activeLane,pathLength,headingEast,returning,atEnd,backHome,nextDrop,dockOf} from './freight.js';
import {loadingCrates,canUnload,assistOn} from './dispatch.js';
import {driveStep} from './navigation.js';

const memo=new WeakMap();
function roadPlan(r){
 const back=returning(r),trip=memo.get(r);
 if(trip?.back===back)return trip.roads;
 const roads=plannedRoads(r);memo.set(r,{back,roads});return roads;
}
const ease=t=>t<0?0:t>1?1:t*t*(3-2*t);
const laneAt=(roads,x)=>laneZ(activeLane(roads,x),x);
const target=r=>r.step<2?[joinAt(r.east),r.step?23:10.8]:dockOf(r);
const isOff=(roads,x,z)=>Math.abs(z-laneAt(roads,x))>8.67;
const signedRun=(roads,x)=>Math.sign(x)*pathLength(roads,x);
export function tripRemaining(r){
 const [x,z]=target(r);
 if(r.step<2)return Math.hypot(x-r.x,z-r.z);
 const roads=roadPlan(r);
 return Math.max(Math.hypot(x-r.x,z-r.z),Math.abs(signedRun(roads,x)-signedRun(roads,r.x)));
}
function decision(r,roads,sign){
 const forward=sign*r.x,end=sign*target(r)[0],back=returning(r);
 if(!back&&sign*(r.x-joinAt(r.east))<8)return r.east?'向左转上东线':'向右转上西线';
 for(const f of sideRoads){
  if(f.east!==r.east)continue;
  const split=back?-f.to:f.from;
  if(split>=end||split-forward>52||forward>split+14)continue;
  const needed=roads.find(q=>Math.abs(q.from-f.from)<40);
  if(!needed)return '走 07 主路';
  const delta=(back?-needed.to:needed.from)-forward;
  return (delta>8?Math.round(delta)+' m 后':'现在')+'走'+(needed.side*sign>0?'右':'左')+'岔路 '+needed.code;
 }
 return '';
}
export function wayfinding(r,speed=0){
 const [x,z]=target(r),back=returning(r),sign=direction(headingEast(r));
 const roads=roadPlan(r),left=tripRemaining(r);
 const ahead=r.x+sign*clamp(13+Math.abs(speed)*.79,13,29);
 const v=nextDrop(r);
 let point=[x,z],name=back?'返程 · 七号街收货区':(Math.min(r.stops.length,r.step-1))+'/'+r.stops.length+'  '+v.code+' '+v.name;
 let hint='';
 if(!r.step){name='牧场装货区';hint=r.busy?'固定货箱中':'按货单装车'}
 else if(r.step===1){name='七号公路路口';hint=r.east?'直行后向左转':'直行后向右转'}
 else if(atEnd(r)||backHome(r))hint=r.hot?'送餐到门口':'全部签收';
 else if(r.busy)hint=r.hot?'提取餐盒':loadingCrates(r)?'固定返程货':'交接货物';
 else if(openCrossing(r)){
  const gap=gridGap(r);
  hint=waitingAtGrid(r)?'礼让牛群 · 计时已停':Math.ceil(gap)+' m 牧道 · 提前制动';
 }else if(canUnload(r))hint=r.parked?r.hot?'停稳 · 提餐下车':(returning(r)||r.step>=r.stops.length+1?'停稳 · 可以卸货':'核对货签'):'制动停车';
 else if(isOff(roads,r.x,r.z)&&Math.abs(r.x)>highwayStart){
  hint='偏离线路 · 脱困可回岔口';
  point=[r.x,laneAt(roads,r.x)];
 }else if((x-r.x)*sign<-.64)hint='已驶过 · 倒回或脱困';
 else if(left<35)hint=back?'靠右进蓝框':'靠右进黄框';
 else{
  point=[ahead,laneAt(roads,ahead)];
  const bend=(point[1]-laneAt(roads,r.x))*sign;
  hint=decision(r,roads,sign)||(Math.abs(bend)>6?(bend>0?'前方右弯':'前方左弯'):'沿标线前行');
 }
 const a=Math.atan2(point[0]-r.x,point[1]-r.z)-r.angle;
 return {name,hint,left,angle:-Math.PI/2-a};
}

// Follow a look-ahead target with a curvature-limited steering rack.
// The driver still presses the accelerator and brakes at the painted
// handoff. Steering or reversing overrides the assist immediately.
export function guidance(r,v,speed){
 const roads=roadPlan(r),sign=direction(headingEast(r)),x=v.x,z=v.z;
 const run=(x-joinAt(r.east))*sign;
 if(r.step<2)return {limit:6.68,course:0};
 const [stop,bay]=dockOf(r);
 const gap=sign*(stop-x);
 const start=!returning(r)&&run<9;
 const here=activeLane(roads,x),mid=laneZ(here,x);
 const error=z-mid;
 if(!start&&Math.abs(error)>8.67||gap< -2.68)return null;
 const slope=laneSlope(here,x);
 const get=x0=>{
  const line=laneAt(roads,x0);
  const on=returning(r)?1:ease((x0-joinAt(r.east))*sign/19);
  const stopBlend=ease(1-Math.abs(stop-x0)/21);
  return line+sign*(1.48*on*(1-stopBlend)+Math.abs(bay-laneAt(roads,stop))*stopBlend);
 };
 const next=(m,n=0)=>laneSlope(activeLane(roads,x+sign*(m+n)),x+sign*(m+n));
 let limit=16;
 // Look for the *next* bend before entering it. Sharp elbows are safe
 // at a light throttle even on the gravel roads in a full truck.
 if(start)limit=6.5;
 else if(gap<24)limit=clamp(2.78+Math.max(0,gap-3.25)*.57,2.78,14.6);
 else{
  for(const dist of [0,5,10,15,20]){
   const u=next(dist,-3),w=next(dist,3);
   const k=Math.abs(w-u)/(6*Math.pow(1+.25*(u+w)**2,1.5));
   if(k>.018)limit=Math.min(limit,Math.sqrt(5.76/k)+dist*.144);
  }
 }
 const aim=start?5.92:clamp(2.36+speed*.378,3.1,8.9);
 const bias=start?0:clamp((z-get(x))*slope/(1+slope*slope),-2.71,2.71);
 const point=x+bias+sign*aim/Math.hypot(1,slope);
 const goal=get(point);
 const course=Math.atan2(point-x,goal-z);
 return {limit,course};
}
export function vehicleStep({t,speed,move,dt,animals=[],route,fuel,locked}){
 const r=move.right||0;
 const throttle=locked||move.brake?0:move.forward||0;
 const x=t.x,outer=Math.abs(x)>highwayStart;
 const lane=nearestLane(x,t.z),lateral=Math.abs(t.z-laneZ(lane,x));
 const pilot=custom(route)&&assistOn(route)&&!locked&&Math.abs(r)<.115&&throttle>=0&&speed>=0&&
  guidance(route,t,speed);
 let limit=outer?(lateral>4.4?8:16):13;
 if(pilot)limit=Math.min(limit,pilot.limit);
 // Do not slam from highway to driveway speed in a single integration step.
 const ceiling=pilot?Math.max(limit,speed-dt*8.5):limit;
 speed=locked?0:clamp(speed+dt*(fuel>0?throttle*7:0),-6,ceiling)*Math.exp(-dt*(move.brake?8:throttle?.28:1.41));
 const magnitude=Math.abs(speed),turn=outer?1.16:1.59;
 const maxTurn=Math.min(turn,magnitude*.256)*dt;
 let q=-r*Math.sign(speed)*maxTurn;
 if(pilot){
  const angle=wrapAngle(pilot.course-t.angle);
  q=clamp(4.32*angle*dt,-maxTurn,maxTurn);
 }else if(!r&&lateral<7&&magnitude>1){
  const a=t.angle-Math.atan2(1,laneSlope(lane,x));
  const deviation=a-Math.round(a/Math.PI)*Math.PI;
  if(Math.abs(deviation)<(outer?.24:.32))q=-deviation*Math.min(1,dt*(outer?1.65:6.4));
 }
 const result=driveStep(t,speed*dt,q,animals);
 return clearance(route,t,{...result,speed,steer:maxTurn?-q/maxTurn*Math.sign(speed):0});
}
