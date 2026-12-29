import {pegCount,pegPlace,nextPeg,postsSet,postsFirm,tension,counted} from '../core/nightpen.js';
import {highland} from '../core/country.js';
import {boarding} from '../core/horse.js';
import {people} from '../core/catalog.js';
import {button as b,iconBtn,ico,set} from './kit.js';
const el=id=>document.getElementById(id);

export function foldScreen(p,net){
 const f=highland(p.fold.id);
 return `<section class="fly-camp">
  <div class="fold-score glass"><div>${ico('Fence',22)}<b>${f.title} · 夜栏</b></div>
    <span id="foldStat"></span>
    <div id="pegRow">${p.fold.marks.map(()=>'<i></i>').join('')}</div>
  </div>
  <div class="fold-menu">${net?.seat?'':b('fold/cancel','收起','X','glass',false,'收起夜栏，继续放牧')}
   ${net?iconBtn('team','Users','伙伴与分工','glass'):iconBtn('pause','Menu','暂停','glass')}</div>
  ${p.fold.marks.map((_,i)=>`<button data-c="stake/${i}" id="peg${i}" class="peg-pin" aria-label="去 ${i+1} 号桩" hidden>${i+1}</button>`).join('')}
  <div class="fold-foot glass">
   <div class="fold-tension" id="tensionRail" hidden><i></i><b></b></div>
   <div class="fold-command"><div><strong id="foldCall"></strong><small id="foldHint"></small></div>
   <div id="foldCmd"></div></div>
  </div>
 </section>`;
}
export function foldFrame(app,stage,seat){
 const p=app.game.outing,q=p.fold;
 const row=el('pegRow');if(!row)return;
 const h=q.hands[seat],hit=q.hits?.[seat],r=p.riders[seat];
 const working=h?.at!=null,struck=hit&&p.time-hit.at<.81&&!h,down=boarding(r);
 const next=nextPeg(p,seat),n=postsSet(q),full=n===pegCount;
 const solid=postsFirm(q),inside=counted(p),complete=inside===p.herd.length;
 set('foldStat','进圈 '+inside+'/'+p.herd.length+' 头　牢固 '+solid+'/'+pegCount);
 for(const [i,v] of q.marks.entries()){
  const busy=q.hands.some(u=>u?.i===i);
  const state=v===2?'tight':v===1?'loose':h?.i===i?'mine':busy?'busy':'';
  if(row.children[i].className!==state)row.children[i].className=state;
  const marker=el('peg'+i),peg=pegPlace(q,i);
  const pt=!v&&!busy&&!h&&!down&&!struck&&stage.project(peg.x,1.12,peg.z);
  marker.hidden=!pt||pt.x<.05||pt.x>.95||pt.y<.114||pt.y>.807;
  if(!marker.hidden){
   marker.style.left=pt.x*100+'%';marker.style.top=pt.y*100+'%';
   marker.classList.toggle('suggested',next===i);
  }
 }
 let label='',hint='',op='',cta='',symbol='Hammer';
 const gauge=el('tensionRail');gauge.hidden=!working;
 if(working){
  const {target,force,firm}=tension(p,h);
  gauge.style.setProperty('--sweet',target*100+'%');
  gauge.style.setProperty('--hammer',force*100+'%');
  gauge.classList.toggle('firm',firm);
  label='第 '+(h.i+1)+' 号桩 · 对准绿色落锤';hint='打偏也能用，牧手加固每根 $1';
  op='strike/'+h.i;cta='落锤';
 }else if(down||h){
  label=down?'先下马，把牛群拢在一起':'走向 '+(h.i+1)+' 号桩…';
  hint='站稳后看力度，指针到绿色时落锤';
 }else if(struck){
  label=q.marks[hit.i]===2?'稳稳扎进土里！':'桩打好了，牧手要再加固一下';
  hint='已打 '+n+' 根 · 加固费 $'+(n-solid);
 }else if(full){
  label=!complete?'等最后 '+(p.herd.length-inside)+' 头牛进圈':people[highland(q.id).neighbor].name+'家的牧手来交班了';
  hint='加固 $'+(n-solid)+' · 你回店，明天能从这里出发';
  if(complete&&!seat){op='fold/finish';cta='驻牧回家';symbol='CheckCheck'}
  if(seat)hint='等房主交班，全队一起回家';
 }else if(next<0){
  label='伙伴正在打最后几根桩';hint='全群进圈才能把围绳拉起';
 }else{
  label=n?'还差 '+(pegCount-n)+' 根桩 · 已省 $'+solid:'打六根桩，把牛留在这里过夜';
  hint='点桩号或走向最近一根。明早可以接着转场。';
  op='stake/'+next;cta='去 '+(next+1)+' 号桩';symbol='Footprints';
 }
 app.pasturePrimary=op;
 set('foldCall',label);set('foldHint',hint);
 const cmd=el('foldCmd');
 if(cmd.step!==op){
  cmd.step=op;cmd.innerHTML=op?b(op,cta+'<kbd>E</kbd>',symbol,'prime'):'';
 }
}
export function foldClick(app,op,id){
 const q=app.game.outing?.fold;
 if(!q)return;
 if(op==='stake'||op==='strike')return app.do({op:'nightPen',task:op==='stake'?'peg':'hit',i:Number(id)});
 if(op==='fold'&&(id==='cancel'||id==='finish'))return app.do({op:'nightPen',task:id});
}
