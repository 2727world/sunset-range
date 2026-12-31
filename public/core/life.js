import {passOffer,addPass,program} from './relay.js';
import {micAction} from './soundwalk.js';
import {bookAir,airTicket,pressTape,nameTape,tapesOf} from './radio.js';
import {manage,staffClock,staffAt,applicants,drinkWork,handlesDrinks,manualCup,releaseCup,endCup,heldCup} from './staff.js';
import {takeCall,boxMeal,handMeal,cookMeal,openBox,cancelMeal,completedMeals,outsideLine} from './takeaway.js';
import {lostNotice,rescuePay} from './stray.js';
import {locals,callOn,friends,streetFair} from './community.js';
import {grazingLine} from './lease.js';
import {initialRange,newGrass,highland} from './country.js';
import {guestLine,rememberWork,conversation} from './neighbors.js';
import {wear,keepClothes} from './wardrobe.js';
import {clockRun,courseNames,gradeOf,topMedal,medal} from './barrels.js';
import {collection,wildlife} from './wildlife.js';
import {packLunch,eatLunch,lunches} from './picnic.js';
import {cleaningOps,utilityWork} from './utility.js';
import {yardOps,yardWork} from './yard.js';
import {barnOps,barnWork} from './barn.js';
import {invite,quoteLetter,letterTicket,gradeLetter,letterHistory} from './letters.js';
import {moveMeat} from './stock.js';
import {recordDish} from './trace.js';
import {fieldOps,farmStart,farmWork,nextHarvest,takeIngredient} from './farm.js';
import {serveBite} from './offering.js';
import {prepOps,prepAction,usable} from './prep.js';
import {reserveGroup,quoteGroup,groupTicket,gradeGroup} from './catering.js';
import {flow,sold,bulkValue,charges,billTotal,valueOf,cents,closeBooks} from './accounts.js';
import {emblemCount} from './muster.js';
import {atCamp} from './nightpen.js';
import {resumePasture,trailCommand,trailTick,trailWords} from './pasture.js';
import {custom,backHome} from './freight.js';
import {takeReturn,compressor} from './dispatch.js';
import {startHaul,endHaul,transferHay,fuelRate} from './route.js';
import {weatherTable,upgrades,clamp,one,people,styles,clock,sum,roll,has,section,costOf,caseCost,refill} from './catalog.js';
import {ranchStart,feedSupper,tend,purchase,processCow,releaseBox,consolidate,startMeat,nightHerd,nightCold,orderBeef,grind,storeRecipe,weatherAt,metrics,phase} from './herd.js';
import {makeKitchen,heatStep} from './fire.js';
import {stockRoom,operate,newTicket,menuPrice,remember,houseOrder,judge,clearServed} from './kitchen.js';

