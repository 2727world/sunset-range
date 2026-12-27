import {moveMeat} from './stock.js';
import {styles,cuts,clamp,sum,has,idName,one} from './catalog.js';
import {newLot,validateRecipe} from './herd.js';
import {kgCost} from './accounts.js';
import {slice,millPlan,teeth} from './handwork.js';

export const trims={
 whole:{name:'保留油花',loss:0,fat:0,tender:0,minutes:6,info:'保留全部可用部位，适合薄脆压堡'},
 clean:{name:'去筋修边',loss:.025,fat:1,tender:5,minutes:12,info:'修掉筋膜与硬边，口感更嫩'},
 lean:{name:'深度修脂',loss:.06,fat:4,tender:3,minutes:16,info:'削掉外层脂肪，适合高油花原料'}
};
export const prepOps=new Set(['trim','slice','mill','loadHopper','crank','weigh','reshape','form','pack','packLoose']);
export const stationIndex=w=>!w||w.step==='slicing'?0:['cut','milling'].includes(w.step)?1:w.step==='ground'?2:w.step==='weighed'?3:4;
export const usable=l=>l.fresh>0&&l.grams>=(l.form?.g??90);
export const unit=(l,style)=>l.form?.g??styles[style].g;
export const fitsStyle=(l,id,n=1)=>has(styles,id)&&(!l.form||l.form.style===id)&&l.grams>=unit(l,id)*n;
export const targetGrip=style=>styles[style].press?18:style==='stuff'?62:style==='thick'?34:44;
export const packCount=l=>l.form?Math.floor(l.grams/l.form.g):0;

