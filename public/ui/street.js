import {addresses,locals,crowd,goodNeighbor,known,streetFair,friends} from '../core/community.js';
import {grazingNote} from '../core/lease.js';
import {highland,highlands} from '../core/country.js';
import {lostNotice} from '../core/stray.js';
import {running} from '../core/irrigation.js';
import {guestLine} from '../core/neighbors.js';
import {servicePlan} from '../core/life.js';
import {people,clock} from '../core/catalog.js';
import {button as b,ico,dialog,row,tip,title,esc} from './kit.js';

const icons={tom:'Wheat',jo:'HeartPulse',ben:'Hammer',lyn:'NotebookPen',sam:'BedDouble',ida:'Camera',mae:'Leaf',ray:'Truck'};
const color=id=>'#'+locals[id].color.toString(16).padStart(6,'0');
const helped=(s,id)=>crowd(s).find(v=>v.id===id);
const taskHint={drive:'护送牛群',camp:'搭好夜栏',takeaway:'送到热餐',muster:'赶牛归栏',calf:'找回小牛',lease:'带牛控草',wind:'修好风泵',delivery:'送到货物',crossing:'护送牛群过路',stand:'交付食材'};
const lead=(id,text)=>b('go/'+id,text,'ArrowRight','slim');
function heads(s){
 const p=servicePlan(s);
 return guestLine(s,p.orders);
}
function schedule(s,id,list){
 if(s.minute>=1380)return '今晚已经打烊';
 const seat=list.indexOf(id);
 if(seat>=0)return '今晚预计第 '+(seat+1)+' 桌';
 if(id===s.today.invited)return '已约好 · 今晚还没有空位';
 return '今晚还没排到桌位';
}
export function addressLink(s){
 const list=heads(s);
 const v=s.today.invited;
 const note=v?people[v].name+' · '+schedule(s,v,list):list.slice(0,3).map(id=>people[id].name).join('、')+' · 白天可当面邀请';
 return '<button class="street-link" data-c="go/town">'+ico('Store',22)+'<span><b>对街来的客人</b><small>'+
  (list.length||v?note:'在七号街走走，认识餐厅对面的街坊')+'</small></span>'+ico('ChevronRight',18)+'</button>';
}
function streetList(s,list){
 const f=friends(s).length,g=grazingNote(s);
 const teaser=streetFair(s)?'今晚开夜市，多留两桌':f>=3?'下次夜市在第 '+(s.day+3-s.day%3)+' 天':'认识三位老朋友后，每三天开一次夜市';
 const doors=addresses.map(id=>{
  const h=locals[id],q=helped(s,id),v=people[id];
  const flag=q?'已帮忙 · '+taskHint[q.reason]:goodNeighbor(s,id)?(s.today.shared?'老朋友':'老朋友 · 可回礼'):id===g?.who&&!g.done?'请你帮忙控草':v.job;
  return `<button class="address" data-c="doorstep/${id}" style="--paint:${color(id)}">
    <span>${ico(icons[id],19)}</span><b>${v.name}　<small>${h.shop}</small></b>
    <small>${s.today.invited===id?'已邀请 · '+schedule(s,id,list):flag}</small></button>`;
 }).join('');
 return `<div class="street-intro">${ico('HandHeart',20)}<div><strong>老朋友　${f} / 8</strong><br>${teaser}</div></div>
  <div class="address-list">${doors}</div>
  <p class="caption">到店门口聊聊。白天帮忙，再招待一顿晚餐，就会成为老朋友。每天可以领一份街坊回礼。</p>`;
}
function todayWork(s,id){
 const q=helped(s,id),n=lostNotice(s),g=grazingNote(s);
 if(q)return tip('你今天已经帮我'+taskHint[q.reason]+'。忙完以后，我来店里看看有没有空桌。','Check');
 if(g?.who===id&&!g.done&&s.minute<1230&&!s.today.pasture){
  return row('帮忙控草 · $'+g.pay,'带牛去'+highland(g.id).title+'，至少让 '+g.min+' 头吃草，全群喝足水后归栏或驻牧。',lead('herd','去围场'),'Wheat');
 }
 if(n.who===id&&!s.today.reunited&&s.minute<1230){
  return row('你见过'+n.name+'吗？','在'+highland(n.field).title+'走散了，带麦粒去找找吧。',lead('herd','去围场'),'Dog');
 }
 const f=highlands.find(f=>f.neighbor===id);
 if(f&&!running(s,f)&&s.minute<1230){
  return row(f.title+'的风车','出牧到风车底下，接通两路水管就能灌溉三晚。',lead('herd','去围场'),'Wind');
 }
 if(id==='sam'&&s.minute<1200)return row('给驿馆捎点蔬菜','去菜园收一畦菜，采收时选「卖给驿馆」，就有人来提货。',lead('garden','去菜园'),'Leaf');
 if(f&&running(s,f))return tip(f.title+'的风泵还在运转。浇透的草地，明天又是一片绿。','Wind');
 return row('驿站的货单','缺伙计送货，你愿意跑一趟吗？',lead('gas','看货单'),'Truck');
}
function reply(s,id){
 const q=helped(s,id),g=goodNeighbor(s,id),v=locals[id],visits=s.regulars[id]?.visits||0;
 const tally=known(s,id)?.work||0;
 const invite=s.today.invited;
 const hello=invite===id?'一言为定。希望你晚上还留着我的位子。':q?
  ({drive:'护着牛群走那条山路不轻松，赶紧回家歇歇吧。',camp:'等会儿我给夜班送盏马灯，牛群就在草地里过夜。',takeaway:'热腾腾的外送午餐刚好赶上休息时间，谢谢你！',muster:'小家伙们都在栏里嚼干草了，麦粒真是个好帮手。',crossing:'那些牛都安全过了马路，谢谢你踩下刹车。',calf:'那小家伙又跟着妈妈跑了，这回我可得把木门拴好。',wind:'我听见水管噗噗地响，顺着风都能闻到青草味了。',lease:'草地啃得刚刚好，替我摸摸领头那头牛吧。',delivery:'车上的东西都点过了，路上辛苦了！',stand:'这批食材来得正及时。'})[q.reason]:
  g&&s.day%2===0?'一早就看见你在围场忙了。今天有空来家里，给你留了点东西。':v.hello;
 const why=s.today.shared?'今天已收下'+people[s.today.shared].name+'的回礼':g?'来，给你留的':!tally?'先帮一次忙，再招待我吃饭':'还差一顿晚饭，等我来店里';
 return `<div class="at-home" style="--paint:${color(id)}"><strong>${people[id].name}</strong><span>${people[id].job} · 住在${v.home}</span></div>
  <p class="street-quote" data-speaker="${id}">“${esc(hello)}”</p>
  <div class="bar">${b('talk/'+id,'和'+people[id].name+'聊聊','Coffee','slim')+b('repeatVoice','重听','Volume2','slim')}</div>
  ${todayWork(s,id)}
  ${title('街坊往来','帮忙 '+tally+' 天　·　来店 '+visits+' 次')}
  ${row(v.gift,why,g&&!s.today.shared?b('favor/'+id,'收下','HandHeart','slim'):'','HandHeart')}`;
}
export function streetPanel(s,u){
 const id=u.local,open=s.minute<1340,list=heads(s);
 const shop=id&&locals[id],invite=s.today.invited;
 const notice=!id?'选一家去串门，或沿着人行道逛逛。':schedule(s,id,list);
 const pick=invite?'已约'+people[invite].name:'邀请来吃饭';
 const foot=`<div class="street-foot"><small>${notice}</small><div>
 ${id?b('go/town','整条街','Store'):b('map','地图','Map')}
 ${id&&open?b('supper/'+id,pick,'Utensils','prime',!!invite):b('closePanel','沿街走走','Footprints','prime')}
 </div></div>`;
 const local=id&&open?reply(s,id):id?tip('门口的灯已经熄了。明早再来找'+people[id].name+'吧。','BedDouble'):streetList(s,list);
 return dialog(shop?shop.shop:'七号街 · 八户街坊',shop?shop.en:'ROUTE 7　 /　 MAIN STREET',local,
  {cls:'street-panel',outside:'<div class="street-window">'+b('closePanel','回到街上','ArrowLeft','glass')+'</div>',dismiss:'closePanel',
  side:'<strong class="street-time">'+clock(s.minute)+'</strong>',foot});
}
export function streetAction(app,op,id){
 if(!addresses.includes(id))return;
 const u=app.ranch,s=app.game;
 if(op==='doorstep'){
  app.world.visit(id);app.go('town',true);return;
 }
 if(app.overlay!=='ranch'||u.page!=='town'||u.local!==id)return;
 const invite=op==='supper';
 app.do({op:'visit',task:invite?'invite':'share',id},invite?'约好了 · 在餐厅菜单确认今晚桌次':locals[id].gift);
}
