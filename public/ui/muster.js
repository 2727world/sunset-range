import {button as b,iconBtn,ico,set} from './kit.js';
import {herding,emblemCount,homeSafe,roundPay,penned,quietCount,yardAt} from '../core/muster.js';
import {highland} from '../core/country.js';
import {gateZ,fromPost} from '../core/pressure.js';
import {herdReport} from '../core/pasture.js';
const el=id=>document.getElementById(id);

export function musterScreen(app){
 const s=app.game,m=s.outing.muster,f=highland(m.field);
 const dog=m.lead===(app.net?.seat||0),u=yardAt(s,f);
 app.penCount=penned(m);app.yardHold=false;app.lastCast=0;app.gateSound=false;
 return `<section class="stockyard">
  <div class="pen-score glass">
   <div>${ico('Fence',19)}<b>${f.title} · 合围收牛</b></div>
   <div><span>进栏 <b id="penned">0/${u.n}</b></span><span>安稳 <b id="quietCount">${u.n}/${u.n}</b></span><strong id="penPay"></strong></div>
  </div>
  <div class="pen-nav">${b('pen/leave','回草场','ArrowLeft','glass')+iconBtn(app.net?'team':'pause',app.net?'Users':'Menu',app.net?'队友':'暂停','glass')}</div>
  <div class="pen-goal" id="penGate">${ico('Fence',15)}<span>赶进这里</span></div>
  ${m.herd.map((_,i)=>'<span class="pen-warn" hidden id="nerves'+i+'">受惊</span>').join('')}
  <div id="stick" aria-label="移动摇杆"><i></i></div>
  <div class="pen-control">
   <div id="musterLine" class="glass"></div>
   <div id="penBtns">
    ${b('pen/down',(dog?'趴下':'站住')+' <kbd>Q</kbd>','Hand','glass')}
    ${dog?b('pen/bark','短吠 <kbd>空格</kbd>','Volume2','glass'):''}
    ${b('pen/flank','<span id="flankText">包抄</span> <kbd>E</kbd>',dog?'Dog':'Footprints','hot')}
   </div>
   <div class="pen-done" hidden id="penDone">
    <div>${ico('PawPrint',24)}<div><strong id="penTotal"></strong><small id="penRecord"></small><small id="ownFeed"></small></div></div>
    ${b('pen/close','<span id="penSettle"></span> <kbd>E</kbd>','CheckCheck','prime')}
   </div>
  </div>
 </section>`;
}
function tip(app,m,h){
 const ready=penned(m)===m.herd.length;
 if(ready)return '牛群正在进栏，等最后一头站稳';
 const dog=m.lead===(app.net?.seat||0);
 if(m.herd.some(v=>v.fear>.52&&v.slot<0))return '靠得太近了，'+(dog?'让麦粒趴下':'停一会')+'，等牛平静下来';
 if(h.mode==='round')return dog?'麦粒在绕到牛后面，给它留点空间':'你在绕到牛后面，跟麦粒一人守一边';
 if(h.mode==='push')return '牛往远离你的方向走。想让它向左，就从右后方靠近';
 if(h.mode==='walk')return '保持两三米距离，用走位推着牛往门里走';
 if(!dog)return '你守侧翼，队友带麦粒。点牛包抄，点地移动';
 if(!penned(m))return '点一头牛，麦粒就绕到它身后赶一段。也可以在草地上拖动指挥';
 if(m.herd.some(v=>v.slot===-1&&Math.hypot(v.x-h.x,v.z-h.z)<5.78))return '再点牛继续轻赶。隔远了可短吠，贴着吠会惊牛';
 return '点牛包抄，或自己绕到侧后方轻轻推着走';
}
function put(node,pos){
 node.style.left=pos.x*100+'%';node.style.top=pos.y*100+'%';
}
export function musterFrame(app){
 const s=app.game,m=s.outing.muster,h=herding(app),y=app.stage.collect;
 if(!h||!y||!el('penned'))return;
 const a=penned(m),n=m.herd.length,q=quietCount(m),paid=roundPay(s,m);
 const ready=homeSafe(m);
 if(a>app.penCount){app.audio.fx('bell');app.penCount=a}
 if(ready&&!app.gateSound){app.audio.fx('stable');app.gateSound=true}
 set('penned',a+'/'+n);set('quietCount',q+'/'+n);set('penPay',paid?'$'+paid:'练习');
 el('penBtns').hidden=el('musterLine').hidden=el('stick').hidden=ready;
 el('penDone').hidden=!ready;
 el('penGate').hidden=ready;
 el('penGate').querySelector('span').textContent=a===n?'全进来了':a?'还差 '+(n-a)+' 头':'赶进这里';
 put(el('penGate'),y.project(m.gate,1.051,gateZ-.63));
 m.herd.forEach((v,i)=>{
  const node=el('nerves'+i);
  node.hidden=v.slot>=0||v.fear<.42;
  if(!node.hidden){node.textContent=v.startled?'受惊':'紧张';put(node,y.project(v.x,1.65,v.z))}
 });
 if(ready){
  const n=emblemCount(s)+Number(!s.dogBook?.[m.field]),first=!s.dogBook?.[m.field];
  const award=first?({1:'解锁赤红领巾',3:'解锁靛蓝领巾',7:'解锁金色领巾'})[n]:null;
  const mine=herdReport(s,app.net?.seat||0);
  set('penTotal',yardAt(s,highland(m.field)).name+'的牛都回来了 · '+q+' 头没受惊');
  set('penRecord','牧犬足迹 '+n+'/7 · '+(award||m.time.toFixed(1)+' 秒 · 短吠 '+m.calls+' 次'));
  set('ownFeed',mine.total?'自家牛群　吃饱 '+mine.ate+'/'+mine.total+'　饮足 '+mine.drank+'/'+mine.total:'伙伴在照看自家牛群');
  set('penSettle',paid?'交差 +$'+paid:'记下成绩');return;
 }
 set('musterLine',tip(app,m,h));
 const flank=el('penBtns').querySelector('[data-c="pen/flank"]'),busy=h.mode==='round'||h.mode==='push';
 flank.disabled=a===n||busy;
 set('flankText',a===n?'入栏中':busy?h.mode==='round'?'绕后中':'轻赶中':'包抄轻赶');
 const bark=el('penBtns').querySelector('[data-c="pen/bark"]');
 if(bark)bark.disabled=m.time-m.bark<2.4||a===n;
}
function direct(app,x,z,move){
 app.do({op:'lead',id:'pressure',x,z,move});
}
export function dogKeys(app,move,now){
 const h=herding(app),m=app.game.outing.muster;
 if(!h||homeSafe(m))return;
 if(!move.right&&!move.forward){
  if(app.yardHold){app.yardHold=false;app.do({op:'muster',task:'down'})}
  return;
 }
 if(app.yardHold&&now<app.lastCast)return;
 app.lastCast=now+(app.net?81:45);app.yardHold=true;
 const v=(app.net?2.45:1.42)/Math.max(1,Math.hypot(move.right,move.forward));
 direct(app,h.x+move.right*v,h.z-move.forward*v,true);
}
export function penPoint(app,nx,ny,drag=false,end=false){
 const h=herding(app);
 if(!h||app.scene!=='muster')return;
 const m=app.game.outing.muster;
 const now=performance.now();
 if(homeSafe(m)||drag&&!end&&now<app.lastCast)return;
 const hit=app.stage.collect?.pick(nx,ny,m,drag);
 if(!hit)return;
 if(hit.i!=null)return callDog(app,'flank',hit.i);
 app.lastCast=now+(app.net?86:31);direct(app,hit.x,hit.z,drag&&!end);
}
export function callDog(app,task,i){
 const m=app.game.outing?.muster,h=herding(app);
 if(!h)return;
 if(homeSafe(m)){if(!['leave','flank','close'].includes(task))return;task='close'}
 if(task==='flank'){
  if(i==null){
   if(h.mode==='round'||h.mode==='push')return;
   i=fromPost(m,h);
  }
  if(i<0)return;
  app.audio.fx('whistle');
 }
 if(task==='bark'){
  if(m.lead!==(app.net?.seat||0)||m.time-m.bark<2.4)return;
  app.audio.fx('bark');
 }
 app.do({op:'muster',task,i});
}
