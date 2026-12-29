import {trip,joinAt,link,withinLink,branchValue,chainage,roadZ,laneZ,laneSlope,direction,nearestLane} from './highway.js';

// Outbound waybills are sequences of signed addresses. Store IDs, never
// prices or coordinates supplied by a client. Sort into driving order.
export const products={
 chill:{label:'冷藏',icon:'Snowflake',color:0x458c9c,note:'到站不高于 8°C。开制冷会额外耗油。'},
 glass:{label:'易碎',icon:'Package',color:0xb95832,note:'进弯前松油门。急转、冲出柏油路和碰撞会损伤货物。'},
 mail:{label:'快件',icon:'Send',color:0xd69632,note:'按时送达有加成。多站车到站核对收货标签。'}
};
const point=(id,code,x,road,name,sign,freight,kind,who,amount,back,landmark)=>{
 const f=link(road),z=laneZ(f,x),east=x>0;
 return {id,code,x,z,east,road,name,sign,freight,kind,who,amount,back,landmark,bay:z+direction(east)*4.87};
};
const original=(east,i)=>trip(east).stops[i];
export const depots=[
 point('cream','D1',201,'dairy','白桦乳站','BIRCH DAIRY','牛奶样品','chill','jo',2,'cheddar','dairy'),
 point('apple','A2',236,'cider','蜜苹果园','CIDER FARM','玻璃果汁瓶','glass','sam',3,'tomato','apple'),
 point('pine','P3',...pack(true,0),'山民邮件','mail','mae',2,'salad','grain'),
 point('scope','S4',646,'alpine','松岭天文台','SKY WATCH','光学镜片','glass','ida',2,'sesame','sky'),
 point('lodge','L5',734,'alpine','山脊旅舍','SUMMIT INN','冷藏鲜奶','chill','sam',2,'cheddar','inn'),
 point('horse','H6',...pack(true,1),'马场药箱','chill','jo',2,'sesame','horses'),
 point('stone','Q1',-187,'mine','雾峡采石场','GREY QUARRY','发动机零件','mail','ben',3,'onion','quarry'),
 point('clay','K2',-208,'kiln','河湾陶坊','RIVER KILN','釉面陶器','glass','lyn',2,'sesame','kiln'),
 point('wind','W3',...pack(false,0),'冷藏种苗','chill','tom',2,'salad','grain'),
 point('chapel','C4',-451,'mesa','琥珀礼堂','AMBER HALL','庆典挂灯','glass','lyn',2,'tomato','hall'),
 point('rodeo','R5',-597,'mesa','西部竞技场','RODEO PARK','赛事包裹','mail','ray',3,'onion','rodeo'),
 point('rock','F6',...pack(false,1),'牧场鲜乳','chill','tom',2,'cheddar','cattle')
];
function pack(east,i){
 const [x,name,sign]=original(east,i);
 return [x,null,name,sign];
}
const places=new Map(depots.map(d=>[d.id,d]));
export const depot=id=>places.get(id);
export const branchSites=depots.filter(v=>v.road);
export const foodName={cheddar:'切达芝士',sesame:'芝麻包',salad:'沙拉',onion:'洋葱',tomato:'番茄'};
export const returnBay=east=>east?[20.1,17.92]:[-19.6,27.91];
export const custom=r=>r?.v===3;
export const dispatchLimit=3;
export const loadCount=stops=>stops.reduce((n,id)=>n+depot(id).amount,0);
export const customOrders=s=>s.today.dispatches||[];
export const completed=s=>customOrders(s).flatMap(a=>a.stops);
// The same branch may have two receivers. Taking opposite arms of
// the same fork on one outward run would require a U-turn through a gate.
export function conflict(a,b){
 if(!a||!b||a.east!==b.east||a.id===b.id)return true;
 if(a.road===b.road)return false;
 return withinLink(link(a.road),b.x)||withinLink(link(b.road),a.x)||false;
}
export function possible(stops){
 return Array.isArray(stops)&&stops.length>=1&&stops.length<=dispatchLimit&&
  stops.every((id,i)=>!!depot(id)&&stops.slice(0,i).every(k=>!conflict(depot(k),depot(id))))&&loadCount(stops)<=8;
}
export function arrange(stops){
 return [...stops].sort((a,b)=>Math.abs(depot(a).x)-Math.abs(depot(b).x));
}
export const noMore=s=>s.today.job&&(!customOrders(s).length||customOrders(s).length>=2||completed(s).length>=3);
export function issue(s,stops){
 if(noMore(s)||s.minute>1260)return '今天的货运已经收工';
 if(!possible(stops))return '每车最多三站、八箱，同一个岔口只能选一条路';
 if(stops.some(id=>completed(s).includes(id)))return '这家今天已经收过货了';
 if(stops.length+completed(s).length>dispatchLimit)return '今天还可以送 '+(dispatchLimit-completed(s).length)+' 站';
 return '';
}
export const orderTotal=r=>r.stops.length;
export const doneStep=r=>r.stops.length+2;
export const atEnd=r=>custom(r)&&r.step===doneStep(r);
export const collecting=r=>custom(r)&&r.step===doneStep(r)+1;
export const returning=r=>custom(r)&&r.step>=doneStep(r)+2;
export const backHome=r=>custom(r)&&r.step===doneStep(r)+3;
export const finalDepot=r=>depot(r.stops.at(-1));
export const nextDrop=r=>depot(r.stops[Math.max(0,Math.min(r.step-2,r.stops.length-1))]);
export function dockOf(r){
 if(returning(r))return returnBay(r.east);
 const d=nextDrop(r);
 return [d.x,d.bay];
}
export const cargoNow=r=>r.hot?Number(!atEnd(r)):!r.step?0:returning(r)?(backHome(r)?0:4):loadCount(r.stops.slice(Math.max(0,r.step-2)));
export const carries=(r,kind)=>!r.hot&&r.step>0&&r.step<doneStep(r)&&r.stops.slice(Math.max(0,r.step-2)).some(id=>depot(id).kind===kind);
export const dropCount=r=>r.hot?1:returning(r)?4:nextDrop(r).amount;
export function branchList(stops){
 const result=[];
 for(const id of stops){
  const side=link(depot(id).road);
  if(side&&!result.includes(side))result.push(side);
 }
 return result;
}
// A driver may always choose another open road. These distances are for
// route planning and navigation, not a constraint on legal movement.
export function pathLength(roads,x){
 let distance=Math.abs(chainage(x));
 for(const f of roads){
  if((x>0)!==f.east||Math.abs(x)<=f.from)continue;
  distance+=Math.abs(x)>=f.to?f.extra:branchValue(f,x,'metres')-(Math.abs(chainage(x))-f.fromAt);
 }
 return distance;
}
export function plan(stops){
 const list=stops.map(depot),east=list[0].east,roads=branchList(stops),end=list.at(-1);
 const surface=pathLength(roads,end.x);
 const metres=Math.round(surface+12.2+Math.abs(joinAt(east)));
 const direct=branchList([end.id]);
 const back=Math.round(pathLength(direct,end.x)-Math.abs(returnBay(east)[0]));
 const cold=list.some(d=>d.kind==='chill');
 const time=Math.ceil(10+metres/12.19+stops.length*3.12+roads.length*2.2);
 const need=Math.ceil(metres*.014*1.2+(cold?time*.029:0));
 const needBack=Math.ceil(back*.014*1.19);
 const base=Math.round(14+11*stops.length+metres*.082);
 const returnPay=Math.round(12+back*.039);
 return {east,roads,list,metres,back,base,need,needBack,returnPay,limit:time};
}
export function todayPick(s,east){
 const choices=depots.filter(d=>d.east===east);
 const i=(s.day-1+(east?0:1))%choices.length;
 return choices[i].id;
}
export const priority=s=>[todayPick(s,false),todayPick(s,true)];
export const premium=(s,stops)=>stops.some(id=>priority(s).includes(id))?12:0;
export const headingEast=r=>returning(r)?!r.east:r.east;
export const plannedRoads=r=>custom(r)?branchList(returning(r)?r.stops.slice(-1):r.stops):[];
export const activeLane=(roads,x)=>roads.find(f=>withinLink(f,x));
export function recoverPose(r){
 const site=nextDrop(r),back=returning(r),d=direction(r.east);
 if(r.step<2)return {x:joinAt(r.east),z:10.8,angle:0};
 if(atEnd(r)||collecting(r)||backHome(r)){
  const [x,z]=dockOf(r);
  return {x,z,angle:direction(headingEast(r))*Math.PI/2};
 }
 const home=d*joinAt(r.east),last=r.step>=3?d*depot(r.stops[r.step-3]||site.id).x:home;
 const low=back?Math.abs(returnBay(r.east)[0]):last;
 let m=Math.min(Math.abs(site.x),Math.max(low,d*r.x));
 const roads=plannedRoads(r);
 let f=activeLane(roads,m*d);
 const physical=nearestLane(r.x,r.z);
 // Rewind to the split, never sideways across a rock wall. On the
 // return drive the upstream junction is the far end of the side road.
 if(physical!==f&&Math.abs(laneZ(f,m*d)-laneZ(physical,m*d))>13){
  const branch=f||physical;
  if(branch&&branch.east===r.east)m=back?Math.min(Math.abs(site.x),branch.to+1):Math.max(low,branch.from-1);
  f=activeLane(roads,m*d);
 }
 const x=m*d,sign=back?-d:d;
 return {x,z:laneZ(f,x),angle:Math.atan2(sign,sign*laneSlope(f,x))};
}
