import {radioLink,radioReport} from './broadcast.js';
import {beforeService} from '../core/staff.js';
import {staffLink,crewReport} from './staff.js';
import {fieldLine,signature,feeding} from '../core/grassfed.js';
import {mantel,mantelInput,shelfLink,closingStory,expected} from './neighbors.js';
import {nature,paired,keepsake,petPlaces} from '../core/friend.js';
import {dispatchChange} from './runs.js';
import {mealLink} from './takeaway.js';
import {freightBoard} from './freight.js';
import {nurseryLink,maternity,breedCommand} from './nursery.js';
import {wardrobe,closetLink,fitInput} from './wardrobe.js';
import {mailButton,letters,mailFooter,mailInput,mailCommand} from './letters.js';
import {stockLink,mass} from './stock.js';
import {notebook} from './farm.js';
import {feedSource} from './offering.js';
import {rack,storage,finances,closing,risk,facing,refreshSupply,forecastFees,cash} from './ledger.js';
import {initPrep,grinder,surface,deliInput,deliCommand,convoy,prepFoot} from './deli.js';
import {streetPanel,streetAction,addressLink} from './street.js';
export {refreshGrind,balance} from './deli.js';
import {usable,packCount,targetGrip} from '../core/prep.js';
import {animalCost,kgCost,bulkValue} from '../core/accounts.js';
import {contributions} from './session.js';
import {atCamp} from '../core/nightpen.js';
import {highland} from '../core/country.js';
import {grazingNote} from '../core/lease.js';
import {herdPlan,advice,dailyNote} from './pasture.js';
import {availableCow} from '../core/pasture.js';
import {barnReport} from '../core/barn.js';
import {breeds,cuts,styles,pantry,labels,people,rations,upgrades,weatherTable,clock,dateOf,one,clamp,sum,caseCost,refill} from '../core/catalog.js';
import {ingredientList} from '../core/kitchen.js';
import {supperPlan,phase,metrics,siblings,capacity,nursery,lotSex,serviceFee,marketPrice,foreignCost,quoteCow} from '../core/herd.js';
import {basket} from './picnic.js';
import {chores,volume,servicePlan,shiftEstimate,seasonGoal,currentEvent} from '../core/life.js';
import {button as b,iconBtn as ib,esc,ico,dialog,title,row,tip,stat,metric,money,kv,field,opt,tabs,groupNames,starRow,set} from './kit.js';

const entries=Object.entries,vals=Object.values;
const header={
 farm:['东坡农场','HOMESTEAD · 13'],
 herd:['牛群照料','CATTLE · 01'],barn:['牛舍与料仓','BARN · 02'],water:['风车井','WINDMILL · 03'],
 house:['山坡木屋','HOMESTEAD · 04'],office:['经营账房','LEDGER · 05'],gas:['加油与委托','GARAGE · 06'],
 road:['小镇集市','MARKET · 07'],prep:['鲜肉制饼台','BUTCHER · 08'],cold:['冷库与熟成','COLD ROOM · 09'],
 start:['今晚的菜单','DINER · 10'],sink:['后厨清洁','UTILITY · 11'],cook:['铁板与试煎','GRIDDLE · 12']
};
const choreIcons={hay:'Wheat',pump:'Droplets',muck:'Brush',wash:'ShowerHead',repair:'Hammer',food:'Utensils',nap:'BedDouble',
 gas:'Fuel',job:'Truck',supplies:'ShoppingBasket',long:'Clock'};
