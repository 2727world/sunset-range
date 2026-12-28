import {assignment,photoQuote} from '../core/pasture.js';
import {read,write} from '../core/save.js';
import {dist} from '../core/range.js';
import {button as b,ico,esc,set,dialog} from './kit.js';

const el=id=>document.getElementById(id);
// The HUD accepts keys before the first rendered frame. A new meadow
// starts centred, so a missing camera never needs to block a command.
export function centerTrail(app,level=true){
 const camera=app.stage?.meadow;
 if(!camera)return;
 camera.pan=0;
 if(level)camera.tilt=0;
}
const albumKey='ridge-album';
function photos(){
 const entries=read(albumKey);
 return Array.isArray(entries)?entries.filter(v=>typeof v?.url==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+\/=]+$/.test(v.url)).slice(0,6):[];
}
export function album(){
 const items=photos();
 return dialog('放牧相册','FIELD JOURNAL',`<p class="caption">这个浏览器保留最近 6 张相片，独立于单人和多人存档。点照片保存原片。</p>
  <div class="range-roll">${items.map(q=>`<a download="SunsetRange-day-${esc(q.day)}-${esc(q.tag)}.jpg" href="${q.url}"><img alt="${esc(q.name)}" src="${q.url}"><b>第 ${esc(q.day)} 天 · ${esc(q.name)}</b><small>${esc(q.note)}</small></a>`).join('')}</div>
  ${!items.length?'<p>带牛出门后按 P 或点相机，选牛取景，按空格拍照。</p>':''}`,
  {cls:'medium',icon:'Camera',foot:b('back','收好相册','ArrowLeft','prime full')});
}
export function finder(s){
 return `<section class="range-finder">
 <div class="lens-head glass"><div><small>${ico('Camera',15)} 小镇报社 · ${assignment(s).title}</small><b id="shotTip"></b></div>${b('photos','相册','BookOpen','clear')}${b('lens','收起','X','clear')}</div>
 <div class="focus-square"><i></i><i></i><i></i><i></i></div><div class="lens-dock">
 <div id="shotLabel" class="glass"></div>
 <div class="glass lens-controls">
 ${b('lensStep/-1','上一头','ArrowLeft','clear')}${b('zoom/1','拉远','ZoomOut','clear')}
 ${b('shutter','拍照','Camera','hot')}
 ${b('zoom/-1','拉近','ZoomIn','clear')}${b('lensStep/1','下一头','ArrowRight','clear')}
 </div></div>
 </section>`;
}
function crop(stage,lens,s,seat){
 const quote=photoQuote(s,seat,lens.tag);
 const p=s.outing;
 const fit=(x,y,z)=>{
  const q=stage.project(x,y,z);
  return !!q&&q.x>.038&&q.x<.962&&q.y>.055&&q.y<.945;
 };
 const inside=v=>fit(v.x,stage.cows.get(v.id).ox.scale.y*.84,v.z);
 const v=p.herd.find(v=>v.id===lens.tag);
 if(quote.error)return quote;
 if(!inside(v))return {error:'把选中的牛移回取景框'};
 const kind=assignment(s).id;
 if(kind==='dog'&&!fit(p.dog.x,.5,p.dog.z))return {error:'拉远镜头，把麦粒也拍进去'};
 if(kind==='pair'&&!p.herd.some(u=>u!==v&&dist(v,u)<5.9&&inside(u)))return {error:'拉远一点，让另一头牛也入镜'};
 return quote;
}
export function lensFrame(app){
 const lens=app.lens,s=app.game,seat=app.net?.seat||0;
 if(!lens||!el('shotLabel'))return;
 const stage=app.stage.meadow,v=s.outing.herd.find(v=>v.id===lens.tag);
 const c=s.herd.find(c=>c.id===v.id);
 const quote=crop(stage,lens,s,seat);
 const tag=s.today.picture?'今日已登报 · 可以继续拍照留念':quote.error||('构图就绪 · 稿费 $'+quote.pay);
 set('shotTip',tag);
 set('shotLabel',c.name+'　'+dist(s.outing.riders[seat],v).toFixed(1)+' m　·　'+Math.round(50/lens.fov*10)/10+'×');
 el('shotTip').parentNode.classList.toggle('ready',!quote.error);
}
function choose(app,id){
 const s=app.game,p=s.outing,seat=app.net?.seat||0,r=p.riders[seat];
 const near=[...p.herd].sort((a,b)=>dist(a,r)-dist(b,r));
 const target=id||near.find(v=>!photoQuote(s,seat,v.id).error)?.id||near.find(v=>dist(v,r)>2)?.id||near[0].id;
 const d=dist(p.herd.find(v=>v.id===target),r);
 app.lens={tag:target,rise:0,pan:0,fov:clampZoom(202/Math.max(3.94,d)*(innerWidth<innerHeight?1.76:1))};
}
const clampZoom=n=>Math.max(17,Math.min(76,n));
export function lensCommand(app,op,id){
 if(op==='lens'){
  app.resetKeys();
  if(app.lens)app.lens=null;
  else{
   choose(app);
   const r=app.game.outing.riders[app.net?.seat||0];
   app.do({op:'lead',x:r.x,z:r.z});
  }
  app.draw();return;
 }
 const f=app.lens;
 if(op==='zoom')f.fov=clampZoom(f.fov+8*Number(id));
 if(op==='lensStep'){
  const list=app.game.outing.herd,i=list.findIndex(v=>v.id===f.tag);
  choose(app,list[(i+list.length+Number(id))%list.length].id);
 }
 if(op==='shutter'&&!f.capture)f.capture=true;
}
// Capture in the same frame as WebGL presentation. No system screen read,
// remote service, tracking data, or screenshot bytes go into a save or room.
export function expose(app){
 const lens=app.lens;
 if(!lens?.capture)return;
 lens.capture=false;
 const s=app.game,stage=app.stage,raw=stage.canvas;
 const img=document.createElement('canvas'),factor=Math.min(1,1100/Math.max(raw.width,raw.height));
 img.width=Math.round(raw.width*factor);img.height=Math.round(raw.height*factor);
 const ctx=img.getContext('2d');
 ctx.drawImage(raw,0,0,img.width,img.height);
 const shot=img.toDataURL('image/jpeg',.87);
 const quote=crop(stage.meadow,lens,s,app.net?.seat||0);
 const send=!s.today.picture&&!quote.error;
 const item={day:s.day,tag:lens.tag,name:s.herd.find(c=>c.id===lens.tag).name,url:shot,note:send?quote.title:'牧场随拍'};
 const roll=[item,...photos()].slice(0,6);
 while(roll.length&&JSON.stringify(roll).length>1520000&&roll.length>1)roll.pop();
 const saved=write(albumKey,roll);
 if(send)app.do({op:'picture',tag:lens.tag});
 app.audio.fx('shutter');
 const frame=document.querySelector('.range-finder');
 frame?.animate([{opacity:.12},{opacity:1}],{duration:230});
 app.toast(!saved?'浏览器空间不足，未能保存相片':send&&!app.net?'小镇报社 · '+quote.title+' +$'+quote.pay:'已收入放牧相册');
}
