import {direction} from './highway.js';
import {custom,finalDepot,nextDrop,returning} from './freight.js';

// Two level stock crossings beyond the grain depots. Distances include
// the truck's bumper and the widest animal, not just the body pivots.
export const cattleGrid=east=>east?399:-342;
export const buffer=8.5;
export const crossingSeconds=10.8;
export const gridGap=r=>direction(r.east)*(cattleGrid(r.east)-r.x);
export const hasGrid=r=>Math.abs(finalDepot(r).x)>Math.abs(cattleGrid(r.east))+38;
export function scheduleCrossing(s,r){
 if(hasGrid(r)&&(s.day%3!==1||s.today.job)){
  r.cross={wave:(s.day+Number(r.east)+(s.today.dispatches?.length||0))%3,at:null,
   auto:false,rest:0};
 }
}
export function openCrossing(r){
 return !!r?.cross&&r.cross.at!=null&&r.cross.at<crossingSeconds;
}
export function waitingAtGrid(r){
 return openCrossing(r)&&r.parked&&gridGap(r)<=55;
}
export const courteous=r=>r.cross?.at===crossingSeconds&&!r.cross.auto&&r.cross.rest>=.62;
export function moveTraffic(r,dt){
 const e=r.cross;
 if(!e||returning(r)||e.at===crossingSeconds||r.step<2)return '';
 if(e.at===null){
  const left=gridGap(r),stop=nextDrop(r);
  if(left<buffer||left>55||Math.abs(stop.x)<Math.abs(cattleGrid(r.east)))return '';
  e.at=0;return 'cattle';
 }
 e.at=Math.min(crossingSeconds,e.at+dt);
 if(r.parked&&gridGap(r)<=55)e.rest+=dt;
 if(e.at===crossingSeconds)return courteous(r)?'thanks':'clearRoad';
 return '';
}
// Do not integrate even a fraction of a step into occupied road, also
// when reversing or when the browser delivers a long frame.
export function clearance(r,t,result){
 if(!openCrossing(r))return result;
 const d=direction(r.east);
 if(d*(cattleGrid(r.east)-result.t.x)>=buffer||d*(result.t.x-t.x)<=0)return result;
 if(!courteous(r)&&r.cross.rest<.62)r.cross.auto=true;
 return {t,travel:0,speed:0,steer:0,stopped:false};
}
export function validCrossing(r){
 const e=r.cross;
 if(e===undefined)return true;
 if(!custom(r)||!hasGrid(r)||!e||![0,1,2].includes(e.wave)||typeof e.auto!=='boolean'||
   !Number.isFinite(e.rest)||e.rest<0||e.rest>crossingSeconds+.51)return false;
 if(e.at===null)return e.rest===0&&!e.auto;
 if(!Number.isFinite(e.at)||e.at<0||e.at>crossingSeconds||e.rest>e.at+.51||r.step<2)return false;
 if(openCrossing(r))return gridGap(r)>=buffer-.01&&!returning(r);
 return true;
}
