import {manifold,pressure,running} from '../core/irrigation.js';
import {highland} from '../core/country.js';
import {button as b,ico,dialog} from './kit.js';

const arm=[[50,-1],[101,50],[50,101],[-1,50]];
const ends=['上','右','下','左'];
function joint(mask,i,wet,hint){
 const sides=arm.map((_,j)=>j).filter(d=>mask&(1<<d));
 let d=sides.map(j=>'M50 50L'+arm[j].join(' ')).join('');
 if(sides.length===2&&sides[1]-sides[0]!==2){
  const meets=sides.map(j=>arm[j].map(n=>n===50?50:n<0?24:76).join(' '));
  d='M'+arm[sides[0]].join(' ')+'L'+meets[0]+'Q50 50 '+meets[1]+'L'+arm[sides[1]].join(' ');
 }
 return `<button type="button" class="pipe ${wet?'live':''} ${hint?'lit':''}" data-c="pipe/${i}" aria-label="接头 ${i+1} 通向${sides.map(j=>ends[j]).join('和')}，旋转 90 度">
  <svg viewBox="0 0 100 100" fill="none">
   <path d="${d}" stroke="#152b2c" stroke-width="32" stroke-linejoin="round"/>
   <path d="${d}" stroke="#a68859" stroke-width="27" stroke-linejoin="round"/>
   <path d="${d}" stroke="#f3d09b" transform="translate(-1 -1)" stroke-width="22" stroke-linejoin="round"/>
   <path d="${d}" stroke="#5e4f39" stroke-width="15" stroke-linejoin="round"/>
   ${wet?`<path d="${d}" stroke="#65dce8" stroke-width="12" stroke-linejoin="round"/><path d="${d}" stroke="#d3ffff" stroke-width="4" stroke-dasharray="7 11" class="stream"/>`:''}
   ${sides.map(j=>`<g transform="rotate(${j*90} 50 50)"><rect x="32" y="3" rx="2" width="36" height="8" fill="#d5ae6e" stroke="#6f502e" stroke-width="1.5"/><path d="M34 5H66" stroke="#ffedbc" stroke-width="2"/></g>`).join('')}
   <g stroke="#3a4740" stroke-width="1" fill="#9faca3"><circle cx="9" cy="9" r="3"/><circle cx="91" cy="91" r="3"/></g>
  </svg></button>`;
}
export function waterPanel(app){
 const s=app.game,f=highland(app.pumping);
 if(!f)return '';
 const bdy=manifold(s,f),{wet,jets,leaks,ready}=pressure(bdy);
 const off=bdy.solution.findIndex((v,i)=>bdy.pipes[i]!==v);
 const hint=app.pointJoint?off:-1,on=running(s,f);
 const status=on?'风车正在供水':ready?'两路接通，打开总阀':!wet.size?'先对准左边的进水口':jets.size?'还剩一个出水口':'沿着蓝色水流检查接头';
 const out=r=>bdy.exits.includes(r*3+2);
 return dialog(f.title+' · 分水箱','WINDPUMP   /   '+f.english,`
  <div class="pump-inside">
   <div class="pipe-frame">
    <div class="source-pipe">${[0,1,2].map(j=>j*3===bdy.inlet?'<span class="source">'+ico('Droplets',20)+'</span>':'<span></span>').join('')}</div>
    <div class="turn-pipes">${bdy.pipes.map((mask,i)=>joint(mask,i,wet.has(i),hint===i)).join('')}</div>
    <div class="source-pipe">${[0,1,2].map(j=>out(j)?'<span class="outlet '+(jets.has(j*3+2)?'filled':'')+'">'+ico('Sprout',22)+'</span>':'<span></span>').join('')}</div>
   </div>
   <aside>
    <div class="gauge-read"><i style="--needle:${-65+wet.size*14.5}deg"></i><span><small>供水接头</small>${wet.size} / 9</span><span><small>喷头</small>${jets.size} / 2</span></div>
    <strong>${status}</strong>
    <p>点管件顺时针旋转。把左边的水送到右边两个喷头，接头全部通水就能开阀。</p>
    <p>${hint>=0?'把发亮的接头转到朝'+ends.filter((_,j)=>bdy.solution[hint]&(1<<j)).join('、')+'。':ready?'开阀后连续三晚每晚多长 12 份草，长满为止。':'已转 '+bdy.turns+' 次 · '+(leaks.length?'还有 '+leaks.length+' 处漏水':'转开第一个接头试试')}</p>
    ${on?b('back','去看喷灌','Sprout','prime'):b('openPump','打开总阀','Waves','prime',!ready)}
    ${!on&&!ready?b('hintPipe',app.pointJoint?'收起提示':'检查一个接头','Search','clear'):''}
   </aside>
  </div>`,{cls:'pump',icon:'Wind'});
}