const tabGroups=[
 {herd:'围场',farm:'农场',barn:'牛舍',water:'水井',road:'集市'},
 {cold:'冷库',prep:'制饼',sink:'清洁',start:'菜单'},
 {house:'木屋',gas:'车库',office:'账房',road:'集市'}
];
function job(id,s){
 const [name,price,mins,info]=chores[id];
 const pack=id==='supplies'?refill(s.stock):null,cost=pack?.cost??price;
 if(pack)return row(name,info+'。'+(pack.ids.length?'本次 '+pack.ids.length+' 箱 · 20 分钟':'当前库存充足'),b('chore/supplies',cost?money(cost):'备货充足','','slim',!cost),choreIcons[id]);
 const full=id==='job'&&(s.today.job||!s.today.load&&s.minute>1260)||id==='muck'&&s.barn===100||id==='pump'&&s.waterTank===24||id==='wash'&&s.hygiene===100&&!s.dishes||id==='gas'&&s.fuel>=60||id==='repair'&&s.condition===100;
 return row(name,info+(mins?' · '+mins+' 分钟':''),b('chore/'+id,full?id==='job'&&!s.today.packed?s.today.job?'已选自驾':'已收单':'已完成':cost?money(cost):id==='job'?s.today.load?'继续装车':'+$58':id==='long'?'$112':'开始','','slim',full),choreIcons[id]);
}
const bar=(...items)=>'<div class="bar">'+items.join('')+'</div>';
const nums=(...items)=>'<div class="numbers">'+items.join('')+'</div>';
const stats=(...items)=>'<div class="stats">'+items.join('')+'</div>';
const select=(id,options,cur)=>'<select id="'+id+'">'+entries(options).map(([key,v])=>opt(key,v,String(cur))).join('')+'</select>';
const jump=(id,txt,ico)=>b('go/'+id,txt,ico,'slim');
const cowRation=(r,current)=>b('ration/'+r.id,r.name,'','slim '+(r.id===current?'selected':''));
export function ranchState(){
 return {page:'herd',cow:101,ration:'mix',animal:'care',...initPrep(),size:'house',need:0,cold:'stock',market:'stock',livestock:'calf',kind:'bun',book:'overview',sire:'angus'};
}
function cattlePanel(s,u){
 const cow=s.herd.find(c=>c.id===u.cow)||s.herd[0];u.cow=cow.id;
 const camp=atCamp(s,cow.id)?highland(s.today.camp.id):null;
 if(u.animal==='breed'&&!camp)return maternity(s,u,cow);
 const m=metrics(cow),v=breeds[cow.breed],profile=nature(cow);
 const walk=!s.today.camp&&availableCow(cow)&&s.minute<=1230;
 const ration=rations[u.ration];
 let main='';
 if(camp&&u.animal!=='detail'){
  main=tip(cow.name+'今晚跟着牛群留在'+camp.title+'。'+people[camp.neighbor].name+'家的牧手负责照看，明早可以直接转场。','Fence')+
   stats(stat('饱腹',cow.food,50),stat('饮水',cow.water,50),stat('健康',cow.health),stat('心情',cow.calm))+
   (u.animal!=='care'?b('recallCamp','请牧手带牛群回家 · 15 分','Fence','full'):'');
 }else if(u.animal==='care'){
  main='<div class="animal-advice">'+ico('HeartPulse',17)+'<span>'+advice(cow,s)+'</span></div>'+
    stats(stat('饱腹',cow.food,50),stat('饮水',cow.water,50),stat('健康',cow.health),stat('心情',cow.calm),
    stat('清洁',cow.clean),stat('信任',cow.trust,10))+
    title(cow.fed?'已领取日粮':'留栏手喂','料仓 '+s.feedStock+' · 自收草 '+s.farm.hay+' · 清水 '+s.waterTank)+
    (cow.fed?tip(cow.manger?'日粮已经放好，继续手喂不再扣料。':cow.grazed?'今天在草坡吃饱了，省下了一份干草。再出门只散步、喝水。':cow.age<3?'今天已喝过奶。':'已吃过'+rations[cow.feed].name+'，出门只散步和喝水。','Check'):
     cow.age<3?tip('未断奶的牛犊留栏喂代乳料，每天消耗 1 份日粮。','Milk'):
    '<div class="ration">'+vals(rations).filter(r=>r.id!=='pasture').map(r=>cowRation(r,u.ration)).join('')+'</div>'+
    '<p class="caption">'+ration.info+' · '+feedSource(s,cow,ration.id)+'</p>'+
    (u.ration==='grain'&&['pasture','hay'].includes(cow.feed)?tip('直接换谷饲会让牛紧张，先用一天草谷混饲。','AlertTriangle'):''))+
    (!cow.fed||cow.manger?b('handFeed',cow.manger?'继续手喂 · '+cow.manger.bites+'/3':cow.age<3?'亲手喂奶 · 增进信任':'亲手喂食 · 增进信任',cow.age<3?'Milk':'HandHeart','hot full'):'')+
    title('亲近'+esc(cow.name),cow.checked?'今天已巡检':'手喂、刷毛或近身慢走即可巡检')+
    bar(b('handBrush',cow.brushed?'已刷毛':'亲手刷毛','Brush','',cow.brushed),
      b('turnout/one',walk?cow.walked?'再走一圈':'单独散步':'今天留栏','Footprints','',!walk),
      b('enterBarn/fillTrough',cow.water>89?'已饮足':'去水槽','Waves','',cow.water>89))+
    bar(b('tend/vet',cow.vet?'已就诊':'请兽医 $24','HeartPulse','',cow.vet),b('tend/gate','换到'+(cow.field?'东':'西')+'栏','Fence'))+
    (walk?'<p class="caption">'+profile.name+' · '+profile.habit+'。单独散步不扣草，长按牛名可以'+(paired(cow)?'摸摸它喜欢的'+petPlaces[profile.spot]:'叫它过来摸摸')+'。</p>':'');
 }else if(u.animal==='detail'){
  const start=cow.history[0];
  main=nums(metric('预估品质',m.quality+'/100'),metric('体重变化',start?one(cow.kg-start[1])+' kg':'首日'),metric('体脂',one(cow.fat)+'%'))+
    title('育肥潜力',v.taste)+stats(...[['油花',m.marble],['风味',m.flavor],['嫩度',m.tender],['多汁',m.juice],['遗传潜力',cow.genes],['体况',m.condition]].map(([label,x])=>stat(label,x)))+
    title('相处记录',profile.name)+kv('放牧习惯',profile.habit)+
    (paired(cow)?kv('最爱轻抚',petPlaces[profile.spot]+' · '+keepsake(cow))+kv('默契 '+paired(cow)+' 天','初次在第 '+cow.friend.first+' 天 · '+(cow.friend.last===s.day?'今天已陪伴':'上次在第 '+cow.friend.last+' 天'))+
     tip(paired(cow)<3?'再陪它 '+(3-paired(cow))+' 天就能系上小铜铃，不必连续。':paired(cow)<7?'已经认得回程的哨声，跑远也不易跟丢。默契满 7 天可得到四叶扣。':'听见哨声就会追上你，四叶扣一直留在它身上。','HandHeart'):
     tip('出门后靠近，长按牛或名字。留意它把哪里送到手边，摸到喜欢的位置再完成三次轻抚。','HandHeart'))+
    title('个体档案')+kv('种源',esc(cow.parent||v.origin))+kv('草坡采食', (cow.rangeDays||0)+' 天 · 草饲风味 '+Math.round(cow.grass)+'/100')+
    (cow.fields?kv('主牧地',fieldLine(signature(cow.fields)))+tip('外牧地中吃草天数最多的一片会印在肉源卡上。天数相同取最近一次。做成汉堡获 70 分以上有原产地小费。','Leaf'):'')+kv('日粮',rations[cow.feed].name)+
    kv('累计养殖成本',cash(animalCost(cow)))+kv('出栏净肉估算',one(quoteCow(cow).grams/1000)+' kg')+
    kv('繁育状态',cow.pregnant?'预计 '+cow.pregnant+' 天后产犊':cow.sex==='M'?'公牛':'未孕')+
    field('牧场名','<div class="rename"><input id="cowName" maxlength="8" value="'+esc(cow.name)+'">'+b('rename','改名','','slim')+'</div>')+
    row('兽医出诊','治疗和预防疾病，今天暂停出栏。',b('tend/vet',cow.vet?'已就诊':'$24','HeartPulse','',cow.vet))+
    b('animalTab/breed','查看繁育条件与预产日','HandHeart','full');
 }else{
  main=facing(s,cow);
 }
 return (u.animal==='care'?nurseryLink(s)+herdPlan(s):'')+'<div class="tags" id="feedDesk">'+s.herd.map(c=>b('animal/'+c.id,'<strong>'+esc(c.name)+'</strong><small>#'+c.id+' · '+(atCamp(s,c.id)?'驻牧中':dailyNote(c))+'</small>','',c.id===cow.id?'selected':'')).join('')+'</div>'+
  '<div class="breed-head"><i style="background:'+v.coat+'"></i><div class="flex"><b>'+v.name+' · '+(cow.sex==='F'?'母':'公')+'</b><small>'+phase(cow)+'　'+one(cow.age)+' 月龄 · '+cow.kg+' kg · '+(camp?camp.title:cow.field?'西栏':'东栏')+'</small></div>'+
  (cow.pregnant?'<span class="stamp">还剩 '+cow.pregnant+' 晚</span>':'<span class="stamp">品质 '+m.quality+'</span>')+'</div>'+
  tabs({care:'照料',breed:'繁育',detail:'档案',ship:'出栏'},u.animal,'animalTab')+
  (u.animal==='care'?'<p class="caption">按当前体重，预计净肉 '+mass(quoteCow(cow).total)+'，约 '+Math.floor(quoteCow(cow).total/140)+' 块经典。尚未计入库存。</p>':'')+
  '<div class="segment">'+main+'</div>'+stockLink(s);
}
function lastCall(s){
 const f=supperPlan(s),planned=f.enabled?f.candidates.slice(0,f.home+f.stock):[];
 const hungry=s.herd.filter(c=>!c.fed&&!planned.includes(c)),dry=s.herd.filter(c=>c.water<90);
 return [planned.length?'收工补喂 '+planned.length+' 头。':'',hungry.length?'还有 '+hungry.length+' 头没吃饭'+(hungry.some(c=>c.age<3)?'，幼犊需要手喂奶瓶':'')+'。':'',dry.length?dry.length+' 头还需补水。':''].join('');
}
function feederSwitch(s,net){
 if(!s.owns.silo)return '';
 const {enabled,home,stock,missing}=supperPlan(s);
 const plan=enabled?'按现有食欲，今晚需自收草 '+home+' 份、料仓 '+stock+' 份。'+(missing?'还缺 '+missing+' 份。':''):'关机期间请亲自放养或手喂。';
 return row('收工补喂 · '+(enabled?'开':'关'),plan+'只补未进食的断奶牛，留出明早的放牧机会。',b('silo',enabled?'关闭':'开启','',enabled?'slim':'slim prime',!!net?.seat),'Warehouse');
}
function market(s,u){
 let main;
 if(u.market==='stock'){
  main=tabs(groupNames,u.kind,'supplyKind')+job('supplies',s)+entries(pantry[u.kind]).map(([id,name])=>row(name,'库存 '+s.stock[id]+' 份',b('stock/'+id,'买 6 份 · '+money(caseCost(id)),'Plus','slim',s.stock[id]>30))).join('');
 }else if(u.market==='upgrade'){
  main=vals(upgrades).map(v=>row(v.name,v.info,b('upgrade/'+v.id,s.owns[v.id]?'已安装':money(v.price),s.owns[v.id]?'Check':'Hammer','',s.owns[v.id]))).join('');
 }else{
  const live=u.market==='buy';
  const heifer=u.livestock==='heifer',room=nursery(s).vacant;
  const stock=heifer?'已满 18 月龄、420 kg，默认留养。配种另付 '+money(serviceFee)+'，还需 1 个空栏。':
   '本批为 7 月龄'+(lotSex(s.nextTag)==='F'?'母':'公')+'犊，仍需继续饲养。';
  main=(live?tabs({calf:'育肥小牛',heifer:'适龄母牛'},u.livestock,'livestock')+
   tip(stock+'扣除待产预留后，还有 '+room+' 个空栏。','Fence')+
   (heifer?b('openNursery','查看我的母牛与预产日','HandHeart','full slim'):''):
   stockLink(s)+tip('每单 2,400 g（2.4 kg）鲜肉，次日送达。可做 17 块经典，余 20 g，或 26 块薄脆，余 60 g。自养库存足够时可不买。','Truck'))+
   vals(breeds).map(v=>{
    const price=live?marketPrice(s,v.id,u.livestock):foreignCost(s,v.id);
    return row(v.name+'<small>'+v.origin+'</small>',v.taste+'　·　油花潜力 '+v.marble,b(u.market+'/'+v.id,money(price),live?'Plus':'Truck','slim',live&&(s.money<price||room<1)));
   }).join('');
 }
 return tabs({stock:'补配料',buy:'买牛',source:'可选外采',upgrade:'店铺设备'},u.market,'market')+'<div class="segment">'+main+'</div>';
}
function book(s,u,net){
 let body;
 if(u.book==='goals')body=seasonGoal(s).map(m=>row(m.name,m.goal,m.got?ico('CheckCheck',21):Math.min(m.value,m.limit)+' / '+m.limit,'Trophy')).join('');
 else if(u.book==='log')body=s.log.map(log=>row(esc(log.text),'第 '+log.day+' 天 · '+log.time)).join('')||tip('巡栏、采购、绞肉或开门营业后，这里会记录最近的工作。');
 else if(u.book==='voices')body=shelfLink(s)+(s.regulars.ben?.house?
  title('班尼的招牌单')+row(esc(s.regulars.ben.blend)+' · '+breeds[s.regulars.ben.breed].name,
   styles[s.regulars.ben.last.style].name+' × '+s.regulars.ben.last.patties+' · '+ingredientList(s.regulars.ben.last).join(' / '),b('remake','重做肉馅','Beef','slim'),'Star')+title('食客留言'):'')+
  (s.reviews.map(r=>row('第 '+r.day+' 天 · '+people[r.person].name+'　'+starRow(r.stars),
  (r.trace?esc(r.trace.name)+' / '+styles[r.trace.style].name+' / '+esc(r.trace.source)+'<br>':'')+esc(r.notes.join(' ')),money(r.earned))).join('')||tip('今晚开张后，就能在这里看到顾客的评价。'));
 else body=finances(s,net);
 return tabs({overview:'收支',goals:'里程碑',voices:'评价',log:'日志'},u.book,'book')+'<div class="segment">'+body+'</div>'+bar(b('market/upgrade','添置设备','Hammer'),b('account','存档与账号','Save'));
}
function calculator(s,plan){
 const p=shiftEstimate(s,plan);
 if(!p)return '';
 const group=!!s.today.group;
 const line=p.regular?
  s.today.radio?'含夜台首桌 '+money(p.airPrice)+'，共 '+p.regular+' 桌，按 '+p.id+' 单层芝士堡用料估算。节目奖励另算。':
  (group?'团餐通过验收，另接 ':s.today.letter?'来信首桌成交，另接 ':'接待 ')+p.regular+' 桌散客，每桌按 '+p.id+' 单层芝士堡估算。':
  group?'只做预订，按领队验收通过估算。':'只做食客来信的首桌，按正常成交估算。';
 return '<div class="shift-budget">'+kv('<b>今晚保本测算</b>',(p.net<0?'差 ':'余 ')+cash(Math.abs(p.net)),p.net<0?'negative':'positive')+
  '<p>'+line+'</p>'+
  (p.regular?
    kv(styles[p.style].name+' '+p.grams+' g · 食材 '+cash(p.per),s.today.radio?'首桌 '+money(p.airPrice):'售价 '+money(p.price))+
    kv(s.today.radio?'平均每桌保本价':'散客每桌保本价',money(p.minimum),p.price<p.minimum?'negative':'positive'):
   (p.net<0&&plan.capacity>1&&plan.demand>1?'<b>留几桌给散客试试，这份预订的毛利还不够付账单。</b>':''))+
  '<small>含排班、试煎、当晚账单与 8% 税费。不含小费、配餐、损耗及场外收支。</small></div>';
}
function dinner(s,net,u){
 if(u.mail)return letters(s,u,net);
 const event=currentEvent(s),plan=servicePlan(s);
 const all=s.lots.filter(usable);
 const closed=s.minute>=1380;
 return nums(metric('可售牛肉',volume(s)+' g'),metric('预计接单',plan.orders+' 桌'),metric('卫生',Math.round(s.hygiene)))+
  radioLink(s)+(net?'':mealLink(s))+mailButton(s)+shelfLink(s)+addressLink(s)+stockLink(s)+tip('<b>'+event.title+'</b>　'+esc(event.text),'Sunset')+
  (s.day===1&&!s.totals.formed?row('冰柜中有两批自养肉','可直接开门，也可以从分切开始亲手做一盘。',jump('prep','去制饼','Beef')):'')+
  (s.prep?row('半成品还在制饼台','可继续操作，保鲜 '+s.prep.lot.fresh+' 天。',jump('prep','继续','Scale')):'')+
  (s.today.letter||s.today.radio?'':convoy(s,u,net))+
  staffLink(s,'pip')+title('今晚排班',plan.demand+' 桌客流 · 计划 '+plan.orders+' 桌')+
  (net?.seat?'<p class="caption">由房主调整接待上限。</p>':
   bar(...[[0,'正常营业'],[1,s.today.group||s.today.letter||s.today.radio?'只做预订':'只接一桌'],[3,'最多三桌'],[5,'最多五桌']].map(([n,label])=>
    b('limit/'+n,label,'','slim '+((s.today.limit||0)===n?'selected':'')))))+
  expected(s,plan)+calculator(s,plan)+
  (plan.capacity<plan.demand?tip('扣除预订用量后，面包和上架牛肉最多支持共 '+plan.capacity+' 桌。双层或大份会更早售罄。','AlertTriangle'):'')+
  (refill(s.stock).ids.length?row('配料将售罄',refill(s.stock).ids.length+' 种配料不足四份。',b('market/stock','去补货','ShoppingBasket','slim')):'')+
  (s.regulars.ben?.house?row('班尼的招牌单',breeds[s.regulars.ben.breed].name+' · '+esc(s.regulars.ben.blend),b('remake','重做肉馅','Beef','slim'),'Star'):'')+
  title('上架菜单','主推批次优先点单')+
  (all.map(l=>{
   const listed=!s.menu.length||s.menu.includes(l.id);
   return '<div class="lot">'+kv('<b>'+esc(l.name)+'</b>　'+l.id,l.grams+' g')+
   '<small>'+(l.form?styles[l.form.style].name+' × '+packCount(l)+' · '+l.form.g+' g / '+l.form.mm+' mm':'现点现做 · 散绞')+' · '+cash(kgCost(l))+' / kg<br>'+breeds[l.breed].name+' · '+esc(l.source)+(feeding(s,l)?'<br>主牧地 '+fieldLine(feeding(s,l)):'')+'<br>含脂 '+l.fat+'% · '+l.grind+' mm · 品质 '+l.quality+' · 保鲜 '+l.fresh+' 天</small>'+
   bar(b('feature/'+l.id,s.feature===l.id&&listed?'今日主推':'设为主推','Star',s.feature===l.id&&listed?'selected':''),b('menu/'+l.id,listed?'下架':'重新上架',listed?'Minus':'Plus','',all.length===1))+'</div>';
  }).join('')||tip('先在制饼台把自养鲜肉绞好、称重、成型，再冷藏上架。'))+
  forecastFees(s,plan.orders)+title('全店定价','影响散客与耐心，团餐按合同')+
  tabs({'0.85':'优惠 85%','1.00':'原价','1.15':'+15%','1.35':'+35%'},s.price.toFixed(2),'price')+
  '<p class="caption">'+(closed?'今天已过营业时间。':'17:00 开门，23:00 停止接新客。开门后不能再回到白天。')+'</p>'+
  bar(jump('prep','鲜肉制饼','Beef'),net?b('team','查看分工','Users'):b('practice','试煎','Flame','',!volume(s)));
}
export function panel(s,u,net){
 if(u.page==='town')return streetPanel(s,u);
 if(u.page==='regulars')return mantel(s,u);
 if(u.page==='wardrobe')return wardrobe(s,u,net);
 const k=u.page,[name,sub]=header[k];
 const group=tabGroups.find(g=>g[k]);
 const composing=(k==='start'||k==='cook')&&u.mail;
 const head=group?tabs(group,k,'go'):'';
 let content;
 switch(k){
  case 'farm':content=notebook(s);break;
  case 'herd':content=cattlePanel(s,u)+staffLink(s,'cole');break;
  case 'water':content=nums(metric('水罐',s.waterTank+' / 24'),metric('气温',weatherTable[s.weather].temp+'°C'),metric('需水量','×'+weatherTable[s.weather].water))+
    b('enterBarn/pumpWell','进牛舍 · 压井泵','Droplets','prime full')+
    tip('风车井接到牛舍，手压一次打 4 份水。拧开水槽阀门，每头喝 1 份。也可带牛群去溪边，或安装浮球饮水槽。','Droplets')+
    bar(b('enterBarn/fillTrough','去水槽 · 缺水 '+barnReport(s).thirst+' 头','Waves','prime'),jump('herd','查看牛群','Fence'));break;
  case 'barn':content=nums(metric('料仓',s.feedStock+' 份'),metric('牛舍清洁',Math.round(s.barn)),metric('栏位',s.herd.length+' / '+capacity(s)))+
    b('enterBarn',s.today.bedding&&!s.today.mucked?'回牛舍继续整理':'进入牛舍 · 亲手打扫','Shovel','prime full')+
    staffLink(s,'luz')+tip('铲走旧垫料 → 运到堆肥口 → 抱草、铺回原位。进度随时保存。','Warehouse')+feederSwitch(s,net)+job('hay',s)+row('自收干草 '+s.farm.hay+' 份','清扫牛舍可获得 2 袋堆肥，现有 '+s.farm.compost+' 袋。',jump('farm','去农场','Tractor'))+title('围场草量')+stats(stat('东坡牧草',s.grass[0]),stat('西坡苜蓿',s.grass[1]))+
    tip('手喂用自收干草和料仓存粮。只有亲自放牧才消耗草坡上的鲜草，已吃饱的牛只散步、饮水。山谷里还有七片远牧地，草少可以直接转场。','Leaf')+
    bar(jump('herd','管理牛群','Fence'),b('market/buy','购买小牛','Plus'));break;
  case 'house':content=nums(metric('体力',Math.round(100-s.fatigue)),metric('饱腹',Math.round(s.hunger)),metric('现金',money(s.money)))+
    closetLink(s,net)+job('food',s)+job('nap',s)+basket(s)+title('休息到稍晚')+bar(...[30,60,120,240].map(n=>b('advance/'+n,n>=60?n/60+' 小时':'半小时','','slim')))+
    (net?'':job('long',s))+title('结束这一天')+tip('过夜会结算牧草、繁育、冷链和成本。若还没营业，今天将暂停接客。','BedDouble')+
    b('sleep',net?.seat?'请房主结束今天':'睡到明天','BedDouble','prime full',!!net?.seat);break;
  case 'gas':content=net?tip('大家可以一起码放货物和固定绑带。自驾长途送货可在单人牧场体验。','Truck')+job('job',s)+job('gas',s):nums(metric('余油',one(s.fuel)+' L'),metric('今日里程',s.today.km.toFixed(2)+' km'))+mealLink(s)+job('gas',s)+(s.today.load?tip('装车委托进行中。清空货斗可改接自驾单。','Truck'):freightBoard(s,u))+job('job',s)+
    tip('可步行到皮卡旁按 E 上车。W / S 加减速，A / D 转向，空格制动，V 切换视角。','Truck')+b('go/truck','前往皮卡','Truck','prime full');break;
  case 'office':content=b('staff','雇工与排班','Users','full')+book(s,u,net);break;
  case 'road':content=market(s,u);break;
  case 'cold':content=storage(s,u);break;
  case 'prep':content=grinder(s,u);break;
  case 'start':content=dinner(s,net,u)+bar(b('photos','餐厅照片墙','Camera','slim'));break;
  case 'cook':content=(net?'':tip('试煎消耗真实库存，品尝后回到白天。正式营业可以按顾客小票制作。','ChefHat'))+dinner(s,net,u);break;
  case 'sink':content=nums(metric('台面卫生',Math.round(s.hygiene)),metric('脏餐具',s.dishes),metric('设备状态',Math.round(s.condition)))+
    job('wash',s)+staffLink(s,'pip')+job('repair',s)+tip('低卫生和过多脏餐具会阻止开业。铁板失修后蓄热能力下降。')+bar(jump('start','准备营业','Sunset'),b('market/upgrade','升级设备','Hammer'));break;
 }
 const destination=k==='start'||k==='cook'?(s.minute>=1380?jump('house','回屋休息','BedDouble'):volume(s)?
    net?.seat?b('call/10','提醒房主开店','Send','prime'):b('open',s.minute<1020?'到傍晚营业':'开门营业','Store','prime'):jump('prep','先备牛肉','Beef')):
    k==='prep'?prepFoot(s,u):null;
 return dialog(composing?'七号公路 · 食客来信':name,sub,(s.arrears&&k!=='office'&&k!=='prep'?risk(s):'')+head+'<div class="segment">'+content+'</div>',{
  outside:k==='prep'?surface(s):k==='cold'?rack(s,u):'',cls:'ranch-panel'+(k==='prep'||k==='cold'?' prep-panel':''),dismiss:'closePanel',side:'<div class="ledger-balance">'+money(s.money)+'<small>'+clock(s.minute)+'</small></div>',
  foot:composing?mailFooter(s,u,net):bar(b('map','地图','Map'),net?ib('team','Users','伙伴与分工'):'',destination||b('closePanel','回到场景','ArrowRight','prime'))
 });
}
export function report(s,net){
 const r=s.summary,date=dateOf(s.day);
 const camp=highland(r.camp?.id),g=camp&&grazingNote(s),next=g&&highland(g.id);
 const canRide=camp&&s.herd.some(c=>r.camp.tags.includes(c.id)&&availableCow(c));
 const overnight=canRide&&!s.failed?
  title('早班交接',r.camp.tags.length+' 头留在'+camp.title)+
  tip('在原地继续，或骑马去下一片牧地。身体不好的牛由牧手带回家。','Sunrise')+
  (next&&next!==camp?b('shiftRange/'+next.id,'从'+camp.title+'转场到'+next.title+' · 控草 $'+g.pay,'Route','full',!!net?.seat):''):'';

 const avg=r.scores.length?Math.round(sum(r.scores)/r.scores.length):0;
 return dialog((net?'协作牧场 · ':'')+'第 '+r.day+' 天 · '+(s.failed?'停业清算':r.auto?'托管结束':'打烊结账'),'DAILY REPORT · SUNSET RANGE',
  risk(s)+statsReport(r,s,avg)+radioReport(s)+overnight+closingStory(s)+crewReport(r)+(net?contributions(net):'')+title('餐厅')+
  kv('堂食成交 / 接单',r.good+' / '+r.scores.length+' 桌')+(r.outside?kv('外送餐费 / 配送费',money(r.outside.earned)+' / '+money(r.outside.fee)):'')+kv('自养肉汉堡',r.house+' 份')+
  kv('餐费与小费',money(r.income)+'　含小费 '+money(r.tips))+closing(s)+
  (r.pasture?kv(camp?'驻牧 · '+camp.title:r.pasture.full?'全群归栏':'牧场小结','鲜草 '+(r.pasture.fresh??r.pasture.ate)+' 头 · 饮足 '+r.pasture.drank+'/'+r.pasture.count):'')+
  (r.ramble?kv('慢走散步','平均 '+r.ramble.distance+' 米 · 同行 '+r.ramble.bonds+' 头'):'')+
  (r.picture?kv('小镇报社',esc(r.picture.title)+' · +$'+r.picture.pay):'')+
  (r.bedding?kv('牛舍换草',r.mucked?'全部铺好':'已完成部分清扫'):'')+
  (r.logs.length?tip(r.logs.map(esc).join('<br>'),'ClipboardList'):'')+
  (s.failed?'':title('明日天气',date.season+' · '+date.date+' 日')+kv(weatherTable[s.weather].name,weatherTable[s.weather].temp+'°C')),
  {cls:net?'crew-report':'medium day-report',dismiss:null,icon:'Receipt',
   foot:(net?b('team','伙伴与分工','Users'):'')+(s.failed?
    b('reopen',net?.seat?'等待房主重新开业':'重新开业','RotateCcw','prime full',!!net?.seat):
    canRide&&!net?.seat?b('morning','牧手带回家','Fence')+b('morning/camp','留在'+camp.title,'Sunrise','prime'):
    b('morning',net?.seat?'等待房主开始新一天':'开始第 '+s.day+' 天','Sunrise','prime full',!!net?.seat))});
}
function statsReport(r,s,avg){
 return nums(metric('现金变动',money(r.balance)),metric('总余额',money(s.money)),metric('平均评分',r.scores.length?avg:'—'));
}

