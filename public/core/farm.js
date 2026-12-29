import {clamp,costOf,has} from './catalog.js';
import {communityWork} from './community.js';
import {flow} from './accounts.js';

export const plantOps=new Set(['plant','waterBed','compost','pickCrop']);
export const fieldOps=new Set(['mow','bale','resetBed',...plantOps]);
export const positions=6,allSpots=(1<<positions)-1;
export const plantAt=i=>({x:(i%3-1)*.793,z:(Math.floor(i/3)-.5)*.853});
export const plantTag=a=>a.op==='plant'?a.id:a.op==='pickCrop'?a.task:'';
export const sameWork=(a,h)=>a.op===h.op&&plantTag(a)===h.key;
export const worked=mask=>(mask||0).toString(2).replaceAll('0','').length;
function compatible(b,h){
 if(!h||!plantOps.has(h.op)||!Number.isInteger(h.mask)||h.mask<=0||h.mask>=allSpots)return false;
 if(h.op==='plant')return !b.crop&&has(crops,h.key);
 if(h.op==='pickCrop')return bedReady(b)&&['store','sell'].includes(h.key);
 return h.key===''&&b.crop&&!bedReady(b)&&!(h.op==='waterBed'?b.wet:b.rich);
}
export function bedIssue(s,a){
 const b=s.farm.beds[a.i];
 if(!b||!plantOps.has(a.op))return '请选择菜畦和工具';
 if(b.hands&&!sameWork(a,b.hands))return '这块地还有未完成的活，可以继续或先收起工具';
 if(a.op==='plant'){
  if(b.crop)return '先收获原来的作物';
  if(!has(crops,a.id))return '请选一种种子';
  return s.money<crops[a.id].cost?'现金不足，无法购买种子':'';
 }
 if(!b.crop)return '空菜畦需要先播种';
 if(a.op==='pickCrop'){
  if(!bedReady(b))return '再长几天就能收获了';
  if(!['store','sell'].includes(a.task))return '请选择收成去向';
  return a.task==='store'&&s.stock[b.crop]+cropCount(b)>36?'厨房格子不够，先卖给镇上或用掉一部分库存':'';
 }
 if(bedReady(b))return '作物成熟了，先采收';
 if(a.op==='waterBed')return b.wet||s.weather==='rain'?'土壤湿润，无需再浇':s.waterTank?'':'水罐空了，先去风车井打水';
 return b.rich?'这茬已经施过肥':s.farm.compost?'':'清扫牛舍，把垫料送去堆肥';
}
export const crops={
 lettuce:{name:'生菜',days:1,count:5,cost:1,to:'生菜'},
 tomato:{name:'番茄',days:2,count:7,cost:2,to:'番茄'},
 onion:{name:'紫洋葱',days:2,count:8,cost:2,to:'紫洋葱'},
 fries:{name:'土豆',days:3,count:8,cost:3,to:'薯条原料'}
};
const bed=(crop='',age=0)=>({crop,age,wet:false,rich:false});
export const rows=4,lanes=8,finished=(1<<lanes)-1;
export const plotX=i=>21.28+i*2.126;
export const plotZ=j=>.37-j*1.75;
export const gardenAt=i=>[17.2+i%3*3.04,6.68+Math.floor(i/3)*2.63];
export const bedReady=b=>!!b.crop&&b.age>=crops[b.crop].days;
export const cropCount=b=>b.crop?crops[b.crop].count+(b.rich?2:0):0;
export const yieldHay=(s,row)=>row.yield||Math.max(2,(row.growth===100?6:4)-(s.weather==='rain'?2:s.weather==='frost'?1:0));
export const cutCount=row=>row.mask.toString(2).replaceAll('0','').length;
export const haySale=row=>Math.max(1,Math.floor(row.yield*.7));
export const pastureReady=row=>row.growth>=70&&row.mask!==finished;
export const farmStart=()=>({
 rows:[100,82,100,43].map(growth=>({growth,mask:0,yield:0,end:-1})),
 beds:[bed('tomato',2),bed('lettuce'),bed(),bed('fries',2),bed('onion',1),bed()],
 compost:1,hay:0,produce:{lettuce:[],tomato:[],fries:[],onion:[]}
});

export function farmValid(s){
 const f=s.farm;
 if(!f||!Array.isArray(f.rows)||f.rows.length!==rows||!Array.isArray(f.beds)||f.beds.length!==6)return false;
 const int=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
 if(!int(f.compost,12)||!int(f.hay,60))return false;
 if(!f.rows.every(r=>r&&int(r.growth,100)&&int(r.mask,finished)&&
  (r.mask?int(r.yield,6)&&r.yield>=2&&r.growth>=70:r.yield===0)&&
  (r.mask===finished?int(r.end,lanes-1):r.end===-1)))return false;
 if(!f.beds.every(b=>b&&(b.hands===undefined||compatible(b,b.hands))&&typeof b.wet==='boolean'&&typeof b.rich==='boolean'&&
  (b.crop===''?b.age===0&&!b.rich&&!b.wet:has(crops,b.crop)&&int(b.age,crops[b.crop].days))))return false;
 return Object.keys(crops).every(id=>{
  const stock=f.produce?.[id];
  return Array.isArray(stock)&&stock.length<=s.stock[id]&&stock.every(c=>int(c,100));
 });
}

// Each bed retains its seed cost until the harvest is used, sold, or
// written off. Store cents, allocating the remainder across servings.
export function takeIngredient(s,id){
 const box=s.farm?.produce?.[id];
 return box?.length?box.shift()/100:costOf(id);
}

