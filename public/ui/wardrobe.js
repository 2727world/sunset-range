import {button as b,iconBtn as ib,dialog,ico,row} from './kit.js';
import {threads,hats,looks,goalProgress,appearance,earned,sameClothes} from '../core/wardrobe.js';

export function closetLink(s,net){
 const local=appearance(s,net?.seat);
 return row('衣帽间 · '+threads[local.coat].name,'纪念绣章 '+earned(s).length+' / 8　试穿工装、换帽子和外貌',b('fit/open','去试穿','Shirt','slim prime'),'Shirt');
}
const hex=v=>'#'+v.toString(16).padStart(6,'0');
const button=(key,i,label,selected,cls='')=>`<button data-c="${key}/${i}" class="${cls}" aria-pressed="${selected===i}">${label}</button>`;
function patterns(s,v){
 return '<div class="cloth-samples">'+threads.map((item,i)=>{
  const {unlocked}=goalProgress(s,i);
  const cloth=`<span style="--cloth:${hex(item.vest)};--check:${hex(item.shirt)};--thread:${hex(item.trim)}"></span>`;
  return button('fitCoat',i,cloth+'<b>'+item.name+'</b>'+(!unlocked?ico('Lock',14):item.icon?ico('Star',14):''),v.coat,
   'thread-card'+(!unlocked?' locked':item.icon?' won':''));
 }).join('')+'</div>';
}
function faces(v){
 const choices=(a,group,key)=>a.map((title,i)=>button(group,i,title,v[key])).join('');
 return '<section class="choose-look"><h3>帽子</h3><div>'+choices(hats,'fitHat','hat')+'</div><h3>外貌</h3><div>'+choices(looks,'fitFace','face')+'</div></section>';
}
export function wardrobe(s,u,net){
 const v=u.fitting,live=appearance(s,net?.seat),same=sameClothes(v,live);
 const p=goalProgress(s,v.coat),item=threads[v.coat];
 const badge=p.unlocked?(p.old?'留存纪念':item.icon?'已获绣章':'日常工装'):'可试穿';
 const caption=p.target?p.goal+'　'+p.amount+' / '+p.target:'拖动人物转身，进餐厅会自动系上围裙。';
 const outside=`<div class="fitting-view"><div class="fitting-space" id="mirror"></div>
  <div class="spin-bar">${ib('fit/turn','Rotate3d','转身')+ib('fit/zoom',v.near?'ZoomOut':'ZoomIn',v.near?'看全身':'看细节')+
   b('fit/apron',v.apron?'看马甲':'看围裙',v.apron?'Shirt':'ChefHat','slim')}</div></div>`;
 const body=`<div class="fitting-tab">${button('fit','coat','工装　'+(earned(s).length+4)+'/12',v.tab)+button('fit','look','外貌与帽子',v.tab)}</div>`+
  (v.tab==='look'?faces(v):patterns(s,v));
 const info=`<div class="fitting-info"><div><strong>${item.name}</strong><span>${badge}</span></div><small>${caption}</small></div>`;
 return dialog('木屋衣帽间','S U N S E T　/　WORK WEAR',body,{outside,cls:'fitting',icon:'Shirt',dismiss:'fit/back',
  foot:info+'<div>'+b('fit/back','回木屋','ArrowLeft','slim')+ib('fit/reset','Undo2','还原试穿')+
   b('fit/save',!p.unlocked?'尚未解锁':same?'正在穿':'穿上这套',!p.unlocked?'Lock':'Check','prime',same||!p.unlocked)+'</div>'});
}
export function fitInput(app,op,id){
 const {game:s,ranch:u}=app,live=appearance(s,app.net?.seat);
 const start=()=>({...live,tab:'coat',angle:-.22,apron:false,near:false});
 if(op==='fit'&&id==='open'){u.fitting=start();app.go('wardrobe',true);return}
 if(u.page!=='wardrobe'||!u.fitting)return;
 const v=u.fitting;
 if(op==='fitCoat'){
  if(!threads[+id])return;
  v.coat=+id;v.apron=false;
  if(threads[v.coat].icon)v.angle=Math.PI+.09;
 }else if(op==='fitFace')v.face=+id;
 else if(op==='fitHat')v.hat=+id;
 else if(id==='back')return app.go('house',true);
 else if(id==='turn')v.angle+=Math.PI;
 else if(id==='zoom')v.near=!v.near;
 else if(id==='apron'){v.apron=!v.apron;v.angle=-.16}
 else if(id==='reset')u.fitting=start();
 else if(id==='save'){
  if(goalProgress(s,v.coat).unlocked&&!sameClothes(v,live))
   app.do({op:'wear',i:v.face,style:v.hat,id:v.coat},'穿上了「'+threads[v.coat].name+'」');
  return;
 }else if(id==='look'||id==='coat'){
  v.tab=id;v.angle=-.19;v.near=id==='look';
 }
 app.redraw(op!=='fit'||!['look','coat'].includes(id));
}
export function mirrorDrag(v){
 const el=document.getElementById('mirror');
 if(!el)return;
 let drag;
 el.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  el.setPointerCapture(e.pointerId);
  drag={id:e.pointerId,x:e.clientX,angle:v.angle};
 };
 el.onpointermove=e=>{
  if(e.pointerId!==drag?.id)return;
  v.angle=drag.angle+(e.clientX-drag.x)*Math.PI/Math.min(270,el.clientWidth*.5);
 };
 el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{
  if(drag?.id===e.pointerId)drag=null;
 };
}

// Let the player finish the shot, flip or race. Never replace a warning,
// teammate call, or input prompt with a keepsake announcement.
export function fittingNews(app,s,now){
 const ui=app.clothingNews??={};
 if(now<ui.checkWardrobe)return;
 ui.checkWardrobe=now+411;
 const done=earned(s);
 if(ui.sewn){
  for(const i of done)if(!ui.sewn.includes(i))(ui.parcel??=[]).push(i);
 }
 ui.sewn=done;
 if(!ui.parcel?.length||app.overlay||app.scene!=='field'||app.ranch.land||s.today.route||
  app.world.driving||document.getElementById('toast').classList.contains('up'))return;
 const name=threads[ui.parcel.shift()].name;
 app.toast('获得「'+name+'」绣章 · 回木屋衣帽间试穿');app.audio.fx('bell');
}
