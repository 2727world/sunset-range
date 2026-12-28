import {barnReport,barnTargets,barnBounds,distanceTo,inReach,workSpot,barnGuard} from '../core/barn.js';
import {clock} from '../core/catalog.js';
import {followAngle,wrapAngle} from '../core/steering.js';
import {button as b,iconBtn as ib,ico,set} from './kit.js';
const $=id=>document.getElementById(id);
const key=p=>p?p.op+(p.i??''):'';
const jobs={
 fork:['铲起旧垫料','铲起','从脏垫料向上拖，或按住工具铲起'],
 tipCart:['运到堆肥口','倒料','把车推到左后方的绿箱边，按住翻倒'],
 takeStraw:['取干垫草','抱草','走到金色草捆前，抱起新垫草'],
 bedStall:['铺新垫草','铺草','走到空地标记旁，按住或横扫铺草'],
 pumpWell:['用井泵打水','压泵','向下拉井泵把手，松开回弹，每压一次加 4 份'],
 fillTrough:['开阀放水','放水','水槽每次可供 4 头牛饮水，按需求扣水'],
 done:['牛舍已整理好','回牧场','干爽的垫草能降低今晚的患病风险']
};
const waterOps=new Set(['pumpWell','fillTrough']);
export function enterBarn(app,target){
 app.clearModal();app.ranch.land=null;
 const seat=app.net?.seat||0;
 app.shed={x:(seat%2?-1:1)*(.28+Math.floor(seat/2)*.72),z:3.62,speed:0,angle:Math.PI,
  goal:null,focus:'',near:null,progress:0,boost:0,action:null,mode:target||'fork',pointer:null,
  pending:null,latched:false,wide:false,signature:'',day:app.game.day};
 app.draw();
 if(waterOps.has(target))barnAction(app,'shedGo',target);
}
export function barnScreen(app){
 return `<div class="shed-ui">
  <div id="shedPins"></div>
  <div class="shed-top">
   <div class="shed-log"><div class="shed-brand">${ico('Warehouse',20)} 牛舍 <span id="shedTime"></span></div>
    <strong id="shedTask"></strong><span id="shedStock"></span><div><i id="shedClean"></i></div></div>
   <div class="shed-top-tools">${app.net?ib('team','Users','协作'):ib('pause','Pause','暂停')}${ib('shedWide','Eye','拉远或拉近 · V')}${b('shedExit','离开','DoorOpen')}</div>
  </div>
  <div class="shed-pumps">${b('shedGo/pumpWell','<span id="shedWater"></span>','Droplets')}${b('shedGo/fillTrough','<span id="shedHerd"></span>','Waves')}</div>
  <div class="shed-actions">
    <div><strong id="shedGuide"></strong><small><span class="key-help">WASD 移动 · E 引路 · 按住空格动手</span><span class="pad-help">点标记走近，按住工具或在标记上拖动</span></small></div>
    ${b('shedGo/next','<span id="shedNext">去下一处</span>','Footprints')}
    <button id="shedHold" data-c="shedHold" class="btn" type="button">${ico('Hand')}<span id="shedVerb"></span><i id="shedFill"></i></button>
  </div><div id="stick"><i></i></div></div>`;
}
function sorted(s,u){return barnTargets(s).sort((a,b)=>distanceTo(u,a)-distanceTo(u,b))}
function nextJob(r,s,u){
 if(r.next!=='done')return r.next;
 if(r.thirst)return s.waterTank?'fillTrough':'pumpWell';
 return 'done';
}
function approach(u,p){
 u.goal=workSpot(p,u);u.focus=key(p);u.mode=p.op;
 u.near=null;u.aligned=false;u.progress=0;u.action=null;
}
export function groundWalk(app,nx,ny){
 const v=app.stage.barn?.hit(nx,ny),u=app.shed;
 if(!v||!u)return;
 const p=barnTargets(app.game).find(q=>distanceTo(q,v)<(q.i==null?1.39:.8));
 if(p)approach(u,p);
 else{u.focus='';u.goal=v}
}
export function barnAction(app,op,id){
 const u=app.shed,s=app.game;
 if(op==='shedExit'){
  app.shed=null;if(!app.net)app.store(true);
  app.draw();return app.go(app.ranch.page==='water'?'water':'barn',true);
 }
 if(op==='shedWide'){u.wide=!u.wide;return}
 if(op==='shedGo'){
  const r=barnReport(s),job=id==='next'?nextJob(r,s,u):id;
  if(job==='done')return barnAction(app,'shedExit');
  const p=sorted(s,u).find(p=>p.op===job);
  if(!p){
   if(job==='fillTrough'&&r.thirst)return barnAction(app,'shedGo','pumpWell');
   return app.toast(job==='pumpWell'?'水罐已满':'牛群都已喝足水');
  }
  approach(u,p);return;
 }
}
export function releaseShed(app){
 const u=app.shed;if(!u)return;
 u.pointer=null;u.latched=false;u.boost=0;
}
export function bindShed(app){
 document.addEventListener('pointerdown',e=>{
  const el=e.target.closest('[data-shed],#shedHold'),u=app.shed;
  if(!u||!el||app.scene!=='shed'||app.overlay||u.pointer||e.button!==0)return;
  const pin=el.dataset.shed;
  if(pin){
   const p=barnTargets(app.game).find(q=>key(q)===pin);
   if(!p)return;
   approach(u,p);
  }else if(!u.near&&!u.goal){
   if(nextJob(barnReport(app.game),app.game,u)==='done')return barnAction(app,'shedExit');
   barnAction(app,'shedGo','next');
  }
  e.preventDefault();el.setPointerCapture(e.pointerId);
  u.pointer={id:e.pointerId,x:e.clientX,y:e.clientY};u.latched=false;
 });
 document.addEventListener('pointermove',e=>{
  const u=app.shed,m=u?.pointer;
  if(!m||m.id!==e.pointerId||!u.near||u.goal||u.latched)return;
  const d=u.near.op==='pumpWell'?e.clientY-m.y:u.near.op==='bedStall'?Math.abs(e.clientX-m.x):m.y-e.clientY;
  u.boost=Math.max(u.boost,Math.min(.81,Math.max(0,d)/112));
 });
 for(const type of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(type,e=>{
  if(app.shed?.pointer?.id===e.pointerId)releaseShed(app);
 });
}
export function barnStep(app,move,dt){
 const s=app.game,u=app.shed;
 const points=sorted(s,u);
 const chosen=points.find(p=>key(p)===u.focus);
 if(u.focus&&!chosen){u.goal=null;u.focus='';u.latched=true}
 if(u.pending&&(barnGuard(s,u.pending.a)!==u.pending.guard||(u.pending.wait-=dt)<0))u.pending=null;
 let x=move.right,z=-move.forward;
 const manual=Math.hypot(x,z)>.045;
 if(manual){u.goal=null;u.focus=''}
 if(u.goal){x=u.goal.x-u.x;z=u.goal.z-u.z}
 const length=Math.hypot(x,z);
 u.speed=0;
 if(length>.04){
  const d=Math.min(u.goal?length:Infinity,(move.run?4.72:3.46)*dt*(manual?Math.min(1,length):1));
  const v=barnBounds(u.x+x/length*d,u.z+z/length*d);
  u.speed=distanceTo(u,v)/Math.max(.001,dt);
  Object.assign(u,v);
  u.angle=followAngle(u.angle,Math.atan2(x,z),dt,17);
 }else if(u.goal){Object.assign(u,u.goal);u.goal=null}
 const near=chosen&&!manual?chosen:points.find(p=>inReach(p,u));
 u.near=!u.goal&&near&&inReach(near,u)?near:null;
 u.aligned=false;
 if(u.near&&!manual){
  const facing=near.i==null?Math.PI:Math.atan2(near.x-u.x,near.z-u.z);
  u.angle=followAngle(u.angle,facing,dt,18);
  const stance=near.i==null?distanceTo(u,workSpot(near,u))<.036:Math.abs(distanceTo(u,near)-1.032)<.053;
  const square=Math.abs(wrapAngle(facing-u.angle))<.042;
  if(square)u.angle=facing;
  u.aligned=stance&&square;
  if(!stance&&!u.latched&&(move.brake||app.keys.has('Enter')||u.pointer))approach(u,near);
 }
 const hold=move.brake||app.keys.has('Enter')||!!u.pointer;
 if(!hold){u.latched=false;u.boost=0}
 if(key(u.action)!==key(u.near)){u.action=null;u.progress=0}
 if(hold&&!u.latched&&!u.pending&&u.near&&u.aligned&&!manual){
  if(!u.action){u.action=u.near;app.audio.fx('start_'+near.op)}
  u.progress=Math.min(1,Math.max(u.progress,u.boost)+dt/near.duration);
  if(u.progress>=1){
   const a={op:near.op,x:u.x,z:u.z};
   if(near.i!=null)a.i=near.i;
   u.latched=true;u.progress=0;u.action=null;u.focus='';u.boost=0;
   if(app.net)u.pending={a,guard:barnGuard(s,a),wait:3};
   app.do(a);
  }
 }else{
  u.progress=Math.max(0,u.progress-dt*3.9);
  if(!u.progress)u.action=null;
 }
}
export function barnFrame(app){
 const s=app.game,u=app.shed,m=app.stage.barn,r=barnReport(s);
 const visible=barnTargets(s),next=nextJob(r,s),near=u.near,go=visible.find(p=>key(p)===u.focus);
 const job=near?.op||go?.op||next;
 const progress=r.next==='fork'?r.cleared+' / '+r.n:r.next==='bedStall'?r.laid+' / '+r.n:'';
 set('shedTask',jobs[r.next][0]+'  '+progress);
 set('shedTime',clock(s.minute));
 set('shedStock','清洁 '+Math.round(s.barn)+'% · '+(r.straw?'手里 '+r.straw+' 捧':'车内 '+r.cart+' 堆')+' · 堆肥 '+s.farm.compost);
 $('shedClean').style.width=s.barn+'%';
 set('shedWater','井泵 '+s.waterTank+'/24');set('shedHerd',r.thirst?'饮水槽 · 缺水 '+r.thirst:'牛群饮足');
 set('shedGuide',jobs[job][2]);
 set('shedNext',next==='done'?'离开牛舍':next==='fork'||next==='bedStall'?'找下一处':'前往'+({pumpWell:'井泵',fillTrough:'水槽',tipCart:'堆肥口',takeStraw:'草垛'})[next]);
 set('shedVerb',u.pending?'同步中':u.latched?'松手':u.goal?'走近中…':near?'按住'+jobs[near.op][1]:next==='done'?'离开':'按住去'+jobs[next][1]);
 $('shedHold').classList.toggle('ready',!!near);
 $('shedHold').hidden=next==='done'&&!near&&!u.goal;
 $('shedFill').style.transform='scaleX('+u.progress+')';
 const stamp=visible.map(key).join('/');
 if(u.signature!==stamp){
  u.signature=stamp;
  $('shedPins').innerHTML=visible.map(p=>`<button class="shed-pin" type="button" data-shed="${key(p)}" aria-label="${p.name}${p.i!=null?p.i+1:''}">${ico(p.icon,17)}<span>${p.name}</span></button>`).join('');
 }
 const focus=u.focus||key(near);
 const occupied=[];
 for(const p of visible){
  const el=document.querySelector('[data-shed="'+key(p)+'"]');if(!el)continue;
  const a=m.place(p.x,p.h,p.z),x=a.x*innerWidth,y=a.y*innerHeight;
  el.hidden=x<13||x>innerWidth-13||y<32||y>innerHeight-38;
  el.classList.toggle('busy',!!u.action&&u.progress>.025);
  if(el.hidden)continue;
  el.style.left=x+'px';el.style.top=y+'px';
  const highlight=key(p)===focus;
  const compact=occupied.some(v=>Math.abs(x-v.x)<88&&Math.abs(y-v.y)<34)||innerWidth<650||innerHeight<490;
  el.classList.toggle('compact',!highlight&&compact);
  el.classList.toggle('match',p.op===next);
  el.classList.toggle('reach',highlight);
  occupied.push({x,y});
 }
}
