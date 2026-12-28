import {wildlife,kinds,behavior,viewpoint,collection} from '../core/wildlife.js';
import {dist} from '../core/range.js';
import {framed} from '../core/prints.js';
import {button as b,ico,esc,dialog,set} from './kit.js';

const el=id=>document.getElementById(id);
export function fieldBook(app){
 const s=app.game,book=collection(s),p=s.outing,locked=p?.opened==null;
 const photos=framed();
 const page=kinds.map((id,i)=>{
  const w=wildlife[id],entry=s.sightings?.[id],print=photos[i];
  return `<article class="wild-entry ${entry?.gold?'gold':entry?'seen':''}">
   <div class="plate-photo"><img src="${print?.url||'./posters/'+id.toLowerCase()+'.webp'}" alt="${w.name}">
    <span>${print?'第 '+print.day+' 天 · 实拍':'图鉴参考'}</span></div>
   <div class="wild-notes">
    <small>0${i+1}　/　${w.place}</small>
    <h3>${w.name} ${entry?.gold?ico('Star',17):entry?ico('CheckCircle2',17):''}</h3>
    <div class="wild-stamps"><span class="${entry?'on':''}">${ico('Eye',14)} 初见</span><span class="${entry?.gold?'on':''}">${ico('Star',14)} ${w.habit}</span></div>
    <p>${w.hint}</p>
    ${b('track/'+id,app.track===id?'再靠近些':'跟着'+w.track,id==='Drake'?'Waves':'PawPrint','slim prime',locked)}
   </div></article>`;
 }).join('');
 const footer=(app.track?b('track/off','结束寻踪','X'):'')+b('photos','我的相册','Camera')+b('back','回到山谷','ArrowRight','prime');
 return dialog('山谷手记','FIELD NOTES　/　'+book.total+' OF 8',
  `<div class="wild-intro">${ico('Footprints',21)}<span>${locked?'开门后就能去寻找足迹。':'选一条线索，放牛自由吃草，自己慢慢靠近。'}在 14 米内停稳，按 P 取景，空格拍照。拍到招牌动作就能添上金边。</span></div>
  <div class="wild-grid">${page}</div>
  <small class="wild-foot">${app.net?'同队共享印记。':''}每种动物挂一张实拍照，金边优先。照片只在这台设备展示，可在相册取下。</small>`,
  {cls:'valley-book',icon:'NotebookPen',foot:footer});
}
export function trackAnimal(app,id){
 const p=app.game.outing,r=p.riders[app.net?.seat||0];
 if(!r||r.hello||r.picnic)return;
 if(id==='off'){
  app.track=null;app.lens=null;app.clearModal();app.resetKeys();app.draw();
  app.do({op:'lead',x:r.x,z:r.z});return;
 }
 const target=viewpoint(app.game,id);
 if(!target||p.opened==null)return app.toast('打开木门后再寻找足迹');
 if(app.stage.meadow?.wild.state==='failed')app.stage.meadow.wild.load();
 app.track=id;app.lens=null;app.closeTrail=true;app.clearModal();app.resetKeys();
 app.holding=false;app.trailAim=null;
 app.draw();
 app.do({op:'lead',...target,id:'track'});
 app.toast(wildlife[id].place+' · 找到'+wildlife[id].track+'，让牛群自在活动');
}
export function trailHint(s,stage,r){
 const id=stage.track,w=wildlife[id],p=s.outing;
 const q=behavior(p,id),target=q?.v;
 const dot=el('track-dot'),flag=el('sighting');
 const active=w&&target&&p.opened!=null&&!r.cut&&!r.hello&&!r.picnic;
 if(!dot||!flag)return '';
 flag.hidden=true;dot.setAttribute('visibility',active?'visible':'hidden');
 if(!active)return '';
 dot.setAttribute('cx',target.x.toFixed(2));dot.setAttribute('cy',target.z.toFixed(2));
 const d=dist(r,target),moving=r.speed>.57;
 const nearby=d<=14&&r.z<=16;
 const mark=stage.project(target.x,(id==='Drake'?.42:0)+w.eye+.51,target.z);
 const ready=stage.wild.state==='ready';
 if(ready&&d<23&&mark&&mark.x>.22&&mark.x<.78&&mark.y>.2&&mark.y<.77){
  flag.style.left=mark.x*100+'%';flag.style.top=mark.y*100+'%';flag.hidden=false;
  set('sightingText',nearby?w.name+' · '+Math.round(d)+' m':w.track);
 }
 set('pressTitle',nearby?'拍摄 · '+w.name:w.place+' · '+Math.ceil(d)+' m');
 set('pressHelp',nearby?'取景 · P':'点这里跟着'+w.track);
 return !ready?(stage.wild.state==='failed'?'模型下载中断 · 点右侧相机重试':'山谷动物正在加载…'):
  target.flight?'受惊了 · 停下脚步，先别吹哨':!nearby?'留意'+w.track+' · 走到 14 米以内再举起相机':
  moving?'慢慢走，停稳后再拍':w.name+' · 按 P 取景，寻找「'+w.habit+'」';
}
export function wallPreview(){
 const prints=framed().filter(Boolean);
 if(!prints.length)return '';
 return `<div class="hung"><h3>餐厅照片墙</h3><div>${prints.map(v=>`<div><img src="${v.url}" alt="${wildlife[v.id].name}"><span>${esc(wildlife[v.id].name)} ${v.gold?'✦':''}</span>${b('unframe/'+v.id,'取下','','slim clear')}</div>`).join('')}</div></div>`;
}