export const chores={
 hay:['采购 36 份日粮',32,20,'料仓最多存 180 份'],
 pump:['打满水罐',0,8,'风车井可提供 24 份清水'],
 muck:['清扫牛舍',0,32,'降低牛群患病概率'],
 wash:['刷洗餐具与台面',0,12,'用海绵擦掉残渍，再开水冲净归架'],
 repair:['保养烤台',12,28,'刮掉焦垢，紧固螺栓后付套件费，恢复蓄热'],
 food:['做一份员工餐',5,20,'补足饱腹感'],
 nap:['小睡一小时',0,60,'恢复精力'],
 gas:['给皮卡加油',0,0,'每升 $0.30，按实际加油量收费'],
 job:['帮邻场装车',0,90,'亲自码放 6 组货物、拉紧两根绑带。与自驾送货每日二选一'],
 supplies:['一键补足低库存',0,20,'库存不足 4 份的配料各进一箱，每箱 6 份'],
 long:['把牧场托管一周',0,0,'每天 $16 另计固定费用，停业七天。若资金不足将提前结束']
};
export function createSave(seed=42){
 const s={v:1,seed,range:initialRange(),day:1,minute:420,weather:'clear',money:540,rep:41,hunger:84,fatigue:7,hygiene:85,
   fuel:34,condition:86,owns:{},prep:null,debt:0,failed:false,arrears:0,stock:stockRoom(8),menu:[],price:1,staff:[],dishes:0,focus:101,
   state:'ranch',k:null,ticket:null,review:null,regulars:{},summary:null,reviews:[],log:[],totals:{guests:0,stars:0,own:0,earned:0},
   records:[],badges:[],avatar:0,lastPlan:[],farm:farmStart(),...ranchStart()};
 startMeat(s);resetDay(s);return s;
}
export const wholeHour=s=>clock(s.minute);
export function currentEvent(s){
 if(s.day===1)return {title:'重新开门',text:'夜班司机山姆会来吃晚饭。他还记得上次的焦脆边。',extra:0};
 if(s.day===2)return {title:'店主推荐',text:'班尼想来尝鲜。给他做一款有夹层和酱料的汉堡，满意的话，他会记住你的搭配。',extra:0};
 if(!streetFair(s)&&s.day%4===0&&s.day%5!==0&&s.day%7!==0&&s.regulars.ben?.house){
  const v=s.regulars.ben;
  return {title:'班尼又来了',text:'他想点之前那款「'+v.blend+'」。备好同品种、同配方的肉馅，老主顾愿意多付 $4。',extra:0};
 }
 if(streetFair(s))return {title:'七号街夜市',text:'老朋友喊街坊过来逛夜市，今晚多留两桌。',extra:2};
 if(s.day%7===0)return {title:'周末车聚',text:'车友们开始在镇上集合。今晚多备两份牛肉。',extra:2};
 if(s.day%5===0)return {title:'小镇美食专栏',text:'报社编辑会到店，满意的专访能让更多人记住你的招牌。',extra:1};
 if(s.weather==='rain')return {title:'雨夜',text:s.day%4===0?'有停电预警。后备电源可以保护冷库。':'雨天会让牧草生长，今晚客流偏少。',extra:0};
 if(s.weather==='heat')return {title:'干热季风',text:'饮水消耗增加。给牛群补满清水并检查遮阳棚。',extra:0};
 return {title:'回头客',text:'熟客可能再点上一回吃过的搭配。好评能为你带来小费与名气。',extra:0};
}
export function guests(s) {
 if(s.day===1)return 3;
 const base=3+Math.floor(s.rep/27)+currentEvent(s).extra+(s.owns.chairs?1:0)+(s.owns.sign?1:0);
 return clamp(Math.round(base*weatherTable[s.weather].demand*(2-s.price)),2,10);
}
function resetDay(s) {
 s.today={start:s.money,flows:{},tradeCost:0,coldWaste:0,spoilage:0,fed:0,made:0,income:0,tips:0,good:0,scores:[],lost:0,job:false,km:0,clean:false,orders:0,house:0,waste:0,items:0};
}
export const readyStock=s=>s.lots.filter(l=>usable(l)&&(!s.menu.length||s.menu.includes(l.id)));
export const volume=s=>sum(readyStock(s).map(l=>l.grams));
// Plan a shift from the stock on the menu. A double or a made-to-order
// extra-thick patty may exhaust a batch earlier. Reserve a convoy first.
export function servicePlan(s){
 const lots=readyStock(s),g=s.today.group;
 const proposal=s.today.letter&&quoteLetter(s,s.today.letter);
 const letter=proposal?.q?proposal:null;
 let patties=0,stuff=0,onion=0;
 for(const b of lots){
  const grams=b.grams-(b===letter?.lot?letter.grams:0);
  const n=Math.floor(grams/(b.form?.g??90));
  if(b.form?.style==='stuff')stuff+=n;
  else if(b.form?.style==='okla')onion+=n;
  else patties+=n;
 }
 const q=letter?.q;
 const cheddar=q?(q.cheese==='cheddar'?q.patties:0)+Number(q.style==='stuff'):0;
 const onions=q?Number(q.style==='okla')+Number(q.veg.includes('onion')):0;
 patties+=Math.min(stuff,s.stock.cheddar-cheddar)+Math.min(onion,s.stock.onion-onions)+(q?.patties||0);
 const buns=sum(Object.entries(s.stock).map(([id,n])=>section(id)==='bun'?n:0));
 const capacity=Math.max(0,Math.min(buns,patties-(g?g.n-1:q?q.patties-1:0)));
 const demand=Math.min(10,guests(s)+Number(!!g||!!q));
 const orders=Math.min(capacity,demand,s.today.limit||10);
 return {orders,demand,capacity,buns,patties};
}
// Use one reproducible example instead of revealing the evening's orders.
// Rent and earlier test cooks count. Do not count tips or tomorrow's waste.
export function shiftEstimate(s,plan=servicePlan(s)){
 const proposal=s.today.letter&&quoteLetter(s,s.today.letter);
 const group=s.today.group||(proposal?.q?{price:proposal.price,cost:proposal.cost,lot:proposal.lot.id,g:proposal.grams,n:1}:null);
 const regular=plan.orders-Number(!!group);
 if(!plan.orders)return null;
 const bills=charges(s,false,plan.orders);
 const costs=billTotal(bills)-bills.settlement+s.today.items-(s.today.flows?.wages||0);
 const reserved=group?.price||0;
 const direct=group?.cost||0;
 const estimate=(receipts,items)=>cents(receipts-Math.ceil(receipts*.08)-costs-items);
 if(!regular)return {regular,net:estimate(reserved,direct)};
 const spare=readyStock(s).filter(l=>l.id!==group?.lot||l.grams>group.g*group.n);
 const lot=spare.find(l=>l.id===s.feature)||spare[0];
 if(!lot)return null;
 const style=lot.form?.style||(lot.grams>=140?'house':'smash');
 const grams=lot.form?.g??styles[style].g;
 const price=menuPrice(s,lot,{style,patties:1,veg:['pickle'],sides:[]});
 const food=['sesame','pickle','mustard','american'];
 if(style==='stuff')food.push('cheddar');
 if(style==='okla')food.push('onion');
 const plate=i=>cents(cents(valueOf(lot,grams))+sum(food.map(id=>cents((s.farm?.produce[id]?.[i]??costOf(id)*100)/100))));
 const per=plate(0);
 const items=direct+sum(Array.from({length:regular},(_,i)=>plate(i)));
 const airPrice=s.today.radio?menuPrice(s,lot,{sides:[]},true)+4:0;
 const net=estimate(reserved+price*regular+(airPrice?airPrice-price:0),items);
 // An integer menu price, including the same rounded payment fee as closing.
 const receipts=Math.ceil(Math.ceil(cents(costs+items))*100/92);
 const minimum=Math.max(0,Math.ceil((receipts-reserved)/regular));
 return {regular,net,minimum,price,per,grams,style,id:lot.id,...(airPrice?{airPrice}:{})};
}
export function work(s,mins,effort=1,serving=0) {
 if(!Number.isFinite(mins)||mins<0)return;
 const spent=Math.min(1440-s.minute,mins);
 s.hunger=clamp(s.hunger-spent*(.036+.016*effort));
 s.fatigue=clamp(s.fatigue+spent*(.031+.027*effort)*(s.hunger<20?1.55:1));
 if(s.today?.hands)staffClock(s,spent,serving);
 s.minute+=spent;
}
export function drive(s,dist) {
 if(!Number.isFinite(dist)||dist<0||s.fuel<dist*fuelRate)return false;
 s.fuel-=dist*fuelRate;s.today.km+=dist*.001;return true;
}
export const seasonGoal=s=>[
 ['第一桌','送出一份顾客接受的汉堡',s.totals.guests,1],
 ['牧场领队','全群吃饱喝足，亲自清点归栏',s.totals.outings||0,1],
 ['风车匠','接通三台双路风力水泵，灌溉牧草',s.totals.waterworks||0,3],
 ['寻牛好搭档','把三头迷路的小牛带回母牛身边',s.totals.reunited||0,3],
 ['七地牧犬','和麦粒在七片牧地都收过一次牛',emblemCount(s),7],
 ['转场牧人','完成 3 次邻场控草，带全群归栏',s.totals.leases||0,3],
 ['老街坊','帮过忙又来店吃过饭的邻居达到 3 家',friends(s).length,3],
 ['飞盘好搭档','麦粒在半空接住 10 次飞盘',s.totals.catches||0,10],
 ['干草清香','亲手铲运并铺完 3 次牛舍',s.totals.barns||0,3],
 ['老朋友','与牛群慢走同行 8 头次',s.totals.bonds||0,8],
 ['随行摄影师','为小镇报社拍 3 张牧场照片',s.totals.pictures||0,3],
 ['山谷博物志','拍下四种野生动物各自的招牌瞬间',collection(s).gold,4],
 ['趁热吃','把亲手做的汉堡送到十二处工作地点',completedMeals(s),12],
 ['山谷风味','让三个不同牧地的自养牛肉各获得 70 分以上好评',Object.keys(s.localDishes||{}).length,3],
 ['自家招牌','卖出 8 份自养牛肉汉堡',s.totals.own,8],
 ['牧场主','培养出一头综合品质 88 以上的牛',Math.max(0,...s.herd.map(c=>metrics(c).quality),...s.record.map(c=>c.quality)),88],
 ['值得绕路','收获 15 次五星评价',s.totals.stars,15],
 ['从牧场到餐桌','用本场出栏牛，亲手制饼并售出第一份',s.totals.traced||0,1],
 ['手作工坊','亲手称重、成型并装盘 20 块肉饼',s.totals.formed||0,20],
 ['公路餐车','让车队领队验收通过一笔团餐',s.totals.convoys||0,1],
 ['独家菜单','保存三款自己设计的肉馅',s.recipes.length-4,3],
 ['默契牧手','把牛赶进花甸，退开让它停稳 6 次',s.totals.herded||0,6],
 ['马背巡牧','与伙伴们累计骑行 500 米',s.totals.ridden||0,500],
 ['马背生风','在左手、右手绕桶两条线路都拿到金章',Object.values(s.bestRuns||{}).filter(r=>topMedal(r)===3).length,2],
 ['装车能手','完成 3 次邻场装车交接',s.totals.packed||0,3],
 ['田野收获','亲自收割并处理四捆干草',s.totals.bales||0,4],
 ['后院菜农','收获 24 份自种蔬菜',s.totals.picked||0,24],
 ['掌心日粮','完成 6 次亲手饲喂',s.totals.handFed||0,6],
 ['小镇名店','让名气达到 85',Math.round(s.rep),85],
 ['七号夜台','用你设计的汉堡收录第一面故事',tapesOf(s),1],
 ['另一种滋味','集齐八位听众的十六段故事',tapesOf(s),16],
 ['从头到尾','完成一次专业出栏并收到牛肉',s.record.filter(b=>b.arrival<=s.day).length,1]
].map(([name,goal,value,limit])=>({name,goal,value,limit,got:s.badges.includes(name)||value>=limit}));
function log(s,text){s.log.unshift({day:s.day,time:wholeHour(s),text});s.log=s.log.slice(0,32)}
function cowAction(s,a){
 if(a.task==='offer'){
  const c=s.herd.find(v=>v.id===a.tag);
  const error=serveBite(s,c,a.value,a.i);
  if(error)return error;
  work(s,a.i===0?8:2,1.55);
  if(!c.manger)log(s,'亲手饲喂 · #'+c.id+' '+c.name+'，心情与信任提升');
  return '';
 }
 if(a.tag==='all')return '请去放牧，或在围场逐头照料';
 if(['feed','walk','groom','water'].includes(a.task))return '请用料盆手喂、刷毛、出门散步或到牛舍开阀饮水';
 const c=s.herd.find(c=>c.id===a.tag);
 const error=tend(s,c,a.task,a.value);if(error)return error;
 work(s,({check:3,gate:3,brush:9,vet:30,mate:25,rename:0}[a.task]??6),1.55);
 if(a.task==='mate')log(s,'#'+c.id+' '+c.name+' 配种成功，预计第 '+(s.day+c.pregnant)+' 天产犊。');
 return '';
}
export function ranchAction(s,a,seat=0,seats=[0]) {
 if(!a||typeof a.op!=='string')return '请选择动作';
 if(s.state!=='ranch')return '营业期间无法离开厨房';
 if((a.op==='cow'||a.op==='contract')&&atCamp(s,a.tag))return '这头牛正在驻牧，先从围场请邻居带回';
 if(s.today.route){
   const r=s.today.route;
   if(a.op==='abortHaul'){
    if(r.hot){cancelMeal(s);log(s,'外送取消 · 这份餐点已报损。')}
    s.today.route=null;return '';
   }
   if(r.hot){
    if(a.op==='unbox')return openBox(s);
    if(a.op==='handMeal'){
     const err=handMeal(s);
     if(!err){work(s,15,1.04);log(s,outsideLine(s.today.outside))}
     return err;
    }
    if(!['transferHay','compressor','pilot'].includes(a.op))return '先把热餐交到客人手里';
   }
   if(a.op==='transferHay')return transferHay(s,a.id);
   if(custom(r)&&a.op==='backload')return takeReturn(s,r);
   if(custom(r)&&a.op==='compressor')return compressor(s,r);
   if(custom(r)&&a.op==='pilot'){r.manual=!r.manual;return ''}
   if(a.op!=='finishHaul')return '先完成或取消送货委托';
   const cash=s.money,err=endHaul(s);
   if(!err){work(s,custom(r)?backHome(r)?5:21:35,1.1);log(s,(backHome(r)?'返程到镇':'亲自送货')+'，收到 $'+Math.round(s.money-cash))}
   return err;
 }
 if(a.op==='soundwalk'&&!s.outing)return micAction(s,a,seat);
 if(a.op==='air'){
   const error=bookAir(s,a,seat);
   if(!error)log(s,a.id==='cancel'?'七号夜台 · 已腾出首桌。':'七号夜台 · 首桌留给'+people[a.id].name+'，用味道选故事。');
   return error;
 }
 if(a.op==='staff'){
   const err=manage(s,a,seat);if(err)return err;
   const name=applicants[a.id],v=staffAt(s,a.id);
   log(s,name.name+' · '+(a.task==='hire'?'上岗，已付 $'+name.wage:a.task==='rest'?'歇一会儿':a.task==='resume'?'已复工':name.modes[v.mode]));
   return '';
 }
 if(s.outing||trailWords.has(a.op)){
   const walk=s.outing?.walk,previous=walk?s.today.ramble:s.today.pasture;
   const muster=a.op==='muster'&&a.task==='close'&&!s.today.penned;
   const error=trailCommand(s,a,seat,seats);
   if(error)return error;
   if(a.op==='escort'&&s.today.drive&&!s.outing.drive){
    const t=s.today.drive;
    log(s,highland(t.id).title+' · 护送 '+t.heads+' 头牛，照应 '+t.helped+'/'+t.n+' 次 · 收到 $'+t.amount);
   }
   if(a.op==='postNote'){
    const f=highland(a.id);
    log(s,f.title+' · 带回'+people[f.neighbor].name+'的便签。今晚可在食客来信里预订，盖章多收 $6。');
   }
   if(a.op==='windmill'&&a.task==='open'){
    work(s,8,.62);log(s,highland(a.id).title+' · 接通分水箱，连续 3 夜增草，每夜多长 12 份，长满为止。');
   }
   if(muster){
    const t=s.today.penned;
    log(s,highland(t.field).title+' · 和麦粒收回 '+t.count+' 头牛，'+t.quiet+' 头没有受惊 · 收到 $'+t.pay);
   }
   if(a.op==='reunite')log(s,'送回'+lostNotice(s).name+' · '+lostNotice(s).owner+' 致谢 +$'+rescuePay);
   if(a.op==='observe'){
    const w=wildlife[a.id];
    log(s,'山谷手记 · '+w.name+' · '+(s.today.finds.at(-1).gold?w.habit+'（金边）':'初见'));
   }
   if(a.op==='picture'){
    const q=s.today.picture;
    flow(s,'press',q.pay);log(s,'小镇报社选中「'+q.title+'」，收到稿费 $'+q.pay);
   }
   const day=walk?s.today.ramble:s.today.pasture;
   if(day&&!s.outing&&previous!==day){
     if(!walk&&day.full)s.totals.outings=(s.totals.outings||0)+1;
     work(s,day.abort?24:8,1.12);
     log(s,(!walk&&s.today.grazing?.done?grazingLine(s.today.grazing)+' · ':'')+(day.abort?'提前收队':walk?'散步归来':s.today.camp?'交给夜班牧手':'清点归栏')+' · 平均 '+day.distance+' 米 · '+(walk?'':day.fresh+' 头吃草 · ')+day.bonds+' 头结伴同行。');
   }
   return '';
 }
 if(a.op==='wear')return wear(s,a,seat);
 if(s.minute>=1440&&!['sleep','closeDay'].includes(a.op))return '已经午夜，回屋休息吧';
 if(cleaningOps.has(a.op)){
  const result=utilityWork(s,a);if(typeof result==='string')return result;
  work(s,result.minutes,1.2);if(result.text)log(s,result.text);
  return '';
 }
 if(yardOps.has(a.op)){
  const result=yardWork(s,a);if(typeof result==='string')return result;
  work(s,result.minutes,1.1);if(result.text)log(s,result.text);
  return '';
 }
 if(barnOps.has(a.op)){
  const result=barnWork(s,a);if(typeof result==='string')return result;
  work(s,result.minutes,1.48);if(result.text)log(s,result.text);
  return '';
 }
 if(fieldOps.has(a.op)){
  if(s.minute>=1200)return '天色太暗，明天早晨再来吧';
  const result=farmWork(s,a);if(typeof result==='string')return result;
  work(s,result.minutes,1.36);if(result.text)log(s,result.text);
  return '';
 }
 if(prepOps.has(a.op)){
  const result=prepAction(s,a);if(typeof result==='string')return result;
  if(result.minutes)work(s,result.minutes,1.12);
  if(result.text)log(s,result.text);
  return '';
 }
 const id=a.id;
 switch(a.op){
  case 'recallCamp':{
    if(!s.today.camp)return '牛群都在家';
    delete s.today.camp;
    work(s,15,.34);log(s,'请牧手把牛带回了家，明天从自家木门出发。');return '';
  }
  case 'visit':{
    const err=callOn(s,a);if(err)return err;
    work(s,6,.45);
    log(s,people[id].name+' · '+(a.task==='invite'?'约好营业后来吃饭，有空桌就来':locals[id].gift));return '';
  }
  case 'invite':return invite(s,a);
  case 'convoy':
   if(a.i&&s.today.radio)return '首桌已留给七号夜台，请先取消点播';
   if(a.i&&s.today.letter)return '首桌已留给食客来信，请先取消邀请';
   return reserveGroup(s,a);
  case 'startHaul':return startHaul(s,a.id);
  case 'silo':
   if(!s.owns.silo||typeof a.value!=='boolean')return '请先安装自动饲喂机';
   if((s.siloOn!==false)===a.value)return '饲喂机已经是这个设置';
   s.siloOn=a.value;log(s,a.value?'已开启收工补喂':'已关闭收工补喂');return '';
  case 'cow':return cowAction(s,a);
  case 'packLunch':{
    const err=packLunch(s,id);if(err)return err;
    work(s,8,.62);
    log(s,'野餐篮 · '+lunches[id].name+'，装好带去松林山脊');
    return '';
  }
  case 'unpack':{
    if(!eatLunch(s))return '今天没有剩余的便当';
    work(s,10,.12);log(s,'在小屋吃完了'+lunches[s.today.lunch.id].name);
    return '';
  }
  case 'chore':{
    if(!has(chores,id))return '没有这项工作';
    const [name,price,duration]=chores[id];
    const restock=id==='supplies'?refill(s.stock):null,cost=restock?.cost??price;
    if(s.money<cost&&cost>0)return '现金不足，可以替邻居送货';
    if(id==='wash'||id==='repair')return '请到洗消台使用工具';
    if(id==='job'||id==='gas')return '请在车库装车或加油';
    if(id==='hay'&&s.feedStock>144)return '请给料仓留出 36 份空间';
    if(id==='muck'||id==='pump')return '请到牛舍里使用工具';
    if(id==='long'){
      if(s.money<112||s.arrears)return '先还清欠费并备足 $112 托管费';
      const start=s.day;
      for(let i=0;i<7;i++){endDay(s,true);if(s.arrears)break}
      s.summary.logs.unshift('已托管 '+(s.day-start)+' 天。下列收支为最后一天，完整记录见账房。');
      return '';
    }
    if(restock&&!restock.ids.length)return '暂无不足四份的配料';
    flow(s,['hay','supplies'].includes(id)?'inventory':'upkeep',-cost);work(s,duration,id==='nap'?0:1.4);
    if(id==='hay')s.feedStock+=36;
    if(id==='food')s.hunger=100;
    if(id==='nap')s.fatigue=clamp(s.fatigue-32);
    if(restock)for(const key of restock.ids)s.stock[key]+=6;
    log(s,name);break;
  }
  case 'buy': {
    const error=purchase(s,id,a.value);if(error)return error;
    work(s,32);log(s,'#'+s.herd.at(-1).id+(a.value==='heifer'?' 适龄母牛已入栏，可到围场查看繁育条件':' 小牛已进围场'));break;
  }
  case 'keep':{
    const c=s.herd.find(x=>x.id===a.tag);
    if(!c||typeof a.value!=='boolean')return '请选择要调整计划的牛';
    c.keep=a.value;log(s,c.name+(c.keep?' 已留养，不纳入出栏接力':' 已解除留养'));break;
  }
  case 'contract':{
    const c=s.herd.find(x=>x.id===a.tag);
    const err=processCow(s,c,id);if(err)return err;
    work(s,45);log(s,c.name+' 已由加工场接收，后天到货。');break;
  }
  case 'source':{
    const err=orderBeef(s,id);if(err)return err;
    work(s,10);log(s,'已预约冷运，次日到货。');break;
  }
  case 'stock':
    if(!has(s.stock,id)||s.stock[id]>30)return '请为这批货留出空间';
    if(s.money<caseCost(id))return '现金不足';
    flow(s,'inventory',-caseCost(id));s.stock[id]+=6;work(s,4);break;
  case 'upgrade':{
    if(!has(upgrades,id)||s.owns[id])return '设备已经安装';
    const u=upgrades[id];if(s.money<u.price)return '余额不足';
    flow(s,'equipment',-u.price);s.owns[id]=true;if(id==='sign')s.rep=clamp(s.rep+5);
    work(s,26);log(s,'已添置'+u.name);break;
  }
  case 'combine':{
    const err=consolidate(s,id);if(err)return err;
    const merged=s.cuts.at(-1);
    work(s,5);log(s,'同源合包 '+merged.grams+' g · '+merged.id+'，保鲜期按最早到期日计算');break;
  }
  case 'thaw':{
    if(s.minute>1340)return '留出至少 100 分钟取货与低温解冻';
    const err=releaseBox(s,id,a.grams);if(err)return err;
    const pack=s.cuts.at(-1);
    work(s,100,.35);log(s,pack.source+' · 取货解冻 '+pack.grams+' g，入柜 '+pack.id);break;
  }
  case 'repay':{
    if(!s.debt||s.money<.01)return '没有可偿还的本金或余额不足';
    if(![30,60,180].includes(a.value))return '还款数额无效';
    const paid=Math.min(s.money,s.debt,a.value);
    s.debt=cents(s.debt-paid);flow(s,'repay',-paid);log(s,'主动归还周转金 $'+paid);break;
  }
  case 'grind':{
    const err=grind(s,id,a.recipe,a.grams);if(err)return err;
    s.today.made+=a.grams;s.hygiene=clamp(s.hygiene-4);work(s,18);
    log(s,'新鲜绞制 '+a.grams+' g · '+s.lots.at(-1).name);break;
  }
  case 'saveRecipe':return storeRecipe(s,a.recipe);
  case 'aging':{
    const b=s.cuts.find(c=>c.id===id);
    if(!b)return '批次已用完';
    b.aging=!b.aging;break;
  }
  case 'sellFrozen':case 'sellCut':{
    const storage=a.op==='sellCut'?s.cuts:s.freezer;
    const b=storage.find(c=>c.id===id);
    if(!b)return '批次不存在';
    const grams=b.parts?sum(b.parts):b.grams,earned=bulkValue(b,grams);
    moveMeat(s,b,'bulk',grams);sold(s,b,grams,earned);storage.splice(storage.indexOf(b),1);log(s,'转售批次 '+b.id+'，收到 $'+earned);break;
  }
  case 'feature':
    if(!s.lots.some(x=>x.id===id&&usable(x)))return '该批库存不足';
    s.feature=id;if(s.menu.length&&!s.menu.includes(id))s.menu.push(id);break;
  case 'menu':
    if(!s.lots.some(x=>x.id===id&&usable(x)))return '没有可供应的肉';
    if(!s.menu.length)s.menu=s.lots.filter(usable).map(x=>x.id);
    if(s.menu.includes(id)){
      if(s.menu.length===1)return '菜单至少留一款肉';
      s.menu=s.menu.filter(x=>x!==id);
    }else s.menu.push(id);
    break;
  case 'limit':
    if(![0,1,3,5].includes(a.value))return '请选择接待上限';
    s.today.limit=a.value;break;
  case 'price':
    if(![.85,1,1.15,1.35].includes(a.value))return '价目表无此档';
    s.price=a.value;break;
  case 'advance':
    if(![30,60,120,240].includes(a.value))return '时间间隔有误';
    work(s,a.value,0);break;
  case 'lunchOrder':return takeCall(s,a);
  case 'practice':
    if(!volume(s))return '先备好牛肉再试锅';
    s.state='tasting';s.k=makeKitchen(s.owns.stove);s.ticket=null;work(s,12);break;
  case 'open':{
    if(s.minute>=1380)return '已过营业时间，请明天再来';
    if(s.condition<10)return '烤台需要保养';
    if(!volume(s))return '今晚没有可用的牛肉，请先到制饼台备料';
    if(!readyStock(s).some(l=>l.form?.style==='stuff'?s.stock.cheddar:l.form?.style==='okla'?s.stock.onion:true))
      return '成型肉饼缺少切达或洋葱，请补货后开店';
    if(s.today.letter){
     const offer=quoteLetter(s,s.today.letter);
     if(offer.error)return '食客来信 · '+offer.error+'，也可在菜单取消邀请';
    }
    if(s.today.group){
     const g=s.today.group,q=quoteGroup(s,s.lots.find(l=>l.id===g.lot),g.n);
     if(q.error)return '团餐 · '+q.error+'，也可在菜单撤下团餐';
     s.today.group=q;
    }
    if(!Object.keys(s.stock).some(id=>section(id)==='bun'&&s.stock[id]>0))return '请先补充面包';
    if(s.hygiene<20||s.dishes>11)return '请先清洗台面和餐具';
    if(s.minute<1020)work(s,1020-s.minute,0);
    rememberWork(s);
    s.state='open';s.today.orders=servicePlan(s).orders;
    s.today.line=guestLine(s,s.today.orders);
    s.k=makeKitchen(s.owns.stove&&s.condition>=45);s.review=null;
    s.k.plates=s.k.plates.map(t=>t-(s.condition<45?45:0));
    nextGuest(s);log(s,'开门营业，预计接待 '+s.today.orders+' 桌。');break;
  }
  case 'sleep':case 'closeDay':endDay(s,false);break;
  default:return '未登记的动作';
 }
 return '';
}
export function nextGuest(s,pass) {
  s.review=null;s.served=null;
  if(s.state!=='open')return;
  if(s.today.scores.length>=s.today.orders||s.minute>=1380){finishService(s);return}
  const extra=Number(!!s.today.group||!!s.today.letter),n=s.today.scores.length;
 s.k.atOrder=s.k.spent;
 if(extra&&!n)s.ticket=s.today.group?groupTicket(s):letterTicket(s);
 else{
  const lots=readyStock(s),today=pass?{...s.today,line:pass.line}:s.today;
  s.ticket=newTicket({...s,today,lots},n-extra);
  if(s.ticket){
   if(pass)addPass(s,pass);
   s.ticket.id=n;
   if(s.today.radio)s.ticket=airTicket(s,s.ticket,lots);
  }
 }
  if(!s.ticket){log(s,'可售原料不足，提前打烊。');finishService(s);return}
 }
