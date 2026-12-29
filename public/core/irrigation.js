import {roll} from './catalog.js';
import {dist} from './range.js';
import {highland} from './country.js';
import {communityWork} from './community.js';

// Port bits are north, east, south, west. Every layout is one supply, one
// tee and two separate sprinklers. Turning a joint reroutes the live water.
const circuits=[
 [3,2,8,6,10,10,13,6,12,3,9,3],
 [3,2,8,6,12,6,13,3,9,3,10,10],
 [0,2,8,10,12,6,6,11,9,3,10,10],
 [0,2,8,12,6,14,5,5,5,3,9,3],
 [0,2,5,10,14,10,6,9,6,3,10,9],
 [0,2,5,12,6,10,5,5,6,3,11,9],
 [0,5,8,12,6,12,7,9,3,3,10,10],
 [6,2,8,6,10,14,3,12,5,10,9,3],
 [6,2,8,6,12,6,5,7,9,9,3,10],
 [6,2,5,6,10,10,3,10,14,10,10,9],
 [6,5,8,6,10,12,7,12,3,9,3,10],
 [6,5,8,6,10,12,5,6,11,9,3,10]
];
export const turnPipe=v=>(v<<1&15)|(v>>3);
export const running=(s,f)=>s.range[f.field-2].watered>=s.day;
export const pumpReach=6.5;
export function manifold(s,f){
 const seed=s.day*47+f.field*787+s.seed;
 const [inlet,a,b,...solution]=circuits[Math.floor(roll(seed)*circuits.length)];
 const saved=s.today.pipes?.[f.id];
 const pipes=saved?.parts||solution.map((v,i)=>{
  const n=Math.floor(roll(seed+i*41+6728)*4);
  for(let t=0;t<n;t++)v=turnPipe(v);
  return v;
 });
 if(!saved){
  for(const i of [inlet,b,4])if(pipes[i]===solution[i])pipes[i]=turnPipe(pipes[i]);
 }
 return {inlet,exits:[a,b],pipes,solution,turns:saved?.turns||0};
}
const step=[-3,1,3,-1];
export function pressure({inlet,exits,pipes}){
 const wet=new Set(),jets=new Set(),leaks=[];
 if(pipes[inlet]&8)wet.add(inlet);
 for(const i of wet){
  for(let d=0;d<4;d++){
   if(!(pipes[i]&(1<<d)))continue;
   if(i===inlet&&d===3)continue;
   if(exits.includes(i)&&d===1){jets.add(i);continue}
   const j=i+step[d];
   if(j<0||j>8||d===1&&i%3===2||d===3&&i%3===0||!(pipes[j]&(1<<((d+2)%4)))){
    leaks.push({i,d});continue;
   }
   wet.add(j);
  }
 }
 return {wet,jets,leaks,ready:wet.size===9&&!leaks.length&&jets.size===2};
}
export function fixWater(s,p,r,a){
 const f=highland(a.id);
 if(!f||dist(r,f.wind)>pumpReach||p.opened==null)return '走到风车底下，检查分水箱';
 if(['call','up','down'].includes(r.horse?.mode))return '等站稳了再动扳手';
 if(r.cut||p.seek?.seat===p.riders.indexOf(r)&&p.seek.mode!=='home')return '先完成手上的活儿';
 if(running(s,f))return '这片草地还在灌溉';
 if(a.task==='stop'){
  // The single-player dialog pauses the clock immediately, so waiting
  // inside it for the final walking stride would leave every joint locked.
  r.tx=r.x;r.tz=r.z;r.pace=0;r.speed=0;r.heading=null;
  if(r.horse?.mode==='ride')r.horse.speed=0;
  return '';
 }
 if(r.speed>.85)return '等站稳了再动扳手';
 const box=manifold(s,f);
 if(a.value!==box.turns)return '接头已经转动，检查新的水路';
 if(a.task==='open'){
  if(!pressure(box).ready)return '两边都要出水，接头不能漏';
  s.range[f.field-2].watered=s.day+2;
  (s.today.waterworks??=[]).push(f.id);
  s.totals.waterworks=(s.totals.waterworks||0)+1;
  communityWork(s,f.neighbor,'wind');
  return '';
 }
 if(a.task!=='turn'||!Number.isInteger(a.i)||a.i<0||a.i>8)return '选择一个管件来旋转';
 box.pipes[a.i]=turnPipe(box.pipes[a.i]);
 (s.today.pipes??={})[f.id]={parts:box.pipes,turns:box.turns+1};
 return '';
}
export function validPipes(s){
 const {pipes,waterworks}=s.today;
 if(s.totals.waterworks!==undefined&&(!Number.isSafeInteger(s.totals.waterworks)||s.totals.waterworks<1))return false;
 if(pipes!==undefined){
  if(!pipes||typeof pipes!=='object'||Array.isArray(pipes))return false;
  for(const [id,v] of Object.entries(pipes)){
   const f=highland(id);
   if(!f||!Array.isArray(v?.parts)||v.parts.length!==9||!Number.isSafeInteger(v.turns)||v.turns<1)return false;
   const b=manifold(s,f);
   if(!b.pipes.every((p,i)=>{
    let part=b.solution[i];
    for(let t=0;t<4;t++){if(p===part)return true;part=turnPipe(part)}
    return false;
   }))return false;
  }
 }
 return waterworks===undefined||Array.isArray(waterworks)&&waterworks.length<=7&&new Set(waterworks).size===waterworks.length&&
  waterworks.every(id=>highland(id)&&running(s,highland(id))&&pipes?.[id]&&pressure(manifold(s,highland(id))).ready);
}
