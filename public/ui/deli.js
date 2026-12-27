import {cuts,breeds,styles,sum,clamp} from '../core/catalog.js';
import {siblings} from '../core/herd.js';
import {kgCost} from '../core/accounts.js';
import {cutting,millResult,mold,packCount,rangeOf,targetGrip,trims,byStock,divide,grossWeight} from '../core/prep.js';
import {convoys,quoteGroup} from '../core/catering.js';
import {cash} from './ledger.js';
import {stationIndex} from '../core/prep.js';
import {knifePlan,uniformity,millPlan,teeth} from '../core/handwork.js';
import {handGestures,handAction} from './hands.js';
import {button as b,esc,ico,title,row,tip,metric,money,kv,field,opt,tabs,set} from './kit.js';
const values=Object.values;
const bar=(...items)=>'<div class="bar">'+items.join('')+'</div>';
const stats=(...items)=>'<div class="numbers">'+items.join('')+'</div>';
const slider=(id,min,max,step,v,label)=>'<input type="range" id="'+id+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'">';
const name=(id,text)=>'<b id="'+id+'">'+text+'</b>';
const scoop=(id,heading,value,control)=>'<label class="prep-control"><span>'+heading+name(id,value)+'</span>'+control+'</label>';
const metal=(id,text)=>'<div class="deli-label"><i></i><span>'+text+'</span><b>'+id+'</b></div>';
const modes=['分切','绞制','称重','成型','装盘'];
const stepNumber=s=>stationIndex(s.prep);
const stamp=(s,u)=>{
 const i=stepNumber(s);
 return '<div class="process">'+modes.map((label,j)=>'<span class="'+(i===j?'here':i>j?'done':'')+'"><i>'+(i>j?'✓':j+1)+'</i>'+label+'</span>').join('')+'</div>';
};
export function initPrep(){
 return {grams:1400,recipe:null,batch:null,trim:'whole',blend:'stock',mill:6,passes:1,shape:'house',portions:10,mass:140,grip:42,
  orderN:8,groupTray:null,customName:'',millID:''};
}
function material(s,u){
 const b=s.cuts.find(b=>b.id===u.batch)||s.cuts[0];
 if(!b)return;
 if(u.batch!==b.id){u.batch=b.id;u.grams=Math.min(1400,Math.max(sum(b.parts),90))}
 u.grams=clamp(u.grams,90,Math.min(8400,Math.max(90,sum(b.parts))));
 if(u.blend==='stock')u.recipe=byStock(b);
 u.recipe??=structuredClone(s.recipes[0]);return b;
}
const cuttingOrder=u=>({op:'trim',id:u.batch,task:u.trim,value:u.blend==='stock',recipe:u.recipe,grams:u.grams,style:u.shape});
function recipeBook(s,u,m){
 const r=u.recipe;
 return field('配方本','<select id="formula">'+opt('-1','自定义',-1)+s.recipes.map((v,i)=>opt(i,v.name,v.name===r.name?i:-1)).join('')+'</select>')+
  field('配方名','<input id="recipeName" maxlength="14" value="'+esc(r.name)+'">')+
  title('部位占比',name('mixSum',sum(r.mix)+'%')+'　需用 / 库存')+
  '<div class="mixes">'+values(cuts).map((cut,i)=>'<label><b>'+cut.name+'</b>'+slider('mix'+i,0,i===5?18:100,1,r.mix[i],cut.name)+
     name('cut'+i,r.mix[i]+'%')+'<small id="want'+i+'">'+m.parts[i]+' g</small></label>').join('')+'</div>'+
  bar(b('balance','自动配平','Scale','tiny'),b('remaining','按库存重配','Boxes','tiny'))+
  field('默认孔径　'+name('mm',r.grind+' mm'),slider('grind',3,10,1,r.grind,'绞盘孔径'))+
  b('keepRecipe','存入配方本','NotebookPen','slim full');
}
function split(s,u){
 const m=material(s,u);
 if(!m)return tip('冷藏柜没有鲜肉。优先取回代冻仓的自养肉，或查看出栏计划。','Snowflake')+
  bar(b('coldTab/vault','查看代冻仓','Boxes'),b('coldTab/plan','供需推算','Calculator'));
 const max=Math.max(90,Math.min(8400,sum(m.parts)));
 return field('鲜肉来源','<select id="grindBatch">'+s.cuts.map(x=>opt(x.id,x.id+' · '+x.source+' · '+sum(x.parts)+' g',m.id)).join('')+'</select>')+
  '<div class="cut-yield">'+field('准备做什么','<select id="targetStyle">'+values(styles).map(it=>opt(it.id,it.name+' · '+it.g+' g',u.shape)).join('')+'</select>')+
  bar(...[2,4,8,16,32].map(n=>b('prepQty/'+n,n+' 块','','tiny',grossWeight(u.shape,n,u.trim)>max)),b('stockBook','牛肉账','','tiny'))+
  '<p id="leftAfter"></p></div>'+
  metal(m.id,breeds[m.breed].name+' · '+cash(kgCost(m))+' / kg · 熟成 '+m.age+' 天')+
  tabs({stock:'按库存配肉',custom:'自定义配方'},u.blend,'blend')+
  (u.blend==='stock'?'<div class="cut-chart">'+values(cuts).map((v,i)=>'<span><i class="swatch c'+i+'"></i>'+v.name+name('cutW'+i,'')+'</span>').join('')+'</div>':recipeBook(s,u,m))+
  scoop('grams','下刀重量',u.grams+' g',slider('gramsSlider',90,max,1,u.grams,'分切重量'))+
  bar(...[700,1120,1400,2800,5600,8400].filter(g=>g<=max).map(g=>b('portion/'+g,g+'','','tiny')),b('portion/'+max,'整盘','','tiny'))+
  title('修整方式','修掉的重量计入每块成本')+tabs(Object.fromEntries(Object.entries(trims).map(([id,v])=>[id,v.name])),u.trim,'trimMode')+
  '<p class="caption">'+trims[u.trim].info+'。</p>'+tip('<span id="mixName"></span>','Scale');
}
const meter=(n,total,txt)=>'<div class="batch-meter"><div><span>'+txt+'</span><b>'+n+' / '+total+'</b></div><div>'+Array.from({length:total},(_,i)=>'<i class="'+(i<n?'filled':'')+'"></i>').join('')+'</div></div>';
function knife(w){
 const k=knifePlan(w),vertical=k.axis==='x',even=uniformity(w);
 return title(vertical?'顺刀切条':'横刀切丁',k.cols+' 列 × '+k.rows+' 排')+
  stats(metric('净肉',w.lot.grams+' g'),metric('修去',w.scrap+' g'),metric('均匀度',k.done?even+'%':'—'))+
  meter(k.done,k.total,'已完成刀数')+
  '<div class="hand-note"><b>'+ico(vertical?'ArrowDownToLine':'ArrowRight')+(vertical?'压住金线，从上往下划':'沿金线从左往右划')+'</b><p>划过肉面再松手。刀口会留在你实际划过的位置。</p></div>'+
  kv('已切成',(w.knife.x.length+1)*(w.knife.z.length+1)+' 块')+
  kv('取料部位',w.take.filter(Boolean).length+' 种 · '+trims[w.trim].name)+
  tip('切得均匀，绞出的肉馅更嫩。可用空格键逐刀落刀。每一刀都能保存，队友也能接着切。','Beef');
}
function mill(s,u,w){
 const l=w.lot;
 if(u.millID!==l.id){u.millID=l.id;u.mill=l.grind;u.passes=1}
 const p=millPlan(w);
 if(w.crank){
  const turn=p.loaded?p.turns%teeth:teeth;
  return title('手摇冷绞',p.mesh+' mm · 第 '+p.pass+' / '+p.passes+' 遍')+
   stats(metric('待投入',p.remaining+' g'),metric('料斗内',p.inHopper+' g'),metric('已绞出',p.milled+' g'))+
   meter(p.turns,teeth*p.total,'摇柄行程 · 每勺一圈')+
   '<div class="hand-note"><b>'+ico(p.loaded?'RotateCw':'ArrowUpFromLine')+
   (p.loaded?'抓住木柄，顺时针摇动':'从左侧托盘取 '+p.next+' g')+'</b><p>'+
   (p.loaded?'绕轮心画圈，松开就停。也可点按下方按钮或空格，每次转 ¼ 圈。':p.pass>1&&p.portion===1?'第一遍已完成，把肉馅重新放进料斗复绞。':'拖到上方料斗，或直接点肉盘。')+'</p></div>'+
   (p.loaded?b('millView',u.fullMill?'近看出料':'查看整机','Camera','slim full'):'')+
   kv('本遍进度',p.milled+' / '+l.grams+' g')+kv('当前勺次',p.portion+' / '+p.scoops)+
   kv('本勺手轮',p.loaded?turn+' / 4':'等待投料')+kv('刀工均匀度',l.even==null?'—':l.even+'%')+
   tip('料斗空了按 E 投下一勺。绞完最后一圈后移到电子秤。','Hand');
 }
 return title('装入手摇绞肉机',l.even!=null?'刀工 '+l.even+'%':trims[w.trim].name)+
  stats(metric('净肉',l.grams+' g'),metric('修去',w.scrap+' g'),metric('含脂',l.fat+'%'))+
  scoop('meshSize','绞盘孔径',u.mill+' mm',slider('mesh',3,10,1,u.mill,'绞盘孔径'))+
  bar(...[4,6,8].map((v,i)=>b('meshPreset/'+v,['细绞 4','经典 6','粗绞 8'][i]+' mm','','slim')))+
  title('绞制次数')+tabs({1:'一遍 · 颗粒分明',2:'两遍 · 更细密'},String(u.passes),'passes')+
  tip('<span id="millNote"></span>','Beef')+
  '<p class="caption">先选绞盘，再把左侧的肉拖到料斗。每遍 '+p.scoops+' 勺。复绞更细，细孔会损失更多肉汁。</p>';
}
function scale(u,w){
 const l=w.lot;
 // A tray may have been resumed on another device or cut by a teammate.
 const key=l.id+'/'+l.grams;
 if(u.onScale!==key){
  u.onScale=key;u.shape=w.plan||u.shape;
  u.mass=styles[u.shape].g;u.grip=targetGrip(u.shape);
  u.portions=Math.floor(l.grams/u.mass);
 }
 const [lo,hi]=rangeOf(u.shape);
 u.mass=clamp(u.mass,lo,hi);
 const max=Math.floor(l.grams/u.mass);
 u.portions=clamp(u.portions,1,Math.min(60,Math.max(1,max)));
 return title('称一盘生坯','剩 '+l.grams+' g')+
  field('成品做法','<select id="shape">'+values(styles).map(v=>opt(v.id,v.name+' · '+v.g+' g',u.shape)).join('')+'</select>')+
  '<p class="caption">'+styles[u.shape].info+'。</p>'+
  scoop('weightLabel','每份重量',u.mass+' g',slider('mass',lo,hi,1,u.mass,'每份重量'))+
  bar(b('adjust/-1','减 1 g','Minus','slim'),b('adjust/0','标准分量','Scale','slim'),b('adjust/1','加 1 g','Plus','slim'))+
  scoop('countLabel','托盘份数',u.portions+' 份',slider('qty',1,Math.max(1,Math.min(60,max)),1,u.portions,'生坯份数'))+
  bar(...[1,4,8,16,32,48].filter(n=>n<=max).map(n=>b('qty/'+n,n+' 份','','tiny')),b('qty/60','装满','','tiny'))+
  tip('<span id="weightNote"></span>','Scale')+
  b('packLoose','剩下的全部散装 · 下锅时定做法','Package','full slim');
}
function shape(u,w){
 const {style,g,n}=w.weight,pressed=styles[style].press;
 return title(pressed?'松团成球':'手工压模',styles[style].name+' × '+n)+
  stats(metric('每份',g+' g'),metric('当前厚度',name('heightNote','—')),metric('含脂',w.lot.fat+'%'))+
  scoop('gripLabel','成型压力',u.grip+'%',slider('grip',0,100,1,u.grip,'成型压力'))+
  bar(...[18,42,64,90].map((v,i)=>b('gripTo/'+v,['松团','手拍','封边','紧压'][i],'','slim')))+
  tip('<span id="gripNote"></span>','Hand')+
  '<p class="caption">'+(pressed?'先轻轻拢起来，保留空气。下锅后再用铲背压出薄边。':'拉动压力滑块，观察肉饼的形状。越紧实的肉饼失汁越多，厚度也会影响煎制。')+'</p>'+
  b('reshape','返回电子秤','Undo2','full slim');
}
function tray(w){
 const f=w.form,l=w.lot,n=w.weight.n,grams=f.g*n;
 return title('核对托盘','冷藏有效期含今天')+
  '<div class="tray-tag"><small>SUNSET RANGE　/　'+esc(l.batch)+'</small><h2>'+styles[f.style].name+' × '+n+'</h2>'+
  kv('来源',esc(l.source))+kv('每块重量 / 厚度',f.g+' g / '+f.mm+' mm')+kv('含脂 / 绞盘',l.fat+'% / '+l.grind+' mm × '+l.passes)+
  kv('托盘净重',grams+' g')+kv('单块肉料成本',cash(kgCost(l)*(l.grams-grams<90?l.grams/n:f.g)/1000))+
  kv('保鲜',l.fresh+' 天')+'<div class="bars"></div></div>'+
  tip(l.grams===grams?'装盘后自动上架，供顾客点单。':l.grams-grams<90?'剩下 '+(l.grams-grams)+' g 不足一份，计入碎料。':'余下 '+(l.grams-grams)+' g 可以再做另一盘，或作为散绞肉上架。','PackageCheck')+
  b('reshape','重新称重与成型','Undo2','full slim');
}

