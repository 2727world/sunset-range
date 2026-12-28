import {manifest,loadCells,loadGrid,rotateLoad,handle,fuelOffer,payloads} from '../core/yard.js';
import {button as b,iconBtn as ib,ico,set} from './kit.js';
import {clamp} from '../core/catalog.js';
const $=id=>document.getElementById(id);
const done=(s,u)=>u.kind==='job'&&s.today.job;
const occupied=(u,i)=>u.grid.includes(i);
const first=u=>u.grid.findIndex(v=>v<0);
function refresh(u,s){
 const load=s.today.load;
 if(done(s,u)){u.fulfilled=true;u.grab=u.pointer=null;return}
 const state=JSON.stringify(load||{});
 if(state!==u.state){
  u.state=state;
  const prev=u.grid;
  u.grid=loadGrid(u.plan,load?.items);
  u.full=!u.grid.includes(-1);
  if(u.full){
   u.strap=(load.ties&1)?1:0;
  }else{
   u.strap=-1;
   if(occupied(u,u.select)||u.select<0||prev?.every(v=>v!==-1)){
    u.select=u.plan.findIndex((v,i)=>!occupied(u,i));
    u.turn=0;u.hover=first(u);
   }
  }
  u.level=0;
 }
 u.can=loadCells(u.plan,u.select,u.hover,u.turn)?.every(k=>u.grid[k]===-1);
}
export function openYard(app,kind){
 const s=app.game;
 if(s.state!=='ranch'||s.today.route||s.outing)return;
 if(kind==='job'&&(s.today.job||(!s.today.load&&s.minute>1260)))return app.toast('今天没有新的装车委托');
 if(kind==='gas'&&s.fuel>=60)return app.toast('油箱已经满了');
 app.clearModal();app.ranch.land=null;
 const u=app.yard={kind,plan:manifest(s),select:0,turn:0,hover:0,full:false,strap:-1,
  state:null,grid:null,can:false,hint:false,level:0,linked:false,poured:0,price:0,volume:0,giving:false,
  pointer:null,grab:null,latched:false,waiting:0};
 refresh(u,s);app.draw();
}
function diagram(cells){
 return '<svg viewBox="0 0 46 46" class="cargo-mini" aria-hidden="true">'+cells.map(([x,y])=>'<rect x="'+(x*12+1)+'" y="'+(y*12+1)+'" width="10" height="10" rx="2"/>').join('')+'<circle cx="'+(handle(cells)*12+6)+'" cy="6" r="2.65" fill="#252b23"/></svg>';
}
export function yardScreen(app){
 const u=app.yard,gas=u.kind==='gas',s=app.game;
 const body=gas?`<div class="fuel-clock glass">
  <div class="fuel-label">${ico('Fuel',22)} 自助加油 <small>$0.30/L</small></div>
  <strong id="tankNow"></strong><div class="yard-gauge"><i id="tankGauge"></i></div>
  <span id="fuelBill"></span><small id="yardWallet"></small></div>
  <div class="pump-tip" id="gunMark">油枪</div><div class="pump-tip" id="capMark">加油口</div>`:
  `<div id="loadStatus" class="glass">${ico('Truck',22)} <strong id="loadCount"></strong><span>交接 +$58</span></div>
   <div id="cargoPins">${Array.from({length:16},(_,i)=>'<i id="load'+i+'"></i>').join('')}</div>
   <div id="waybill" class="glass"><header><b>今日运单</b>${b('yardHint','装车图','Map','tiny clear')}</header>
    <div class="cargo-items">${payloads.map((v,i)=>`<button class="yard-card" data-c="yardPick/${i}" style="--parcel:${v.color}"><span id="piece${i}"></span><b>${i+1} ${v.name}</b></button>`).join('')}</div>
    <div class="cargo-foot">${b('yardUndo','撤一组','Undo2','slim')}${b('clearLoad','清空','Trash2','slim')}</div>
   </div>`;
 u.drawn='';
 return `<section class="yard-ui ${gas?'fuel-yard':'load-yard'}">
  <div class="yard-top">${app.net?ib('team','Users','协作','glass'):ib('pause','Pause','暂停','glass')}${b('yardExit','回车库','ArrowLeft','glass')}</div>
  ${body}
  <div class="yard-dock glass">
   <div><b id="yardTip"></b><small id="yardHelp"></small></div>
   ${gas?'':b('yardTurn','转向 R','RotateCw','')+b('yardPlace','放下','Boxes','hot')}
   <button class="btn hot" type="button" id="yardHold" hidden><span id="yardHoldText"></span><i></i></button>
  </div></section>`;
}
function choose(u,i){
 if(i<0||i>5||occupied(u,i)||u.fulfilled)return;
 u.select=i;u.turn=0;
}
function place(app,to){
 const u=app.yard;
 if(u.full||u.fulfilled||to===-1)return;
 if(occupied(u,u.select))return;
 const cells=loadCells(u.plan,u.select,to,u.turn);
 if(!cells||cells.some(i=>u.grid[i]!==-1))return app.toast('转一下方向，或换个空位');
 app.do({op:'placeLoad',i:u.select,to,value:u.turn});
}
export function yardClick(app,op,id){
 const u=app.yard,s=app.game;
 if(op==='yardExit'){
  app.yard=null;if(!app.net)app.store(true);app.draw();return app.go('gas',true);
 }
 if(u.fulfilled||u.kind==='gas')return;
 if(op==='yardPick')return choose(u,+id);
 if(op==='yardTurn')u.turn=(u.turn+1)%4;
 if(op==='yardPlace')return place(app,u.hover);
 if(op==='yardUndo'&&s.today.load?.items.length){
  const i=s.today.load.items.at(-1).i;
  return app.do({op:'takeLoad',i});
 }
 if(op==='yardHint')u.hint=!u.hint;
 if(op==='clearLoad'&&s.today.load)return app.confirm('清空货斗？','卸下已摆好的货物，今天仍可接一单自驾送货。',()=>app.do({op}),'卸货');
}
function release(app,cancel=false){
 const u=app.yard;if(!u)return;
 if(u.giving&&!cancel&&u.poured>0&&u.waiting<=0){
  u.waiting=3;u.expected=app.game.today.pump?.volume||0;
  app.do({op:'refuel',value:Math.max(.1,u.poured)});
 }
 if(cancel&&u.giving)u.poured=u.price=0;
 u.grab=u.pointer=null;u.latched=false;u.giving=false;u.level=u.linked?1:0;u.volume=0;
}
export const clearYard=app=>release(app,true);
export function yardInput(app){
 const active=()=>app.scene==='yard'&&app.yard&&!app.overlay&&!app.yard.fulfilled;
 document.addEventListener('keydown',e=>{
  if(!active()||e.ctrlKey||e.altKey||e.metaKey)return;
  const u=app.yard;
  if(e.code==='Space'&&(u.kind==='gas'||u.full)){
   if(!e.repeat)u.pointer='space';e.preventDefault();return;
  }
  if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
  if(e.repeat||u.kind==='gas')return;
  if(/^Digit[1-6]$/.test(e.code))choose(u,+e.code.at(-1)-1);
  if(e.code==='KeyR')yardClick(app,'yardTurn');
  if(e.code==='KeyH')yardClick(app,'yardHint');
  if(e.code==='Backspace')yardClick(app,'yardUndo');
  if(!u.full&&e.code==='Space')place(app,u.hover);
  const shift={ArrowLeft:-1,ArrowRight:1,ArrowUp:-4,ArrowDown:4}[e.code];
  if(shift)u.hover=(u.hover+shift+16)%16;
 });
 document.addEventListener('keyup',e=>{if(e.code==='Space'&&app.yard?.pointer==='space')release(app)});
 document.addEventListener('pointerdown',e=>{
  if(!active()||e.button!==0)return;
  const u=app.yard,stage=app.stage.yard;
  const card=e.target.closest('.yard-card'),hold=e.target.closest('#yardHold'),canvas=e.target.id==='view';
  if(!card&&!hold&&!canvas||!stage)return;
  let to=-1;
  if(hold){e.preventDefault();u.pointer=e.pointerId;document.getElementById('game').setPointerCapture(e.pointerId);return}
  if(card){
   const i=Number(card.dataset.c.split('/')[1]);
   if(occupied(u,i))return;
   choose(u,i);card.setPointerCapture(e.pointerId);
  }
  if(canvas){
   e.target.setPointerCapture(e.pointerId);
   to=stage.hit(e.clientX,e.clientY);
   if(u.kind==='gas'){
    const p=stage.screen(u.linked?stage.gas.cap:stage.gas.cradle);
    if(Math.hypot(e.clientX-p.x,e.clientY-p.y)>Math.min(168,innerHeight*.25))return;
    if(u.linked){u.pointer=e.pointerId;return}
   }
  }
  u.grab={id:e.pointerId,to,x:e.clientX,y:e.clientY,card:!!card,dist:0};
  if(to>=0)u.hover=to;
 });
 document.addEventListener('pointermove',e=>{
  if(!active()||!app.stage.yard)return;
  const u=app.yard,m=u.grab,stage=app.stage.yard;
  if(!m){
   if(e.target.id==='view'&&u.kind==='job'&&!u.full&&e.pointerType==='mouse'){
    const cell=stage.hit(e.clientX,e.clientY);if(cell>=0)u.hover=cell;
   }
   return;
  }
  if(m.id!==e.pointerId)return;
  m.dist=Math.hypot(e.clientX-m.x,e.clientY-m.y);
  if(u.kind==='gas'){
   const a=stage.screen(stage.gas.cradle),b=stage.screen(stage.gas.cap);
   const ratio=1-Math.hypot(e.clientX-b.x,e.clientY-b.y)/Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
   u.level=clamp(ratio,0,1);
   if(u.level>.78){u.linked=true;u.grab=null;app.audio.fx('lower')}
  }else{
   const to=stage.hit(e.clientX,e.clientY);if(to>=0)u.hover=to;
   if(u.full&&u.grid[m.to]>=0&&Math.floor(m.to/8)===u.strap)
    u.level=clamp((e.clientX-m.x)/Math.max(1,stage.spot(3).x-stage.spot(0).x),0,1);
  }
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(event,e=>{
  const u=app.yard,m=u?.grab;
  if(!u||(u.pointer!==e.pointerId&&m?.id!==e.pointerId))return;
  const cancel=event!=='pointerup'||!active();
  if(!cancel&&m&&u.kind==='job'){
   const to=app.stage.yard.hit(e.clientX,e.clientY);
   if(m.dist<10&&!m.card&&u.grid[m.to]>=0)app.do({op:'takeLoad',i:u.grid[m.to]});
   else if(!u.full&&to>=0)place(app,to);
   else if(u.full&&u.level>=.77)app.do({op:'tieLoad',i:u.strap});
  }
  release(app,cancel);
 });
}
export function yardStep(app,dt){
 const u=app.yard,s=app.game;
 refresh(u,s);
 if(app.overlay||u.fulfilled)return;
 if(u.waiting>0){
  if((s.today.pump?.volume||0)!==u.expected)u.waiting=0;
  else u.waiting=Math.max(0,u.waiting-dt);
 }
 if(u.pointer==null||u.latched||u.waiting>0)return;
 if(u.kind==='gas'){
  if(!u.linked){
   u.level=clamp(u.level+dt*1.42,0,1);
   if(u.level>=1){u.linked=true;u.latched=true;app.audio.fx('lower')}
  }else{
   if(s.fuel>=60||fuelOffer(s).volume<=0)return;
   if(!u.giving){u.giving=true;app.audio.fx('start_pumpWell')}
   u.volume=Math.min(60,u.volume+dt*6.2);
   const q=fuelOffer(s,u.volume);
   u.poured=q.volume;u.price=q.bill;
   if(u.poured>=fuelOffer(s).volume){release(app)}
  }
 }else if(u.full){
  u.level=clamp(u.level+dt*1.23,0,1);
  if(u.level>=1){u.latched=true;u.level=0;app.do({op:'tieLoad',i:u.strap})}
 }
}
function renderBill(u,s){
 const stamp=[u.state,u.select,u.turn,u.hint,u.full,u.fulfilled].join('/');
 if(u.drawn===stamp)return;
 u.drawn=stamp;
 set('loadCount',u.fulfilled?'装车完成':'码放 '+(s.today.load?.items.length||0)+'/6');
 $('waybill').hidden=u.fulfilled;
 const btn=key=>document.querySelector('[data-c="'+key+'"]');
 btn('yardUndo').disabled=btn('clearLoad').disabled=!s.today.load;
 btn('yardHint').classList.toggle('on',u.hint);
 for(const [i,v] of u.plan.entries()){
  const el=$('piece'+i),card=el.parentElement,used=occupied(u,i);
  card.classList.toggle('picked',!used&&u.select===i);
  card.disabled=used;
  const rot=u.select===i?u.turn:0;
  el.innerHTML=used?ico('Check',23):diagram(rotateLoad(v.shape,rot));
 }
}
export function yardFrame(app){
 const s=app.game,u=app.yard,room=app.stage.yard;
 const hold=$('yardHold'),gas=u.kind==='gas',wrap=hold.parentNode;
 const done=u.fulfilled||gas&&(s.fuel>=60||!fuelOffer(s).volume);
 hold.hidden=!done&&!gas&&!u.full;
 hold.disabled=done;
 let label='',tip='',help='',level=u.level;
 if(gas){
  const tank=s.fuel+(u.giving?u.poured:0);
  set('tankNow',tank.toFixed(1)+' / 60 L');
  $('tankGauge').style.width=clamp(tank*100/60,0,100)+'%';
  set('fuelBill',(u.giving?'加油中':'本枪')+' '+u.poured.toFixed(1)+' L · $'+u.price.toFixed(2));
  set('yardWallet','余额 $'+s.money.toFixed(2));
  for(const [id,pos] of [['gunMark',room.gas.cradle],['capMark',room.gas.cap]]){
   const o=$(id),v=room.screen(pos);
   o.hidden=done||u.linked;
   o.style.left=v.x+'px';o.style.top=v.y+'px';
  }
  tip=done?s.fuel>=60?'油箱已满':'余额不足，可帮邻场装车':u.linked?'按住加油，松手结算':'把油枪拖到加油口';
  help=done?'油量和支出已记入账本':u.linked?'每升 $0.30 · 满箱自动跳枪':'也可按住空格接枪，松开后再按住加油';
  label=u.latched&&!done?'松开':u.linked?'按住加油':'按住接枪';
  if(u.linked)level=tank/60;
 }else{
  renderBill(u,s);
  wrap.querySelector('[data-c="yardPlace"]').hidden=wrap.querySelector('[data-c="yardTurn"]').hidden=done||u.full;
  const ties=s.today.load?.ties||0;
  label='按住拉紧';
  tip=done?'邻场已接货 · 收到 $58':u.full?'拉紧第 '+(ties?2:1)+' 根绑带':u.hint?'按装车图摆货 · 数字对应运单':'把货物黑点对准空格';
  help=done?'这笔收入已记入账本':u.full?'在高亮处从左向右拉，或按住空格':'可拖放 · 点已放的货搬回 · 方向键移动，空格放下';
  const plan=u.hint&&!u.full?loadGrid(u.plan,u.plan.map(({hint},i)=>({i,...hint}))):null;
  for(let i=0;i<16;i++){
   const v=$('load'+i),id=u.grid[i],on=u.full&&Math.floor(i/8)===u.strap;
   const pos=room.spot(i,id<0?.94:1.264);
   v.hidden=done||(!on&&!u.hint&&id!==-1)||u.full&&!on;
   if(v.hidden)continue;
   v.style.left=pos.x+'px';v.style.top=pos.y+'px';
   const label=plan?.[i];
   v.style.setProperty('--accent',plan?payloads[label].color:'#ffd17a');
   v.className=on?'arrow':plan?(id!==-1&&id!==label?'wrong':'hint'):i===u.hover?'selected':'';
   v.textContent=on?'→':plan?String(label+1):i===u.hover?'+':'';
  }
 }
 set('yardTip',tip);set('yardHelp',help);
 set('yardHoldText',done?'已完成':label);
 hold.querySelector('i').style.transform='scaleX('+level+')';
}
