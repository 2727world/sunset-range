import {inventory} from '../core/stock.js';
import {meatDesk,mass} from './stock.js';
import {stockFor} from '../core/trace.js';
import {sum,breeds,cuts,styles,rations} from '../core/catalog.js';
import {timeline} from '../core/forecast.js';
import {supply,boxes,siblings,quoteCow,contracts,readyIn} from '../core/herd.js';
import {charges,billTotal,billNames,cashKeys,availableCredit,creditLimit,animalCost,bulkValue,kgCost} from '../core/accounts.js';
import {button as b,esc,ico,title,row,tip,metric,money,kv,field,tabs,opt} from './kit.js';

export const cash=n=>(n<0?'−':'')+'$'+Math.abs(n).toFixed(2);
const kg=g=>Number((g/1000).toFixed(3))+' kg';
const stats=(...parts)=>'<div class="numbers">'+parts.join('')+'</div>';
const line=(...parts)=>'<div class="bar">'+parts.join('')+'</div>';
const jump=(id,name,icon)=>b('go/'+id,name,icon,'slim');
const two=n=>String(n).padStart(2,'0');
const selected=(key,id)=>key===id?'selected':'';
export function facing(s,c){
 const q=quoteCow(c),days=readyIn(c),can=!c.keep&&days===0&&s.herd.length>1;
 const why=c.pregnant?'还有 '+c.pregnant+' 天产犊，孕期保留。':c.vet?'今天就诊，明天再检查。':s.herd.length<2?'至少保留一头牛，先补栏。':
  c.health<65?'需要先恢复健康。':days?'照当前日粮养，约需 '+days+' 天。':'这头牛已达标。';
 return stats(metric('预计净肉',kg(q.total),mass(q.total)),metric('折合 140 g',Math.floor(q.total/140)+' 块'),metric('养殖成本',cash(animalCost(c))))+
  tip(why+' 出栏标准为 17 月龄、440 kg、健康 65，且未孕、当天未就诊。','Info')+
  row(c.keep?'已留养 · 不计入供货':'纳入出栏接力',c.keep?'保留它继续繁育或照料，解除后才能签约。':'可先留养，防止误签出栏合同。',b('keep',c.keep?'解除留养':'留在牧场','HandHeart','slim'))+
  title('选一份加工合同','检验、分割与冷运 $62')+
  Object.entries(contracts).map(([id,[name]])=>{
   const part=quoteCow(c,id);
   return row(name,'自留 '+mass(part.grams)+' · 约 '+Math.floor(part.grams/140)+' 块经典'+(part.income?' · 回款 '+money(part.income):'')+'<br>首包 '+mass(Math.min(4200,part.grams))+' · 代冻 '+mass(Math.max(0,part.grams-4200)),b('contract/'+id,'签约','','slim',!can));
  }).join('')+
  kv('全量分摊 · 每千克',cash(q.rate))+tip('专业加工场检验、去骨分割，第 '+(s.day+2)+' 天送首包 '+kg(Math.min(q.grams,4200))+'，其余分包代冻。签约后无法取回牛只。','Truck')+
  b('coldTab/plan','按每天销量推算供给','Calculator','full');
}
export const supplySettings=s=>{
 const recent=s.records.filter(x=>x.grams>0).slice(0,7);
 return recent.length?Math.max(1,Math.round(sum(recent.map(x=>x.grams))/recent.length/140)):6;
};
export function supplyCard(s,u){
 const n=u.need||supplySettings(s);
 return controls(s,u,n);
}
function controls(s,u,n){
 return title('每天计划卖多少块肉饼？')+
  line(...[supplySettings(s),20,60,100].map((n,i)=>b('need/'+(i?n:0),i?n+' 块':s.records.some(x=>x.grams)?'近期均量':'小店 6 块','',selected(u.need,i?n:0)+' slim')))+
  field('自定每日块数','<input id="need" type="number" min="1" max="500" value="'+n+'">')+
  field('单块分量','<select id="sizePlan">'+Object.values(styles).map(v=>opt(v.id,v.name+' · '+v.g+' g',u.size)).join('')+'</select>')+
  '<div id="supplyResult">'+projection(s,u,n)+'</div>';
}
export function refreshSupply(s,u){
 const el=document.getElementById('supplyResult');
 if(el)el.innerHTML=projection(s,u,u.need||supplySettings(s));
}
function projection(s,u,n){
 const g=styles[u.size].g;
 const {v,today,candidate,target,bridge,nights,limit}=timeline(s,g,n);
 const items=v.herd.filter(h=>!h.days&&!h.c.keep);
 const days=t=>Math.floor(t/v.daily);
 const plan=target?
  '<section class="herd-bridge"><b>只用自养肉 · '+(candidate?'今天送 '+esc(candidate.c.name)+' 全量自留':'按现有自养库存与在途')+'</b>'+
  '<p>'+esc(target.c.name)+' 预计第 '+(s.day+nights)+' 天可送达。从今天起，前 '+nights+' 晚最多每晚 '+limit+' 块。</p>'+
  (bridge.short?'第 '+(s.day+bridge.nights)+' 天差 '+kg(bridge.short)+'。可缩小团餐或换小规格，外采只用来补缺。':'按此销量能接上。记得提前两天签约，备好加工费。')+
  (limit&&limit<n?line(b('need/'+limit,'按 '+limit+' 块重算','Calculator','slim')):'')+'</section>':
  tip(candidate?'目前只计划出栏 '+esc(candidate.c.name)+'。全量自留可增加 '+kg(candidate.yield)+'，之后需繁育或补栏。':'没有下一头可计划出栏的牛，请先繁育、补栏或调整留养标记。','Fence');
  return '<section class="forecast">'+
  '<small>SUPPLY PLAN　/　'+n+' × '+g+' g</small><b>'+today.nights+' 晚</b><span>含在途 · 先用短保肉，每晚用 '+kg(v.daily)+'</span>'+
  '<div class="stock-line">'+[v.ground+v.pending,v.fresh,v.frozen].map(k=>'<i style="width:'+100*k/Math.max(1,v.total)+'%"></i>').join('')+'</div></section>'+
  kv('自养 / 外采',kg(v.own)+' / '+kg(v.total-v.own))+kv('在途',kg(v.inbound))+kv('在库毛重折合',Math.floor(v.total/g)+' 块 · '+v.days+' 晚')+
  (today.short?kv('第 '+(s.day+today.nights)+' 天首次缺口',kg(today.short),'negative'):'')+
  (today.expired?kv('此前预计过期与失水',kg(today.expired),'negative'):'')+plan+
  title('出栏接力',items.length+' 头待出栏 · 至少留一头')+
  v.herd.map(({c,days:wait,yield:y})=>row(esc(c.name)+'　'+(c.keep?'留养':c.pregnant?'孕期':wait?'约 '+wait+' 天达标':'已达标'),
    c.kg+' kg · 按当前体重折合 '+Math.floor(y/g)+' 块，约 '+days(y)+' 晚',
    b('shipment/'+c.id,wait||c.keep?'查看':'合同','',wait||c.keep?'slim':'prime slim'))).join('')+
  '<p class="caption">按 39% 净肉率估算。考虑到货时间、保鲜、熟成和今晚停电，按需解冻。未计修整、未来停电、备餐时间与配方限制。未出栏按当前体重折算，留养牛不参与接力。</p>';

}
function sourceCard(s,x){
 const {cuts,frozen,prep,chilled,ready}=stockFor(s,x),sales=x.sales;
 const arrived=x.arrival<=s.day;
 const part=cuts.find(b=>sum(b.parts)>=90);
 const phase=!arrived?1:sales?4:ready?3:2;
 const stage=['出栏','加工','到货','制饼','成交'];
 const feed=rations[x.feed]?.name;
 return '<div class="lot provenance">'+kv('<b>'+esc(x.source)+' · '+esc(x.id)+'</b>','品质 '+x.quality)+
  '<div class="process">'+stage.map((title,j)=>'<span class="'+(j<phase?'done':j===phase?'here':'')+'"><i>'+(j<phase?'✓':j+1)+'</i>'+title+'</span>').join('')+'</div>'+
  '<small>第 '+x.day+' 天 · '+x.kg+' kg'+(x.months?' · '+x.months+' 月龄':'')+' · '+breeds[x.breed].name+
  (feed&&x.basis!=null?'<br>'+feed+' · 养殖 '+cash(x.basis)+' · 加工冷运 $62':'')+'</small>'+
  kv((arrived?'已到货':'第 '+x.arrival+' 天到')+' / 自留',kg(x.grams))+
  (x.income?kv('其余部位分销',money(x.income)):'')+
  (arrived?kv('代冻仓 / 鲜肉',kg(frozen?.grams||0)+' / '+kg(chilled))+
   kv('台上 / 已上架与备份',kg(prep?.grams||0)+' / '+kg(ready)):'')+
  (sales?'<div class="source-sales">'+kv('售出肉饼 '+sales.patties+' 块',kg(sales.grams))+
   kv('相关餐费与小费',cash(sales.pay))+kv('顾客评分',Math.round(sales.ratings/sales.visits)+' / 100')+'</div>':'')+
  line(prep?jump('prep','继续制饼','Beef'):part?b('batch/'+part.id,'用这批制饼','Beef','slim'):'',
    frozen?b('coldTab/vault','取冻肉','Snowflake','slim'):'',ready?jump('start','去开店','Store'):'')+'</div>';
}
export function rack(s,u){
 const cold=u.cold==='vault',src=cold?s.freezer:s.cuts;
 const total=Math.ceil(src.length/6);
 const page=u.rack=Math.max(0,Math.min(u.rack||0,total-1));
 const hint=src.length?(cold?'点选冻肉，填写取回克数':s.prep?'点选继续台上的工序':'点选鲜肉开始制饼'):
  cold?'暂无代冻肉':'暂无冷藏鲜肉';
 return '<div class="rack-area">'+
  src.slice(6*page,6*page+6).map(x=>'<button class="rack-pick" data-c="rackPick/'+esc(x.id)+'" aria-label="'+esc(x.source)+' '+esc(x.id)+(cold?' 取肉':' 制饼')+'"></button>').join('')+
  '<div class="rack-hint">'+(total>1?b('rackPage/-1','','ArrowLeft','clear',page===0):'')+
   '<span>'+hint+(total>1?'　'+(page+1)+' / '+total:'')+'</span>'+(total>1?b('rackPage/1','','ArrowRight','clear',page+1===total):'')+'</div></div>';
}
export function storage(s,u){
 const v=supply(s),orders=s.shipments.length;
 const tab=u.cold||'chill';
 let content='';
 if(tab==='stock')content=meatDesk(s,u);
 else if(tab==='plan')content=supplyCard(s,u);
 else if(tab==='vault'){
  content=title('加工场代冻仓','每日 $'+charges(s).vault+' · 每 32 kg 计 $1')+
   (s.freezer.map(x=>{
    const options=boxes.slice(0,Math.min(boxes.length,boxes.filter(n=>n<x.grams).length+1));
    return '<div class="lot" id="parcel-'+esc(x.id)+'">'+kv('<b>'+esc(x.id)+' · '+esc(x.source)+'</b>',kg(x.grams))+
     '<small>可代冻 '+x.frozen+' 天 · '+cash(kgCost(x))+' / kg · '+Math.floor(x.grams/140)+' 块经典</small>'+
     line(...options.map(n=>b('thaw/'+x.id+'-'+n,kg(Math.min(x.grams,n)),'','slim')))+
     (x.grams>90?'<div class="pick-weight"><label>按需取肉 <input id="take-'+x.id+'" aria-label="取货克数" type="number" inputmode="numeric" step="10" min="90" max="'+Math.min(x.grams,8400)+'" value="'+Math.min(x.grams,8400,Math.max(90,Math.round((u.need||supplySettings(s))*styles[u.size].g/10)*10))+'"> g</label>'+b('pickup/'+x.id,'取回','Scale','slim')+'</div>':'')+
     b('sellFrozen/'+x.id,'整批转售 '+money(bulkValue(x,x.grams)),'Truck','tiny full')+'</div>';
   }).join('')||tip('自养牛出栏后，首包最多 4.2 kg 送冷藏柜，剩下的肉在这里代冻 224 天。','Snowflake'))+
   tip('每次最多 8.4 kg，按需取肉以 10 g 递增。含冷运与低温解冻共 100 分钟。当天可分切，按鲜肉计算保质期。','Clock')+
   line(b('coldTab/plan','规划出栏','Calculator'),jump('herd','去围场','Fence'));
 }else if(tab==='road'){
  content=title('运输与分销','预订 '+orders+' 批')+
   (s.shipments.map(h=>row(esc(h.source),'第 '+h.arrival+' 天到货 · '+kg(h.grams)+(h.own?' · 专业检验与分割':''),h.income?'+'+money(h.income):'', 'Package')).join('')||tip('暂无在途批次。自养牛送检后两天交货。','Truck'))+
   title('耳标到餐桌','最近 25 份合同')+
   (s.record.map(x=>sourceCard(s,x)).join('')||tip('没有新出栏记录。可在供需推算里选牛、查看自留与分销报价。','Fence'))+
   (s.record.length?'<p class="caption">相关收款含汉堡、配餐及小费。混用多批牛肉时按实际克重分摊。仅统计验收成功的餐品。</p>':'');
 }else{
  content=title('冷藏部位',s.cuts.length+' 批 · '+kg(v.fresh))+
   (s.cuts.map(x=>{
    const remain=sum(x.parts),group=siblings(s,x);
    return '<div class="lot">'+kv('<b>'+x.id+' · '+breeds[x.breed].name+'</b>',kg(remain))+
     '<small>'+esc(x.source)+' · '+cash(kgCost(x))+' / kg · 品质 '+x.quality+
     '<br>熟成 '+x.age+' 天 · 保鲜 '+(x.fresh+(s.owns.cold?6:0))+' 天'+(x.aging?' · 每夜失水约 1.6%':'')+'</small>'+
     '<div class="parts">'+Object.values(cuts).map((c,i)=>'<span>'+c.name+' <b>'+x.parts[i]+'g</b></span>').join('')+'</div>'+
     line(b('batch/'+x.id,s.prep?'继续制饼':'分切制饼','Beef','prime'),b('aging/'+x.id,x.aging?'停止熟成':'开启熟成','','slim'),
      b('sellCut/'+x.id,'转售 '+money(bulkValue(x,remain)),'','slim'))+
     (group.length>1&&x===group[0]?b('combine/'+x.id,'合并同批 '+group.length+' 包 · '+kg(sum(group.map(b=>sum(b.parts)))),'Boxes','full slim'):'')+'</div>';
   }).join('')||tip('店内鲜肉用完了。'+(v.frozen?'代冻仓有肉可以取回。':'请先查看出栏计划与在途库存。')))+
   (v.frozen?b('coldTab/vault','取回自养肉 · '+kg(v.frozen),'Snowflake','prime full'):'')+
   title('供货选择')+line(b('coldTab/plan','自养供给测算','Calculator'),b('market/source','应急与特色外采','Truck','slim'));
 }
 return (tab==='stock'?'':stats(metric('在店库存',kg(v.ground+v.fresh+v.pending)),metric('代冻仓',kg(v.frozen)),metric('自养占比',v.total?Math.round(v.own/v.total*100)+'%':'—')))+
  '<div class="stock-tabs">'+tabs({stock:'牛肉账',chill:'冷藏',vault:'代冻',road:orders?'在途 '+orders:'合同',plan:'供需推算'},tab,'coldTab')+'</div>'+content;
}