export function grinder(s,u){
 const w=s.prep;
 return stamp(s,u)+(w?metal(w.lot.batch,esc(w.lot.source)+' · '+esc(w.lot.name)):'')+
  (!w?split(s,u):w.step==='slicing'?knife(w):stationIndex(w)===1?mill(s,u,w):w.step==='ground'?scale(u,w):w.step==='weighed'?shape(u,w):tray(w));
}
export function prepFoot(s,u){
 if(!s.prep&&!s.cuts.length)return b('go/cold','去冷库','Snowflake','prime');
 if(s.lots.length>=14)return b('go/start','冷藏格已满，去排班','Store','prime');
 const i=stepNumber(s),op=['trim','mill','weigh','form','pack'][i];
 if(s.prep?.step==='slicing')return b('knife','落一刀','Beef','prime');
 if(s.prep?.step==='milling')return millPlan(s.prep).loaded?b('crank','摇 ¼ 圈','RotateCw','prime'):b('loadHopper','投下一勺','ArrowUpFromLine','prime');
 return b(op,['取肉上砧板','投入第一勺','分份上秤','完成成型','冷藏上架'][i],['Beef','ArrowUpFromLine','Scale','Hand','PackageCheck'][i],'prime');
}
export function refreshGrind(s,u){
 const w=s.prep;
 if(!w){
  const m=material(s,u);if(!m)return;
  const r=u.recipe,p=cutting(s,cuttingOrder(u));
  const total=sum(r.mix),take=p.take||divide(r.mix,u.grams);
  set('grams',u.grams+' g');set('mixSum',total+'%');set('mm',r.grind+' mm');
  const g=styles[u.shape].g,portions=Math.floor((p.lot?.grams||0)/g);
  set('leftAfter',p.error?'本包鲜肉 '+sum(m.parts)+' g':'本盘 '+portions+' 块 × '+g+' g，余 '+(p.lot.grams%g)+' g · 原包还剩 '+(sum(m.parts)-u.grams)+' g');
  set('mixName',s.lots.length>=14?'冷藏格已满，先用掉一些肉饼或肉馅。':p.error||'净重 '+p.lot.grams+' g · '+styles[u.shape].name+' '+portions+' 块 · 含脂 '+p.lot.fat+'% · '+p.minutes+' 分钟');
  r.mix.forEach((n,i)=>{
   set('cut'+i,n+'%');set('want'+i,take[i]+' / '+m.parts[i]+' g');set('cutW'+i,take[i]+'g');
   document.getElementById('want'+i)?.classList.toggle('negative',m.parts[i]<take[i]);
  });
  document.getElementById('mixSum')?.classList.toggle('negative',total!==100);
  document.getElementById('mixName')?.classList.toggle('negative',!!p.error);
  return;
 }
 if(w.step==='cut'){
  const l=millResult(w.lot,u.mill,u.passes);
  set('meshSize',u.mill+' mm');
  set('millNote','预估嫩度 '+l.tender+' · 多汁 '+l.juice+' · 品质 '+l.quality+' / 100');
 }else if(w.step==='ground'){
  const max=Math.min(60,Math.floor(w.lot.grams/u.mass)),qty=document.getElementById('qty');
  u.portions=clamp(u.portions,1,Math.max(1,max));
  if(qty){qty.max=Math.max(1,max);qty.value=u.portions}
  set('weightLabel',u.mass+' g');set('countLabel',u.portions+' 份');
  const heel=w.lot.grams-u.mass*u.portions;
  const finalBin=s.lots.length===13&&heel>=90;
  const rest=heel>0&&heel<90?'余 '+heel+' g 计入碎料':heel>0?'余 '+heel+' g 可再称一盘':'整盘用完';
  set('weightNote',finalBin?'只剩一个冷藏格，请整盘称完或选择全部散装。':max?'本盘 '+u.mass*u.portions+' g · 单块牛肉 '+cash(kgCost(w.lot)*u.mass/1000)+' · '+rest:'不够一份，请换小规格或散装。');
 }else if(w.step==='weighed'){
  const {style,g}=w.weight,f=mold(style,g,u.grip);
  set('gripLabel',u.grip+'%');set('heightNote',f.mm+' mm');
  set('gripNote',f.penalty?u.grip>targetGrip(style)?'肉粒挤压紧密，口感偏实。':'边缘松散，翻面时不易保持形状。':'纹理疏松，边缘能保持形状。');
 }
}
export function balance(weights){
 const res=weights.map(x=>Math.max(0,x)),t=sum(res)||1;
 const fat=Math.min(18,Math.round(res[5]*100/t));
 if(!sum(res.slice(0,5)))return [100-fat,0,0,0,0,fat];
 return [...divide(res.slice(0,5),100-fat),fat];
}
export function deliInput(s,u,id,v){
 if(id==='grindBatch'){u.targetN=null;u.batch=v;u.grams=Math.min(1400,sum(s.cuts.find(b=>b.id===v).parts));return 'reload'}
 if(id==='formula'){if(v!=='-1')u.recipe=structuredClone(s.recipes[Number(v)]);return 'reload'}
 if(id==='shape'||id==='targetStyle'){
  u.shape=v;u.mass=styles[v].g;u.grip=targetGrip(v);
  if(id==='targetStyle'&&u.targetN){
   const need=grossWeight(v,u.targetN,u.trim),max=Math.min(8400,sum(material(s,u).parts));
   u.grams=Math.min(need,max);if(need>max)u.targetN=null;
  }
  u.portions=clamp(Math.floor((s.prep?.lot.grams??u.grams)/u.mass),1,60);
  return 'reload';
 }
 if(id==='groupTray'){u.groupTray=v;return 'reload'}
 if(/^mix[0-5]$/.test(id))u.recipe.mix[Number(id[3])]=Number(v);
 else if(id==='grind')u.recipe.grind=Number(v);
 else if(id==='recipeName')u.recipe.name=v;
 else if(id==='gramsSlider'){u.grams=Number(v);u.targetN=null}
 else if(id==='mesh')u.mill=Number(v);
 else if(id==='mass')u.mass=Number(v);
 else if(id==='qty')u.portions=Number(v);
 else if(id==='grip')u.grip=Number(v);
 else return;
 refreshGrind(s,u);
}
export function deliCommand(app,op,id){
 const {game:s,ranch:u}=app;
 const act=(a,msg)=>app.do(a,msg);
 switch(op){
  case 'balance':u.recipe.mix=balance(u.recipe.mix);break;
  case 'remaining':u.blend='stock';break;
  case 'blend':u.blend=id;if(id==='custom')u.recipe=structuredClone(s.recipes[0]);break;
  case 'prepQty':{
   const g=styles[u.shape].g,n=Number(id);
   const grams=grossWeight(u.shape,n,u.trim);
   if(grams>Math.min(8400,sum(material(s,u).parts)))return app.toast('计入修整后原料不够，请减少块数',true);
   u.targetN=n;u.grams=grams;u.portions=n;u.mass=g;u.grip=targetGrip(u.shape);break;
  }
  case 'portion':u.targetN=null;u.grams=+id;break;
  case 'millView':u.fullMill=!u.fullMill;break;
  case 'meshPreset':u.mill=+id;break;
  case 'passes':u.passes=+id;break;
  case 'gripTo':u.grip=+id;break;
  case 'adjust':u.mass=Number(id)?u.mass+Number(id):styles[u.shape].g;break;
  case 'qty':u.portions=+id;break;
  case 'trimMode':
   if(u.targetN){
    const grams=grossWeight(u.shape,u.targetN,id);
    if(grams>Math.min(8400,sum(material(s,u).parts)))return app.toast('计入修整后原料不够，请减少块数',true);
    u.grams=grams;
   }
   u.trim=id;break;
  case 'keepRecipe':return act({op:'saveRecipe',recipe:u.recipe},'已收入配方本');
  case 'trim':u.targetN=null;return act(cuttingOrder(u));
  case 'knife':case 'mill':case 'loadHopper':case 'crank':return handAction(app,op);
  case 'weigh':return act({op,i:u.portions,style:u.shape,grams:u.mass},'分份上秤完成');
  case 'form':return act({op,value:u.grip},'成型完成，请核对标签');
  case 'reshape':return act({op});
  case 'packLoose':case 'pack':return act({op},'新鲜肉饼与肉馅已入柜');
  case 'groupSize':u.orderN=Number(id);break;
  case 'planBatch':{
   if(s.prep){app.go('prep');return app.toast('先完成制饼台上的这批肉，再按团餐备货')}
   const style=id||'house';
   u.targetN=u.orderN;u.grams=u.orderN*styles[style].g;u.trim='whole';u.blend='stock';
   u.shape=style;u.mass=styles[style].g;u.portions=u.orderN;u.grip=targetGrip(style);
   const fits=s.cuts.filter(x=>sum(x.parts)>=u.grams).sort((a,b)=>a.fresh-b.fresh);
   if(fits.length){u.batch=fits[0].id;return app.go('prep')}
   if(s.cuts.some(x=>sum(siblings(s,x).map(b=>sum(b.parts)))>=u.grams)){
    u.cold='chill';app.go('cold');return app.toast('合并同批鲜肉后，就能备足整盘。');
   }
   const box=s.freezer.find(x=>x.grams>=u.grams);
   if(box){
    const grams=u.grams;
    return app.confirm('按团餐取回自养牛肉',box.source+' · 本次取回 '+grams+' g，需 100 分钟。取回后再点「备'+(style==='house'?'经典':'薄脆')+'」即可按单制饼。',()=>act({op:'thaw',id:box.id,grams},'已到货，点击备料开始制饼'));
   }
   u.cold=s.freezer.length?'vault':'plan';app.go('cold');return app.toast('同批鲜肉不足 '+u.grams+' g，试试减少份数或取回同批冻肉。',true);
  }
  case 'convoy':return act({op,id:u.groupTray,i:+id},+id?'团餐已排在第一桌，开门时付协作费':'预订已取消');
  default:return;
 }
 app.redraw(!['blend'].includes(op));
}
export function convoy(s,u,net){
 const g=s.today.group;
 if(g)return '<div class="crew-job">'+title('首桌 · '+esc(g.name),g.n+' 份 / '+money(g.price))+
  '<p>用 '+esc(g.lot)+' 做给领队。开店时预扣 '+money(g.fee)+' 和 '+(g.n-1)+' 块肉饼，配齐小票且 75 分验收。'+(net?'领队可另点套餐，配餐另计。':'')+'</p>'+
  b('convoy/0','取消团餐','','slim full',!!net?.seat)+'</div>';
 const trays=s.lots.filter(l=>l.fresh>0&&packCount(l)&&['house','smash'].includes(l.form.style));
 const l=trays.find(v=>v.id===u.groupTray)||trays.find(l=>packCount(l)>=u.orderN)||trays[0];
 u.groupTray=l?.id;
 const job=convoys.find(x=>x.n===u.orderN),q=quoteGroup(s,l,job.n);
 return '<div class="crew-job">'+title('可选团餐 · '+job.name,'按一份样品验收')+
  bar(...convoys.map(x=>b('groupSize/'+x.n,x.n+' 份',s.rep<x.rep?'Lock':'',x.n===job.n?'selected slim':'slim')))+
  (job.rep>s.rep?tip('名气达到 '+job.rep+' 后可以接单。','Lock'):
   (l?field('选托盘','<select id="groupTray">'+trays.map(v=>opt(v.id,v.id+' · '+styles[v.form.style].name+' × '+packCount(v),u.groupTray)).join('')+'</select>'):'')+
   (q.error?'<p class="caption">'+q.error+'。做满一盘 '+job.n+' 份，每块误差不超过 5 g。</p>'+
    bar(b('planBatch/house','备经典 '+job.n*140+' g','Beef','slim'),b('planBatch/smash','备薄脆 '+job.n*90+' g','','slim')):
    '<p>预付协作费 '+money(q.fee)+'，含其余 '+(job.n-1)+' 份的配料、人工与包装。领队尝首份。漏配夹层、评分低于 75 或肉饼选错，整单无收入。</p>'+
    (net?'<p class="caption">领队另点的配餐单独计价，请伙伴一起备好。</p>':'')+kv('含牛肉的直接成本',cash(q.cost))+kv('验收通过预计毛利',cash(q.price-q.cost))+
    b('convoy/'+job.n,'预订首桌 · '+money(q.price),'Truck','full prime',!!net?.seat)))+'</div>';
}