export function farmWork(s,a){
 const f=s.farm;
 if(!Number.isInteger(a.i)||a.i<0)return '先选一块地';
 if(a.op==='mow'||a.op==='bale'){
  const row=f.rows[a.i];
  if(!row)return '没有这条草垄';
  if(a.op==='mow'){
   if(!Number.isInteger(a.to)||a.to<0||a.to>=lanes)return '驶入草垄再放下割台';
   if(!pastureReady(row))return row.mask===finished?'这垄已打捆':'牧草还需要生长';
   if(row.mask&1<<a.to)return '这段已经收割';
   if(s.fuel<.1)return '油量不足，去油泵补给';
   row.yield=yieldHay(s,row);
   row.mask|=1<<a.to;
   s.fuel=Math.round((s.fuel-.1)*1000)/1000;
   if(row.mask!==finished)return {minutes:2};
   row.end=a.to;
   return {minutes:3,text:'草垄 '+(a.i+1)+' 已打捆，可留作 '+row.yield+' 份干草或交给收购站'};
  }
  if(row.mask!==finished)return '这垄还没割完';
  if(!['keep','sell'].includes(a.task))return '请选择干草的去向';
  const keep=a.task==='keep',n=row.yield;
  if(keep&&f.hay+n>60)return '干草棚最多存 60 份，可出售或先喂牛';
  const price=haySale(row);
  if(keep)f.hay+=n;else{flow(s,'trade',price);communityWork(s,'tom','stand')}
  s.today.bales=(s.today.bales||0)+1;
  s.totals.bales=(s.totals.bales||0)+1;
  f.rows[a.i]={growth:0,mask:0,yield:0,end:-1};
  return {minutes:5,text:keep?'干草入棚 '+n+' 份 · 喂干草或混饲时优先使用':'草捆交给汤姆的合作社 · 收入 $'+price};
 }
 const b=f.beds[a.i];
 if(!b)return '没有这块菜畦';
 if(a.op==='resetBed'){
  if(!b.hands)return '菜畦没有未完成的工作';
  delete b.hands;return {minutes:0,text:'工具已收起，未扣除种子或耗材'};
 }
 const issue=bedIssue(s,a);if(issue)return issue;
 if(!Number.isInteger(a.to)||a.to<0||a.to>=positions)return '走近菜畦，选一个种植点';
 const bit=1<<a.to,mask=b.hands?.mask||0;
 if(mask&bit)return '这一株已经照料过了';
 if((mask|bit)!==allSpots){
  b.hands={op:a.op,key:plantTag(a),mask:mask|bit};
  return {minutes:0,partial:true};
 }
 // Debit materials once, when the last spot is reached. A teammate can
 // help with another spot, but cannot repeat the last harvest.
 delete b.hands;
 if(a.op==='plant'){
  const c=crops[a.id];
  flow(s,'inventory',-c.cost);
  f.beds[a.i]=bed(a.id);
  return {minutes:6,text:'种下'+c.name+' · 种子 $'+c.cost+'，记得浇水'};
 }
 const c=crops[b.crop];
 if(a.op==='pickCrop'){
  const n=cropCount(b),cost=c.cost;
  if(a.task==='store'){
   s.stock[b.crop]+=n;
   const price=Math.floor(cost*100/n),extra=cost*100-price*n;
   for(let i=0;i<n;i++)f.produce[b.crop].push(price+Number(i<extra));
  }else if(a.task==='sell'){
   flow(s,'trade',cropSale(b));communityWork(s,'sam','stand');
   s.today.tradeCost=Math.round(((s.today.tradeCost||0)+cost)*100)/100;
  }else return '请选择收成去向';
  s.today.picked=(s.today.picked||0)+n;
  s.totals.picked=(s.totals.picked||0)+n;
  f.beds[a.i]=bed();
  return {minutes:9,text:a.task==='store'?c.to+'入厨 '+n+' 份 · 总种子成本 $'+cost:c.name+'交给七号驿馆 · 收入 $'+cropSale(b)};
 }
 if(a.op==='waterBed'){
  s.waterTank--;b.wet=true;return {minutes:3,text:c.name+'已浇透 · 余水 '+s.waterTank+' 份'};
 }
 if(a.op==='compost'){
  f.compost--;b.rich=true;
  return {minutes:4,text:c.name+'施用堆肥，收成增加 2 份'};
 }
 return '请选农具';
}
export const cropSale=b=>Math.floor(cropCount(b)*costOf(b.crop)*.8);

export function nextHarvest(s,logs){
 const f=s.farm,w=s.weather;
 const before=f.rows.filter(pastureReady).length;
 for(const r of f.rows)if(!r.mask)r.growth=clamp(r.growth+({clear:42,wind:33,rain:55,heat:26,frost:19}[w]));
 let ripe=0,dry=0;
 for(const b of f.beds){
  if(b.hands?.op==='waterBed'&&w==='rain')delete b.hands;
  if(!b.crop||bedReady(b))continue;
  if(b.wet||w==='rain'){
   b.age++;
   b.wet=false;
   if(bedReady(b)){delete b.hands;ripe++}
  }else dry++;
 }
 const ready=f.rows.filter(pastureReady).length-before;
 if(s.today.bales||s.today.picked)logs.push('田间收成 · 收草 '+(s.today.bales||0)+' 捆，采收蔬菜 '+(s.today.picked||0)+' 份。');
 if(ripe||ready)logs.push('清晨可采收 · 新成熟菜畦 '+ripe+' 块，新增可割草垄 '+ready+' 条。');
 if(dry&&!s.today.bales&&!s.today.picked&&s.day===1)logs.push('菜园有 '+dry+' 块地缺水，今天没有生长。');
}
