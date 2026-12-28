import {breeds,has} from '../core/catalog.js';
import {breeding,geneticRange,nursery,serviceFee,pregnancyNights} from '../core/herd.js';
import {button as b,esc,ico,money,opt,tip,title} from './kit.js';

const src=c=>c.sire||'angus';
const mom=c=>c.sex==='F';
const badge=(c,s)=>c.pregnant?'还剩 '+c.pregnant+' 晚':c.age<3?(c.fed&&!c.manger?'已喂奶':'需喂奶'):
 !mom(c)?'公牛':breeding(s,c).ready?'可配种':c.age<17?'未成年':'待照料';
const link=(c,action='照料',icon='Wheat')=>b('cowSelect/'+c.id,action,icon,'slim');
function otherMothers(s){
 return s.herd.filter(mom).sort((a,b)=>(a.pregnant||999)-(b.pregnant||999));
}
function best(s){
 const cows=otherMothers(s);
 return cows.find(c=>breeding(s,c).ready)||cows[0]||s.herd[0];
}
function nurseryFocus(s){
 const baby=s.herd.find(v=>v.born===s.day&&(!v.fed||v.manger));
 return (baby?s.herd.find(v=>v.id===baby.dam)||baby:null)||best(s);
}
export function nurseryLink(s){
 const cows=otherMothers(s),ready=cows.filter(c=>breeding(s,c).ready),next=nurseryFocus(s);
 const newborn=s.herd.find(c=>c.born===s.day&&(!c.fed||c.manger));
 const event=newborn?'新生 #'+newborn.id+' · 待喂奶':!cows.length?'缺少母牛':ready.length?ready.length+' 头可配种':
  next.pregnant?esc(next.name)+' · 第 '+(s.day+next.pregnant)+' 天产犊':'查看配种条件';
 return b('nursery',ico('HandHeart',19)+'<b>牛群繁育</b><span>'+event+'</span>'+ico('ChevronRight',17),'','nursery-link');
}
function children(s,c){
 const calves=s.herd.filter(v=>v.dam===c.id&&v.age<3);
 return calves.map(v=>'<div class="nursing">'+ico('Milk',22)+'<div class="flex"><b>'+
  (v.born===s.day?'今日出生':'哺乳期')+' · #'+v.id+' '+esc(v.name)+'</b><small>'+breeds[v.breed].name+
  ' · '+v.kg+' kg · '+(v.manger?'已喂 '+v.manger.bites+'/3 口':v.fed?'今日已喂':'今天需要 1 份代乳料')+'</small></div>'+
  (v.fed&&!v.manger?link(v,'看小牛'):b('nurse/'+v.id,'喂奶','','prime slim'))+'</div>').join('');
}
function pregnancy(s,c,plan){
 const term=c.term||84,past=term-c.pregnant;
 const ready=otherMothers(s).find(v=>breeding(s,v).ready);
 return `<div class="expect">
 <div><span>还要过 <b>${c.pregnant}</b> 晚</span><strong>第 ${plan.due} 天产犊</strong></div>
 <progress aria-label="孕期" max="${term}" value="${past}"></progress>
 <small>已配种 · ${breeds[src(c)].name}　/　已预留 1 个牛栏</small></div>
 <ol class="nursery-steps">
 <li><div class="flex"><b>今天喂饱、补水，保持清洁</b><small>${c.fed?'已喂饱':'还没喂食'} · ${c.water>89?'水量充足':'可补水'} · 清洁 ${c.clean}</small></div>${link(c,'去照料')}</li>
 <li><div class="flex"><b>正常营业，或回木屋过夜</b><small>每结算一晚，倒计时减少 1。无需重复配种。</small></div>${b('go/house','去木屋','','slim')}</li>
 <li><div class="flex"><b>第 ${plan.due} 天早上回来喂奶</b><small>小牛自动入栏，未满 3 月龄每天喂 1 份代乳料。</small></div></li>
 </ol>
 <div class="next-calving"><small>${ready?esc(ready.name)+' 今天可以配种。':'产犊后检查母牛条件，选种源再预约。'}</small>
 ${ready?b('animal/'+ready.id,'去配种','HandHeart','slim'):nursery(s).vacant>1?b('heifers','看适龄母牛','','slim'):''}</div>`;
}
function eligibility(s,c,u,plan){
 const v=breeds[u.sire],range=geneticRange(c,v.id);
 const failed=plan.checks.find(([,v,min])=>v<min);
 const help=failed?.[0]==='空栏'&&!s.owns.field?b('market/upgrade','扩建围场','Fence','slim'):
  failed?.[0]==='现金'?b('go/gas','去接单','Truck','slim'):link(c,'去照料');
 return title('1　检查母牛','当前 / 最低要求')+
  '<div class="checks">'+plan.checks.map(([name,num,min])=>{
    const value=name==='现金'?money(Math.floor(num)):name==='月龄'?Math.floor(num*10)/10:num;
    return '<span class="'+(num<min?'lack':'')+'">'+ico(num<min?'AlertTriangle':'Check',14)+name+' <b>'+value+' / '+min+'</b></span>';
  }).join('')+'</div>'+
  (plan.ready?'':'<div class="nursing"><div class="flex">'+failed[3]+'</div>'+help+'</div>')+
  title('2　选种公牛品种','牧场外配 · 家里不用养公牛')+
  '<select id="sire" aria-label="种公牛品种">'+Object.values(breeds).map(d=>opt(d.id,d.name+' · '+d.origin,v.id)).join('')+'</select>'+
  '<div class="inherit"><b>小牛油花潜力 '+range.join('–')+'</b><small>母牛潜力 '+c.genes+' × 种源 '+v.marble+'。'+
   (c.breed===v.id?'小牛同为'+v.name+'。':'小牛可能随父或随母，若随父会有'+v.taste+'风味。')+'</small></div>'+
  title('3　确认预约','预留 1 栏 · 约 25 分钟')+
  b('tend/mate',plan.ready?'预约配种 · '+money(serviceFee):'暂不可配种 · '+failed[0]+'不足','HandHeart','hot full',!plan.ready)+
  '<p class="caption">游戏内孕期压缩为 '+pregnancyNights+' 晚。今天预约，第 '+plan.due+' 天早上产犊。</p>';
}
export function maternity(s,u,c){
 const plan=breeding(s,c),{limit,reserved,vacant}=nursery(s);
 const list=s.herd.map(v=>b('animal/'+v.id,'<strong>'+esc(v.name)+'</strong><small>'+badge(v,s)+'</small>','',v.id===c.id?'selected':'')).join('');
 let main;
 if(c.age<3)main=tip(esc(c.parent||'幼犊')+' · 未断奶，满 3 月龄再放牧。','Milk')+
   (c.fed&&!c.manger?link(c,'去照料'):b('nurse/'+c.id,'亲手喂奶','Milk','prime'))+
   (s.herd.some(v=>v.id===c.dam)?b('animal/'+c.dam,'查看母牛','','slim'):'');
 else if(!mom(c))main=tip('公牛不能怀孕。选一头母牛，再从服务站选择种源。','Info')+
   (otherMothers(s).length?b('animal/'+best(s).id,'查看母牛','ArrowRight','prime'):b('heifers','去集市看母牛','Fence','prime'));
 else main=c.pregnant?pregnancy(s,c,plan):eligibility(s,c,u,plan);
 return `<section class="nursery">
 <div class="nursery-top"><div class="flex"><b>牛群繁育</b><small>在栏 ${s.herd.length} · 待产预留 ${reserved} · 空栏 ${vacant} / ${limit}</small></div>
 ${b('animalTab/care','日常照料','ArrowLeft','slim')}</div>
 <div class="tags" id="feedDesk">${list}</div>
 <div class="nursery-name"><b>#${c.id} ${esc(c.name)}</b>${breeds[c.breed].name} · ${mom(c)?'母':'公'} · ${c.kg} kg ${b('manual/breed','怎么繁育','CircleHelp','clear tiny breed-help')}</div>
 ${children(s,c)}${main}</section>`;
}
export function breedCommand(app,op,id){
 const {game:s,ranch:u}=app;
 if(op==='nurse'){
  const v=s.herd.find(c=>c.id===Number(id)&&c.age<3);
  if(!v)return;
  u.cow=v.id;u.animal='care';
  app.redraw();return app.click('handFeed');
 }
 if(op==='nursery'){
  u.cow=nurseryFocus(s).id;
  u.animal='breed';return app.redraw();
 }
 const c=s.herd.find(c=>c.id===u.cow),breed=u.sire;
 if(!c||!has(breeds,breed))return;
 const plan=breeding(s,c);
 if(!plan.ready)return app.toast(plan.reason);
 app.confirm('为 '+c.name+' 预约配种',breeds[breed].name+' 种源，消耗约 25 分钟、预留 1 个栏位。预计第 '+plan.due+' 天产犊，孕期不能出栏。',()=>
  app.do({op:'cow',task:'mate',tag:c.id,value:breed},'已预约 · 第 '+plan.due+' 天产犊'),'支付 '+money(serviceFee));
}
