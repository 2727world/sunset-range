import {patchScreen,patchFrame,patchClick,patchMove,taskName,beginPatch,resumeTask} from './gardening.js';
import {worked,crops,bedReady,cropCount,cropSale,cutCount,pastureReady,finished,lanes,plotX,plotZ,gardenAt,yieldHay,haySale} from '../core/farm.js';
import {newDriver,alignRow,faceBundle,mowerStep} from '../core/mower.js';
import {clock,weatherTable,one} from '../core/catalog.js';
import {button as b,iconBtn as ib,ico,metric,tip,title,set,money} from './kit.js';
import {teamButton} from './session.js';

export const fieldSummary=s=>{
 const {rows,beds}=s.farm,ripe=beds.filter(bedReady).length;
 return {ripe,dry:beds.filter(v=>v.crop&&!v.wet&&!bedReady(v)&&s.weather!=='rain').length,
  ready:rows.filter(pastureReady).length,packed:rows.filter(v=>v.mask===finished).length};
};
export function notebook(s){
 const {ripe,dry,ready,packed}=fieldSummary(s);
 const f=s.farm;
 const veg=Object.entries(crops).map(([id,c])=>'<span>'+c.name+' <b>'+f.produce[id].length+'</b></span>').join('');
 return '<div class="numbers">'+metric('自收干草',f.hay+' / 60')+metric('水罐',s.waterTank+' / 24')+metric('堆肥',f.compost+' 袋')+'</div>'+
  title('东坡草田',ready+' 垄可割 · '+packed+' 捆可收')+
  '<div class="farm-rows">'+f.rows.map((r,i)=>'<div><b>0'+(i+1)+'</b><i><span style="width:'+r.growth+'%"></span></i><small>'+
   (r.mask===finished?'已打捆':r.mask?'已割 '+cutCount(r)+'/8':r.growth+'%')+'</small></div>').join('')+'</div>'+
  b('go/tractor','驾驶小拖拉机','Tractor','prime full')+
  '<p class="caption">草长到 70% 就能割，留到 100% 可多收 2 份。每垄用油 0.8 L，今天满垄可收 '+yieldHay(s,{growth:100})+' 份。自收干草可出售，或在喂干草和混饲时抵一份日粮。</p>'+
  title('餐厅菜园',ripe+' 畦成熟 · '+dry+' 畦缺水')+
  b('go/garden','去菜园照料与采收','Leaf','prime full')+
  '<p class="caption">清扫牛舍可获得堆肥。浇透后作物过夜长一天，阵雨天自动浇水。采收时选入厨或出售。</p>'+
  title('厨房自种库存','按份 · 先用自产，后用采购')+'<div class="garden-stock">'+veg+'</div>'+
  tip('每天 20:00 前可下地。割到一半离开，进度会保留。','Sunset')+
  '<div class="bar">'+b('go/barn','清扫牛舍','Brush','slim')+b('go/water','打水','Droplets','slim')+b('go/gas','加油','Fuel','slim')+'</div>';
}
export function enterLand(app,kind){
 const s=app.game;
 app.clearModal();app.resetKeys();
 app.world.travel(kind==='garden'?'garden':'farm');
 if(kind==='garden'){
  const beds=s.farm.beds;
  const i=beds.findIndex(bedReady);
  app.ranch.land={kind,i:i>=0?i:Math.max(0,beds.findIndex(b=>b.crop&&!b.wet))};
 }else app.ranch.land=newDriver(s,app.net?.seat??0);
 app.hintUntil=0;app.draw();
}
export function landScreen(app){
 if(app.ranch.land.hands)return patchScreen(app);
 const s=app.game,u=app.ranch.land,isGarden=u.kind==='garden';
 const left=ico(isGarden?'Leaf':'Tractor',23)+'<span>'+(isGarden?'餐厅菜园':'东坡割草')+'<small id="farmTime"></small></span>';
 const top='<div class="skyline"><div class="glass farm-title">'+left+'</div><div class="sky-right">'+
  (app.net?teamButton(app.net):'')+(isGarden?ib('go/tractor','Tractor','去割草','glass'):ib('mowView','Camera','全景 / 跟拍 · V','glass'))+ib('go/farm','NotebookPen','农场手册','glass')+
  ib('exitLand','X','下车或离开 · Esc','glass')+'</div></div>';
 const area=isGarden?
  s.farm.beds.map((_,i)=>'<button class="garden-tag" data-c="bed/'+i+'" id="bedPin'+i+'"></button>').join(''):
  '<div id="stick" aria-label="驾驶摇杆"><i></i></div><div id="rowMap" class="glass"></div><div id="bundlePrompt"></div>';
 return '<section class="field-screen farmland '+u.kind+'">'+top+area+'<div class="glass" id="farmData"></div>'+
  '<div id="landDock"></div><div id="partnerTags"></div></section>';
}
const el=id=>document.getElementById(id);
function paint(id,html){
 const target=el(id);
 if(target&&target._markup!==html){target._markup=html;target.innerHTML=html}
}
function pin(el,pt){
 el.hidden=!pt||pt.x<.03||pt.y<.04||pt.x>.97||pt.y>.96;
 if(!el.hidden){el.style.left=pt.x*100+'%';el.style.top=pt.y*100+'%'}
}
function gardenUI(s,u,w){
 const f=s.farm,rain=s.weather==='rain';
 paint('farmData',ico('Droplets',17)+s.waterTank+'/24<i></i>'+ico('Wheat',17)+'堆肥 '+f.compost+'<i></i>'+money(s.money));
 for(const [j,plant] of f.beds.entries()){
  const id='bedPin'+j,target=el(id),[x,z]=gardenAt(j);
  if(!target)continue;
  pin(target,w.camera.aspect<.82?w.project(x+.774,.45,z):w.project(x,.45,z+.508));
  const ripe=bedReady(plant);
  target.classList.toggle('ripe',ripe);target.classList.toggle('chosen',j===u.i);
  const mark=!plant.crop?'Plus':ripe?'ShoppingBasket':plant.wet||rain?'Check':'Droplets';
  const label=plant.hands?taskName(plant.hands):plant.crop?crops[plant.crop].name:'空畦';
  paint(id,'<em>'+(j+1)+'</em>'+label+ico(mark,15));
 }
 const i=u.i,bed=f.beds[i],crop=crops[bed.crop];
 let text,tools,hint;
 const dark=s.minute>=1200;
 if(bed.hands){
  const h=bed.hands;
  text='第 '+(i+1)+' 畦 · '+taskName(h)+' '+worked(h.mask)+'/6';
  hint='进度已保存，整畦完成才结算。收起工具可重新选择。';
  tools=b('resumePatch','继续'+taskName(h),'Hand','prime',dark)+b('resetBed','收起工具','Undo2','',dark);
 }else if(!crop){
  text='第 '+(i+1)+' 畦 · 选择种子';
  hint='种下后浇水，每个有水的夜晚长一天';
  tools=Object.entries(crops).map(([k,c])=>b('sow/'+k,'<span>'+c.name+' $'+c.cost+'<small>'+c.days+' 天 · '+c.count+' 份</small></span>','','slim',dark||s.money<c.cost)).join('');
 }else if(bedReady(bed)){
  const n=cropCount(bed),full=s.stock[bed.crop]+n>36;
  text=crop.name+'成熟 · 可收 '+n+' 份';
  hint=full?'冷藏格空间不足，可卖给收购站':'进畦后向上拔起植株 · '+crop.to+'库存 '+s.stock[bed.crop]+'/36';
  tools=b('crop/store','采收入厨','ShoppingBasket','prime',full||dark)+b('crop/sell','卖给驿馆 $'+cropSale(bed),'Coins','',dark);
 }else{
  text=crop.name+' · 还要 '+(crop.days-bed.age)+' 个生长日';
  hint=(rain?'阵雨会浇水':bed.wet?'土壤已湿润':'每畦用 1 份水')+' · 预计收 '+cropCount(bed)+' 份'+(bed.rich?'，已含堆肥增产':'，施肥多收 2 份');
  tools=b('gardenWater',rain?'雨水充足':bed.wet?'已浇透':'浇水','Droplets','prime',dark||rain||bed.wet||!s.waterTank)+
   b('gardenFood',bed.rich?'已施肥':'施堆肥','Leaf','',dark||bed.rich||!f.compost);
 }
 const util=!s.waterTank&&!rain?b('go/water','去打水','Droplets','hot'):!f.compost?b('go/barn','去牛舍','Warehouse','slim'):'';
 paint('landDock','<div class="garden-hands glass"><div><b>'+text+'</b><small>'+(dark?'20:00 后停止农活，明早再来':hint)+'</small></div><div class="land-tools">'+tools+util+'</div></div>');
}
function tractorUI(s,u,w){
 const f=s.farm,r=f.rows[u.row],choice=u.showBundle;
 const bundle=f.rows[choice];
 paint('farmData',ico('Fuel',17)+one(s.fuel)+' L<i></i>'+ico('Wheat',17)+'干草 '+f.hay+'/60');
 const map=f.rows.map((r,i)=>{
  const status=r.mask===finished?'打捆':pastureReady(r)?cutCount(r)+'/'+lanes:r.growth+'%';
  return '<button data-c="align/'+i+'" class="'+(i===u.row?'chosen':'')+'" aria-label="对正 '+(i+1)+' 号垄"><b>0'+(i+1)+'</b>'+
   '<span>'+Array.from({length:lanes},(_,j)=>'<i class="'+(r.mask&1<<j?'straw':r.growth<70?'short':'')+'"></i>').join('')+'</span>'+status+'</button>';
 }).join('');
 paint('rowMap','<small>点选对垄</small>'+map);
 const prompt=el('bundlePrompt');
 prompt.hidden=!bundle;
 if(bundle){
  const point=w.project(plotX(choice),1.37,plotZ(bundle.end));
  pin(prompt,point);
  paint('bundlePrompt','<div class="glass">'+ico('Wheat',17)+'第 '+(choice+1)+' 垄打捆完成</div>');
 }
 const stop=s.minute>=1200,low=s.fuel<.1;
 let text=stop?'天色太晚了，明早再来':bundle?'这捆草怎么用？':low?'油箱见底，去加油吧':r.mask===finished?'点选已打捆的草垄收草':!pastureReady(r)?'这垄还没长足，点选别的垄':
  !u.low?'放下割台，再向前开':r.mask?'收割 '+cutCount(r)+' / 8 段，割完自动打捆':'沿草垄向前开，割完自动打捆';
 if(!stop&&!bundle&&!f.rows.some(pastureReady))text=f.rows.some(v=>v.mask===finished)?'点选已打捆的草垄收草':'今天没有可割的草垄，去菜园看看';
 const tools=stop?b('exitLand','离开田地','ArrowRight','prime'):bundle?
  b('bale/keep','入棚 '+bundle.yield+' 份','Warehouse','prime',f.hay+bundle.yield>60)+
  b('bale/sell','卖给合作社 $'+haySale(bundle),'Coins')+b('bale/later','稍后','Clock'):
  low?b('go/gas','去加油','Fuel','hot'):b('blade',u.low?'抬起割台':'放下割台','ArrowDownToLine',u.low?'':'hot')+
  b('align/'+u.row,'回垄头','RotateCcw')+b('go/garden','菜园','Leaf');
 const hint=bundle?'留作日粮或卖给镇上':'W / S 前后　A / D 转向　空格升降割台';
 paint('landDock','<div class="driver-tools glass"><div><b>'+text+'</b><small class="key-help">'+hint+'</small><small class="pad-help">'+(bundle?hint:'左摇杆驾驶 · 点左上编号对垄')+'</small></div><div class="land-tools">'+tools+'</div></div>');
}

