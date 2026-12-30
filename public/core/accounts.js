import {sum,breeds} from './catalog.js';

// Cash changes when a bill is paid. Cost follows the animal, then the
// inventory, until sold or written off. Never charge twice on the griddle.
export const cents=x=>Math.round(x*100)/100;
export const creditLimit=180;
export const coldDays=224;
export const feedUnit=32/36;
export const animalCost=c=>c.basis??Math.round(breeds[c.breed].cost*Math.min(1,c.age/7)+Math.max(0,c.age-7)*9);
export const kgCost=b=>b.rate??(b.own?3.2:11);
export const valueOf=(b,g)=>kgCost(b)*g/1000;
export const cashKeys={
 inventory:'进货与日粮',livestock:'购牛与繁育',care:'兽医与加工',equipment:'设备购置',
 range:'邻里牧务',press:'报社稿酬',upkeep:'维护、燃料与餐食',freight:'送货报酬',trade:'分销与转售',crew:'团餐协作费',wages:'当日雇工',
 fees:'每日账单',loan:'新增借款',repay:'偿还本金'
};
export function flow(s,key,amount){
 s.money=cents(s.money+amount);
 if(!s.today||!amount)return;
 const flows=s.today.flows??={};
 flows[key]=cents((flows[key]||0)+amount);
}
export function sold(s,b,g,amount){
 flow(s,'trade',amount);
 if(s.today)s.today.tradeCost=cents((s.today.tradeCost||0)+valueOf(b,g));
}
export function loss(s,b,g){
 if(!s.today||!g)return;
 s.today.coldWaste=(s.today.coldWaste||0)+g;
 s.today.spoilage=cents((s.today.spoilage||0)+valueOf(b,g));
}
export const bulkValue=(b,g)=>Math.floor(g*(.0017+b.quality*.000023));
export function charges(s,auto=false,orders=s.today.orders){
 const frozen=sum((s.freezer||[]).map(x=>x.grams));
 return {
  lease:12,herd:Math.ceil(s.herd.length*.85),
  power:6-(s.owns.solar?4:0),vault:Math.ceil(frozen/32000),
  service:orders?4+Math.ceil(orders*.8):0,
  shift:orders?(s.today.hands?.pip&&!s.today.hands.pip.paused?orders*5:8+orders*7):0,settlement:Math.ceil(Math.max(0,s.today.income-s.today.tips)*.08),
  interest:Math.ceil(s.debt*.015),keeper:auto?16:0
 };
}
export const billNames={lease:'地租与店租',herd:'围场维护',power:'水电与冷藏',vault:'冷冻仓租',service:'烤台燃气与耗材',shift:'排班与清洁',settlement:'税费与支付',interest:'周转利息',keeper:'托管人工'};
export const billTotal=b=>sum(Object.values(b));
export const availableCredit=s=>Math.max(0,cents(creditLimit-s.debt));
export const danger=s=>s.money-billTotal(charges(s))<40;
export function closeBooks(s,logs,bills){
 const fees=billTotal(bills);
 flow(s,'fees',-fees);
 if(s.money<0&&availableCredit(s)){
  const draw=Math.min(availableCredit(s),Math.max(60,cents(30-s.money)));
  flow(s,'loan',draw);s.debt=cents(s.debt+draw);
  logs.push('动用周转金 $'+draw+'，剩余额度 $'+availableCredit(s)+'。');
 }else if(s.money>75&&s.debt>0){
  const paid=Math.min(15,cents(s.money-75),s.debt);
  flow(s,'repay',-paid);s.debt=cents(s.debt-paid);
 }
 s.arrears=s.money<0?Math.min(2,(s.arrears||0)+1):0;
 if(s.arrears===2){
  s.failed=true;logs.push('连续两晚无法付清账单，牧场与餐厅停业。');
 }else if(s.arrears)logs.push('最后一个营业日！明晚结账时余额仍为负，将宣告破产。');
 else if(s.money<=50)logs.push('现金吃紧。可接车库委托、转售库存或开店回款。');
 const d=s.today,f=d.flows||{};
 const margin=cents(d.income-d.items+(f.crew||0));
 const profit=cents(margin-fees+(f.wages||0)+(f.range||0)+(f.press||0)+(f.freight||0)+(f.upkeep||0)+(f.trade||0)-(d.tradeCost||0)-(d.spoilage||0));
 return {fees,bills,margin,profit,debt:s.debt};
}