// Largest remainders preserve integer grams even for the last box in the chiller.
export function divide(parts,n){
 const total=sum(parts);
 if(!total)return parts.map(()=>0);
 const exact=parts.map(p=>p*n/total),out=exact.map(Math.floor);
 for(let i=n-sum(out);i>0;i--){
  const diff=exact.map((x,j)=>x-out[j]);
  out[diff.indexOf(Math.max(...diff))]++;
 }
 return out;
}
// Smallest gross weight that still gives the target after rounding trim loss.
export function grossWeight(style,n,mode='whole'){
 const g=styles[style].g*n,loss=trims[mode].loss;
 return Math.floor((g-.5)/(1-loss))+1;
}
export function byStock(b){
 const mix=divide(b.parts,100);
 if(mix[5]>18){
  mix.splice(0,5,...divide(b.parts.slice(0,5),82));mix[5]=18;
 }
 return {name:'整牛配比',mix,grind:6};
}
export function cutting(s,a){
 const batch=s.cuts.find(v=>v.id===a.id),grams=a.grams;
 if(!batch||batch.fresh+(s.owns.cold?6:0)<=0)return {error:'请先取一包鲜肉'};
 if(!has(trims,a.task))return {error:'请选择修整方式'};
 if(!Number.isInteger(grams)||grams<90||grams>8400)return {error:'每盘加工 90 至 8400 g'};
 const lean=sum(batch.parts.slice(0,5));
 if(!lean)return {error:'这包只剩牛脂，请到冷库合并同批鲜肉或转售'};
 if(lean+batch.parts[5]<90||lean<74)return {error:'可用部位不足 90 g，请到冷库合并同批鲜肉或转售'};
 const error=validateRecipe(a.recipe);if(error)return {error};
 const r={name:idName(a.recipe.name),grind:a.recipe.grind,mix:a.recipe.mix.slice()};
 let take=divide(r.mix,grams);
 if(a.value===true){
  const total=sum(batch.parts);
  if(total<grams)return {error:'本批还剩 '+total+' g，请减少加工量'};
  if(batch.parts[5]*100>18*total){
   const fat=Math.floor(grams*.18);
   take=[...divide(batch.parts.slice(0,5),grams-fat),fat];
   if(grams-fat>lean)return {error:'独立牛脂上限 18%，本包最多可配 '+Math.floor(lean/.82)+' g，请减少用量或合包'};
  }else take=divide(batch.parts,grams);
  r.mix=byStock(batch).mix;
 }
 const miss=take.findIndex((n,i)=>batch.parts[i]<n);
 if(miss!==-1)return {error:Object.values(cuts)[miss].name+' 不足，请减少用量或按库存配比'};
 const trim=trims[a.task],scrap=Math.round(grams*trim.loss);
 if(grams-scrap<90)return {error:'修整后不足一份，请增加用量'};
 const lot=newLot(batch,r,grams-scrap,'P'+s.serial,s.day);
 lot.rate=kgCost(batch)*grams/lot.grams;
 lot.fat=one(clamp(lot.fat-trim.fat,4,55));lot.tender=clamp(lot.tender+trim.tender);
 lot.quality=clamp(lot.quality+(trim.tender?2:0));
 lot.juice=one(clamp(lot.juice-trim.fat*.7));
 return {batch,lot,take,scrap,minutes:trim.minutes+Math.ceil(grams/1400)};
}
export function mold(style,g,grip){
 const recipe=styles[style],ideal=targetGrip(style),delta=grip-ideal;
 const mm=one(clamp(recipe.mm*(g/recipe.g)**.6*(1-delta*.0038),6,31));
 const penalty=Math.max(0,Math.abs(delta)-13);
 return {style,g,grip,mm,penalty};
}
export const rangeOf=style=>[Math.ceil(styles[style].g*.9),Math.floor(styles[style].g*1.1)];
export function millResult(l,mesh,passes){
 const heat=(passes-1)*Math.max(1,9-mesh);
 return {...l,grind:mesh,passes,tender:one(clamp(l.tender+(l.grind-mesh)*1.2+(passes-1)*3)),
  juice:one(clamp(l.juice-heat*.9)),quality:Math.round(clamp(l.quality-Math.max(0,heat-3)))};
}
export function prepAction(s,a){
 const w=s.prep;
 if(a.op==='trim'){
  if(w)return '台上还有一批肉，请先装盘';
  if(s.lots.length>=14)return '分装格已满';
  if(a.style!==undefined&&!has(styles,a.style))return '请选择肉饼做法';
  const p=cutting(s,a);if(p.error)return p.error;
  const {lot,take,scrap,batch}=p;s.serial++;
  batch.parts=batch.parts.map((x,i)=>x-take[i]);
  if(!sum(batch.parts))s.cuts.splice(s.cuts.indexOf(batch),1);
  s.prep={step:'slicing',lot,take,scrap,trim:a.task,knife:{x:[],z:[]}};
  if(a.style)s.prep.plan=a.style;
  s.today.trim=(s.today.trim||0)+scrap;moveMeat(s,lot,'trim',scrap);
  s.hygiene=clamp(s.hygiene-2);
  return {minutes:1,text:'上砧板 '+a.grams+' g，修去 '+scrap+' g · '+batch.id};
 }
 if(!w)return '请先配肉分切';
 const l=w.lot;
 if(a.op==='slice'&&w.step==='slicing'){
  return slice(w,a,trims[w.trim].minutes+Math.ceil(sum(w.take)/1400)-1);
 }
 if(a.op==='mill'&&w.step==='cut'){
  if(!Number.isInteger(a.value)||a.value<3||a.value>10||![1,2].includes(a.i))return '请检查孔径和绞制遍数';
  w.crank={mesh:a.value,passes:a.i,feeds:1,turns:0};w.step='milling';
  return {minutes:1,text:'装好 '+a.value+' mm 绞盘，投入第一勺牛肉'};
 }
 if(w.step==='milling'&&['loadHopper','crank'].includes(a.op)){
  const p=millPlan(w),c=w.crank;
  if(a.id!==l.id)return '肉盘已更换';
  if(a.op==='loadHopper'){
   if(p.loaded||a.i!==p.feeds||p.feeds>=p.total)return '先摇完料斗里的牛肉';
   c.feeds++;return {minutes:0};
  }
  // Absolute detents allow coalescing several pointer events without awarding
  // a duplicate packet or the same movement by a second player twice.
  if(!p.loaded)return '先从左侧托盘取肉，再放入料斗';
  if(!Number.isInteger(a.i)||a.i<=p.turns||a.i>p.capacity)return '摇柄位置已更新';
  const duration=3+c.passes*Math.ceil(l.grams/650);
  const minutes=Math.floor(duration*a.i/(p.total*teeth))-Math.floor(duration*c.turns/(p.total*teeth));
  c.turns=a.i;
  if(c.turns<p.total*teeth)return {minutes};
  w.lot=millResult(l,c.mesh,c.passes);w.step='ground';s.today.made+=l.grams;
  delete w.crank;
  s.hygiene=clamp(s.hygiene-2);
  return {minutes,text:'手摇绞制 '+l.grams+' g · '+c.mesh+' mm × '+c.passes};
 }
 if(a.op==='weigh'&&w.step==='ground'){
  if(!has(styles,a.style))return '请选择肉饼做法';
  const [lo,hi]=rangeOf(a.style);
  if(!Number.isInteger(a.grams)||a.grams<lo||a.grams>hi)return '这一款每份应在 '+lo+' 至 '+hi+' g';
  if(!Number.isInteger(a.i)||a.i<1||a.i>60||a.grams*a.i>l.grams)return '当前肉馅不足，减少分量或份数';
  if(s.lots.length===13&&l.grams-a.grams*a.i>=90)return '只剩一个冷藏格，请整盘分装或全部散装';
  w.plan=a.style;w.weight={style:a.style,g:a.grams,n:a.i};w.step='weighed';
  return {minutes:1+Math.ceil(a.i/6),text:'分称 '+a.grams+' g × '+a.i};
 }
 if(a.op==='reshape'&&['weighed','formed'].includes(w.step)){
  w.step='ground';delete w.weight;delete w.form;
  return {minutes:1,text:'回秤重新分装'};
 }
 if(a.op==='form'&&w.step==='weighed'){
  if(!Number.isInteger(a.value)||a.value<0||a.value>100)return '成型压力无效';
  w.form=mold(w.weight.style,w.weight.g,a.value);w.step='formed';
  return {minutes:1+Math.ceil(w.weight.n/4),text:'成型 '+w.weight.n+' 份 · '+w.form.mm+' mm'};
 }
 const formed=a.op==='pack'&&w.step==='formed';
 if(formed||a.op==='packLoose'&&w.step==='ground'){
  if(s.lots.length>=14)return '分装格已满，请先消耗库存';
  const grams=formed?w.weight.g*w.weight.n:l.grams;
  if(s.lots.length===13&&l.grams-grams>=90)return '只剩一个冷藏格，请回秤整盘分装或全部散装';
  const lot={...l,grams,id:'G'+s.serial++,trim:w.trim};
  if(formed){
   const {penalty,grip}=w.form;
   lot.form={...w.form};lot.quality=Math.round(clamp(l.quality-penalty*.23));
   lot.juice=one(clamp(l.juice-Math.max(0,grip-65)*.4));
   lot.tender=one(clamp(l.tender-penalty*.3));
   s.totals.formed=(s.totals.formed||0)+w.weight.n;
  }
  s.lots.push(lot);l.grams-=grams;
  // A tiny heel cannot make another burger. Its value remains in the tray.
  if(l.grams<90){
   lot.rate=lot.rate*(lot.grams+l.grams)/lot.grams;
   s.today.trim=(s.today.trim||0)+l.grams;moveMeat(s,l,'trim',l.grams);
   s.prep=null;
  }else{w.step='ground';delete w.weight;delete w.form}
  if(s.menu.length)s.menu.push(lot.id);
  s.feature=lot.id;
  return {minutes:2,text:lot.id+' · '+lot.name+' '+(formed?styles[lot.form.style].name+' × '+packCount(lot):grams+' g 散绞')+' 已冷藏上架'};
 }
 return '工作台已更新，请按当前工序继续';
}
