import {contributions} from './session.js';
import {herdPlan,advice,dailyNote} from './pasture.js';
import {breeds,cuts,styles,pantry,labels,people,rations,upgrades,weatherTable,clock,dateOf,one,clamp,sum,costOf} from '../core/catalog.js';
import {ingredientList} from '../core/kitchen.js';
import {phase,metrics,feedCost,capacity,marketPrice,foreignCost,yieldGrams,newLot,validateRecipe} from '../core/herd.js';
import {chores,volume,guests,seasonGoal,currentEvent} from '../core/life.js';
import {button as b,iconBtn as ib,esc,ico,dialog,title,row,tip,stat,metric,money,kv,field,opt,tabs,groupNames,starRow,set} from './kit.js';

const entries=Object.entries,vals=Object.values;
const header={
 herd:['牛群照料','CATTLE · 01'],barn:['牛舍与料仓','BARN · 02'],water:['风车井','WINDMILL · 03'],
 house:['山坡木屋','HOMESTEAD · 04'],office:['经营账房','LEDGER · 05'],gas:['加油与委托','GARAGE · 06'],
 road:['小镇集市','MARKET · 07'],prep:['绞肉工作台','BUTCHER · 08'],cold:['冷库与熟成','COLD ROOM · 09'],
 start:['今晚的菜单','DINER · 10'],sink:['后厨清洁','UTILITY · 11'],cook:['铁板与试煎','GRIDDLE · 12']
};
const choreIcons={hay:'Wheat',pump:'Droplets',muck:'Brush',wash:'ShowerHead',repair:'Hammer',food:'Utensils',nap:'BedDouble',
 gas:'Fuel',job:'Truck',supplies:'ShoppingBasket',long:'Clock'};