export function surface(s){
 if(!s.prep&&!s.cuts.length)return '';
 const i=stepNumber(s),w=s.prep,loaded=i===1&&millPlan(w).loaded;
 const [hint,icon]=[
  [w?'沿金线划过肉面':'选好配方，取肉上砧板',w?'Hand':'Beef'],
  [loaded?'顺时针摇动木柄':'肉盘 → 料斗','Hand'],['左右拖动调克重，点秤分份','Scale'],
  ['向下拖动压模，松手定型','ArrowDownToLine'],['向上滑动托盘入柜','ArrowUpFromLine']
 ][i];
 const guides=!i&&w?'<i class="blade-path"></i>':i!==1?'':loaded?
  '<i class="wheel-guide"><em></em></i><i class="handle-guide"></i>':
  '<i class="load-guide">'+ico('Hand',19)+'取肉</i><i class="funnel-guide">'+ico('ArrowDownToLine',18)+'料斗</i>';
 return '<div class="prep-surface" data-step="'+i+'" data-work="'+(w?.step||'choose')+'">'+guides+'<div class="prep-prompt">'+ico(icon,18)+'<span>'+hint+'</span><i></i></div></div>';
}
// Gestures preview locally. Send only a complete action to the authority.
export function stationGestures(app,dispatch){
 handGestures(app,dispatch);
 let drag=null;
 const location=()=>app.overlay==='ranch'&&app.ranch.page==='prep'&&app.game?.state==='ranch';
 const clear=()=>{
  if(!drag)return;
  cancelAnimationFrame(drag.animation);
  drag.area.style.setProperty('--done','0%');drag=null;
 };
 function current(e){
  if(!drag||drag.id!==e.pointerId)return false;
  if(!location()||!drag.area.isConnected||stepNumber(app.game)!==drag.step){clear();return false}
  return true;
 }
 document.addEventListener('pointerdown',e=>{
  const area=e.target.closest('.prep-surface');
  if(!area||+area.dataset.step<2||drag||!location()||e.button!==0)return;
  e.preventDefault();area.setPointerCapture(e.pointerId);
  drag={area,step:+area.dataset.step,id:e.pointerId,x:e.clientX,y:e.clientY,time:performance.now(),mass:app.ranch.mass,progress:0};
 });
 document.addEventListener('pointermove',e=>{
  if(!current(e))return;
  const {area,x,y,step}=drag,u=app.ranch;
  const dx=e.clientX-x,dy=e.clientY-y;
  if(step===2||step===3){
   const input=document.getElementById(step===2?'mass':'grip');if(!input)return;
   input.value=step===2?drag.mass+Math.round(dx/9):Math.round(100*dy/Math.min(292,area.clientHeight*.61));
   app.input(input);drag.progress=step===2?Math.abs(dx):Number(input.value)/100;
  }
  if(step===4)drag.progress=clamp(-dy/(area.clientHeight*.25),0,1);
  if(step!==1&&step!==2)area.style.setProperty('--done',drag.progress*100+'%');
 });
 document.addEventListener('pointerup',e=>{
  if(!current(e))return;
  const {step,progress}=drag;clear();
  if(step===2&&progress<5)dispatch('weigh');
  if(step===3&&progress>=.04)dispatch('form');
  if(step===4&&progress>=.78)dispatch('pack');
 });
 for(const type of ['lostpointercapture','pointercancel'])document.addEventListener(type,e=>{if(drag?.id===e.pointerId)clear()});
 window.addEventListener('blur',clear);
}
