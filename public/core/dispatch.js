import {scheduleCrossing,validCrossing,moveTraffic,courteous,waitingAtGrid} from './crossing.js';
import {clamp} from './catalog.js';
import {flow} from './accounts.js';
import {communityWork} from './community.js';
import {joinAt,direction,nearestLane,laneZ,countyNorth,countySouth,highwayStart,onCounty} from './highway.js';
import {possible,arrange,issue,plan,premium,depot,loadCount,custom,completed,customOrders,
 doneStep,atEnd,collecting,returning,backHome,nextDrop,finalDepot,dockOf,cargoNow,carries,dropCount} from './freight.js';

export const fuelRate=.014,transferTime=1.65,stopRadius=3.65;
export const assistOn=r=>!r.manual;
export function dispatch(s,key){
 if(typeof key!=='string'||key.length>42)return '请选择货运地址';
 const request=key.split('.');
 if(s.state!=='ranch'||s.today.load||s.today.route||s.outing)return '先完成手上的工作';
 const error=issue(s,request);
 if(error)return error;
 const stops=arrange(request),{need}=plan(stops);
 if(s.fuel<need)return '这趟建议至少带 '+need+' 升油，请先加油';
 launch(s,stops);return '';
}
export function launch(s,stops,hot=false){
 const east=depot(stops[0]).east;
 s.today.route={v:3,east,stops,step:0,x:joinAt(east),z:10.8,angle:0,elapsed:0,start:s.minute,
  parked:true,busy:0,cargo:0,bumps:0,metres:0,litres:0,coolant:0,temperature:3.2,chiller:false,
  condition:100,grade:[],manual:false};
 if(hot)Object.assign(s.today.route,{hot:true,step:1,cargo:1,temperature:76,steam:16,vent:false});
 scheduleCrossing(s,s.today.route);
}
function atDock(r){
 const [x,z]=dockOf(r);
 return Math.hypot(r.x-x,r.z-z)<stopRadius;
}
export const travelling=r=>r.step>=2&&r.step<doneStep(r)||returning(r)&&!backHome(r);
export const loadingCrates=r=>!r.step||collecting(r);
export const canUnload=r=>travelling(r)&&atDock(r);
export function beginTransfer(r,id){
 if(r.busy>0||!r.parked||atEnd(r)||collecting(r)||backHome(r))return '停稳后再装卸';
 if(r.step&&!canUnload(r))return '把车开进收货区';
 if(r.step>=2&&!returning(r)){
  const destination=nextDrop(r);
  if(id==null&&r.step<doneStep(r)-1)return '核对收货牌，选下方对应的货签';
  if(id!=null&&id!==destination.id)return '这箱给另一家，核对一下货签';
 }
 r.busy=transferTime;
 return '';
}
export function takeReturn(s,r){
 if(r.hot)return '先把餐点交到客人手里';
 if(!atEnd(r)||!r.parked||r.busy||!atDock(r))return '先把最后一份货交完';
 if(s.fuel<plan(r.stops).needBack)return '余油不够跑回程，直接签收吧';
 r.step++;r.busy=transferTime;return '';
}
export function compressor(s,r){
 if(r.hot){
  if(atEnd(r)||r.busy)return '餐盒已离开保温袋';
  r.vent=!r.vent;return '';
 }
 if(!custom(r)||!carries(r,'chill'))return '货斗里没有冷藏品';
 if(!r.chiller&&s.fuel<.1)return '汽油不够制冷';
 r.chiller=!r.chiller;
 return '';
}
// Each receiver grades its own consignment as it arrives. Cold air,
// sharp steering at speed and the dirt shoulder have different costs.
function condition(s,r,dt,speed,turn,hit){
 if(r.hot){
  // Warm bread traps steam. A short vent saves the crust, leaving the
  // flap open on a cold drive costs heat. A livestock stop is neutral.
  if(waitingAtGrid(r))return;
  const breeze=({heat:.77,wind:1.23,rain:1.12,frost:1.31})[s.weather]??1;
  r.temperature=Math.max(20,r.temperature-breeze*(r.vent?.41:.092)*dt);
  r.steam=clamp(r.steam+dt*(r.vent?-5.9:1.84));
  r.condition=clamp(r.condition-dt*Math.max(0,r.steam-67)*.077-(hit?9:0));
  return;
 }
 if(carries(r,'chill')){
  const burn=r.chiller?Math.min(dt*.037,s.fuel):0;
  s.fuel-=burn;r.coolant+=burn;r.litres+=burn;
  const air={heat:.192,wind:.1,rain:.079,frost:-.014,clear:.122}[s.weather]??.122;
  r.temperature=clamp(r.temperature+dt*air-10.31*burn,1.48,32);
  if(s.fuel<.015||r.temperature<=1.51)r.chiller=false;
 }
 if(carries(r,'glass')){
  const lane=nearestLane(r.x,r.z);
  const shoulder=Math.abs(r.z-laneZ(lane,r.x))>4.26;
  const g=dt>.0001?Math.abs(turn*speed/dt):0;
  const shake=Math.max(0,g-6.6)*1.26+(shoulder?Math.max(0,Math.abs(speed)-6)*2.7:0);
  r.condition=clamp(r.condition-(hit?18:0)-Math.min(20,shake)*dt);
 }
}
export const mealGrade=r=>Math.round(clamp(100-(100-r.condition)*.44-Math.max(0,60-r.temperature)*3));
function grade(r){
 if(r.hot)return mealGrade(r);
 const kind=nextDrop(r).kind;
 if(kind==='glass')return Math.round(r.condition);
 if(kind==='chill')return Math.round(clamp(100-Math.max(0,r.temperature-8)*13));
 const p=plan(r.stops);
 return Math.round(clamp(100-Math.max(0,r.elapsed-p.limit)*3));
}
export function packageStep(s,r,dt,speed,travel,hardHit,turn){
 if(backHome(r))return 'park';
 if(atEnd(r))return '';
 const crossing=moveTraffic(r,dt);
 if(r.step&&!r.busy){
  if(!waitingAtGrid(r))r.elapsed+=dt;
  if(!returning(r))condition(s,r,dt,speed,turn,hardHit);
 }
 r.metres+=Math.abs(travel);r.litres+=Math.abs(travel)*fuelRate;
 if(r.busy){
  const shifted=r.step?!atDock(r):Math.hypot(r.x-joinAt(r.east),r.z-10.8)>.08;
  if(!r.parked||shifted){
   r.busy=0;
   if(collecting(r))r.step--;
   return 'retry';
  }
  r.busy=Math.max(0,r.busy-dt);
  if(r.busy>0)return '';
  if(!r.step){r.step=1;r.cargo=loadCount(r.stops);return 'loaded'}
  if(collecting(r)){
   const dock=finalDepot(r);
   r.step++;r.cargo=4;r.x=dock.x;r.z=dock.bay;r.angle=-direction(r.east)*Math.PI/2;
   return 'homebound';
  }
  if(returning(r)){r.cargo=0;r.step++;return 'park'}
  r.grade.push(grade(r));r.cargo-=dropCount(r);r.step++;
  if(!carries(r,'chill'))r.chiller=false;
  if(atEnd(r)){
   r.outbound=r.elapsed;r.outMetres=r.metres;
   return r.hot?'doorstep':'offerBack';
  }
  return 'receipt';
 }
 if(crossing)return crossing;
 if(hardHit){r.bumps=Math.min(3,r.bumps+1);return 'bump'}
 if(r.step===1&&Math.hypot(r.x-joinAt(r.east),r.z-23)<6.1){r.step=2;return 'turn'}
 return '';
}
export function dispatchFare(r,s){
 const {base,limit,returnPay}=plan(r.stops);
 const prompt=(r.outbound??r.elapsed)<=limit?16:0,smooth=6*(3-r.bumps);
 const care=Math.round(r.grade.reduce((sum,n)=>sum+n,0)*.08);
 const back=backHome(r)?returnPay:0,priority=s?premium(s,r.stops):0;
 return {pay:base+prompt+smooth+care+back+priority,base,prompt,smooth,care,back,priority,limit};
}
export function settleDispatch(s,r){
 if(r.hot)return '这是热餐，交餐后再结算';
 if(!(atEnd(r)||backHome(r))||!r.parked||r.cargo||r.busy||!atDock(r)||r.grade.length!==r.stops.length)return '还没交完这趟货';
 const fare=dispatchFare(r,s);
 const item=finalDepot(r).back;
 const qty=backHome(r)?Math.max(0,Math.min(4,100-s.stock[item])):0;
 s.stock[item]+=qty;
 const f=s.today.freight={...fare,stops:r.stops.slice(),grade:r.grade.slice(),item,qty,v:3,
  east:r.east,metres:Math.round(r.metres),seconds:Math.ceil(r.elapsed),outbound:Math.ceil(r.outbound),litres:Math.round(10*r.litres)/10};
 if(courteous(r)){
  f.yielded=true;
  s.rep=clamp(s.rep+1);
  communityWork(s,'tom','crossing');
 }
 (s.today.dispatches??=[]).push(f);
 for(const id of r.stops)communityWork(s,depot(id).who,'delivery');
 if(backHome(r))communityWork(s,'ray','delivery');
 s.today.job=true;s.today.route=null;flow(s,'freight',f.pay);
 s.totals.drops=(s.totals.drops||0)+f.stops.length;
 if(backHome(r))s.totals.returns=(s.totals.returns||0)+1;
 return '';
}
const nonnegative=v=>Number.isFinite(v)&&v>=0;
const grades=a=>Array.isArray(a)&&a.every(k=>Number.isInteger(k)&&k>=0&&k<=100);
const isOrder=r=>possible(r.stops)&&arrange(r.stops).every((id,i)=>r.stops[i]===id)&&r.east===depot(r.stops[0]).east;
export function validDispatch(r){
 if(r.hot!==undefined&&(r.hot!==true||r.stops?.length!==1||r.step<1||r.step>3||
  r.temperature<20||typeof r.vent!=='boolean'||!nonnegative(r.steam)||r.steam>100||r.coolant!==0||
  atEnd(r)&&r.grade?.[0]!==mealGrade(r)))return false;
 if(!isOrder(r)||!validCrossing(r)||typeof r.manual!=='boolean'||typeof r.chiller!=='boolean'||r.chiller&&!carries(r,'chill')||
    r.step>doneStep(r)+3||r.z<countyNorth||r.z>countySouth||r.cargo!==cargoNow(r)||!grades(r.grade)||
    r.grade.length!==Math.min(r.stops.length,Math.max(0,r.step-2))||r.temperature<1.47||r.temperature>(r.hot?76:32)||r.condition>100||
    ![r.temperature,r.condition,r.coolant,r.start].every(nonnegative)||r.start>1260||
    Math.abs(r.litres-r.coolant-r.metres*fuelRate)>.0001)return false;
 if(Math.abs(r.x)>highwayStart&&!onCounty(r.x,r.z))return false;
 if(!r.step)return r.parked&&r.elapsed===0&&r.metres===0&&Math.hypot(r.x-joinAt(r.east),r.z-10.8)<.01;
 if(r.step>=doneStep(r)){
  if(![r.outbound,r.outMetres].every(nonnegative)||r.outbound>r.elapsed||r.outMetres>r.metres)return false;
 }else if(r.outbound!==undefined||r.outMetres!==undefined)return false;
 if(collecting(r)&&!r.busy||(atEnd(r)||backHome(r))&&r.busy)return false;
 if(r.busy||atEnd(r)||backHome(r))return r.parked&&r.step!==1&&atDock(r);
 return true;
}
export function validDispatchBook(s){
 const orders=s.today.dispatches,r=s.today.route?.hot?null:s.today.route,f=s.today.freight;
 if(['returns','drops'].some(k=>s.totals[k]!==undefined&&(!Number.isSafeInteger(s.totals[k])||s.totals[k]<0)))return false;
 if(orders===undefined)return !custom(f)&&(!custom(r)||!s.today.job);
 if(!s.today.job||!Array.isArray(orders)||orders.length<1||orders.length>2||!custom(f)||r&&!custom(r))return false;
 const list=completed(s);
 if(list.length>3||new Set(list).size!==list.length)return false;
 if(r&&(orders.length>1||!custom(r)||list.length+r.stops.length>3||r.stops.some(id=>list.includes(id))))return false;
 const valid=q=>custom(q)&&isOrder(q)&&(q.yielded===undefined||q.yielded===true)&&grades(q.grade)&&q.grade.length===q.stops.length&&
  ['pay','metres','seconds','outbound','litres','base','prompt','smooth','back','priority','care','qty','limit'].every(k=>nonnegative(q[k]))&&
  q.item===finalDepot(q).back&&Number.isInteger(q.qty)&&q.qty<=4&&(q.back>0||q.qty===0)&&q.seconds>=q.outbound&&
  q.base===plan(q.stops).base&&q.limit===plan(q.stops).limit&&q.priority===premium(s,q.stops)&&
  (!q.back||q.back===plan(q.stops).returnPay)&&q.prompt===(q.outbound<=q.limit?16:0)&&
  [0,6,12,18].includes(q.smooth)&&q.care===Math.round(q.grade.reduce((n,v)=>n+v,0)*.08)&&
  q.pay===q.base+q.prompt+q.smooth+q.back+q.priority+q.care;
 const last=orders.at(-1);
 return orders.every(valid)&&valid(f)&&f.stops.join('.')===last.stops.join('.')&&f.pay===last.pay;
}