const tabGroups=[
 {herd:'围场',barn:'牛舍',water:'水井',road:'集市'},
 {cold:'冷库',prep:'绞肉',sink:'清洁',start:'菜单'},
 {house:'木屋',gas:'车库',office:'账房',road:'集市'}
];
function job(id,s){
 const [name,cost,mins,info]=chores[id];
 const full=id==='job'&&s.today.job||id==='muck'&&s.barn===100||id==='pump'&&s.waterTank===24||id==='wash'&&s.hygiene===100&&!s.dishes||id==='gas'&&s.fuel>=60||id==='repair'&&s.condition===100;
 return row(name,info+(mins?' · '+mins+' 分钟':''),b('chore/'+id,full?'已完成':cost?money(cost):id==='job'?'+$58':id==='long'?'$112':'开始','','slim',full),choreIcons[id]);
}
const bar=(...items)=>'<div class="bar">'+items.join('')+'</div>';
const nums=(...items)=>'<div class="numbers">'+items.join('')+'</div>';
const stats=(...items)=>'<div class="stats">'+items.join('')+'</div>';
const select=(id,options,cur)=>'<select id="'+id+'">'+entries(options).map(([key,v])=>opt(key,v,String(cur))).join('')+'</select>';
const jump=(id,txt,ico)=>b('go/'+id,txt,ico,'slim');
const cowRation=(r,current)=>b('ration/'+r.id,r.name,'','slim '+(r.id===current?'selected':''));
export function ranchState(){
 return {page:'herd',cow:101,ration:'mix',animal:'care',recipe:null,grams:800,batch:null,market:'source',kind:'bun',book:'overview',sire:'angus'};
}
function cattlePanel(s,u){
 const cow=s.herd.find(c=>c.id===u.cow)||s.herd[0];u.cow=cow.id;
 const m=metrics(cow),v=breeds[cow.breed];
 const fed=s.herd.filter(c=>c.fed).length,wet=s.herd.filter(c=>c.water>89).length;
 const ration=rations[u.ration];
 let main='';
 if(u.animal==='care'){
  main='<div class="animal-advice">'+ico('HeartPulse',17)+'<span>'+advice(cow,s)+'</span></div>'+
    stats(stat('饱腹',cow.food,50),stat('饮水',cow.water,50),stat('健康',cow.health),stat('心情',cow.calm),
    stat('清洁',cow.clean),stat('信任',cow.trust,10))+
    title('今日饲喂','余粮 '+s.feedStock+' 份 · 清水 '+s.waterTank+' 份')+
    bar(b('tend/check',cow.checked?'今日已巡检':'检查这头','ClipboardCheck','',cow.checked),b('tend/vet',cow.vet?'已就诊':'兽医 $24','HeartPulse','',cow.vet))+
    (cow.age<3?tip('未断奶的牛犊留栏喂代乳料，每天消耗 1 份日粮。','Milk'):
    '<div class="ration">'+vals(rations).map(r=>cowRation(r,u.ration)).join('')+'</div>'+
    '<p class="caption">'+ration.info+' · 本头用料 '+feedCost(cow,ration)+' 份</p>'+
    (cow.age>=3&&u.ration==='grain'&&['pasture','hay'].includes(cow.feed)&&!cow.fed?tip('直接换谷饲会让牛紧张，先用一天草谷混饲。','AlertTriangle'):''))
    +bar(b('tend/feed',cow.fed?'已喂食':cow.age<3?'喂代乳料':'喂这头','Wheat','prime',cow.fed),b('tend/water',cow.water>89?'已补水':'补水','Droplets','prime',cow.water>89))+
    bar(b('handBrush',cow.brushed?'已刷毛':'亲手刷毛','Brush','',cow.brushed),b('tend/walk',cow.walked?'已散步':'散步','Footprints','',cow.walked),
      b('tend/gate','换围场','Fence'))+
    title('整群照料',s.herd.length+' / '+capacity(s)+' 头')+
    bar(b('all/feed','喂全群 '+fed+'/'+s.herd.length,'Wheat','',fed===s.herd.length),b('all/water','全群补水 '+wet+'/'+s.herd.length,'Droplets','',wet===s.herd.length))+
    bar(b('all/groom','整群刷毛','Brush','',s.herd.every(c=>c.brushed)),b('all/walk','整群散步','Footprints','',s.herd.every(c=>c.walked)));
 }else if(u.animal==='detail'){
  const start=cow.history[0];
  main=nums(metric('预估品质',m.quality+'/100'),metric('体重变化',start?one(cow.kg-start[1])+' kg':'首日'),metric('体脂',one(cow.fat)+'%'))+
    title('育肥潜力',v.taste)+stats(...[['油花',m.marble],['风味',m.flavor],['嫩度',m.tender],['多汁',m.juice],['遗传潜力',cow.genes],['体况',m.condition]].map(([label,x])=>stat(label,x)))+
    title('个体档案')+kv('来源',esc(cow.parent||v.origin))+kv('日粮',rations[cow.feed].name)+
    kv('繁育状态',cow.pregnant?'预计 '+cow.pregnant+' 天后产犊':cow.sex==='M'?'公牛':'未孕')+
    field('牧场名','<div class="rename"><input id="cowName" maxlength="8" value="'+esc(cow.name)+'">'+b('rename','改名','','slim')+'</div>')+
    row('兽医出诊','治疗和预防疾病，今天暂停出栏。',b('tend/vet',cow.vet?'已就诊':'$24','HeartPulse','',cow.vet))+
    (cow.sex==='F'&&!cow.pregnant?field('选择种源',select('sire',Object.fromEntries(vals(breeds).map(r=>[r.id,r.name])),u.sire))+b('tend/mate','预约配种 · $48','HandHeart','full'):'')+
    tip('成年母牛健康达到 72、心情达到 50，且有预留栏位时可预约配种。妊娠跨度为 84 个游戏日。');
 }else{
  const grams=yieldGrams(cow);
  const can=phase(cow)==='成牛'&&!cow.pregnant&&!cow.vet&&cow.health>=65&&s.herd.length>1;
  main=nums(metric('净肉预估',one(grams/1000)+' kg'),metric('综合品质',m.quality),metric('加工冷运','$62'))+
   tip('需要至少 17 月龄、体重 440 kg、健康 65 的成牛。妊娠或今天就诊的牛不能出栏，须至少留一头继续养殖。','Info')+
   [['whole','全量自留',1],['butcher','合作分销',.2],['prime','精选自留',.08]].map(([id,name,frac])=>{
     const keep=Math.floor(grams*frac/100)*100;
     return row(name,'自留 '+one(keep/1000)+' kg · 分销款 '+money((grams-keep)/1000*(1.8+m.quality*.024)),b('contract/'+id,'签约','','',!can));
   }).join('')+
   tip('签约后牛会离开围场，第 '+(s.day+2)+' 天收到牛肉与分销款。出栏不可撤回。','Truck');
 }
 return (u.animal==='care'?herdPlan(s):'')+'<div class="tags" id="feedDesk">'+s.herd.map(c=>b('animal/'+c.id,'<strong>'+esc(c.name)+'</strong><small>#'+c.id+' · '+dailyNote(c)+'</small>','',c.id===cow.id?'selected':'')).join('')+'</div>'+
  '<div class="breed-head"><i style="background:'+v.coat+'"></i><div class="flex"><b>'+v.name+' · '+(cow.sex==='F'?'母':'公')+'</b><small>'+phase(cow)+'　'+one(cow.age)+' 月龄 · '+cow.kg+' kg · '+(cow.field?'西栏':'东栏')+'</small></div>'+
  (cow.pregnant?'<span class="stamp">孕期 '+cow.pregnant+' 天</span>':'<span class="stamp">品质 '+m.quality+'</span>')+'</div>'+
  tabs({care:'日常照料',detail:'档案与繁育',ship:'出栏合同'},u.animal,'animalTab')+'<div class="segment">'+main+'</div>';
}
function stockPanel(s){
 const source=s.shipments.map(h=>row(esc(h.source),'第 '+h.arrival+' 天到货 · '+one(h.grams/1000)+' kg',h.income?'+'+money(h.income):'', 'Package')).join('');
 return title('待分割与熟成',s.cuts.length+' 批')+(s.cuts.map(v=>{
  const remain=sum(v.parts);
  return '<div class="lot"><div class="kv"><b>'+v.id+' · '+breeds[v.breed].name+'</b><span>'+one(remain/1000)+' kg</span></div><small>'+esc(v.source)+' · 品质 '+v.quality+
   ' · 熟成 '+v.age+' 天 · 保鲜 '+(v.fresh+(s.owns.cold?6:0))+' 天</small>'+
   '<div class="parts">'+vals(cuts).map((cut,i)=>'<span>'+cut.name+' <b>'+v.parts[i]+'g</b></span>').join('')+'</div>'+
   bar(b('batch/'+v.id,'绞肉','Beef','prime'),b('aging/'+v.id,v.aging?'停止熟成':'开启熟成','','slim'),b('sellCut/'+v.id,'转售 '+money(remain*(.0017+v.quality*.000023)),'','slim'))+'</div>';
 }).join('')||tip('冷库里没有未绞牛肉，可以预约次日冷运。'))+
 title('运输途中',s.shipments.length+' 批')+(source||'<small>暂时没有预订。</small>')+bar(jump('road','预订产地牛肉','Truck'),jump('start','查看肉馅','ClipboardList'));
}
export function grindPreview(s,u){
 const meat=s.cuts.find(v=>v.id===u.batch);if(!meat)return null;
 const recipe=u.recipe;
 const lot=newLot(meat,recipe,u.grams,'preview',s.day);
 const total=sum(recipe.mix);
 const reason=validateRecipe(recipe);
 return {total,reason,lot};
}
export function refreshGrind(s,u){
 const preview=grindPreview(s,u);if(!preview)return;
 const {total,reason,lot}=preview;
 set('mixName',reason||'预计含脂 '+lot.fat+'% · 品质 '+lot.quality);
 set('mixSum',total+'%');set('mm',u.recipe.grind+' mm');set('grams',u.grams+' g');
 const meat=s.cuts.find(v=>v.id===u.batch);
 u.recipe.mix.forEach((n,i)=>{
   set('cut'+i,n+'%');set('want'+i,n*u.grams/100+' / '+meat.parts[i]+' g');
   document.getElementById('want'+i)?.classList.toggle('negative',meat.parts[i]<n*u.grams/100);
 });
 document.getElementById('mixSum')?.classList.toggle('negative',total!==100);
}
function grinder(s,u){
 const meat=s.cuts.find(v=>v.id===u.batch)||s.cuts[0];
 if(!meat)return tip('没有可用部位，先去集市采购或签订出栏合同。','Snowflake')+bar(jump('road','预订牛肉','Truck'),jump('cold','查看到货','Snowflake'));
 u.batch=meat.id;u.recipe??=structuredClone(s.recipes[0]);
 const r=u.recipe,preview=grindPreview(s,u);
 const slider=(id,min,max,step,v,label)=>'<input type="range" id="'+id+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'">';
 const options=Object.fromEntries(s.cuts.map(v=>[v.id,v.id+' · '+breeds[v.breed].name+' · '+one(sum(v.parts)/1000)+' kg']));
 return field('牛肉批次',select('grindBatch',options,u.batch))+
  field('配方本',select('formula',Object.fromEntries(s.recipes.map((m,i)=>[i,m.name])),s.recipes.findIndex(m=>m.name===r.name)))+
  field('配方名','<input id="recipeName" maxlength="14" value="'+esc(r.name)+'">')+
  title('部位占比','<b id="mixSum">'+preview.total+'%</b>　需用 / 库存')+
  '<div class="mixes">'+vals(cuts).map((cut,i)=>'<label><b>'+cut.name+'</b>'+slider('mix'+i,0,i===5?18:100,1,r.mix[i],cut.name)+
     '<b id="cut'+i+'">'+r.mix[i]+'%</b><small id="want'+i+'">'+r.mix[i]*u.grams/100+' / '+meat.parts[i]+' g</small></label>').join('')+'</div>'+
  bar(b('balance','自动配平','Scale','tiny'),b('remaining','按剩余部位配比','Boxes','tiny'))+
  field('绞盘孔径　<b id="mm">'+r.grind+' mm</b>',slider('grind',3,10,1,r.grind,'绞盘孔径'))+
  field('分装　<b id="grams">'+u.grams+' g</b>',slider('gramsSlider',100,3000,100,u.grams,'分装重量'))+
  tip('<span id="mixName">'+(preview.reason||'预计含脂 '+preview.lot.fat+'% · 品质 '+preview.lot.quality)+'</span>','Beef')+
  b('keepRecipe','另存配方','NotebookPen','full')+
  '<p class="caption">六个部位合计 100%。独立牛脂最多 18%，绞制当天和次日可用。</p>';
}
export function balance(weights){
 const res=weights.map(x=>Math.max(0,x)),t=sum(res)||1;
 const fat=Math.min(18,Math.round(res[5]*100/t));
 const base=sum(res.slice(0,5));
 if(!base)return [100-fat,0,0,0,0,fat];
 const exact=res.slice(0,5).map(n=>n*(100-fat)/base),arr=exact.map(Math.floor);
 for(let i=0;i<100-fat-sum(exact.map(Math.floor));i++){
  const diff=exact.map((x,j)=>x-arr[j]);arr[diff.indexOf(Math.max(...diff))]++;
 }
 return [...arr,fat];
}

