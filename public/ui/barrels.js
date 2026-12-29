import {barrels,courseNames,courses,raceGoal,turnAt,gradeOf,topMedal,medal,timeAt,clockRun,finishZ} from '../core/barrels.js';
import {mounted} from '../core/horse.js';
import {safeTarget,dist} from '../core/range.js';
import {clamp} from '../core/catalog.js';
import {button as b,ico,dialog,set} from './kit.js';

const el=id=>document.getElementById(id);
const self=app=>app.game.outing?.riders[app.net?.seat||0];
const recent=(p,stamp,seconds)=>stamp>0&&p.time-stamp<seconds;
export const runButton=()=>`<button type="button" hidden data-c="course" id="raceOpen" class="glass">${ico('Trophy',22)}<span><b>骑马绕桶</b><small>挑战纪录 · L</small></span></button>`;
export function entries(s){
 return dialog('牧马绕桶','CLOVERLEAF　/　TIME TRIAL',
 `<div class="course-intro"><p>从格子线出发，按箭头绕完三只木桶，最后从两条橙线之间冲回起点。牛群会继续自由吃草。</p>
 <div>${courses.map((id,i)=>{
  const best=s.bestRuns?.[id];
  return `<article><b>${courseNames[id]}</b>
  <svg viewBox="-13 -11 26 29" aria-label="${i?'先绕左桶':'先绕右桶'}">
  <g transform="scale(${i?-1:1} 1)">
   <path d="M-3.8 14H3.8" stroke="#d09550" stroke-dasharray=".58 .36" stroke-width=".65"/>
   <path d="M0 14L3.3 4.5A3.16 3.16 0 1 1 4.6 8L-4.75 2.7A3.12 3.12 0 1 0 -3.6 7L2.8 -4.35A3.14 3.14 0 1 0 -3.06 -5.27L0 14" stroke="#f4e4b8" fill="none" stroke-width=".27"/>
   <path d="M.7 8.9L2.5 6.4L2.55 9.42ZM1 5.1L-1.45 4.58L.05 6.54ZM-.77 -.5L.8 -2L.58 .31ZM-2.06 5L-.7 7.5L.04 4.68Z" fill="#ffb350"/>
  </g>
  ${barrels.map(({x,z},j)=>`<circle cx="${x}" cy="${z}" r="1.82" fill="#bb5a36"/><text x="${x}" y="${z+.79}" font-size="2.28" font-weight="bold" text-anchor="middle" fill="#fff6dd">${j===2?3:i?2-j:j+1}</text>`).join('')}
  </svg><small>${best?medal[topMedal(best)]+' · '+clockRun(best.time):i?'先左转，再右转两次':'先右转，再左转两次'}</small>
  ${b('barrel/'+id,'去起点','ArrowRight','prime slim full')}</article>`;
 }).join('')}</div>
 <p>到位后第一次移动才计时。用方向键或摇杆控制，直线按住 Shift 加速。也可以点亮起的蹄印，或沿赛道拖动。</p>
 <small>碰桶加 2.50 秒，绕反会退回进度。无碰撞且用时不超过 15.70 秒得金章，21.50 秒内得银章，完赛得铜章。奖杯会摆上餐厅柜台。蓝色光点会重放本机最佳路线。</small></div>`,
 {icon:'Trophy',cls:'medium',foot:b('back','继续巡牧','ArrowLeft','full')});
}
export function raceHud(){
 return `<div id="raceHud" hidden>
 <div class="run-clock glass"><div><small id="runName"></small><strong id="runTime"></strong></div>
  <div><small id="runRecord"></small><b id="runPenalty"></b></div></div>
 <div class="run-actions">${b('trailView','<span id="runView">全景</span>','Map','glass')}${b('barrel/stop','退出绕桶','DoorOpen','glass')}</div>
 <div id="runPath" class="glass">${[1,2,3,4].map((n,j)=>`<span id="split${j}">${n===4?'冲线':n}</span>`).join('')}</div>
 <div id="runHelp" class="glass"></div>
 <button id="runTarget" type="button" data-c="rideHere" hidden aria-label="骑到亮起的蹄印">${ico('Footprints',18)}</button>
 <div id="runResult" hidden class="glass"><small id="finishBadge"></small><strong id="finishTime"></strong>
  <b id="finishDelta"></b><div id="runSplits"></div>
  <div>${b('barrel/stop','回去放牧','ArrowLeft','glass')}${b('reRun','再跑一圈','RotateCcw','hot')}</div>
 </div></div>`;
}
export function ridePoint(app,x,y,drag=false){
 const r=self(app),q=r?.race;
 if(!q||q.mode!=='run'&&q.mode!=='ready')return;
 const now=performance.now();
 if(drag&&app.rideNext>now)return;
 const point=app.stage.meadow.point(x,y,app.game.outing);
 if(!point)return;
 app.rideNext=now+71;app.holding=false;
 app.do({op:'lead',...point,run:true,move:drag});
}
export function runKeys(app,r,move,now){
 if(r.race.mode==='finish'||r.race.mode==='approach')return;
 const x=move.right,z=-move.forward,n=Math.hypot(x,z);
 if(n>.09&&!move.brake){
  if(app.holding&&app.nextLead>now)return;
  app.holding=true;app.nextLead=now+68;
  const fast=!!move.run||Math.hypot(app.stick.x,app.stick.y)>.86;
  const inc=(fast?2.71:1.48)/Math.max(.62,n);
  app.do({op:'lead',move:true,run:fast,...safeTarget(app.game.outing,r.x+x*inc,r.z+z*inc)});
 }else if(app.holding||move.brake&&app.nextLead<now){
  app.holding=false;app.nextLead=now+107;app.do({op:'lead',x:r.x,z:r.z});
 }
}
export function runClick(app,op,id){
 const r=self(app),q=r.race;
 if(op==='course'){
  if(!mounted(r)||r.cut||app.game.outing.opened==null)return app.toast('先开门、骑上马，再开始练习');
  return app.open('course');
 }
 if(op==='barrel'||op==='reRun'){
  app.clearModal();app.resetKeys();app.track=null;app.trailAim=null;app.closeTrail=true;
  const kind=op==='reRun'?q?.id:id;
  app.do({op:'barrel',id:kind});return;
 }
 if(op==='rideHere'&&q&&['run','ready'].includes(q.mode)){
  app.holding=false;app.do({op:'lead',...raceGoal(q),run:true});return;
 }
 if(op==='trailView'){app.closeTrail=!app.closeTrail;return}
}
export function barrelFrame(app){
 const p=app.game.outing,r=self(app),q=r?.race,hud=el('raceHud');
 if(!hud||!r)return false;
 const stage=app.stage.meadow;
 el('raceOpen').hidden=!!q||!mounted(r)||!!r.cut||p.opened==null;
 if(hud.hidden===!!q)hud.hidden=!q;
 hud.parentElement.classList.toggle('racing',!!q);
 if(!q){app.raceState=app.runPad=null;return false}
 const {result,mode,index}=q,t=timeAt(p,q),best=app.game.bestRuns?.[q.id];
 const prev=app.raceState,turn=turnAt(q.id,index);
 if(prev&&prev.at===q.at){
  if(mode==='ready'&&prev.mode!=='ready')app.audio.fx('saddle');
  if(q.faults>prev.faults)app.audio.fx('bumpBarrel');
  if(q.index>prev.index)app.audio.fx('passBarrel');
  if(result&&prev.mode!=='finish'){
   // In portrait the last moving footprint can be under the new buttons.
   // Let the second tap of a double tap land without exiting or restarting.
   const controls=el('runResult').querySelectorAll('button');
   controls.forEach(b=>{b.disabled=true});
   setTimeout(()=>controls.forEach(b=>{b.disabled=false}),500);
   app.audio.fx('bell');app.resetKeys();if(!app.net)app.store(true);
  }
 }
 app.raceState={mode,index,at:q.at,faults:q.faults};
 set('runName',courseNames[q.id]);set('runTime',clockRun(t));
 set('runRecord',best?'纪录 '+clockRun(best.time):'金章 ≤ 15.70 秒');
 set('runPenalty',q.faults?'碰桶 +'+clockRun(250*q.faults):stage.bestGhost?'本机 '+clockRun(stage.bestGhost):'未碰桶');
 set('runView',app.closeTrail?'全景':'跟拍');
 const pos=raceGoal(q);
 if(q.index===3&&r.z>=finishZ&&!result){
  pos.z=finishZ-2.24;pos.x=q.lane*.83;
 }
 const pt=stage.project(pos.x,.115,pos.z),button=el('runTarget');
 button.hidden=!!result||mode==='approach'||!pt;
 if(!button.hidden){
  const margin=26/innerWidth;
  const x=clamp(pt.x,margin,1-margin);
  let y=clamp(pt.y,(innerWidth<=730?139:97)/innerHeight,1-78/innerHeight);
  // A guide projected off the course must remain tappable beside the stick.
  const layout=innerWidth+'x'+innerHeight+':'+document.body.classList.contains('touch');
  if(app.runPad?.layout!==layout){
   const pad=el('stick')?.getBoundingClientRect();
   app.runPad={layout,top:pad?.height?pad.top-31:innerHeight,right:(pad?.right||0)+31};
  }
  if(x*innerWidth<app.runPad.right)y=Math.min(y,app.runPad.top/innerHeight);
  const edge=Math.abs(x-pt.x)+Math.abs(y-pt.y)>.011;
  button.classList.toggle('beyond',edge);
  button.style.left=x*100+'%';button.style.top=y*100+'%';
  if(edge)button.style.setProperty('--bearing',Math.atan2((pt.y-y)*innerHeight,(pt.x-x)*innerWidth)+'rad');
 }
 for(let j=0;j<4;j++){
  const tag=el('split'+j);
  const cls=j<q.index||result?'passed':j===q.index?'aiming':'';
  if(tag.className!==cls)tag.className=cls;
  set('split'+j,j===3?'冲线':j<index?'✓':j+1);
 }
 if(prev?.mode!==mode||el('runResult').hidden===!!result){
  el('runResult').hidden=!result;el('runHelp').hidden=!!result;
 }
 if(result){
  const delta=result.previous-result.time;
  set('finishBadge',courseNames[q.id]+'　/　'+medal[gradeOf(result)]);
  set('finishTime',clockRun(result.time));
  set('finishDelta',!result.previous?'首次完赛！奖杯已放在餐厅柜台':delta>0?'刷新纪录 · 快了 '+clockRun(delta):delta===0?'追平纪录':'距纪录 '+clockRun(-delta));
  set('runSplits',result.splits.map((n,j)=>'第 '+(j+1)+' 桶 '+(n/100).toFixed(2)).join('　')+'　·　碰桶 '+q.faults+' 次');
  return true;
 }
 const label=(index+1)+' 号桶';
 const face=turn?.sense===1?'顺时针':'逆时针';
 const left=turn?Math.round(100*clamp(q.sweep/turn.arc,0,1)):100;
 const miss=recent(p,q.missAt,2.35),hit=recent(p,q.hitAt,1.28);
 const detail=mode==='approach'?'正前往格子线 · 到位后再骑':
  mode==='ready'?'移动开始计时 · 点蹄印，或用方向键 / 摇杆骑行':
  hit?'碰桶 +2.50 秒 · 向外拉开一点':!turn?(r.z>=finishZ?'回到格子线北侧再冲线':'冲回格子线！从两段橙色标线之间通过'):
  miss&&q.angle==null?'回到亮起的蹄印，再按箭头方向绕圈':
  q.angle==null?'去 '+label+'的蹄印 · '+face+'绕桶':
  label+' · '+face+'　'+left+'%　'+(dist(r,turn.center)<1.94?'往外让一点':'顺着橙色箭头');
 set('runHelp',detail);
 return true;
}
