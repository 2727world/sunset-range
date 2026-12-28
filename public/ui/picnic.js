import {lunches,lunchOffer,canSit,flask,brewEnergy,durationOf} from '../core/picnic.js';
import {labels} from '../core/catalog.js';
import {button as b,ico,tip,row,title,set,money} from './kit.js';

export function basket(s){
 const box=s.today.lunch;
 const header=title('松林野餐篮','每日一盒 · 可选');
 if(box)return header+row(lunches[box.id].name,box.eaten?'今天吃完了，明早可以再打包。':'带到松林山脊，或留在家里收工后吃。',
  box.eaten?'':b('unpack','在家吃','','slim'),'Sandwich')+
   (box.eaten?'':b('go/herd','去围场，带牛上山','Footprints','prime full'));
 return header+Object.keys(lunches).map(id=>{
  const e=lunchOffer(s,id),need=e.needs.map(k=>labels[k]).join(' · ');
  return row(e.name,need+'<br>饱腹 +'+e.hunger+'　体力 +'+e.boost+(e.own?'（自种 '+e.own+' 份）':'')+
   '<br>'+(e.missing.length?'缺少'+e.missing.join('、'):'库存成本 '+money(e.cost)+' · 不再扣现金'),
   b('packLunch/'+id,'打包','','slim',!!e.missing.length),id==='garden'?'Leaf':'Sandwich');
 }).join('')+tip('打包用时 8 分钟，优先用自种蔬菜。在松林山脊下马歇脚，即使没带便当也有'+flask(s)+'。','Coffee');
}
export const breakControls=()=>`<div id="ridgeStep" hidden>
  <button class="btn hot" data-c="picnic">${ico('Coffee')}坐下歇脚 <kbd>E</kbd></button></div>
 <div id="ridgeBreak" class="glass" hidden>
  <div><b>松林山脊</b><span id="picnicStats"></span></div>
  <small id="picnicInfo"></small>
  <div class="picnicButtons">
   ${b('enjoy/sip','<span id="cupText"></span>','Coffee','hot')}
   ${b('enjoy/bite','吃便当','Sandwich','prime')}
   ${b('picnic','起身','Footprints','glass')}
  </div><i id="picnicTime"></i>
 </div>`;
export function ridgeFrame(s,r,el){
 const q=r.picnic,box=s.today.lunch;
 const bar=el('ridgeBreak'),step=el('ridgeStep');
 step.hidden=!!q||!canSit(r)||r.speed>1.1;
 bar.hidden=!q;
 const screen=bar.closest('.trail-screen');
 screen.classList.toggle('at-rest',!!q);
 if(!q)return false;
 const drink=bar.querySelector('[data-c="enjoy/sip"]'),bite=bar.querySelector('[data-c="enjoy/bite"]');
 const meal=box&&!box.eaten&&lunches[box.id];
 set('picnicStats','体力 '+Math.round(100-s.fatigue)+'　饱腹 '+Math.round(s.hunger));
 const bring=meal?meal.name+' · 饱腹 +'+meal.hunger:box?'便当已吃完':'在木屋可以打包便当';
 const tea=s.today.tea?'喝过茶了':('体力 +'+brewEnergy);
 set('picnicInfo',q.kind?(q.kind==='sip'?'坐一会儿，慢慢喝':'正在享用'+meal.name)+' · 中途起身会保留这一份':tea+'　·　'+bring);
 set('cupText',s.today.tea?'再喝一杯':flask(s));
 drink.disabled=!!q.kind;bite.hidden=!meal;bite.disabled=!!q.kind||s.outing.riders.some(v=>v?.picnic?.kind==='bite');
 el('picnicTime').style.transform='scaleX('+(q.kind?(s.outing.time-q.at)/durationOf[q.kind]:0)+')';
 return true;
}