function market(s,u){
 let main;
 if(u.market==='stock'){
  main=tabs(groupNames,u.kind,'supplyKind')+job('supplies',s)+entries(pantry[u.kind]).map(([id,name])=>row(name,'库存 '+s.stock[id]+' 份',b('stock/'+id,'买 6 份 · '+money(Math.ceil(costOf(id)*6)),'Plus','slim',s.stock[id]>30))).join('');
 }else if(u.market==='upgrade'){
  main=vals(upgrades).map(v=>row(v.name,v.info,b('upgrade/'+v.id,s.owns[v.id]?'已安装':money(v.price),s.owns[v.id]?'Check':'Hammer','',s.owns[v.id]))).join('');
 }else{
  const live=u.market==='buy';
  main=tip(live?'购买七月龄小牛。当前牛群 '+s.herd.length+' / '+capacity(s)+' 头，另需为怀孕母牛留出位置。':'每批 2.4 kg，付款预订，次日直接配送到冷库。各产地油花与风味不同。',live?'Fence':'Truck')+
   vals(breeds).map(v=>row(v.name+'<small>'+v.origin+'</small>',v.taste+'　·　油花潜力 '+v.marble,b(u.market+'/'+v.id,money(live?marketPrice(s,v.id):foreignCost(s,v.id)),live?'Plus':'Truck','slim'))).join('');
 }
 return tabs({source:'产地牛肉',buy:'买牛',stock:'补配料',upgrade:'店铺设备'},u.market,'market')+'<div class="segment">'+main+'</div>';
}
function book(s,u){
 let body;
 if(u.book==='goals')body=seasonGoal(s).map(m=>row(m[0],m[1],m[4]?ico('CheckCheck',21):Math.min(m[2],m[3])+' / '+m[3],'Trophy')).join('');
 else if(u.book==='log')body=s.log.map(log=>row(esc(log.text),'第 '+log.day+' 天 · '+log.time)).join('')||tip('巡栏、采购、绞肉或开门营业后，这里会记录最近的工作。');
 else if(u.book==='voices')body=(s.regulars.ben?.house?
  title('班尼的招牌单')+row(esc(s.regulars.ben.blend)+' · '+breeds[s.regulars.ben.breed].name,
   styles[s.regulars.ben.last.style].name+' × '+s.regulars.ben.last.patties+' · '+ingredientList(s.regulars.ben.last).join(' / '),b('remake','重做肉馅','Beef','slim'),'Star')+title('食客留言'):'')+
  (s.reviews.map(r=>row('第 '+r.day+' 天 · '+people[r.person].name+'　'+starRow(r.stars),
  (r.trace?esc(r.trace.name)+' / '+styles[r.trace.style].name+' / '+esc(r.trace.source)+'<br>':'')+esc(r.notes.join(' ')),money(r.earned))).join('')||tip('今晚开张后，就能在这里看到顾客的评价。'));
 else body=nums(metric('余额',money(s.money)),metric('名气',Math.round(s.rep)),metric('垫款',money(s.debt)))+
  title('今日收支')+kv('开门前余额',money(s.today.start))+kv('当前净变动',money(s.money-s.today.start))+
  title('历日账本')+(s.records.slice(0,14).map(v=>kv('第 '+v.day+' 天　·　成交 '+v.good+' 桌',money(v.balance),v.balance>=0?'positive':'negative')).join('')||'<small>还未结束第一晚营业。</small>')+
  title('经营累计')+kv('顾客认可',s.totals.guests+' 桌')+kv('自养牛肉销量',s.totals.own+' 份')+kv('累计收入',money(s.totals.earned))+kv('收获五星',s.totals.stars+' 次');
 return tabs({overview:'收支',goals:'里程碑',voices:'评价',log:'日志'},u.book,'book')+'<div class="segment">'+body+'</div>'+bar(b('market/upgrade','添置设备','Hammer'),b('account','存档与账号','Save'));
}
function dinner(s,net){
 const event=currentEvent(s);
 const all=s.lots.filter(x=>x.fresh>0&&x.grams>=90);
 const closed=s.minute>=1380;
 return nums(metric('可售肉馅',volume(s)+' g'),metric('预计来客',guests(s)+' 桌'),metric('卫生',Math.round(s.hygiene)))+
  tip('<b>'+event.title+'</b>　'+esc(event.text),'Sunset')+
  (s.regulars.ben?.house?row('班尼的招牌单',breeds[s.regulars.ben.breed].name+' · '+esc(s.regulars.ben.blend),b('remake','重做肉馅','Beef','slim'),'Star'):'')+
  title('肉馅菜单','客人会从上架批次中点单')+
  (all.map(l=>{
   const listed=!s.menu.length||s.menu.includes(l.id);
   return '<div class="lot">'+kv('<b>'+esc(l.name)+'</b>　'+l.id,l.grams+' g')+
   '<small>'+breeds[l.breed].name+' · '+esc(l.source)+'<br>含脂 '+l.fat+'% · '+l.grind+' mm · 品质 '+l.quality+' · 保鲜 '+l.fresh+' 天</small>'+
   bar(b('feature/'+l.id,s.feature===l.id&&listed?'今日主推':'设为主推','Star',s.feature===l.id&&listed?'selected':''),b('menu/'+l.id,listed?'下架':'重新上架',listed?'Minus':'Plus','',all.length===1))+'</div>';
  }).join('')||tip('需要先在绞肉台制作一份牛肉馅。'))+
  title('全店定价','价格会影响客流与耐心')+
  tabs({'0.85':'优惠 85%','1.00':'原价','1.15':'+15%','1.35':'+35%'},s.price.toFixed(2),'price')+
  '<p class="caption">'+(closed?'今天已过营业时间。':'17:00 开门，23:00 停止接新客。开门后不能再回到白天。')+'</p>'+
  bar(jump('prep','去绞肉','Beef'),net?b('team','查看分工','Users'):b('practice','试煎','Flame','',!volume(s)));
}
export function panel(s,u,net){
 const k=u.page,[name,sub]=header[k];
 const group=tabGroups.find(g=>g[k]);
 const head=group?tabs(group,k,'go'):'';
 let content;
 switch(k){
  case 'herd':content=cattlePanel(s,u);break;
  case 'water':content=nums(metric('水罐',s.waterTank+' / 24'),metric('气温',weatherTable[s.weather].temp+'°C'),metric('需水量','×'+weatherTable[s.weather].water))+
    job('pump',s)+tip('让风车提水装满水罐。热浪天耗水更多，添置浮球饮水槽后可每日自动补水。','Droplets')+
    bar(b('all/water','给全群补水','Droplets','prime'),jump('herd','查看牛群','Fence'));break;
  case 'barn':content=nums(metric('料仓',s.feedStock+' 份'),metric('牛舍清洁',Math.round(s.barn)),metric('栏位',s.herd.length+' / '+capacity(s)))+
    job('muck',s)+job('hay',s)+title('围场草量')+stats(stat('东围场',s.grass[0]),stat('西围场',s.grass[1]))+
    tip('放牧前可以把牛换到另一块围场。喂草、混饲和谷饲消耗的鲜草量不同，草地会在夜间生长。','Leaf')+
    bar(jump('herd','管理牛群','Fence'),b('market/buy','购买小牛','Plus'));break;
  case 'house':content=nums(metric('体力',Math.round(100-s.fatigue)),metric('饱腹',Math.round(s.hunger)),metric('现金',money(s.money)))+
    job('food',s)+job('nap',s)+title('休息到稍晚')+bar(...[30,60,120,240].map(n=>b('advance/'+n,n>=60?n/60+' 小时':'半小时','','slim')))+
    (net?'':job('long',s))+title('结束这一天')+tip('过夜会结算牧草、繁育、冷链和成本。若还没营业，今天将暂停接客。','BedDouble')+
    b('sleep',net?.seat?'请房主结束今天':'睡到明天','BedDouble','prime full',!!net?.seat);break;
  case 'gas':content=net?tip('多人牧场使用供应社的送货服务，驾驶委托可在单人牧场体验。','Truck')+job('job',s)+job('gas',s):nums(metric('余油',one(s.fuel)+' L'),metric('今日里程',s.today.km.toFixed(2)+' km'))+job('gas',s)+row('用自己的皮卡送货','乡道货站 · 经过路口后转弯，在收货点停车。基础 $78，75 秒内到达另奖 $18。',b('startHaul',s.today.job?'已完成':'装车出发','Truck','prime',s.today.job),'Route')+job('job',s)+
    tip('可步行到皮卡旁按 E 上车。W / S 加减速，A / D 转向，空格制动，V 切换视角。','Truck')+b('go/truck','前往皮卡','Truck','prime full');break;
  case 'office':content=book(s,u);break;
  case 'road':content=market(s,u);break;
  case 'cold':content=stockPanel(s);break;
  case 'prep':content=grinder(s,u);break;
  case 'start':content=dinner(s,net);break;
  case 'cook':content=(net?'':tip('试煎消耗真实库存，品尝后回到白天。正式营业可以按顾客小票制作。','ChefHat'))+dinner(s,net);break;
  case 'sink':content=nums(metric('台面卫生',Math.round(s.hygiene)),metric('脏餐具',s.dishes),metric('设备状态',Math.round(s.condition)))+
    job('wash',s)+job('repair',s)+tip('低卫生和过多脏餐具会阻止开业。铁板失修后蓄热能力下降。')+bar(jump('start','准备营业','Sunset'),b('market/upgrade','升级设备','Hammer'));break;
 }
 const destination=k==='start'||k==='cook'?(s.minute>=1380?jump('house','回屋休息','BedDouble'):volume(s)?
    net?.seat?b('call/10','提醒房主开店','Send','prime'):b('open',s.minute<1020?'到傍晚营业':'开门营业','Store','prime'):jump('prep','先备牛肉','Beef')):
    k==='prep'&&s.cuts.length?b('grindNow','绞制 · 18 分钟','Beef','prime'):null;
 return dialog(name,sub,head+'<div class="segment">'+content+'</div>',{
  cls:'ranch-panel',dismiss:'closePanel',side:'<div class="ledger-balance">'+money(s.money)+'<small>'+clock(s.minute)+'</small></div>',
  foot:bar(b('map','地图','Map'),net?ib('team','Users','伙伴与分工'):'',destination||b('closePanel','回到场景','ArrowRight','prime'))
 });
}
export function report(s,net){
 const r=s.summary,date=dateOf(s.day);
 const avg=r.scores.length?Math.round(sum(r.scores)/r.scores.length):0;
 return dialog((net?'协作牧场 · ':'')+'第 '+r.day+' 天 · '+(r.auto?'托管结束':'打烊结账'),'DAILY REPORT · SUNSET RANGE',
  nums(metric('今日净变动',money(r.balance)),metric('总余额',money(s.money)),metric('平均评分',r.scores.length?avg:'—'))+
  (net?contributions(net):'')+title('餐厅')+kv('成交 / 接单',r.good+' / '+r.scores.length+' 桌')+kv('自养肉汉堡',r.house+' 份')+
  kv('餐费与小费',money(r.income)+'　含小费 '+money(r.tips))+kv('原料估值 · 已从库存扣除',money(r.items))+kv('废弃牛肉',r.waste+' g')+
  title('牧场与生活')+(r.pasture?kv(r.pasture.full?'全群归栏':'牧场小结','采食 '+r.pasture.ate+'/'+r.pasture.count+' · 饮足 '+r.pasture.drank+'/'+r.pasture.count):'')+kv('基础费用',money(r.fees))+kv('采购、分销及其他',money(r.balance-r.income+r.fees))+
  (r.logs.length?tip(r.logs.map(esc).join('<br>'),'ClipboardList'):'')+
  title('明日天气',date.season+' · '+date.date+' 日')+kv(weatherTable[s.weather].name,weatherTable[s.weather].temp+'°C'),
  {cls:net?'crew-report':'medium',dismiss:null,icon:'Receipt',foot:(net?b('team','伙伴与分工','Users'):'')+b('morning',net?.seat?'等待房主开始新一天':'开始第 '+s.day+' 天','Sunrise','prime full',!!net?.seat)});
}