export function settle(s,r){
 const t=s.ticket;
 gradeGroup(s,r);gradeLetter(s,r);pressTape(s,r);
 const cost=cents(s.k.spent-(s.k.atOrder??0)+(t.group?s.today.group.fee:0));
 r.cost=cost;
 // Keep the actual food on the service counter for this one review.
 // clearServed swaps out the arrays, so the dish cannot be edited or sold twice.
 s.served=r.lot?{stack:s.k.stack,sides:s.k.sides}:null;
 if(r.lot){
   const meat=s.k.stack.filter(x=>x.type==='meat');
   recordDish(s,t,r,meat);
 }
 r.margin=cents(r.earned-cost);
 endCup(s);
 s.review=r;s.ticket=null;
 s.today.scores.push(r.score);s.today.income+=r.earned;s.today.tips+=r.tip;
 s.dishes+=1;s.hygiene=clamp(s.hygiene-4);s.condition=clamp(s.condition-1.5);
 s.money+=r.earned;
 const rate=(!r.accepted?-5:r.score>87?3:r.score>=69?1:r.score>=44?-2:-5)*(t.person==='lyn'&&s.day%5===0?2:1);
 s.rep=clamp(s.rep+rate);
 if(r.accepted){
   s.today.good++;s.totals.guests+=t.group||1;s.totals.earned+=r.earned;
   if(r.stars===5)s.totals.stars++;
   if(r.own){s.totals.own+=t.group||1;s.today.house+=t.group||1}
   const prev=s.regulars[t.person]??{visits:0,best:0};
   prev.visits++;prev.best=Math.max(r.score,prev.best);
   if(r.score>=70&&(!t.air||r.air?.cut!=null)){
    const favourite=t.surprise?houseOrder(s.k):remember(t);
    if(favourite){
     prev.last=favourite;
     if(!prev.house||t.surprise){
      prev.house=!!t.surprise;prev.blend=r.trace.name;prev.breed=r.trace.breed;
      const source=s.lots.find(l=>l.id===r.lot);
      if(source)prev.recipe={name:source.name,grind:source.grind,mix:source.mix.slice()};
     }
     if(t.surprise)r.notes.push('这份搭配替我记着，下回来就点「'+r.trace.name+'」。');
    }
   }
   conversation(s,prev,r);
   prev.day=s.day;
   s.regulars[t.person]=prev;
 }else{
   s.today.lost++;
   s.k.waste+=sum(s.k.stack.map(x=>x.g||0));
 }
 s.reviews.unshift({...r});s.reviews.length=Math.min(s.reviews.length,24);
 clearServed(s.k);
}
export function abandonTicket(s){
 const t=s.ticket;if(!t)return;
 settle(s,{person:t.person,score:0,earned:0,stars:1,base:0,tip:0,accepted:false,unsafe:false,notes:['没能等到餐，这次得先走了。'],day:s.day,seconds:one(s.k.time-t.time)});
}
export function serve(s) {
 if(s.state==='takeaway'){
   const err=boxMeal(s);if(err)return err;
   s.dishes++;s.hygiene=clamp(s.hygiene-4);s.condition=clamp(s.condition-1.5);
   finishService(s);return '';
 }
 if(s.state==='tasting'){
   const p=s.k.stack.find(x=>x.type==='meat');
   if(!p)return '先把试煎的肉饼放进面包';
   const note=p.peak<71.1?'中心没有熟透，丢弃这个试样。':
    (Math.max(...p.brown)>1.65?'外层发苦':Math.min(...p.brown)<.22?'表面焦香不明显':'焦边清晰')+'，'+(p.water<.65||p.peak>95?'汁水偏少。':'汁水充足。')+' 这批牛肉含脂 '+p.fat+'%。';
   log(s,'试煎 · '+note);finishService(s);return '';
 }
 if(!s.ticket)return '这张单已经结束';
 const r=judge(s);if(r.error)return r.error;
 settle(s,r);return '';
}
export function finishService(s){
 if(!s.k)return;
 const k=s.k;
 s.today.items=cents(s.today.items+k.spent);s.today.used=(s.today.used||0)+(k.used||0);s.today.waste+=k.waste+sum(k.pans.map(p=>p?.g||0))+sum(k.stack.map(x=>x.g||0));
 s.hygiene=clamp(s.hygiene-k.grease*.09);
 // Close out the last rack, including the last guest's plate. Do not
 // run a second shift when leaving a practice or takeaway session.
 if(s.state==='open'&&staffAt(s,'pip'))staffClock(s,16);
 s.k=null;s.ticket=null;s.review=null;s.served=null;
 if(s.state==='tasting'||s.state==='takeaway'){s.state='ranch';return}
 endDay(s,false);
}
function endDay(s,auto) {
 // Bank the player's work before automatic supper and nightly herd resets.
 rememberWork(s);
 const logs=[];
 for(const show of program(s.today))if(show.bonus)logs.push('七号夜台 · '+people[show.id].name+'「'+s.tapes[show.id+show.cut].title+'」· 节目奖励 $'+show.bonus+' 已计入小费。');
 if(s.today.outside)logs.push(outsideLine(s.today.outside));
 const special=letterHistory(s);if(special)logs.push(special);
 if(auto){
   for(const c of s.herd){c.food=100;c.water=100;c.clean=94;c.calm=clamp(c.calm+4);c.fed=true}
   s.barn=100;s.hygiene=86;s.dishes=0;
 }
 if(eatLunch(s))logs.push('收工后吃完了剩下的'+lunches[s.today.lunch.id].name+'。');
 if(s.today.tea)logs.push('在山脊喝茶歇脚，恢复了体力。');
 if(!auto)feedSupper(s,logs);
 if(!auto&&s.herd.some(c=>!c.fed||c.water<40))logs.push('有牛没有吃饱或喝足水，明天记得巡栏。');
 const day=s.today.pasture;
 const guestsToday=friends(s).filter(id=>s.regulars[id].day===s.day||s.village[id].last===s.day);
 if(guestsToday.length)logs.push('七号街 · '+guestsToday.map(id=>people[id].name).join('、')+'和你有过往来。明早串门可选一家领回礼。');
 if(s.today.invited&&s.regulars[s.today.invited]?.day!==s.day)logs.push('今天没能招待'+people[s.today.invited].name+'，改天还能再约。');
 if(s.today.waterworks)logs.push(s.today.waterworks.map(id=>highland(id).title).join('、')+' · 风车灌溉启动。');
 if(s.today.reunited)logs.push('走失的'+lostNotice(s).name+'与母牛团聚 · 收到 $'+rescuePay+'。');
 if(s.today.drive){
  const t=s.today.drive;
  logs.push(highland(t.id).title+' · 赶场 '+t.metres+' 米，照应 '+t.helped+'/'+t.n+' 次 · 领路费 $'+t.amount+'。');
 }
 if(s.today.penned){
  const t=s.today.penned;
  logs.push(highland(t.field).title+' · 合围收牛 '+t.count+' 头，安稳进栏 '+t.quiet+' 头 · $'+t.pay+'。牧犬足迹 '+emblemCount(s)+'/7。');
 }
 if(s.today.grazing?.done)logs.push(grazingLine(s.today.grazing));
 if(s.today.camp){
  const t=s.today.camp;
  logs.push(highland(t.id).title+' · '+t.tags.length+' 头驻牧，'+t.firm+'/6 根桩牢固。'+(t.fee?'牧手加固花费 $'+t.fee+'。':'没有额外开销。'));
 }
 if(day?.cropped)logs.push('外牧地 · 采食鲜草 '+one(sum(day.cropped))+' 份。');
 if(day?.hayFed)logs.push('就地铺草网 · 补饲 '+day.hayFed+' 头。');
 if(day)logs.push('放牧 · '+(day.fresh??day.ate)+' 头吃鲜草，'+day.drank+' 头饮足。消耗东坡 '+day.used[0]+'、西坡 '+day.used[1]+' 份草。');
 if(s.today.herded)logs.push('骑马分牛 · 温和赶入花甸 '+s.today.herded.length+' 头。');
 if(s.today.barrels){
  const {id,n,best,clear}=s.today.barrels;
  logs.push('绕桶赛 · '+n+' 圈，干净过桶 '+clear+' 圈。最快 '+courseNames[id]+' '+clockRun(best.time)+' · '+medal[gradeOf(best)]+'。');
 }
 if(s.today.ridden)logs.push('马背巡牧 · 今天骑行 '+s.today.ridden+' 米。');
 if(s.today.ramble)logs.push('散步 · 平均走了 '+s.today.ramble.distance+' 米，没有扣除草量。');
 if(s.today.dogPlay){
  const d=s.today.dogPlay;
  logs.push('和麦粒玩飞盘 · 凌空接住 '+d.caught+' / '+d.throws+' 次'+(d.record?'，最远 '+d.record+' 米。':'。'));
 }
 if(s.today.petted?.length)logs.push('回应呼唤 · '+s.today.petted.length+' 头牛走近你，接受了抚摸。');
 if(s.today.finds?.length){
  const book=collection(s);
  logs.push('山谷手记 · '+s.today.finds.map(f=>wildlife[f.id][f.gold?'habit':'name']).join('、')+' · 已集 '+book.total+'/8 枚印记。');
 }
 if(s.today.picture)logs.push('小镇报社 · 「'+s.today.picture.title+'」稿费 $'+s.today.picture.pay+'。');
 if(s.today.handFed)logs.push('亲手喂完 '+s.today.handFed+' 头牛，增进心情和信任。');
 const bills=charges(s,auto);
 nightHerd(s,logs);newGrass(s);nightCold(s,logs);nextHarvest(s,logs);
 if(s.day%4===0){
   let lost=0;
   for(const id in s.stock)if(['veg','bun'].includes(section(id))&&s.stock[id]>0){s.stock[id]--;s.today.spoilage=cents((s.today.spoilage||0)+takeIngredient(s,id));lost++}
   logs.push('轮换蔬菜和面包，淘汰临期配料 '+lost+' 份。');
 }
 const books=closeBooks(s,logs,bills);
 for(const m of seasonGoal(s))if(m.got&&!s.badges.includes(m.name)){s.badges.push(m.name);logs.push('里程碑 · '+m.name)}
 const balance=s.money-s.today.start;
 s.summary={day:s.day,...structuredClone(s.today),cash:s.money,...books,balance,logs,auto,weather:s.weather};
 s.records.unshift({day:s.day,good:s.today.good,balance,profit:books.profit,income:s.today.income,grams:s.today.used||0,rep:s.rep,cash:s.money});s.records.length=Math.min(35,s.records.length);
 for(const text of logs)log(s,text);
 s.day++;s.weather=weatherAt(s.day,s.seed);
 s.fatigue=clamp(s.fatigue-68);
 s.hunger=clamp(Math.max(42,s.hunger-13));s.hygiene=clamp(s.hygiene+16);
 s.state='report';s.minute=390;s.menu=[];resetDay(s);
}
function endLunch(s,timeout=false){
 cancelMeal(s);finishService(s);log(s,timeout?'外送客人没能等到，已取消。用过的食材已记入损耗。':'已取消外送，未使用的食材留在原处。');
 return '';
}
export function action(s,a,seat=0,seats=[0]) {
 if(!a||typeof a.op!=='string')return '操作缺失';
 if(a.op==='nameTape'&&(s.state==='report'||s.state==='ranch'&&!s.today.route&&!s.outing||s.review))return nameTape(s,a,seat);
 if(s.state==='report'){
  if(s.failed){
   if(a.op!=='restart')return '牧场已破产，请重新开业';
   const next=createSave(s.seed);keepClothes(next,s);next.avatar=s.avatar??0;next.run=(s.run||0)+1;
   for(const key of Object.keys(s))delete s[key];
   Object.assign(s,next);return '';
  }
  if(a.op!=='morning')return '先读完日报';
  const camp=a.id==='camp'?s.summary.camp:null;
  s.summary=null;s.state='ranch';
  if(camp)resumePasture(s,seats,camp,a.value);
  return '';
 }
 if(s.state==='ranch')return ranchAction(s,a,seat,seats);
 if(s.state==='takeaway'){
  if(a.op==='end'||a.op==='refuse')return endLunch(s);
  if(a.op==='deliver')return serve(s);
  return cookMeal(s,a);
 }
 if(a.op==='end'){if(s.ticket)abandonTicket(s);finishService(s);return ''}
 if(a.op==='next'&&s.review){
  const relay=a.id==='relay',pass=relay&&passOffer(s);
  if(relay&&(!pass||seat!==0))return '这桌暂时不能接力';
  nextGuest(s,pass);return '';
 }
 if(s.review)return '请先阅读客人的反馈';
 if(a.op==='deliver')return serve(s);
 if(a.op==='refuse'&&s.ticket){abandonTicket(s);return ''}
 if(a.op==='useCup')return releaseCup(s);
 if(heldCup(s)&&['slideCup','ice','pour','cap','binCup'].includes(a.op))return '佩姬正在接这杯，点「我来接」可接手';
 const err=operate(s,a);
 if(!err)manualCup(s,a);
 return err;
}
export function tick(s,dt) {
 if(!Number.isFinite(dt)||dt<=0)return;
 if(s.state==='ranch'){
  if(s.outing)work(s,trailTick(s,dt),.83);
  else work(s,dt*.95,.3);
  return;
 }
 if(!s.k||s.review)return;
 let serving=0;
 if(handlesDrinks(s)){
  // Substeps let the worker respond to the same liquid and foam
  // simulation even across a long frame. The griddle runs only once.
  for(let left=dt;left>1e-7;left-=.05){
   const step=Math.min(.05,left);
   // A worker at the dispenser cannot wash at the sink simultaneously.
   if(heldCup(s))serving+=step;
   heatStep(s.k,step);drinkWork(s);
  }
 }else heatStep(s.k,dt);
 work(s,dt*.73,1.12,serving*.73);
 if(s.ticket&&(s.k.time-s.ticket.time>s.ticket.patience||s.minute>=1440)){
  if(s.state==='takeaway')endLunch(s,true);else abandonTicket(s);
 }
}
export function isSave(s) {
 return s?.v===1&&Number.isInteger(s.day)&&s.day>=1&&Number.isFinite(s.minute)&&s.minute>=0&&s.minute<=1440&&
  Number.isFinite(s.money)&&Number.isFinite(s.rep)&&['open','report','ranch','tasting','takeaway'].includes(s.state)&&Array.isArray(s.herd)&&
  s.herd.length>=1&&s.herd.length<=16&&Array.isArray(s.lots)&&Array.isArray(s.cuts)&&!!s.today&&!!s.stock&&
  (!!s.k===['open','tasting','takeaway'].includes(s.state))&&(!s.k||Array.isArray(s.k.pans)&&s.k.pans.length===3);
}