export function landFrame(app){
 const {game:s,world:w}=app,u=app.ranch.land;
 if(u?.hands)return patchFrame(app);
 if(!u||!el('landDock'))return;
 set('farmTime',clock(s.minute)+' · '+weatherTable[s.weather].name);
 if(u.kind==='garden')gardenUI(s,u,w);
 else tractorUI(s,u,w);
}
export function landMove(app,move,dt,now){
 const w=app.world,u=app.ranch.land;
 if(u.hands)return patchMove(app,dt);
 if(u.kind!=='tractor')return;
 const cmd=mowerStep(u,app.game,move,dt,now);
 w.person.set(u.x,.01,u.z);w.yaw=u.yaw;
 if(cmd)app.do(cmd);
}
export function notifyLand(app,before,after){
 const u=app.ranch.land;
 if(!u)return;
 if(u.kind==='tractor'){
  const found=after.rows.findIndex((v,i)=>v.mask===finished&&before.rows[i].mask!==finished&&i===u.row);
  if(found>=0){u.showBundle=found;u.speed=0;u.low=false;app.audio.fx('bell')}
  else if(u.showBundle>=0&&after.rows[u.showBundle]?.mask!==finished){
   u.showBundle=-1;u.low=false;app.resetKeys();
  }
 }
 landFrame(app);
}
export function landAction(app,op,id){
 const u=app.ranch.land,s=app.game;
 if(u.hands)return patchClick(app,op,id);
 if(op==='exitLand'){
  app.ranch.land=null;
  app.world.travel(u.kind==='garden'?'garden':'farm');app.draw();return;
 }
 if(op==='align'&&u.kind==='tractor'){
  const row=s.farm.rows[+id];if(!row)return;
  if(row.mask===finished){faceBundle(u,s,+id);app.resetKeys()}
  else if(!pastureReady(row))return app.toast('草长到 70% 就能收割，满 100% 收得更多');
  else {alignRow(u,+id);u.showBundle=-1;app.resetKeys()}
 }
 if(op==='mowView'&&u.kind==='tractor')u.wide=!u.wide;
 if(op==='blade'&&u.kind==='tractor'&&u.showBundle<0){
  u.low=!u.low;app.audio.fx('lower');
 }
 if(op==='bale'&&u.kind==='tractor'&&u.showBundle>=0){
  if(id==='later')u.showBundle=-1;
  else return app.do({op,i:u.showBundle,task:id});
 }
 if(u.kind==='garden'){
  if(op==='bed'&&s.farm.beds[+id])u.i=+id;
  const i=u.i;
  if(op==='resetBed')return app.do({op,i});
  if(op==='resumePatch'&&s.farm.beds[i].hands)return beginPatch(app,resumeTask(s.farm.beds[i],i));
  if(op==='sow')return beginPatch(app,{op:'plant',i,id});
  if(op==='crop')return beginPatch(app,{op:'pickCrop',i,task:id});
  if(op==='gardenFood')return beginPatch(app,{op:'compost',i});
  if(op==='gardenWater')return beginPatch(app,{op:'waterBed',i});
 }
 landFrame(app);
}
export function landKey(app,code){
 const u=app.ranch.land,tractor=u.kind==='tractor';
 if(u.hands){
  if(/^Digit[1-6]$/.test(code))return 'patchChoose/'+(Number(code.at(-1))-1);
  if(code==='Space'||code==='KeyE')return 'patchDo';
  if(code==='KeyH')return 'guide';
  return;
 }
 if(code==='KeyM')return 'map';
 if(code==='KeyH')return 'guide';
 if(/^Digit[1-6]$/.test(code)){
  const i=+code.at(-1)-1;
  return tractor?i<4?'align/'+i:null:'bed/'+i;
 }
 if(tractor){
  if(code==='KeyV')return 'mowView';
  if(code==='Space'||code==='KeyE')return u.showBundle<0?'blade':'bale/keep';
 }else if(code==='Space'||code==='KeyE'){
  const bed=app.game.farm.beds[u.i];
  return bed.hands?'resumePatch':!bed.crop?'sow/lettuce':bedReady(bed)?'crop/store':'gardenWater';
 }
}
// Hit testing uses the same projected garden as the WebGL camera. The
// raised tags remain actual buttons for keyboards and small displays.
export function gardenHit(app,nx,ny){
 let best=1,selected=-1;
 const w=app.world;
 for(let i=0;i<6;i++){
  const [x,z]=gardenAt(i),p=w.project(x,.47,z),narrow=w.camera.aspect<.82;
  const right=narrow?w.project(x,.47,z-1.18):w.project(x+1.42,.47,z);
  const bottom=narrow?w.project(x+1.42,.47,z):w.project(x,.47,z+1.18);
  if(!p||!right||!bottom)continue;
  const d=Math.max(Math.abs(((nx+1)*.5-p.x)/(right.x-p.x)),Math.abs(((1-ny)*.5-p.y)/(bottom.y-p.y)));
  if(d<best){best=d;selected=i}
 }
 return selected;
}