export function ranchInput(s,u,input,event){
 const id=input.id,v=input.value;
 if(id==='sire'){u.sire=v;return}
 if(id==='grindBatch'){u.batch=v;return 'reload'}
 if(id==='formula'){u.recipe=structuredClone(s.recipes[Number(v)]);return 'reload'}
 if(!u.recipe)return;
 if(/^mix[0-5]$/.test(id))u.recipe.mix[Number(id[3])]=Number(v);
 else if(id==='grind')u.recipe.grind=Number(v);
 else if(id==='recipeName')u.recipe.name=v;
 else if(id==='gramsSlider')u.grams=Number(v);
 else return;
 refreshGrind(s,u);
}
export function ranchCommand(app,op,id){
 const {game:s,ranch:u}=app;
 const yes=(a,txt)=>app.do(a,txt);
 const task=(task,tag=u.cow,value)=>yes({op:'cow',tag,task,value},tag==='all'?null:({check:'巡检完成，今晚患病风险降低',water:'已补水',feed:'已经喂好日粮',groom:'毛发清理好了',walk:'散步归来',gate:'已更换围场',vet:'检查完成',rename:'已更名',mate:'已预约配种'})[task]);
 switch(op){
  case 'go':if(id==='herd')u.animal='care';app.go(id);return;
  case 'turnout':return yes({op});
  case 'feedDesk':u.animal='care';app.redraw();document.getElementById('feedDesk')?.scrollIntoView({block:'start'});return;
  case 'cowSelect':u.cow=+id;u.animal='care';app.go('herd',true);document.getElementById('feedDesk')?.scrollIntoView({block:'start'});return;
  case 'animal':u.cow=+id;break;
  case 'animalTab':u.animal=id;break;
  case 'ration':u.ration=id;break;
  case 'rename':return task('rename',u.cow,document.getElementById('cowName').value);
  case 'handBrush':return app.startBrush();
  case 'tend':return task(id,u.cow,id==='feed'?u.ration:id==='mate'?u.sire:undefined);
  case 'all':return task(id,'all',u.ration);
  case 'contract':{
   const c=s.herd.find(c=>c.id===u.cow);
   return app.confirm('确认出栏合同','签约将扣除 $62，'+c.name+' 会离开围场，加工场将于第 '+(s.day+2)+' 天交货。此操作无法撤回。',()=>yes({op:'contract',tag:c.id,id},'已交由加工场接收'));
  }
  case 'chore':if(id==='long')return app.confirm('托管七天','支付 $112，七天内暂停营业，鲜肉仍会过期。',()=>yes({op:'chore',id}));
   return yes({op:'chore',id},id==='job'?'送货完成，收入 $58':chores[id][0]+' · 已完成');
  case 'market':u.market=id;if(u.page!=='road')return app.go('road');break;
  case 'supplyKind':u.kind=id;break;
  case 'book':u.book=id;break;
  case 'buy':return app.confirm('购买小牛','支付 '+money(marketPrice(s,id))+'，把一头'+breeds[id].name+'小牛带回围场。',()=>yes({op,id},'新牛已加入围场'));
  case 'upgrade':return app.confirm('安装'+upgrades[id].name,upgrades[id].info+'，费用为 '+money(upgrades[id].price)+'。',()=>yes({op,id},'安装完成'));
  case 'stock':case 'source':case 'feature':case 'menu':case 'aging':return yes({op,id},({stock:'已补充 6 份',source:'预订成功，明天到货',feature:'已调整主推肉馅',menu:'已更新今晚的菜单',aging:'已调整熟成状态'})[op]);
  case 'remake':{
   const v=s.regulars.ben;if(!v?.house)return;
   const match=s.cuts.find(c=>c.breed===v.breed);
   if(!match){u.market='source';app.go('road');app.toast('冷库没有'+breeds[v.breed].name+'，可以预订次日配送');return}
   u.batch=match.id;u.recipe=structuredClone(v.recipe);
   u.grams=Math.ceil(styles[v.last.style].g*v.last.patties/100)*100;
   app.go('prep');app.toast('已放入班尼上次点的配方，请核对用量');return;
  }
  case 'batch':u.batch=id;app.go('prep');return;
  case 'sellCut':return app.confirm('转售整批原料','将转售 '+id+' 剩余的全部未绞部位，确认后不能取回。',()=>yes({op,id},'已转售'));
  case 'balance':u.recipe.mix=balance(u.recipe.mix);break;
  case 'remaining':u.recipe.mix=balance(s.cuts.find(x=>x.id===u.batch).parts);break;
  case 'grindNow':return yes({op:'grind',id:u.batch,recipe:u.recipe,grams:u.grams},'已绞制 '+u.grams+' g，菜单可用');
  case 'keepRecipe':return yes({op:'saveRecipe',recipe:u.recipe},'已收入配方本');
  case 'price':case 'advance':return yes({op,value:Number(id)});
  case 'sleep':return app.confirm('结束今天的经营','今天不再开门营业，直接结算到明天。',()=>yes({op}));
  case 'open':{
   const waiting=s.herd.filter(c=>!c.fed||c.water<90).length;
   if(waiting)return app.confirm('现在就营业吗？','还有 '+waiting+' 头牛需要喂食或补水。开店后今天不能再回围场。',()=>yes({op}),'继续营业');
   return yes({op});
  }
  case 'startHaul':case 'practice':case 'morning':return yes({op});
  default:return;
 }
 app.redraw(['ration','balance','remaining','animal','animalTab'].includes(op));
 if(op==='animalTab'||op==='animal')document.getElementById('feedDesk')?.scrollIntoView({block:'start'});
}
