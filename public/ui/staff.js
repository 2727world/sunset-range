import {applicants,ids,staffAt,recordOf,skill,staffLine,tallyLine} from '../core/staff.js';
import {clock} from '../core/catalog.js';
import {servicePlan} from '../core/life.js';
import {charges,billTotal} from '../core/accounts.js';
import {barnReport} from '../core/barn.js';
import {dialog,button as b,ico,esc,money,row,tip,title} from './kit.js';
import {enterBarn} from './barn.js';
import {openBoard} from './tasks.js';

const defaults=id=>Object.keys(applicants[id].modes)[0];
const grade=['','新搭档','熟手','老搭档'];
const shifts=s=>ids.filter(id=>staffAt(s,id));
const preview=(s,id)=>s.money-(staffAt(s,id)?0:applicants[id].wage);
export function staffLink(s,id){
 const v=staffAt(s,id),name=applicants[id];
 const task=v?staffLine(s,id):({luz:'替留栏牛饮水、喂奶、换垫草',cole:'跟队巡群、安抚、接回掉队的牛',pip:'洗餐具、接饮料，降低晚市外包费'})[id];
 return row(name.name+' · '+name.job,esc(task),b('staff/'+id,v?'分工':'雇人 '+money(name.wage),'','slim'),name.icon);
}
function status(s,id,v){
 if(v)return '<div class="work-note"><b>'+ico(v.paused?'Pause':'CheckCircle2',17)+esc(staffLine(s,id))+'</b><small>'+clock(v.joined)+' 上岗　·　'+esc(tallyLine(v))+'</small></div>';
 if(id==='luz'){
  const r=barnReport(s);
  return '留栏缺水 '+r.thirst+' 头　·　待铺草 '+(r.n-r.laid)+' 处　·　料仓 '+s.feedStock+' 份';
 }
 if(id==='cole')return s.today.camp?'已有牛群驻牧，回牧场后再安排下次出发':'出牧后自动跟队，守在慢牛身后。你负责选牧地、带路和归栏。';
 const {orders}=servicePlan(s);
 return '今晚计划 '+orders+' 桌，预计少付外包费 '+money(orders?8+2*orders:0)+'。工钱另计。';
}
function briefing(s,id,v,mode){
 const person=applicants[id];
 if(!v)return person.bio;
 if(v.paused)return '我先在这儿歇脚。需要时点复工，我会接着干。';
 if(id==='luz'&&v.mode!=='beds'&&s.feedStock<1&&s.herd.some(c=>c.age<3&&!c.fed))return '代乳料没了。去牛舍补一袋饲料吧，幼犊还等着吃奶呢。';
 if(id==='cole'&&s.outing)return v.mode==='rear'?'我在队尾看着。你放心带路，掉队的交给我。':'等它们走出木门，我就挨个巡一遍。你和麦粒有事尽管去忙。';
 return ({luz:{care:'牛舍交给我。你在外面跑一趟，回来看看新铺的草。',beds:'今天只换垫草，别忘了给留栏牛打水。',nursery:'水槽和幼犊交给我，换垫草就辛苦你了。'},
  cole:{patrol:'路上我会挨个巡一遍。走吧，我到木门等你。',rear:'今天专守队尾。我去接掉队的，你来照应其余的牛。'},
  pip:{service:'洗盘子、做饮料我都包了。你想自己接一杯，喊我一声就行。',wash:'盘子和台面归我，饮料就拜托你了。',drinks:'只要小票上有饮料，我就照着做。洗盘子得另找人了。'}})[id][mode];
}
function reason(app,id,v){
 const s=app.game;
 if(app.net?.seat)return '由房主确认雇用和分工，你可以查看进度。';
 if(v)return '';
 if(s.outing)return '已经出牧，回到牧场后才能签新班次。';
 if(s.minute>=1230)return '今天 20:30 已停止招工，明早再来。';
 if(preview(s,id)<0)return '现金还差 '+money(-preview(s,id))+'，先赚点工钱。';
 return '';
}
function pick(app,id){
 const v=staffAt(app.game,id);
 app.recruit={id,mode:v?.mode||defaults(id)};
}
export function staffPanel(app){
 const s=app.game,id=app.recruit.id,p=applicants[id],v=staffAt(s,id),r=recordOf(s,id);
 const mode=v?.mode||app.recruit.mode,l=skill(s,id),xp=r?.xp||0;
 const from=l===1?0:8,to=l===1?8:24;
 const progress=l===3?100:(xp-from)*100/(to-from);
 const locked=reason(app,id,v);
 const voice=app.prefs.voice&&app.prefs.sound;
 const names=ids.map(k=>{
  const q=applicants[k],today=staffAt(s,k);
  return '<button type="button" data-c="meetHand/'+k+'" style="--dye:'+q.color+'" aria-pressed="'+(k===id)+'">'+
   ico(q.icon,21)+'<div><b>'+q.name+'</b><small>'+(today?(today.paused?'歇工':'当班'):money(q.wage)+'/天')+'</small></div></button>';
 }).join('');
 const radio=Object.entries(p.modes).map(([k,t])=>b('assign/'+k,t,mode===k?'Check':'',mode===k?'selected':'',!!locked&&!!v)).join('');
 const activity=status(s,id,v);
 const left=preview(s,id);
 const dept={luz:'进牛舍',cole:'看牧务',pip:'去餐厅'}[id];
 const watch=app.scene==='field'&&v?b('followHand',dept,'Footprints'):'';
 const accept=v?b(v.paused?'resumeHand':'restHand',v.paused?'继续工作':'暂停工作',v.paused?'Play':'Pause','',!!locked):
  b('signHand',(r?'再请一天':'雇用'+p.name)+' · '+money(p.wage),'ClipboardCheck','prime',!!locked);
 const foot=(v?watch:'')+accept+(v?b('back','完成','Check','prime'):'');
 const details='<div class="hand-intro"><div><strong>'+p.name+'</strong><b>'+p.job+'</b></div>'+b('repeatVoice',voice?'重听':'语音关',voice?'Volume2':'VolumeX','tiny clear')+'</div>'+
  '<div class="hand-quote" data-speaker="'+id+'">'+esc(briefing(s,id,v,mode))+'</div>'+
  '<div class="hand-skills"><span>'+ico('Star',15)+grade[l]+' · 共 '+(r?.days||0)+' 天</span><small>'+(l<3?'熟练度 '+xp+' / '+to:'满级')+(l>1?'　效率 +'+(l===2?'13.5':'27')+'%':'')+'</small></div>'+
  '<div class="hand-xp"><i style="width:'+progress+'%"></i></div>'+
  '<div class="job-detail">'+ico('MapPin',16)+p.place+'</div><div class="shift-modes">'+radio+'</div>'+
  '<p class="terms">'+esc(p.terms)+'</p>'+(v?activity:'<div class="hand-today">'+esc(activity)+'</div>')+
  '<div class="shift-amount"><span>'+(v?'今日工钱已付 '+money(v.wage):'签后余款 <b>'+money(left)+'</b>')+'</span><span>现金 '+money(s.money)+'</span></div>'+
  (locked?tip(esc(locked),'Info'):!v&&left<billTotal(charges(s))?tip('签后余款不足以支付今天的固定账单，请留意欠款。','AlertTriangle'):'')+
  '<small class="shift-hint">'+(v?'调整分工不另收费，暂停不退薪。':'只签今天，次日不自动扣款。')+(app.net?'协作时间照常推进。':'关掉菜单后时间继续。')+'</small>';
 const previewPane='<div class="interview"><div id="applicantStage"></div><div class="hand-caption"><small>SUNSET RANGE　/　0'+(ids.indexOf(id)+1)+'</small><strong>'+p.name+'　·　'+p.job+'</strong></div></div>';
 return dialog('牧场雇工','第 '+s.day+' 天　/　'+clock(s.minute)+'　/　当班 '+shifts(s).length+' 人',
  '<nav class="hand-list">'+names+'</nav><section style="--dye:'+p.color+'">'+details+'</section>',
  {icon:'Users',cls:'staff-desk',outside:previewPane,foot});
}
export const staffOps=new Set(['staff','meetHand','assign','signHand','restHand','resumeHand','followHand']);
export function staffCommand(app,op,arg){
 const s=app.game;
 if(!app.live||s?.state!=='ranch'||app.lens||app.ranch.land||!['field','pasture','shed'].includes(app.scene))return;
 if(s.today.route)return app.toast('先完成这趟送货，再安排工作');
 if(op==='staff'){
  if(app.scene==='field'&&app.world.driving)return app.toast('先下车再安排今天的工作');
  pick(app,ids.includes(arg)?arg:app.scene==='pasture'?'cole':app.scene==='shed'?'luz':shifts(s)[0]||'luz');
  app.hurry=false;app.open('staff');return;
 }
 if(app.overlay!=='staff')return;
 const {id,mode}=app.recruit,v=staffAt(s,id),p=applicants[id];
 if(op==='meetHand'&&ids.includes(arg)){pick(app,arg);return app.redraw()}
 if(op==='followHand'&&v&&app.scene==='field'){
  app.clearModal();
  if(id==='cole')return openBoard(app);
  if(id==='luz'){app.world.travel('barn');return enterBarn(app)}
  return app.go('start');
 }
 if(reason(app,id,v))return;
 if(op==='assign'&&Object.hasOwn(p.modes,arg)){
  if(v){if(v.mode!==arg)app.do({op:'staff',id,task:'mode',value:arg});return}
  app.recruit.mode=arg;return app.redraw(true);
 }
 if(op==='signHand'&&!v){
  return app.confirm('请'+p.name+'工作一天？',p.modes[mode]+'，立即支付 '+money(p.wage)+'，剩余 '+money(preview(s,id))+'。工作到今日收工，明天不会自动续雇。',
   ()=>app.do({op:'staff',id,task:'hire',value:mode}),'签约付薪');
 }
 if(v&&['restHand','resumeHand'].includes(op))app.do({op:'staff',id,task:op==='restHand'?'rest':'resume'});
}
export function crewReport(r){
 if(!r.hands)return '';
 return title('今日雇工','已付 '+money(-r.flows.wages))+Object.entries(r.hands).map(([id,v])=>{
  const p=applicants[id];
  return row(p.name+' · '+p.modes[v.mode],esc(tallyLine(v)),money(v.wage),p.icon);
 }).join('')+'<small>今日班次结束，熟练度保留。明早按 K 可再请一天。</small>';
}