export function forecastFees(s,orders=0){
 const bills=charges(s,false,orders);
 return title('今晚预计账单',money(billTotal(bills)))+
  '<div class="parts costs">'+Object.entries(bills).map(([k,v])=>'<span>'+billNames[k]+' <b>'+money(v)+'</b></span>').join('')+'</div>'+
  '<p class="caption">'+(s.today.hands?.pip&&!s.today.hands.pip.paused?'佩姬当班，已付 $18。外包费降至每桌 $5，不再收 $8 清洁费。':'开店后按预计桌数排班，$8 清洁费加每桌 $7，提前打烊照付。')+'另计实收餐费的 8% 税费与支付成本，小费免计。</p>';
}
export function risk(s,actions=false){
 const bill=billTotal(charges(s)),balance=s.money-bill,limit=availableCredit(s);
 if(s.failed)return '<div class="insolvent"><small>SUNSET RANGE　/　CLOSED</small><h2>牧场与餐厅破产停业</h2><p>连续两晚付不起账单，周转金已用尽。坚持了 '+s.summary.day+' 天，共售出 '+s.totals.guests+' 份汉堡。</p></div>';
 if(!s.arrears&&balance>=50)return '';
 return '<div class="insolvent warning"><b>'+ico('AlertTriangle',17)+' '+(s.arrears?'最后一次补救机会':'注意现金流')+'</b><p>按停业结算还需 '+money(bill)+'。'+
  (s.arrears?'今晚结账后仍欠费就会破产。':balance+limit<0?'现金和周转额度都不够，今晚会产生欠费。':'可用周转额度 '+money(limit)+'。连续两晚欠费将破产。')+
  '可接车库委托、转售存肉或营业回款。</p></div>'+
  (actions?line(jump('gas','车库委托','Truck'),jump('cold','转售库存','Boxes'),jump('start','去营业','Sunset')):'');
}
export function finances(s,net){
 const f=s.today.flows||{};
 return stats(metric('现金',money(s.money)),metric('借款',money(s.debt)),metric('可借',money(availableCredit(s))))+
  risk(s,true)+title('今日现金流水',money(s.money-s.today.start))+
  kv('开门前余额',money(s.today.start))+kv('餐厅实收',money(s.today.income))+
  Object.entries(f).filter(([,v])=>v).map(([id,n])=>kv(cashKeys[id],money(n),n>0?'positive':'negative')).join('')+
  forecastFees(s)+title('供应社周转金','上限 $'+creditLimit)+
  '<p class="caption">结账缺钱时自动借款，单次至少 $60，最多借至额度用完。每晚按欠款收 1.5% 利息，向上取整。现金超过 $75 的部分每天最多还 $15，连续两晚欠费将破产。</p>'+
  (s.debt?line(...[30,60,180].filter((n,i,a)=>!i||a[i-1]<Math.min(s.money,s.debt)).map(n=>b('repay/'+n,'还 '+money(Math.max(0,Math.min(n,s.money,s.debt))),'Coins','slim',!!net?.seat||s.money<=0))):'')+
  title('最近营业记录','营业盈余 / 现金增减')+
  (s.records.slice(0,14).map(v=>kv('第 '+two(v.day)+' 天　'+v.good+' 桌', (v.profit==null?'—':cash(v.profit))+' / '+money(v.balance),v.profit<0?'negative':'')).join('')||'<small>还未结束第一晚营业。</small>')+
  title('累计经营')+kv('来客与团餐',s.totals.guests+' 份')+kv('自养牛肉销量',s.totals.own+' 份')+kv('累计收入',money(s.totals.earned))+kv('收获五星',s.totals.stars+' 次');
}
export function closing(s){
 const r=s.summary;
 if(!r.bills)return kv('原料估值',money(r.items))+kv('基础费用',money(r.fees));
 const f=r.flows||{},v=inventory(s);
 return kv('厨房领用 · 含试煎、丢弃',cash(-r.items))+
  (f.crew?kv('团餐人工、配料与包装',money(f.crew)):'')+
  kv('餐厅毛利',cash(r.margin),r.margin<0?'negative':'positive')+
  title('经营盈余',cash(r.profit))+
  kv('分销与转售毛利',cash((f.trade||0)-(r.tradeCost||0)))+
  kv('委托收入与维护等',money((f.freight||0)+(f.upkeep||0)+(f.range||0)+(f.press||0)))+
  (f.wages?kv('当日雇工 · 已付',money(f.wages)):'')+
  kv('库存过期与熟成损耗',cash(-r.spoilage))+
  kv('每日账单',money(-r.fees))+
  '<div class="parts costs">'+Object.entries(r.bills).filter(([,v])=>v).map(([k,v])=>'<span>'+billNames[k]+' <b>'+money(v)+'</b></span>').join('')+'</div>'+
  title('现金流水',money(r.balance))+
  kv('开门前余额',money(r.start))+kv('实收餐费与小费',money(r.income))+
  Object.entries(f).filter(([,v])=>v).map(([id,n])=>kv(cashKeys[id],money(n))).join('')+
  kv('尚欠本金 / 可借',money(s.debt)+' / '+money(availableCredit(s)))+
  '<p class="caption">盈余按耗用成本估算，库存原料在进货时付款，下锅不再扣钱。购牛、进货、设备和借还本金会改变现金。</p>'+
  title('牛肉盘点','今日领用 '+mass(r.used||0))+
  kv('修整碎料 / 试煎与报废',mass(r.trim||0)+' / '+mass(r.waste))+kv('冷库过期和失水',mass(r.coldWaste||0))+
  kv('晨间结存 · 含代冻',mass(v.left))+kv('可直接煎 · 经典手拍',v.ready+' 块'+(v.fixed?' · 其他做法 '+v.fixed+' 块':''))+
  (v.inbound?kv('明早尚在途',mass(v.inbound)):'');
}