export function ranchInput(s,u,input,event){
 const id=input.id,v=input.value;
 if(id.startsWith('mail-'))return mailInput(s,u,id,v);
 if(id==='sire'){u.sire=v;return 'reload'}
 if(id==='sizePlan'||id==='stockStyle'){u.size=v;return 'reload'}
 if(id==='need'){
  u.need=Math.min(500,Math.max(1,Math.round(+v||1)));
  if(v&&+v!==u.need)input.value=u.need;
  refreshSupply(s,u);return;
 }
 return deliInput(s,u,id,v);
}
export function ranchCommand(app,op,id){
 const {game:s,ranch:u}=app;
 if(['haulSide','dropPoint','emptyOrder'].includes(op))return dispatchChange(app,op,id);
 if(['doorstep','supper','favor'].includes(op))return streetAction(app,op,id);
 if(op==='mantel')return mantelInput(app,id);
 if(['fit','fitCoat','fitFace','fitHat'].includes(op))return fitInput(app,op,id);
 const yes=(a,txt)=>app.do(a,txt);
 if(['inbox','closeMail','readLetter','rerun','sendMail','cancelMail'].includes(op))return mailCommand(app,op,id);
 const task=(task,tag=u.cow,value)=>yes({op:'cow',tag,task,value},tag==='all'?null:({check:'巡检完成，今晚患病风险降低',water:'已补水',feed:'已经喂好日粮',groom:'毛发清理好了',walk:'散步归来',gate:'已更换围场',vet:'检查完成',rename:'已更名',mate:'已预约配种'})[task]);
 switch(op){
  case 'go':if(id==='herd')u.animal='care';app.go(id);return;
  case 'packLunch':return yes({op,id},'便当已装好 · 带去松林野餐吧');
  case 'unpack':return yes({op},'用餐完毕');
  case 'recallCamp':return yes({op},'牛群已由牧手带回，明早从家里出发');
  case 'shiftRange':return yes({op:'morning',id:'camp',value:id});
  case 'turnout':return yes(id==='one'?{op,tag:u.cow}:id==='walk'||id==='resume'?{op,id}:{op});
  case 'silo':return yes({op,value:s.siloOn===false},s.siloOn===false?'收工时会为缺餐的断奶牛补干草':'今晚不自动补喂');
  case 'feedDesk':u.animal='care';app.redraw();document.getElementById('feedDesk')?.scrollIntoView({block:'start'});return;
  case 'cowSelect':u.cow=+id;u.animal='care';app.go('herd',true);document.getElementById('feedDesk')?.scrollIntoView({block:'start'});return;
  case 'animal':u.cow=+id;break;
  case 'animalTab':u.animal=id;break;
  case 'ration':u.ration=id;break;
  case 'rename':return task('rename',u.cow,document.getElementById('cowName').value);
  case 'handBrush':return app.startBrush();
  case 'nursery':case 'nurse':return breedCommand(app,op,id);
  case 'tend':if(id==='mate')return breedCommand(app,op,id);
   return task(id,u.cow);
  case 'keep':{
   const c=s.herd.find(c=>c.id===u.cow);if(!c)return;
   return yes({op,tag:c.id,value:!c.keep},c.keep?'已解除留养，出栏仍需满足健康、月龄与体重标准':'这头牛将留在牧场，已从供货计划移除');
  }
  case 'contract':{
   const c=s.herd.find(c=>c.id===u.cow);
   if(!c)return app.toast('请选择仍在围场的牛',true);
   const q=quoteCow(c,id);
   return app.confirm('确认出栏合同',c.name+' #'+c.id+' · 活重 '+c.kg+' kg，预计净肉 '+mass(q.total)+'。自留 '+mass(q.grams)+'，约 '+Math.floor(q.grams/140)+' 块经典。第 '+(s.day+2)+' 天首送 '+mass(Math.min(4200,q.grams))+'，其余代冻。加工费 $62。'+(q.income?'分销回款 $'+q.income+'。':'')+'签约后牛只离场，无法撤回。',()=>yes({op:'contract',tag:c.id,id},'已签约 · 到货和余量可查牛肉账'));
  }
  case 'chore':if(id==='long')return app.confirm('托管七天','每天支付 $16 托管费和店租等账单，鲜肉仍会过期。首次欠费会提前结束。',()=>yes({op:'chore',id}));
   return yes({op:'chore',id},chores[id][0]+' · 已完成');
  case 'livestock':u.livestock=id;break;
  case 'openNursery':app.go('herd');return breedCommand(app,'nursery');
  case 'heifers':u.market='buy';u.livestock='heifer';return app.go('road');
  case 'market':u.market=id;if(u.page!=='road')return app.go('road');break;
  case 'supplyKind':u.kind=id;break;
  case 'book':u.book=id;break;
  case 'need':u.need=+id;app.redraw(true);return;
  case 'rackPage':u.rack=(u.rack||0)+Number(id);app.redraw(true);return;
  case 'rackPick':{
   if(u.cold!=='vault'){
    if(!s.cuts.some(x=>x.id===id))return app.toast('该包鲜肉已取用',true);
    u.batch=id;return app.go('prep');
   }
   const parcel=document.getElementById('parcel-'+id);
   if(!parcel)return;
   parcel.scrollIntoView({block:'center'});
   const input=parcel.querySelector('input');
   if(input){input.focus({preventScroll:true});input.select()}
   else parcel.querySelector('button')?.focus({preventScroll:true});
   return;
  }
  case 'stockBook':u.rack=0;u.cold='stock';u.stockFilter='all';u.origin=null;return app.go('cold');
  case 'stockFilter':u.stockFilter=id;u.origin=null;return app.redraw(true);
  case 'origin':u.origin=u.origin===id?null:id;app.redraw(true);
   if(u.origin)document.querySelector('.stock-order.expanded')?.scrollIntoView({block:'nearest'});return;
  case 'findBox':{
   const i=s.freezer.findIndex(x=>x.id===id);if(i<0)return app.toast('这批冻肉已取完');
   u.cold='vault';u.rack=Math.floor(i/6);app.redraw();
   return ranchCommand(app,'rackPick',id);
  }
  case 'prepStock':{
   const lot=s.cuts.find(x=>x.id===id);if(!lot||s.prep)return app.toast('请先检查制饼台和这包鲜肉',true);
   const grams=Math.min(sum(lot.parts),8400),g=styles[u.size].g;
   u.batch=id;u.shape=u.size;u.grip=targetGrip(u.size);u.trim='whole';u.blend='stock';u.mass=g;
   u.portions=clamp(Math.floor(grams/g),1,8);u.grams=Math.min(grams,g*u.portions);u.targetN=u.portions;
   return app.go('prep');
  }
  case 'coldTab':u.rack=0;u.cold=id;if(u.page!=='cold'||app.overlay!=='ranch')return app.go('cold');break;
  case 'shipment':u.cow=+id;u.animal='ship';app.go('herd');return;
  case 'combine':{
   const group=siblings(s,s.cuts.find(b=>b.id===id));
   if(group.length<2)return app.toast('同批原料已变化，请重新选择',true);
   const total=sum(group.map(x=>sum(x.parts))),fresh=Math.min(...group.map(x=>x.fresh))+(s.owns.cold?6:0);
   return app.confirm('合并同源鲜肉','合并 '+group.map(x=>x.id).join('、')+'，共 '+total+' g。保鲜期从最早一包算起，剩 '+fresh+' 天。',()=>yes({op,id},'同批鲜肉已合包'));
  }
  case 'pickup':{
   const el=document.getElementById('take-'+id);
   if(!el?.value||!el.reportValidity())return;
   return yes({op:'thaw',id,grams:+el.value},'按需取回 '+el.value+' g，已入店内冷藏柜');
  }
  case 'thaw':{
   const [lot,g]=id.split('-');
   return yes({op,id:lot,grams:+g},'已送至店内冷藏柜，可分切制饼');
  }
  case 'sellFrozen':{
   const lot=s.freezer.find(x=>x.id===id);if(!lot)return;
   return app.confirm('出售所有余下的冻肉','这将转售 '+id+' 代冻仓余下的 '+lot.grams+' g，收到 '+money(bulkValue(lot,lot.grams))+'。无法撤销。',()=>yes({op,id},'冻肉已转售'));
  }
  case 'repay':return yes({op,value:+id},'已归还本金');
  case 'reopen':return app.confirm('重新开始经营？','将用新的四头牛和启动资金重新开店，替换这次破产的进度。',()=>yes({op:'restart'}),'重新开业');
  case 'buy':{
   const value=u.livestock,heifer=value==='heifer',price=marketPrice(s,id,value);
   const room=nursery(s).vacant,remaining=money(s.money-price);
   const caution=room<2?'只剩一个栏位，买入后需再腾出一栏才能配种。':
    s.money-price<serviceFee?'买入后余额不足配种费，请先继续经营。':'配种需另付 '+money(serviceFee)+' 并为小牛预留一栏。';
   return app.confirm(heifer?'购买适龄母牛':'购买小牛','支付 '+money(price)+' 买入'+breeds[id].name+
    (heifer?'母牛，18 月龄、420 kg。':'小牛，7 月龄。')+'买后余额 '+remaining+'。'+(heifer?caution:''),
    ()=>yes({op,id,value},heifer?null:'新牛已加入围场'));
  }
  case 'upgrade':return app.confirm('安装'+upgrades[id].name,upgrades[id].info+'，费用为 '+money(upgrades[id].price)+'。',()=>yes({op,id},'安装完成'));
  case 'stock':case 'source':case 'feature':case 'menu':case 'aging':return yes({op,id},({stock:'已补充 6 份',source:'预订 2,400 g，明天到货 · 可在牛肉账查看',feature:'已调整主推肉馅',menu:'已更新今晚的菜单',aging:'已调整熟成状态'})[op]);
  case 'remake':{
   const v=s.regulars.ben;if(!v?.house)return;
   const match=s.cuts.find(c=>c.breed===v.breed);
   if(!match){u.cold=s.freezer.some(x=>x.breed===v.breed)?'vault':'plan';app.go('cold');app.toast('请备好'+breeds[v.breed].name+'，或改用其他配方');return}
   u.batch=match.id;u.blend='custom';u.recipe=structuredClone(v.recipe);
   u.grams=Math.ceil(styles[v.last.style].g*v.last.patties/100)*100;
   app.go('prep');app.toast('已放入班尼上次点的配方，请核对用量');return;
  }
  case 'batch':u.batch=id;app.go('prep');return;
  case 'sellCut':return app.confirm('转售整批原料','将转售 '+id+' 剩余的全部未绞部位，确认后不能取回。',()=>yes({op,id},'已转售'));
  case 'limit':case 'price':case 'advance':return yes({op,value:Number(id)});
  case 'sleep':return app.confirm('结束今天的经营','今天不再开门营业，直接结算到明天。'+lastCall(s),()=>yes({op}));
  case 'open':{
   const preview=beforeService(s),warning=lastCall(preview);
   if(warning)return app.confirm('现在就营业吗？',(preview!==s?'算上露西开店前的护理，':'')+warning+'开店后今天不能再回围场。',()=>yes({op}),'继续营业');
   return yes({op});
  }
  case 'startHaul':return yes({op,id:id||undefined});
  case 'morning':return yes(id==='camp'?{op,id}:{op});
  case 'practice':return yes({op});
  default:return deliCommand(app,op,id);
 }
 app.redraw(u.animal!=='breed'&&['ration','balance','remaining','animal','animalTab'].includes(op));
 if(u.animal!=='breed'&&(op==='animalTab'||op==='animal'))document.getElementById('feedDesk')?.scrollIntoView({block:'start'});
}
