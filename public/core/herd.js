import {signature} from './grassfed.js';
import {openSource,moveMeat} from './stock.js';
import {breeds,cuts,formulas,weatherTable,rations,clamp,one,roll,idName,has,sum,dateOf,pick} from './catalog.js';

import {animalCost,cents,kgCost,flow,feedUnit,coldDays,sold,loss} from './accounts.js';

const cutList=Object.values(cuts);
export const weatherAt=(day,seed=321)=>{
  if(day===1)return 'clear';
  const season=dateOf(day).season;
  return pick({春:['rain','clear','wind','clear','rain','clear'],夏:['heat','clear','heat','wind','clear','rain'],
    秋:['wind','rain','clear','clear','frost','clear'],冬:['frost','clear','frost','wind','rain','frost']}[season],day*29+seed);
};
export function makeAnimal(id,breed,name,age=7,kg=217,sex='F',base=null) {
  const b=breeds[breed];
  return {id,breed,name,age,kg,sex,genes:base??Math.round(clamp(b.marble+roll(id*19+age)*12-6,35,100)),
    water:43,food:49,calm:66,health:89,clean:67,trust:30,fat:one(clamp(5+age*.72,5,26)),grass:38,
    feed:'hay',fed:false,vet:false,brushed:false,pregnant:0,field:0,walked:false,history:[],parent:null};
}
export const phase=c=>c.age<5?'幼犊':c.age<12?'生长':c.age<17||c.kg<440?'育肥':'成牛';
export const capacity=s=>s.owns.field?16:8;
// Gestation is compressed for new bookings. Unfinished bookings from
// earlier releases keep their remaining nights and original due date.
export const pregnancyNights=9,serviceFee=48;
export function nursery(s){
 const reserved=s.herd.filter(c=>c.pregnant).length,limit=capacity(s);
 return {reserved,limit,vacant:limit-s.herd.length-reserved};
}
export function breeding(s,c){
 const {vacant}=nursery(s);
 const checks=[
  ['月龄',c.age,17,'继续饲养，还需约 '+Math.max(1,Math.ceil((17-c.age)*100/11))+' 晚'],
  ['体重',c.kg,410,'喂混饲、补水，保持健康增重'],
  ['健康',c.health,72,'请兽医出诊，保持清洁和饮水'],
  ['心情',c.calm,50,'刷毛、散步，避免饥渴和拥挤'],
  ['空栏',vacant,1,s.owns.field?'围场已满，先安排其他成牛出栏':'到集市扩建围场或安排其他成牛出栏'],
  ['现金',s.money,serviceFee,'营业或接送货单赚取配种费']
 ];
 const failed=checks.find(([,v,min])=>v<min);
 const reason=c.sex!=='F'?'请选择母牛':c.pregnant?'已经怀孕，无需再次配种':
  failed?failed[0]+'不足，'+failed[3]:'';
 return {checks,reason,ready:!reason,due:s.day+(c.pregnant||pregnancyNights)};
}
export function geneticRange(c,breed){
 const mid=(c.genes+breeds[breed].marble)*.5;
 return [Math.round(clamp(mid-3)),Math.round(clamp(mid+3))];
}
export function metrics(c) {
  const condition=(c.health*2+c.clean+c.calm+Math.min(100,c.food*1.24)+Math.min(100,c.water*1.2))/6;
  const marble=clamp(c.genes*.48+c.fat*1.3+condition*.16-(c.kg<390?13:0));
  const flavor=clamp(34+c.age*1.04+c.grass*.18+c.health*.18+c.calm*.09+Math.min(5,(c.rangeDays||0)*.45));
  const tender=clamp(33+marble*.27+c.calm*.21+condition*.21-Math.max(0,c.age-25)*1.25);
  const juice=clamp(27+marble*.47+condition*.18+c.water*.13);
  const quality=clamp((marble+flavor+tender+juice+condition)/5);
  return Object.fromEntries(Object.entries({condition,marble,flavor,tender,juice,quality}).map(([k,x])=>[k,Math.round(x)]));
}
export function ranchStart(){
  const herd=[makeAnimal(101,'angus','黑莓',20,527),makeAnimal(102,'hereford','雪线',18,492,'M'),makeAnimal(103,'aka','胡桃',12,366),makeAnimal(104,'charolais','奶糖',3,118)];
  herd[0].pregnant=2;herd[0].term=pregnancyNights;herd[0].sire='angus';herd[0].keep=true;
  herd[1].field=herd[3].field=1;
  for(const c of herd)c.basis=animalCost(c);
  return {herd,freezer:[],nextTag:105,grass:[85,72],barn:76,feedStock:38,waterTank:10,record:[],shipments:[],cuts:[],lots:[],serial:11,recipes:structuredClone(formulas),feature:null};
}
export function feedCost(c,r){
  return Math.ceil(r.units*(c.age<6?.5:1));
}
// The ration preview and both feeding paths use the same inventory rules.
export function feedPlan(s,c,val){
 if(!c||!has(rations,val))return {error:'日粮没有登记'};
 if(c.fed)return {error:'今天已经喂过'};
 if(val==='pasture')return {error:'鲜草要到牧场开门放养，留栏可手喂干草或混合日粮'};
 const milk=c.age<3,r=rations[val];
 const amount=milk?1:feedCost(c,r);
 // Feed-bin roughage is already part of the ration. Only grazing
 // in the valley may debit a slope. r.grass describes its nutritional mix.
 const home=!milk&&(val==='hay'||val==='mix')&&s.farm?.hay>0?1:0;
 const stock=amount-home;
 const error=s.feedStock<stock?(milk?'料仓不足，幼犊需要一份代乳料':'料仓不足，可以割草、采购或放牧'):'';
 return {milk,home,stock,error};
}
export function tend(s,c,action,val) {
  if(!c) return '未找到这头牛';
  switch(action) {
    case 'check':{
      if(c.checked)return '今天已经巡检过这头牛';
      c.checked=true;c.trust=clamp(c.trust+2);return '';
    }
    case 'feed': {
      const {milk,stock,home,error}=feedPlan(s,c,val);
      if(error)return error;
      if(milk){
        s.feedStock-=stock;c.basis=cents(animalCost(c)+feedUnit);c.fed=true;c.feed='hay';c.food=100;c.trust=clamp(c.trust+7);return '';
      }
      if((c.feed==='pasture'||c.feed==='hay')&&val==='grain')c.calm=clamp(c.calm-14);
      if(home){
       s.farm.hay--;c.trust=clamp(c.trust+2);c.calm=clamp(c.calm+2);
       s.today.hayUsed=(s.today.hayUsed||0)+1;
      }
      s.feedStock-=stock;c.basis=cents(animalCost(c)+stock*feedUnit);
      c.food=clamp(c.food+57);c.fed=true;c.feed=val;
      c.trust=clamp(c.trust+4);
      break;
    }
    case 'water':
      if(c.water>89)return '水量充足';
      if(!s.waterTank)return '水罐空了，请先到风车井补水';
      c.water=100;s.waterTank--;break;
    case 'brush':case 'groom':
      if(c.brushed)return '今天刷过毛了';
      c.checked=true;c.clean=100;c.calm=clamp(c.calm+13);c.trust=clamp(c.trust+(action==='brush'?19:12));c.brushed=true;
      if(action==='brush')c.calm=clamp(c.calm+5);break;
    case 'walk':
      if(c.walked)return '今天已经散过步';
      c.walked=true;c.calm=clamp(c.calm+15);c.trust=clamp(c.trust+6);c.food=clamp(c.food-6);break;
    case 'gate': c.field=1-c.field;break;
    case 'vet':
      if(c.vet)return '兽医今天已来过';
      if(s.money<24)return '出诊费需要 $24';
      c.checked=true;flow(s,'care',-24);c.basis=cents(animalCost(c)+24);c.vet=true;c.health=clamp(c.health+27);break;
    case 'mate': {
      const {reason}=breeding(s,c);
      if(reason)return reason;
      if(!has(breeds,val))return '请选择种源';
      flow(s,'livestock',-serviceFee);
      c.term=c.pregnant=pregnancyNights;c.sire=val;break;
    }
    case 'rename': {
      const n=idName(val,8);
      if(!n)return '请填写名字';
      c.name=n;break;
    }
    default:return '未登记的照料动作';
  }
  return '';
}
// An older heifer costs more than a weaned calf. The premium is part
// of her basis and separate from the service charge for a future calf.
export const marketPrice=(s,type,kind='calf')=>Math.round(breeds[type].cost*(.92+roll(s.seed+s.day*37+breeds[type].cost)*.16)*(kind==='heifer'?1.8:1));
export const lotSex=id=>id%3?'F':'M';
export function purchase(s,breed,kind='calf') {
  if(!has(breeds,breed))return '没有这种牛';
  if(!['calf','heifer'].includes(kind))return '请选择小牛或适龄母牛';
  const price=marketPrice(s,breed,kind);
  if(nursery(s).vacant<=0)return '预留产犊位后，围场已满';
  if(s.money<price)return '购牛款不足';
  flow(s,'livestock',-price);
  const id=s.nextTag++;
  const young=kind==='calf';
  const animal=young?makeAnimal(id,breed,'小牛 '+id,7,213+Math.round(roll(id)*47),lotSex(id)):
    makeAnimal(id,breed,'母牛 '+id,18,420,'F');
  animal.basis=price;animal.water=75;animal.food=69;
  if(!young)animal.keep=true;
  s.herd.push(animal);return '';
}
// The feeder covers a missed supper. Never pre-empt tomorrow's pasture
// or take milk from a calf. Share the exact hay draw with the UI preview.
export function supperPlan(s){
 const enabled=!!s.owns.silo&&s.siloOn!==false;
 const candidates=s.herd.filter(c=>!c.fed&&c.age>=3).sort((a,b)=>a.food-b.food||a.id-b.id);
 const home=Math.min(candidates.length,s.farm.hay);
 const stock=Math.min(candidates.length-home,s.feedStock);
 return {enabled,home,stock,missing:candidates.length-home-stock,candidates};
}
export function feedSupper(s,logs){
 const {enabled,home,stock,missing,candidates}=supperPlan(s);
 if(!enabled||!candidates.length)return;
 let count=0;
 for(const c of candidates){
  const trust=c.trust,calm=c.calm;
  if(tend(s,c,'feed','hay'))continue;
  c.trust=trust;c.calm=calm;count++;
 }
 if(count){
  s.today.fed+=count;s.today.supper=count;
  logs.push('饲喂机补喂 '+count+' 头 · 自收干草 '+home+' 份，料仓 '+stock+' 份。');
 }
 if(missing)logs.push('饲喂机缺料，仍有 '+missing+' 头断奶牛没吃上。');
}
export function nightHerd(s,logs) {
  const w=weatherTable[s.weather],born=[];
  const away=new Set(s.today?.camp?.tags);
  for (const c of s.herd) {
    const b=breeds[c.breed],r=rations[c.feed],kid=c.age<6;
    const weatherStress=s.weather==='heat'?Math.max(0,100-b.heat)*.4*(s.owns.awning||c.shade?.18:1):s.weather==='frost'?(c.breed==='highland'?0:8):0;
    const poor=c.food<36||c.water<30;
    const outside=away.has(c.id),dust=outside?8:100-s.barn;
    const crowd=outside?0:Math.max(0,s.herd.filter(a=>!away.has(a.id)&&a.field===c.field).length-capacity(s)*.55);
    c.calm=one(clamp(c.calm+(c.brushed?4:-2)+(c.walked?3:0)+c.trust*.035-2*crowd-weatherStress-(poor?14:0)));
    c.clean=one(clamp(c.clean-10-dust*.09-(w.id==='rain'?10:0)));
    const risk=((100-c.clean)*.0015+dust*.001+weatherStress*.004)*(c.checked?.61:1);
    const ill=!c.vet&&roll(s.seed+c.id*991+s.day*41)<risk;
    c.health=one(clamp(c.health+(poor?-12:2.5)-(ill?15:0)-(c.calm<22?6:0)-(c.clean<28?4:0),7,100));
    if(ill||c.health<40)logs.push(c.name+' 身体不适，可以预约兽医。');
    c.basis??=animalCost(c);
    const gain=b.gain*r.growth*(kid?.81:1)*(c.kg>570?.28:1)*(c.health/100)*(.7+c.calm*.003);
    c.kg=one(clamp(c.kg+(poor?-1.6:gain*3.2)+(c.walked?-.2:0),45,790));
    c.age=Math.round((c.age+3/28)*100)/100;
    c.grass=one(clamp(c.grass*.91+Math.min(1,r.grass)*9));
    c.fat=one(clamp(c.fat+(poor?-.7:(r.growth-.7)*.85+c.genes*.0015-(c.walked?.15:0)),3,36));
    c.trust=one(clamp(c.trust-(poor?8:1)));
    c.history.push([s.day,c.kg,metrics(c).quality]);c.history=c.history.slice(-14);
    if(c.pregnant&&!--c.pregnant){
      const sire=c.sire||'angus',id=s.nextTag++;
      const calf=makeAnimal(id,roll(id)<.5?c.breed:sire,'小牛 '+id,0,37+Math.round(roll(id*2)*7),roll(id*3)<.55?'F':'M',
        Math.round(clamp((c.genes+breeds[sire].marble)*.5+roll(id)*6-3)));
      calf.basis=serviceFee;calf.parent=c.name+' × '+breeds[sire].name;
      calf.dam=c.id;calf.born=s.day+1;calf.field=c.field;
      delete c.term;born.push(calf);
      logs.push(c.name+' 产下 #'+id+'，到围场的「繁育」页喂第一瓶奶。');
    }
    c.food=one(clamp(c.food-47));c.water=one(clamp(c.water-47*w.water));
    c.checked=c.grazed=c.brushed=c.vet=c.fed=c.walked=c.shade=c.accompanied=false;
    delete c.manger;
    if(s.owns.pump&&!outside)c.water=100;
  }
  s.herd.push(...born);
  s.barn=one(clamp(s.barn-(s.herd.length-away.size)*2.7));
  s.grass=s.grass.map(x=>one(clamp(x+w.growth*(s.owns.field?11:7))));
}
export const yieldGrams=c=>Math.floor(c.kg*1000*.39/100)*100;
export const contracts={whole:['全量自留',1],butcher:['留两成 · 其余分销',.2],prime:['留 8% · 其余分销',.08]};
export function quoteCow(c,plan='whole'){
 const quality=metrics(c),total=yieldGrams(c);
 const grams=Math.floor(total*contracts[plan][1]/100)*100;
 const income=Math.round((total-grams)/1000*(1.8+quality.quality*.024));
 return {...quality,grams,total,income,rate:(animalCost(c)+62)*1000/total};
}
export function processCow(s,c,plan) {
  if(!c||!s.herd.includes(c))return '牛只已转出';
  if(c.keep)return '已标记留养，请先在出栏页解除留养';
  if(phase(c)!=='成牛'||c.pregnant||c.health<65||c.vet)return '须选择健康、未孕、当天未就诊且达到出栏标准的成牛';
  if(s.herd.length<=1)return '保留至少一头牛继续经营';
  if(!has(contracts,plan))return '请选择供应合同';
  if(s.money<62)return '加工和冷运需要 $62';
  if(s.shipments.length+s.cuts.length>=18||s.freezer.length+s.shipments.filter(x=>x.own).length>=24)return '预留仓位不足，请先清理库存';
  const shipment={arrival:s.day+2,id:'F'+s.serial++,breed:c.breed,source:'自养 · '+c.name+' #'+c.id,own:true,
    plan,...quoteCow(c,plan)};
  if(c.fields)shipment.finish=signature(c.fields);
  flow(s,'care',-62);s.shipments.push(shipment);openSource(s,shipment,s.day,c.id);
  s.herd.splice(s.herd.indexOf(c),1);
  s.record.unshift({day:s.day,tag:c.id,kg:c.kg,months:one(c.age),feed:c.feed,basis:animalCost(c),
    sire:c.parent||'',trust:one(c.trust),...shipment});s.record.length=Math.min(s.record.length,25);
  return '';
}
export function cutBatch(info,day) {
  const dist=[36,20,12,15,12,5],parts=dist.map(percent=>Math.floor(info.grams*percent/100));
  parts[0]+=info.grams-sum(parts);
  return {...info,parts,arrived:day,fresh:12,age:0,aging:false};
}
export const foreignCost=(s,breed)=>Math.round(marketPrice(s,breed)*.083);
export function orderBeef(s,breed) {
  if (!has(breeds,breed))return '请选择肉源';
  if(s.shipments.length+s.cuts.length>=18)return '冷库预订已满';
  const b=breeds[breed],cost=foreignCost(s,breed);
  if(s.money<cost)return '余额不足';
  const merit=Math.round((b.marble+75)/2+roll(s.serial+22)*5-3);
  flow(s,'inventory',-cost);s.shipments.push({rate:cost/2.4,arrival:s.day+1,id:'T'+s.serial++,breed,own:false,source:b.origin,
    grams:2400,income:0,marble:b.marble,quality:merit,flavor:74+Math.round(roll(s.serial)*15),juice:merit,tender:merit});openSource(s,s.shipments.at(-1));
  return '';
}
export function newLot(batch,recipe,grams,id,day){
  const fat=clamp(sum(recipe.mix.map((x,i)=>x*cutList[i].fat))/100+(batch.marble-72)*.14,4,55);
  const quality=clamp(batch.quality+Math.min(batch.age*.88,9)-Math.max(0,batch.age-12)*1.7);
  return {id,grams,day,rate:kgCost(batch),fresh:2,breed:batch.breed,source:batch.source,batch:batch.id,originId:batch.parent||batch.id,
    name:recipe.name,own:batch.own,fat:one(fat),quality:Math.round(quality),grind:recipe.grind,mix:recipe.mix.slice(),
    flavor:one(clamp(batch.flavor+recipe.mix[1]*.085+batch.age*.8)),tender:one(clamp(batch.tender+(6-recipe.grind)*1.2+batch.age*.5)),
    juice:one(clamp(batch.juice+(fat-20)*.62)),age:batch.age};
}
export function startMeat(s) {
  const a=cutBatch({id:'F07',breed:'angus',own:true,source:'自养 · 西坡 #097',grams:10800,income:0,marble:81,flavor:84,tender:80,quality:83,juice:82},-3);
  a.age=4;
  const b=cutBatch({id:'F09',breed:'shorthorn',own:true,source:'自养 · 棕榈 #099',grams:4800,income:0,marble:63,flavor:88,tender:74,quality:77,juice:76},-1);
  b.age=2;s.cuts.push(a,b);openSource(s,b,0,99);openSource(s,a,0,97);
  for(const [batch,idx,g] of [[a,0,1200],[b,1,800]]){
    const r=structuredClone(formulas[idx]);r.name=idx?'西坡粗绞':'牧场招牌';
    grind(s,batch.id,r,g);
  }
}
export function validateRecipe(r){
  if(!r||!Array.isArray(r.mix)||r.mix.length!==6||!r.mix.every(x=>Number.isInteger(x)&&x>=0&&x<=100)||sum(r.mix)!==100)return '六个部位的占比需合计 100%';
  if(![3,4,5,6,7,8,9,10].includes(r.grind))return '绞盘孔径应为 3–10 毫米';
  if(!idName(r.name))return '请给配方起名';
  if(r.mix[5]>18)return '独立牛脂比例上限为 18%';
  return '';
}
export function grind(s,batchId,r,grams) {
  const err=validateRecipe(r);if(err)return err;
  const b=s.cuts.find(x=>x.id===batchId);
  if(!b||b.fresh<=(s.owns.cold?-6:0))return '找不到这一批原料';
  if(!Number.isInteger(grams)||grams%100||grams<100||grams>3000)return '请选择 100 至 3000 克，按百克递增';
  const take=r.mix.map(x=>x*grams/100);
  const idx=take.findIndex((x,i)=>x>b.parts[i]);
  if(idx>=0)return cutList[idx].name+' 还缺 '+(take[idx]-b.parts[idx])+' 克';
  if(s.lots.length>=14)return '分装格已满，先处理旧肉馅';
  b.parts=b.parts.map((n,i)=>n-take[i]);
  const lot=newLot(b,{...r,name:idName(r.name)},grams,'G'+s.serial++,s.day);
  s.lots.push(lot);
  if(!sum(b.parts))s.cuts=s.cuts.filter(x=>x!==b);
  if(!s.feature)s.feature=lot.id;return '';
}
export function storeRecipe(s,r) {
  const err=validateRecipe(r);if(err)return err;
  const name=idName(r.name);
  if(s.recipes.some(x=>x.name===name))return '配方名称已使用';
  if(s.recipes.length>=16)return '配方本已满';
  s.recipes.push({name,grind:r.grind,mix:r.mix.slice()});return '';
}
export function nightCold(s,logs){
  const outage=s.weather==='rain'&&!s.owns.solar&&s.day%4===0?2:0;
  if(outage)logs.push('暴雨停电，冷链缩短两天。');
  let drying=0;
  for(const b of s.cuts){
    if(b.aging){
      const old=sum(b.parts);b.age++;b.parts=b.parts.map(x=>Math.floor(x*.984));
      const shrink=old-sum(b.parts);drying+=shrink;loss(s,b,shrink);moveMeat(s,b,'dry',shrink);
    }
    b.fresh-=1+outage;
  }
  for(const b of s.lots)b.fresh-=1+outage;
  if(s.prep)s.prep.lot.fresh-=1+outage;
  const limit=s.owns.cold?-6:0;
  let waste=0;
  const expire=(x,g)=>{waste+=g;loss(s,x,g);moveMeat(s,x,'expired',g)};
  if(s.prep?.lot.fresh<=0){
    expire(s.prep.lot,s.prep.lot.grams);s.prep=null;
    logs.push('制饼台上的半成品已过期。');
  }
  for(const b of s.cuts)if(b.fresh<=limit)expire(b,sum(b.parts));
  for(const l of s.lots)if(l.fresh<=0)expire(l,l.grams);
  for(const box of s.freezer)if(--box.frozen<=0)expire(box,box.grams);
  s.freezer=s.freezer.filter(box=>box.frozen>0);
  if(drying)logs.push('熟成失水 '+drying+' g。');
  if(waste)logs.push('已废弃过期原料 '+one(waste/1000)+' kg。');
  s.cuts=s.cuts.filter(b=>b.fresh>limit&&sum(b.parts)>0);
  s.lots=s.lots.filter(l=>l.fresh>0&&l.grams>0);
  if(!s.lots.some(b=>b.id===s.feature))s.feature=s.lots[0]?.id??null;
  for(const ship of s.shipments.filter(x=>x.arrival<=s.day+1)){
    if(ship.income)sold(s,ship,(ship.total??ship.grams)-ship.grams,ship.income);
    const fresh=ship.own?Math.min(4200,ship.grams):ship.grams;
    const frozen=ship.grams-fresh;
    s.cuts.push(cutBatch({...ship,grams:fresh},s.day+1));
    if(frozen)s.freezer.push({...ship,grams:frozen,frozen:coldDays});
    logs.push(ship.source+' 到货 '+one(fresh/1000)+' kg'+(frozen?'，代冻 '+one(frozen/1000)+' kg':'')+(ship.income?'，分销收入 $'+ship.income:'')+'。');
  }
  s.shipments=s.shipments.filter(x=>x.arrival>s.day+1);
}

