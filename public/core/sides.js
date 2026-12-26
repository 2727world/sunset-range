// Kitchen units are accelerated game seconds, not real cooking advice.
import {clamp,labels,has,one,pick,roll,section,costOf} from './catalog.js';
export const drinks={
 cola:{name:'可乐',tint:0x521c0a,foam:0xffcb8d,gas:1,mark:0xb93024,logo:'COLA'},
 lemon:{name:'柠檬汽水',tint:0xe3bd35,foam:0xfffcd9,gas:.78,mark:0x218169,logo:'LEMON'},
 orange:{name:'橙子汽水',tint:0xf37712,foam:0xffe2b5,gas:.62,mark:0xe26b22,logo:'ORANGE'},
 tea:{name:'红茶',tint:0x9b390b,foam:0xffc188,gas:.13,mark:0x2d5468,logo:'ICED TEA'}
};
export const hotSides=['fries','rings','corn'];
export const isDrink=id=>has(drinks,id);
export const cuts={thin:'细薯',classic:'直切',wedge:'厚薯'};
export const saltNames=['无盐','薄盐','海盐'];
export const iceNames=['去冰','少冰','正常冰','多冰'];
export const sizes={regular:'中杯',large:'大杯'};
export const sideOps=new Set(['side','oil','lower','raise','shake','sprinkle','takeSide','binSide','slideCup','ice','pour','cap','binCup','removeSide']);
export const iceVolume=c=>c.ice*(c.size==='large'?.067:.084);
export const cupLevel=c=>c.liquid+iceVolume(c);
export const oilDefaults=()=>({temp:178,set:180});
export const freshStation=()=>({oil:oilDefaults(),fryer:null,cup:null});
export function sideRequests(list,seed,first){
 const wants={};
 for(const [i,id] of list.entries()){
  const n=seed+i*31;
  if(isDrink(id))wants[id]={ice:first?2:pick([0,1,2,2,3],n+13),size:first?'regular':pick(['regular','large'],n+20)};
  if(hotSides.includes(id))wants[id]={cut:id!=='fries'||first?'classic':pick(Object.keys(cuts),n+18),
    salt:first?1:pick([0,1,1,2],n+14),crisp:!first&&roll(n+2)>.58};
 }
 return wants;
}
export function preference(t,id){
 const q=t?.extras?.[id];
 if(!q)return '';
 if(isDrink(id))return sizes[q.size]+' · '+iceNames[q.ice];
 return (id==='fries'?cuts[q.cut]+' · ':'')+saltNames[q.salt]+(q.crisp?' · 酥脆':'');
}
export function sideText(t,id){
 const x=preference(t,id);
 return labels[id]+(x?' · '+x:'');
}
export function freshBasket(id,cut,serial){
 return {type:id,cut,serial,seconds:0,crust:0,down:false,turns:0,oil:0,shakes:0,drained:0,shakeAt:-1,salt:0,
  even:0,core:0,moisture:1};
}
// Preserve the crust already earned by a basket in a v1 save.
export function upgradeKitchen(k){
 k.oil??=oilDefaults();
 k.cup??=null;
 const f=k.fryer;
 if(f&&f.down===undefined){
  Object.assign(f,freshBasket(f.type,'classic',++k.sequence),{seconds:f.seconds,crust:f.crust,
    down:true,turns:1,oil:.55,core:Math.min(1,f.seconds*.112)});
 }
}
export function sideStep(k,dt){
 if(!k.oil||k.fryer?.down===undefined&&k.fryer)upgradeKitchen(k);
 const o=k.oil,f=k.fryer,c=k.cup;
 const inOil=f?.down;
 o.temp+=dt*((o.set-o.temp)*.284-(inOil?f.moisture*1.95:0));
 if(f){
  if(inOil){
   const rate=f.type==='rings'?1.17:f.type==='corn'?.81:f.cut==='wedge'?.78:f.cut==='thin'?1.34:1;
   const hot=clamp((o.temp-103)/70,.05,1.55);
   f.seconds+=dt;
   f.moisture*=Math.exp(-dt*rate*hot*.115);
   f.core=Math.min(1,f.core+dt*rate*(.067+hot*.054));
   f.crust=Math.min(3,f.crust+dt*.079*rate*hot**1.64*(1.13-.47*f.moisture)*(1+Math.min(.14,.085*(f.turns-1))));
   f.oil=Math.min(1,f.oil+dt*(.27+Math.max(0,166-o.temp)*.014));
   f.even=Math.min(1,f.even+dt*.057*hot);
  }else if(f.turns){
   f.drained+=dt;
   f.oil*=Math.exp(-dt*1.07);
  }
 }
 if(!c)return;
 c.foam*=Math.exp(-dt*(c.running?.48:1.32));
 if(!c.running)return;
 // The tap closes on release, on a missing input timeout or once the catch pan fills.
 const flow=Math.min(dt,Math.max(0,c.until-(k.time-dt)))*(c.size==='large'?.21:.272)*(c.slow?.31:1);
 c.liquid+=flow;
 c.foam+=flow*drinks[c.type].gas*(.39-.041*c.ice)*(c.slow?.52:1);
 const excess=Math.max(0,cupLevel(c)+c.foam-1);
 c.spill+=excess;
 const out=Math.min(excess,c.foam);
 c.foam-=out;c.liquid-=excess-out;
 if(k.time>=c.until||c.spill>=.42)c.running=false;
}
export function doSide(s,a,use){
 const k=s.k;upgradeKitchen(k);
 const {op,id,value}=a,f=k.fryer,c=k.cup;
 const full=k.sides.length>=5;
 if(a.serial!=null){
  const item=op==='removeSide'?k.sides[a.i]:['slideCup','ice','pour','cap','binCup'].includes(op)?c:f;
  if(item?.serial!==a.serial)return '这份配餐已更换，请确认后再操作';
 }
 switch(op){
  case 'side':{
   if(section(id)!=='side')return '请选择配餐';
   if(full)return '配餐托盘已满';
   if(isDrink(id)){
    if(c)return '出饮台已有一只杯子';
    const size=a.size??'regular';
    if(!has(sizes,size))return '请选杯型';
    if(!use(s,id))return '这款饮料已售罄';
    k.cup={type:id,serial:++k.sequence,size,ice:0,liquid:0,foam:0,spill:0,running:false,until:0};return '';
   }
   if(hotSides.includes(id)){
    if(f)return '边炉已有配餐，先完成这一份';
    const cut=id==='fries'?a.cut??'classic':'classic';
    if(!has(cuts,cut))return '请选择切法';
    if(!use(s,id))return '这种配餐已用完';
    k.fryer=freshBasket(id,cut,++k.sequence);return '';
   }
   if(!use(s,id))return '这种配餐已用完';
   k.sides.push({type:id,served:k.time,crust:.87,serial:++k.sequence});return '';
  }
  case 'oil':
   if(![155,180,195].includes(value))return '请调整温控旋钮';
   k.oil.set=value;return '';
  case 'lower':
   if(!f||f.down)return '先把食材装进篮子';
   if(f.salt)return '已经调味，无法再次下锅';
   f.down=true;f.turns++;f.drained=0;
   k.oil.temp=Math.max(113,k.oil.temp-(f.turns===1?(f.cut==='wedge'?19:14):4));return '';
  case 'raise':
   if(!f?.down)return '篮子已经提起';
   f.down=false;return '';
  case 'shake':
   if(!f?.turns)return '先下锅再翻动';
   if(k.time-f.shakeAt<.43)return '稍等再抖动';
   f.shakeAt=k.time;f.shakes++;
   if(f.down)f.even*=.18;else f.oil*=.23;return '';
  case 'sprinkle':
   if(!f?.turns||f.down)return '先提篮沥油再撒盐';
   if(f.salt>=3)return '盐已经够多了';
   f.salt++;return '';
  case 'takeSide':
   if(!f?.turns||f.down)return '先下锅、再提篮沥油';
   if(full)return '配餐托盘已满';
   k.sides.push({...f,served:k.time});k.fryer=null;return '';
  case 'binSide':
   if(!f)return '炸篮是空的';
   k.fryer=null;return '';
  case 'slideCup':{
   if(!c||!isDrink(id))return '选一个出饮口';
   if(c.running||c.liquid>0)return '杯里已有饮料，不能改口味';
   if(id===c.type)return '';
   // Taking the cup reserves one portion. Exchange reservations atomically.
   if(s.stock[c.type]>=100||!use(s,id))return '这个出饮口已售罄';
   s.stock[c.type]++;k.spent=one(Math.max(0,k.spent-costOf(c.type)));
   c.type=id;return '';
  }
  case 'ice':
   if(!c||c.liquid>0||c.running)return '请在接饮料前加冰';
   if(!Number.isInteger(value)||value<0||value>3)return '冰量无效';
   c.ice=value;return '';
  case 'pour':
   if(!c||typeof value!=='boolean')return '先取杯选好口味';
   if(value&&c.spill>=.42)return '接水盘已满，请封杯或重做';
   if(value===c.running)return '手柄已经在这个位置';
   c.running=value;c.slow=value&&a.light===true;c.until=value?k.time+6:k.time;return '';
  case 'cap':
   if(!c||c.running)return '先松开手柄';
   if(c.liquid<.18)return '杯中还没有足够的饮料';
   if(full)return '配餐托盘已满';
   k.sides.push({...c,served:k.time,crust:.87});k.cup=null;return '';
  case 'binCup':
   if(!c)return '杯架上没有杯子';
   k.cup=null;return '';
  case 'removeSide':
   if(!k.sides.length)return '托盘上没有配餐';
   if(Number.isInteger(a.i)&&a.i>=0&&a.i<k.sides.length)k.sides.splice(a.i,1);
   else k.sides.pop();
   return '';
  default:return '未知配餐动作';
 }
}
export function sideTaste(it,q,now){
 let penalty=0;const notes=[];
 const note=(n,t)=>{penalty+=n;notes.push(t)};
 if(isDrink(it.type)&&it.liquid!=null){
  const liquid=cupLevel(it);
  if(q&&q.size!==it.size)note(4,'杯型拿错了');
  if(q&&q.ice!==it.ice)note(4,'冰量不对');
  if(liquid<.83)note(liquid<.64?9:4,liquid<.64?'泡沫消退后饮料太少':'离满杯线还差一点');
  if(it.spill>.045)note(it.spill>.24?6:3,'饮料溢到杯壁上了');
  if(it.foam>.15)note(2,'泡沫太多了');
  if(now-it.served>96&&it.ice)note(2,'冰化了，味道有点淡');
 }else if(hotSides.includes(it.type)){
  const goal=q?.crisp?1.09:.81;
  if(it.core<.85||it.crust<goal-.37)note(8,'里面还硬，火候不够');
  else if(it.crust>goal+.53)note(it.crust>1.8?11:6,'炸得太深了，有点苦');
  if(it.even>.66)note(3,it.type==='corn'?'各面上色不均，下次记得抖篮翻动':'有些粘在一起，下次记得翻动');
  if(it.oil>.32)note(3,'油没沥干');
  if(q&&it.salt!=null&&it.salt!==q.salt)note(3,it.salt>q.salt?'盐太重了':'少了一点盐');
  if(q&&it.cut&&it.type==='fries'&&q.cut!==it.cut)note(3,'切法不对');
  if(now-it.served>65)note(4,'放久了，口感发软');
 }
 return {penalty:Math.min(19,penalty),text:labels[it.type]+' · '+(notes.join('，')||(isDrink(it.type)?'冰量和满杯线刚好':it.type==='salad'?'爽脆新鲜':'外脆里嫩'))};
}
