import {guideKinds,localJobs,jobInfo,firstField,suggestedJob} from '../core/trailguide.js';
import {driveField} from '../core/droving.js';
import {people} from '../core/catalog.js';
import {highland,highlands} from '../core/country.js';
import {outposts,nearPorch,porchPoint} from '../core/outposts.js';
import {dist} from '../core/range.js';
import {read,write} from '../core/save.js';
import {canHurry} from './expedition.js';
import {dialog,button as b,esc,ico,set} from './kit.js';

const el=id=>document.getElementById(id);
const slot=app=>app.net?.seat||0;
const token=app=>[app.game.seed,app.game.day,app.net?app.code:'solo',slot(app),app.game.run||0].join('.');
const valid=key=>guideKinds.includes(key)||key==='off';
function choice(app){
 const stamp=token(app);
 if(app.guided?.stamp!==stamp){
  const old=!app.net&&read('ranchGuide');
  app.guided=old?.stamp===stamp&&valid(old.key)?old:{stamp};
 }
 return app.guided;
}
function select(app,key,field){
 app.guided={stamp:token(app),key,field};
 if(!app.net)write('ranchGuide',app.guided);
}
function current(app){
 const s=app.game,seat=slot(app),p=s.outing,pick=choice(app),r=p?.riders[seat];
 if(p?.seek?.seat===seat&&p.seek.mode!=='home')return jobInfo(s,'calf',null,seat);
 // A radio request to meet the actual owner temporarily takes
 // precedence over a grazing site. Manual steering cancels the detour.
 if(r&&pick.meet){
  const post=outposts.find(q=>q.owner===pick.meet);
  const end=r.horse?.route||{x:r.tx,z:r.tz},target=post&&porchPoint(post,seat);
  const reached=post&&nearPorch(post,r);
  const collected=reached&&pick.noteBeforeVisit!==s.today.porch&&s.today.porch===post.id;
  if(post&&s.minute<1380&&!collected&&(reached||driveField(r.drove)?.id===post.id&&dist(end,target)<1.1)){
   const name=people[post.owner].name;
   return {meeting:true,who:post.owner,target,tag:post.name,where:post.name,title:'去找'+name,
    steps:['去'+post.name+'，牛群跟队不吃草','到了，点「交谈」开口问问'],i:reached?1:0,act:reached?'talk/'+post.owner:'visitPost/'+post.id,
    label:reached?'交谈':'继续带路',routing:!reached&&dist(r,target)>4,detail:post.name};
  }
  if(!app.net||performance.now()>(app.visitWait||0))endVisit(app,pick);
 }
 if(pick.key==='off')return;
 const key=pick.key||suggestedJob(s,seat);
 return jobInfo(s,key,pick.key?pick.field:r?.drove,seat);
}
function buttonFor(app,job){
 if(job.routing)return canHurry(app)?[app.hurry?'恢复常速':'快行 ×6','hurry']:['带路中',''];
 return [job.label,job.act];
}
function distance(r,job){
 return job.target&&r?Math.round(dist(r,job.target))+' 米':'';
}
export function ordersPanel(app){
 const s=app.game,seat=slot(app),r=s.outing?.riders[seat],pick=choice(app);
 const key=app.boardKey,field=app.boardField;
 const list=guideKinds.map(k=>jobInfo(s,k,field,seat)),job=list.find(v=>v.key===key)||list[0];
 const local=localJobs.includes(job.key),where=highland(job.field);
 const [label,act]=buttonFor(app,job);
 const active=job.key===pick.key&&(!local||field===pick.field);
 const title=job.who?people[job.who].name+' · '+(job.key==='letter'?outposts[where.field-2].name:job.where):job.where;
 const cards=list.map(v=>'<button type="button" class="'+(v===job?'chosen':'')+'" aria-pressed="'+(v===job)+'" data-c="selectJob/'+v.key+'">'+
  ico(v.done?'CheckCircle2':v.icon,21)+'<span><b>'+esc(v.title)+'</b><small>'+esc(v.done?v.label:v.blocked?'查看条件':v.reward)+'</small></span></button>').join('');
 const find='<button type="button" class="directory-entry" data-c="contacts">'+ico('PhoneCall',20)+'<span><b>找人</b><small>8 位街坊</small></span></button>';
 const places=local?'<div class="field-picker">'+highlands.map(f=>b('boardField/'+f.id,f.title,'',f.id===field?'tiny selected':'tiny clear')).join('')+'</div>':'';
 const steps=job.steps.map((s,i)=>'<li class="'+(job.done||i<job.i?'checked':i===job.i?'now':'')+'"><i>'+(job.done||i<job.i?ico('Check',15):i+1)+'</i>'+esc(s)+'</li>').join('');
 const hide=pick.key==='off'?'恢复指引':'隐藏指引';
 const track=job.done?'':b('pinJob',active?'继续追踪':'只标位置','MapPin','');
 const go=job.done?b('back','知道了','Check','prime'):act?b('startJob',esc(label),job.icon,'prime'):'';
 return dialog('今日牧务','牧场电台　 /　 第 '+s.day+' 天',`
  <div class="task-grid"><nav>${cards}${find}</nav><section>
   <div class="task-title"><strong>${ico(job.icon,23)}${esc(job.title)}</strong><b>${esc(job.tally||job.reward)}</b></div>
   <div class="task-owner"><span>${esc(title)}　${distance(r,job)}</span>${job.who?b('talk/'+job.who,'问问'+people[job.who].name,'PhoneCall','slim'):''}</div>
   ${places}
   <ol>${steps}</ol>
   <div class="next-note ${job.blocked?'warning':''}">${ico(job.done?'CheckCircle2':job.blocked?'Info':'Route',20)}<div><b>${job.done?job.label:job.blocked?'暂时不能做':'现在做什么'}</b><p>${esc(job.detail)}</p></div></div>
  </section></div>`,{cls:'work-orders',icon:'ClipboardList',side:b('staff/cole','雇工','Users','slim'),foot:b('guideToggle',hide,'Eye','clear')+track+go});
}
function perform(app,job){
 const [,act]=buttonFor(app,job);
 if(!act)return app.toast(job.detail);
 if(act.startsWith('selectJob/'))return openBoard(app,act.split('/')[1],job.field);
 if(act==='trailTarget'&&app.overlay){
  app.clearModal();return app.toast('按住屏幕上的「跟麦粒」或 E，松开就停');
 }
 if(app.overlay)app.clearModal();
 if(act.startsWith('turnout')){
  const id=act.split('/')[1];
  return app.do(id?{op:'turnout',id}:{op:'turnout'});
 }
 return app.click(act);
}
function endVisit(app,pick){
 delete pick.meet;delete pick.noteBeforeVisit;delete pick.topic;
 if(!app.net)write('ranchGuide',pick);
}
export function meetOwner(app,id,field,topic){
 const pick=choice(app);
 pick.meet=id;pick.topic=topic;pick.noteBeforeVisit=app.game.today.porch;app.visitWait=performance.now()+1800;
 if(!pick.key)pick.key=topic||suggestedJob(app.game,slot(app));
 if(!app.net)write('ranchGuide',pick);
 app.clearModal();return app.click('visitPost/'+field);
}
// Resume the pinned job after meeting its owner. The place of work
// and the address on the radio are often in different valleys.
export function metOwner(app,id){
 const pick=choice(app),r=app.game.outing?.riders[slot(app)];
 if(pick.meet!==id||!r||!outposts.some(q=>q.owner===id&&nearPorch(q,r)))return;
 const topic=pick.topic;
 endVisit(app,pick);
 return topic;
}
export function openBoard(app,key,field){
 const job=current(app);
 app.boardKey=guideKinds.includes(key)?key:job?.key||suggestedJob(app.game,slot(app));
 app.boardField=highland(field)?.id||highland(job?.field)?.id||firstField(app.game,slot(app)).id;
 app.open('orders');
}
export const taskOps=new Set(['orders','selectJob','boardField','guideToggle','startJob','pinJob','guideStep']);
export function taskCommand(app,op,id){
 if(!['field','pasture'].includes(app.scene)||app.game?.state!=='ranch')return;
 if(app.scene==='field'){
  if(app.game.today.route)return app.toast('先完成这趟送货，再安排出牧');
  if(app.world.driving)return app.toast('请先停车，按 E 下车后再安排出牧');
  if(app.ranch.land)return;
 }
 if(op==='orders')return openBoard(app,id);
 if(op==='guideStep'){
  const job=current(app);
  if(!job?.act||job.done||job.blocked)return openBoard(app);
  if(!job.meeting&&!choice(app).key)select(app,job.key,job.field);
  return perform(app,job);
 }
 if(app.overlay!=='orders')return;
 if(op==='selectJob'&&guideKinds.includes(id)){app.boardKey=id;return app.redraw()}
 if(op==='boardField'&&highland(id)){app.boardField=id;return app.redraw(true)}
 const job=jobInfo(app.game,app.boardKey,app.boardField,slot(app));
 if(op==='guideToggle'&&choice(app).key!=='off'){select(app,'off');app.clearModal();return}
 if(!job.done){app.track=null;select(app,job.key,job.field)}
 else select(app,undefined);
 if(op==='startJob')return perform(app,job);
 app.clearModal();
 if(app.scene==='field')app.toast('已标记，进入放牧后跟着金色路标走');
}
export function trailTasks(){
 return `<div class="guide-strip glass" id="guideStrip">
  <button type="button" data-c="orders" id="guideOpen"><span>${ico('ClipboardList',17)}牧务 <kbd>J</kbd></span>
   <span><b id="guideName"></b><small id="guideBody"></small></span></button>
  <button type="button" data-c="guideStep" id="guideAct"></button>
 </div>
 <button type="button" class="guide-mark" data-c="guideStep" id="destMark" hidden><i>${ico('ArrowRight',18)}</i><span></span></button>
 <button type="button" id="postMark" hidden>${ico('PhoneCall',15)}<span></span></button>`;
}
function mark(stage,r,job,close,seek){
 const pin=el('destMark'),v=job?.target;
 if(!v||job.done||dist(v,r)<5||!job.act||seek&&!el('trailTarget')?.hidden){pin.hidden=true;return}
 const dx=v.x-r.x,dz=v.z-r.z,a=close?stage.orbit:0;
 const side=dx*Math.cos(a)-dz*Math.sin(a),forward=-dx*Math.sin(a)-dz*Math.cos(a);
 const pt=stage.project(v.x,2.15,v.z),tight=innerWidth<710||innerHeight<500;
 const inside=pt&&pt.x>.18&&pt.x<.82&&pt.y>(tight?.38:.255)&&pt.y<.7;
 // Use a bearing when the target is behind the camera. A perspective
 // projection alone would place it at the opposite edge of the screen.
 const x=inside?pt.x:side<0?(tight?.22:.173):(tight?.78:.827);
 const y=inside?pt.y:forward>0?.43:.59;
 pin.style.left=x*100+'%';pin.style.top=y*100+'%';
 pin.firstElementChild.style.transform='rotate('+(inside?Math.PI/2:Math.atan2(-forward,side))+'rad)';
 pin.lastElementChild.textContent=(job.tag||job.where)+' · '+distance(r,job);
 pin.classList.toggle('edge',!inside);pin.hidden=false;
}
function hostMark(stage,r,s,close){
 const pin=el('postMark'),t=close&&s.minute<1380&&outposts.find(f=>dist(f,r)<39);
 pin.hidden=true;
 if(!t)return;
 const u=Math.sin(t.yaw),v=Math.cos(t.yaw);
 const pt=stage.project(t.x+.791*v+2.731*u,2.42,t.z+2.731*v-.791*u);
 if(!pt||pt.x<.14||pt.x>.86||pt.y<.228||pt.y>.73)return;
 const here=nearPorch(t,r);
 pin.style.left=pt.x*100+'%';pin.style.top=pt.y*100+'%';
 pin.dataset.c=here?'talk/'+t.owner:'porch/'+t.id;
 pin.lastElementChild.textContent=people[t.owner].name+(here?' · 交谈':' · '+Math.round(dist(r,t))+' 米');
 pin.hidden=false;
}
export function updateTasks(app,stage,r){
 const strip=el('guideStrip');if(!strip)return;
 const job=app.track?null:current(app),short=el('guideOpen'),btn=el('guideAct');
 const seek=app.game.outing.seek?.mode;
 const pick=choice(app);
 // Recommendations never steal E. Once the rider explicitly pins a
 // job, the highlighted action and keyboard must mean the same thing.
 const pinned=job&&!r.cut&&!job.done&&!job.blocked&&(job.meeting||pick.key===job.key);
 let primary='',advice='';
 strip.classList.toggle('folded',!job||!!r.cut);
 short.lastElementChild.hidden=btn.hidden=!job||!!r.cut;
 if(job&&!r.cut){
  const [name,act]=buttonFor(app,job);
  set('guideName',job.title+'　'+(job.done?job.label:job.blocked?'查看条件':job.tally||((job.i+1)+' / '+job.steps.length)));
  set('guideBody',job.done||job.blocked?job.detail:(job.who?people[job.who].name+' · ':'')+
    (job.routing?(job.tag||job.where)+' '+distance(r,job):job.steps[job.i]));
  set('guideAct',job.done||job.blocked?'看牧务':name);
  btn.dataset.hold=act==='trailTarget'?'yes':'no';
  if(pinned){
   if(act)primary=act==='trailTarget'?'trailTarget':'guideStep';
   if(!job.routing&&!job.meeting&&(!seek||seek==='home'))advice=job.detail;
  }
  btn.title=job.detail;
  btn.disabled=!job.blocked&&!job.done&&!act;
  strip.classList.toggle('done',!!job.done);
 }
 if(primary)app.pasturePrimary=primary;
 btn.classList.toggle('shortcut',!!primary);
 el('openRange').classList.toggle('guided',!!primary);
 hostMark(stage,r,app.game,app.closeTrail&&!app.track&&!r.cut&&(!seek||seek==='home'));
 const person=el('postMark');
 if(!person.hidden&&job?.meeting&&job.act.startsWith('visitPost/')&&person.dataset.c===job.act.replace('visitPost/','porch/'))person.dataset.c=job.act;
 const meeting=!person.hidden&&person.dataset.c===job?.act;
 mark(stage,r,r.cut||meeting?null:job,app.closeTrail,seek&&seek!=='home');
 return advice;
}