export const boxes=[1400,2800,5600,8400];
// Parcels from a single slaughter order retain the same parent code.
// The oldest use-by date wins. Never refresh a parcel or mix suppliers.
export function siblings(s,b){
 if(!b?.own)return [];
 return s.cuts.filter(x=>x.own&&(x.parent||x.id)===(b.parent||b.id)&&x.breed===b.breed&&
   x.age===b.age&&x.aging===b.aging&&x.source===b.source);
}
export function consolidate(s,id){
 const batch=s.cuts.find(b=>b.id===id);
 const group=siblings(s,batch);
 if(group.length<2)return '需要同一耳标、同一熟成状态的两包以上鲜肉';
 const grams=sum(group.map(x=>sum(x.parts)));
 const value=sum(group.map(x=>kgCost(x)*sum(x.parts)));
 const parts=batch.parts.map((_,i)=>sum(group.map(x=>x.parts[i])));
 s.cuts=s.cuts.filter(x=>!group.includes(x));
 s.cuts.push({...batch,parent:batch.parent||batch.id,id:'D'+s.serial++,grams,parts,
  fresh:Math.min(...group.map(x=>x.fresh)),arrived:Math.min(...group.map(x=>x.arrived)),rate:value/grams});
 return '';
}
export function releaseBox(s,id,amount){
 const pack=s.freezer.find(x=>x.id===id);
 if(!pack||!Number.isInteger(amount)||amount<90||amount>8400||amount%10)return '每次取货 90 至 8400 g，按 10 g 递增';
 if(s.cuts.length+s.shipments.length>=18)return '店内冷藏柜已满';
 const grams=Math.min(pack.grams,amount);
 const {frozen,...origin}=pack;
 s.cuts.push(cutBatch({...origin,parent:id,id:'D'+s.serial++,grams},s.day));
 pack.grams-=grams;
 if(!pack.grams)s.freezer.splice(s.freezer.indexOf(pack),1);
 return '';
}
// Approximate lead time at the current ration. Weight and health vary
// each day, pregnancy and a vet visit are hard lower bounds.
export function readyIn(c){
 const rate=breeds[c.breed].gain*rations[c.feed].growth*(c.age<6?.81:1)*3.2*Math.max(.65,c.health/100)*(.7+c.calm*.003)-(c.walked?.2:0);
 return Math.max(c.pregnant,c.vet?1:0,Math.ceil((65-c.health)/2.5),
  Math.ceil((17-c.age)/.11-1e-7),Math.ceil((440-c.kg)/Math.max(.25,rate)));
}
export function supply(s,grams=140,servings=6){
 const fresh=sum(s.cuts.map(b=>sum(b.parts))),ground=sum(s.lots.map(l=>l.grams));
 const frozen=sum(s.freezer.map(b=>b.grams)),inbound=sum(s.shipments.map(b=>b.grams));
 const own=sum(s.cuts.filter(b=>b.own).map(b=>sum(b.parts)))+
   sum([...s.lots,...s.freezer].filter(b=>b.own).map(b=>b.grams));
 const pending=s.prep?.lot.grams||0;
 const total=fresh+ground+frozen+pending,daily=grams*servings;
 const herd=s.herd.map(c=>({c,days:readyIn(c),yield:yieldGrams(c)})).sort((a,b)=>a.days-b.days);
 return {fresh,ground,frozen,inbound,pending,own:own+(s.prep?.lot.own?pending:0),total,herd,daily,servings,grams,days:Math.floor(total/daily)};
}
