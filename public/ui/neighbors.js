import {people} from '../core/catalog.js';
import {giftCount,guestLine,neighbors,neighborsList,promiseOf,readyToVisit,progress} from '../core/neighbors.js';
import {servicePlan} from '../core/life.js';
import {button as b,iconBtn as ib,ico,dialog} from './kit.js';

const icons=['Route','PawPrint','Truck','Camera','Wheat','Coffee','Settings2','NotebookPen'];
const names=ids=>ids.map(id=>people[id].name).join('、');
const note=(id,title,text,detail='')=>`<div class="neighbor-note">${ico(icons[neighborsList.indexOf(id)],19)}
 <div><b>${title}</b><p>${text}</p>${detail?'<small>'+detail+'</small>':''}</div></div>`;
const ways=id=>neighbors[id].ways.join('，或');
const waiting=s=>neighborsList.filter(id=>readyToVisit(s,id));
const asking=s=>neighborsList.filter(id=>promiseOf(s,id)&&!promiseOf(s,id).gift&&!readyToVisit(s,id));
export function reviewStory(s,r){
 const id=r.person,v=neighbors[id];
 if(r.story==='gift')return '<button class="new-souvenir" data-c="mantel/gift">'+
   note(id,'收到「'+v.gift+'」',v.note,'点这里近看纪念品　›')+'</button>';
 if(r.story==='met')return note(id,'和'+people[id].name+'的约定',v.ask,'明天起任选一件事　'+ways(id)+'。');
 if(readyToVisit(s,id))return note(id,'约定还在','下次见面时再招待我吧。','回访成交并达到 70 分就能收到纪念品。');
 return '';
}
export function returnVisit(s,id){
 const q=promiseOf(s,id);
 return q?.ready&&!q.gift?neighbors[id].answer[q.route]:'';
}
// Give tomorrow one concrete hook. More invitations stay on the shelf.
export function closingStory(s){
 if(s.failed)return '';
 const d=s.summary.day;
 const got=neighborsList.filter(id=>promiseOf(s,id)?.gift===d);
 const next=asking(s),due=waiting(s);
 const id=next.find(id=>id==='jo'&&s.herd.some(c=>c.born===s.day))||
  next.find(id=>promiseOf(s,id).met===d)||next[0];
 const earned=got.map(id=>people[id].name+'的'+neighbors[id].gift).join('、');
 if(got.length)return note(got[0],'纪念柜又多了 '+got.length+' 件礼物',earned,
  id?'明天可以'+ways(id)+'，赴'+people[id].name+'的约。':'到餐厅窗边看看，或从菜单打开熟客纪念柜。');
 if(due.length)return note(due[0],'等着再来吃饭',names(due)+'想回店里坐坐。','在菜单看预计桌次，回访时做到 70 分就有留念。');
 if(id)return note(id,'明天，和'+people[id].name+'有约',ways(id)+'。','任选一件，不限天数。'+(next.length>1?'其他约定都在餐厅的熟客纪念柜。':'到餐厅的熟客纪念柜可以随时回看。'));
 return '';
}
export function shelfLink(s){
 const count=giftCount(s),due=waiting(s),pending=asking(s);
 const label=due.length?names(due.slice(0,2))+(due.length>2?'等':'')+'想回访，查看桌次':
  pending.length?pending.length+' 个约定等你，任选一件慢慢做':count===8?'八位老朋友，八件熟悉的礼物':'招待熟客，听听他们的故事';
 return `<button class="cabinet-link" data-c="mantel/open">${ico('HandHeart',21)}<span><b>熟客纪念柜　<small>${count} / 8</small></b><small>${label}</small></span>${ico('ChevronRight',17)}</button>`;
}
export function expected(s,plan){
 const queue=guestLine(s,plan.orders),pending=waiting(s).filter(id=>!queue.includes(id));
 const list=queue.map((id,i)=>{
  const first=i===0&&(s.today.letter||s.today.group||s.today.radio);
  const good=readyToVisit(s,id);
  return `<span class="${good?'visiting':''}">${first?ico('Send',13):i+1} ${people[id].name}${good?' · 回访':''}</span>`;
 }).join('');
 return `<div class="guest-list" aria-label="预计桌次">${list||'<small>备好牛肉和面包后就能排桌。</small>'}</div>`+
  (pending.length?'<p class="caption">'+names(pending)+'还在等位置。可以多备料、调整桌数，或改天再见。</p>':'');
}
function visitWhen(s,id){
 const pos=guestLine(s,servicePlan(s).orders).indexOf(id);
 return pos<0?'今晚暂时没有位置，改天也行。':'预计今晚第 '+(pos+1)+' 桌，售罄会顺延。';
}
function chapter(s,id){
 const v=neighbors[id],q=promiseOf(s,id),person=people[id];
 const phrase=text=>'<blockquote>“'+text+'”</blockquote>';
 if(!q)return phrase(person.line)+'<div class="meet-info"><b>先认识一下</b>'+
   '<p>上餐成交并达到 70 分，就能听到'+person.name+'的心愿。</p><small>'+visitWhen(s,id)+'</small></div>';
 const day='第 '+q.met+' 天相识';
 if(q.gift)return phrase(v.note)+`<div class="meet-info done"><b>${v.gift}</b>
   <p>${day}　·　第 ${q.gift} 天留念</p><small>第 ${q.ready} 天　${v.ways[q.route]}</small></div>`;
 if(readyToVisit(s,id)){
  const route=progress(s,id);
  return phrase(v.answer[route])+`<div class="meet-info done"><b>${ico('Check',17)} 等回访</b>
   <p>${visitWhen(s,id)}回访成交并达到 70 分，便能收到礼物。</p><small>第 ${q.ready??s.day} 天　${v.ways[route]}</small></div>`;
 }
 return phrase(v.ask)+`<div class="meet-info"><b>${s.day===q.met?'明天起，':''}任选一件</b>
   ${v.ways.map((label,j)=>'<p><em>'+(j?'B':'A')+'</em>'+label+'</p>').join('')}
   <small>${day}　·　没有期限，做完等下次来店。</small></div>`;
}
export function mantel(s,u){
 const v=u.mantel,id=v.id,person=people[id],won=!!promiseOf(s,id)?.gift;
 const label=v.near?won?'拖动转一转':'查看信封':'选一位熟客，近看这一格';
 const outside=`<div class="fitting-view keepsakes"><div class="fitting-space" id="cabinet" aria-label="${label}"></div>
  <div class="spin-bar">${ib('mantel/prev','ArrowLeft','上一位')+
   b('mantel/zoom',v.near?'看全柜':'看近景',v.near?'ZoomOut':'ZoomIn','slim')+
   (v.near&&won?ib('mantel/turn','Rotate3d','转动纪念品'):'')+ib('mantel/next','ArrowRight','下一位')}</div></div>`;
 const choices=neighborsList.map((key,i)=>{
  const q=promiseOf(s,key),status=q?.gift?'已留念':!q?'未相识':readyToVisit(s,key)?'等回访':'有约定';
  return `<button data-c="mantel/${key}" aria-pressed="${key===id}" class="${q?.gift?'kept':!q?'new':'friend'}">
   <b>${ico(icons[i],15)}${people[key].name}</b><small>${status}</small></button>`;
 }).join('');
 const body=`<div class="neighbors">${choices}</div><section class="friend-story">
  <h3>${person.name}<small>${person.job}</small></h3>${chapter(s,id)}</section>`;
 const back=v.from==='review'?'回评价':v.from==='office'?'回账房':v.from?'回菜单':'回餐厅';
 return dialog('熟客纪念柜','SUNSET RANGE　/　THE REGULARS',body,{cls:'fitting regulars',icon:'HandHeart',dismiss:'mantel/back',outside,
  foot:`<div><strong>${giftCount(s)} / 8　留念</strong>${b('mantel/back',back,'ArrowLeft','prime')}</div>`});
}
const angle=id=>id==='ray'||id==='tom'?-.372:id==='ida'?.314:.076;
export function mantelInput(app,op){
 const {ranch:u,game:s}=app;
 if(op==='gift'&&s.review?.story==='gift'){
  const id=s.review.person;
  u.mantel={id,near:true,angle:angle(id),from:'review'};
  return app.go('regulars',true);
 }
 if(op==='open'||op==='walk'){
  const id=neighborsList.find(id=>promiseOf(s,id)?.gift===s.day-1)||waiting(s)[0]||asking(s)[0]||
    neighborsList.find(id=>promiseOf(s,id)?.gift)||'sam';
  u.mantel={id,near:false,angle:angle(id),from:op==='walk'?null:u.page};
  return app.go('regulars',true);
 }
 const v=u.mantel;
 if(u.page!=='regulars'||!v)return;
 if(op==='back')return v.from&&v.from!=='review'?app.go(v.from,true):app.clearModal();
 if(op==='zoom')v.near=!v.near;
 else if(op==='turn')v.angle+=Math.PI*.5;
 else{
  const i=neighborsList.indexOf(v.id);
  const id=op==='prev'?neighborsList[(i+7)%8]:op==='next'?neighborsList[(i+1)%8]:op;
  if(!neighborsList.includes(id))return;
  if(id===v.id)v.near=!v.near;
  v.id=id;v.angle=angle(id);
 }
 app.redraw();
}
export function cabinetDrag(app){
 const el=document.getElementById('cabinet'),v=app.ranch.mantel;
 if(!el||!v)return;
 let drag;
 el.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  el.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,a:v.angle};
 };
 el.onpointermove=e=>{
  if(e.pointerId===drag?.id&&v.near)v.angle=drag.a+(e.clientX-drag.x)*Math.PI/Math.min(250,el.clientWidth*.56);
 };
 el.onpointerup=e=>{
  if(e.pointerId!==drag?.id)return;
  const d=e.clientX-drag.x;drag=null;
  if(Math.abs(d)<5){
   if(!v.near){
    const id=app.world.shelf.pick(e.clientX,e.clientY,el.getBoundingClientRect());
    if(id){v.id=id;v.angle=angle(id)}
   }
   return mantelInput(app,'zoom');
  }
  if(!v.near&&Math.abs(d)>30)mantelInput(app,d>0?'prev':'next');
 };
 el.onpointercancel=el.onlostpointercapture=()=>{drag=null};
}
