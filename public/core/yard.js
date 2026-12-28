import {roll,clamp} from './catalog.js';
import {cents,flow} from './accounts.js';

export const yardOps=new Set(['placeLoad','takeLoad','tieLoad','clearLoad','refuel']);
export const payloads=[
 {id:'hay',name:'干草',color:'#eabb54'},
 {id:'tomato',name:'番茄',color:'#e27850'},
 {id:'milk',name:'鲜奶',color:'#7ebddd'},
 {id:'veg',name:'菜筐',color:'#9dbe66'},
 {id:'grain',name:'麦袋',color:'#e6c3a3'},
 {id:'tools',name:'工具',color:'#6ab4a8'}
];
// Each source layout is a tiling, so every day has at least one solution.
// Origins, rotations and which cargo goes on each pallet can all change.
const patterns=[
 ['AABB','AACC','DDCE','FFFE'],
 ['AAAB','CCBB','CDDE','FFFE'],
 ['ABBB','ACCD','AECD','EEFF'],
 ['AABC','ADBC','EDBC','EDFF'],
 ['ABCC','ABCD','EBFD','EEFF'],
 ['ABBB','ACCD','ECDD','EFFF'],
 ['AABB','CAAD','CEED','CFFF']
];
export function rotateLoad(shape,turn){
 const cells=shape.map(([x,y])=>{
  for(let n=0;n<turn;n++)[x,y]=[-y,x];
  return [x,y];
 });
 const left=Math.min(...cells.map(q=>q[0])),top=Math.min(...cells.map(q=>q[1]));
 return cells.map(([x,y])=>[x-left,y-top]);
}
export function manifest(s){
 const seed=s.seed+s.day*37;
 const layout=patterns[s.day===1?0:Math.floor(roll(seed)*patterns.length)];
 const flip=roll(seed+7)>.48,swap=roll(seed+4)>.5;
 return payloads.map((item,i)=>{
  const code=String.fromCharCode(65+i),shape=[];
  layout.forEach((row,z)=>[...row].forEach((v,x)=>{
   if(code!==v)return;
   const y=flip?3-z:z;
   shape.push(swap?[y,x]:[x,y]);
  }));
  const corner=Math.min(...shape.map(([x,y])=>x+y*4));
  const angle=s.day===1?0:Math.floor(roll(seed+i*3)*4);
  return {item,shape:rotateLoad(shape,angle),hint:{to:corner,value:(4-angle)%4}};
 });
}
const index=(v,n)=>Number.isInteger(v)&&v>=0&&v<n;
// Always pick an occupied cell as the handle, even on an L-shaped pallet.
export const handle=shape=>Math.min(...shape.filter(q=>!q[1]).map(q=>q[0]));
export function loadCells(plan,i,to,turn){
 if(!index(i,6)||!index(to,16)||!index(turn,4))return null;
 const ox=to%4,oz=Math.floor(to/4);
 const shape=rotateLoad(plan[i].shape,turn);
 const dx=handle(shape);
 if(shape.some(([x,z])=>x+ox-dx<0||x+ox-dx>=4||z+oz>=4))return null;
 return shape.map(([x,z])=>to+x-dx+4*z);
}
export function loadGrid(plan,items=[]){
 const grid=Array(16).fill(-1);
 for(const piece of items){
  if(!piece||grid.includes(piece.i))return null;
  const cells=loadCells(plan,piece.i,piece.to,piece.value);
  if(!cells||cells.some(k=>grid[k]!==-1))return null;
  for(const k of cells)grid[k]=piece.i;
 }
 return grid;
}
export function validYard(s){
 const load=s.today.load,pump=s.today.pump;
 if(pump!==undefined&&(!pump||!Number.isFinite(pump.volume)||pump.volume<0||pump.volume>1e4||
  !Number.isFinite(pump.bill)||pump.bill<.01||pump.bill>1e4))return false;
 if(s.today.packed!==undefined&&(s.today.packed!==true||!s.today.job))return false;
 if(s.totals?.packed!==undefined&&!index(s.totals.packed,1e9))return false;
 return load===undefined||!!load&&Array.isArray(load.items)&&load.items.length<=6&&!!loadGrid(manifest(s),load.items)&&
  index(load.ties,3)&&(load.ties===0||load.items.length===6)&&!s.today.job&&!s.today.route;
}
export function fuelOffer(s,litres=60){
 const possible=Math.max(0,Math.floor(s.money*100/3+.0001)/10);
 const volume=Math.min(60-s.fuel,Math.min(60,possible),Math.floor(clamp(litres,0,60)*10+.0001)/10);
 // Tank capacity is continuous after driving. Round the final fraction
 // in the buyer's favour, except that a non-empty purchase costs a cent.
 const bill=Math.max(volume>0?.01:0,cents(volume*.3));
 return {volume:Math.max(0,volume),bill};
}
export function yardGuard(s,a){
 const v=s.today.load;
 if(a.op==='refuel')return [s.fuel,s.today.pump?.volume].join('/');
 if(a.op==='tieLoad')return JSON.stringify([v?.items,(v?.ties||0)&(1<<a.i)]);
 if(a.op==='placeLoad'||a.op==='takeLoad')return JSON.stringify(v?.items.find(i=>i.i===a.i)??null);
 return JSON.stringify(v??null);
}
export function yardWork(s,a){
 if(a.op==='refuel'){
  if(!Number.isFinite(a.value)||a.value<.1||a.value>60)return '按住油枪再加一点';
  const {volume,bill}=fuelOffer(s,a.value);
  if(s.fuel>=60)return '油箱已满';
  if(!volume||s.money<bill)return '现金不足，可去给邻场装车';
  flow(s,'upkeep',-bill);
  s.fuel=Math.min(60,s.fuel+volume);
  const tally=s.today.pump??={volume:0,bill:0};
  tally.volume=cents(tally.volume+volume);tally.bill=cents(tally.bill+bill);
  return {minutes:Math.ceil(volume*.26),text:'加油 '+volume.toFixed(1)+' L · 支付 $'+bill.toFixed(2)};
 }
 const order=s.today.load??{items:[],ties:0};
 if(s.today.job||s.today.route)return '今天已经接过一单';
 if(a.op==='clearLoad'){
  if(!s.today.load)return '货斗现在是空的';
  delete s.today.load;return {minutes:0};
 }
 if(!order.items.length&&s.minute>1260)return '今晚没有新的装车委托';
 if(a.op==='placeLoad'){
  const {i,to,value}=a;
  const plan=manifest(s);
  if(!loadCells(plan,i,to,value))return '货物要放在货斗内';
  if(!loadGrid(plan,[...order.items,{i,to,value}]))return '这块位置已经有货物，换个空位或转向';
  order.items.push({i,to,value});s.today.load=order;
  return {minutes:3};
 }
 if(a.op==='takeLoad'){
  const n=order.items.findIndex(v=>v.i===a.i);
  if(n<0)return '货物已卸下';
  order.items.splice(n,1);order.ties=0;
  if(!order.items.length)delete s.today.load;
  return {minutes:1};
 }
 if(a.op==='tieLoad'){
  if(order.items.length!==6)return '先装好六组货物';
  if(!index(a.i,2)||order.ties&(1<<a.i))return '这根带子已经绑好了';
  order.ties|=1<<a.i;
  if(order.ties===3){
   delete s.today.load;s.today.job=true;s.today.packed=true;
   flow(s,'freight',58);
   s.totals.packed=(s.totals.packed||0)+1;
   return {minutes:66,text:'邻场验收 · 6 组货物全部固定，装车费 +$58'};
  }
  return {minutes:6};
 }
 return '请选择车库工作';
}
