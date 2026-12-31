import {clothingGuard} from './wardrobe.js';
import {cleaningOps,utilityGuard} from './utility.js';
import {yardOps,yardGuard} from './yard.js';
import {barnOps,barnGuard,validGesture} from './barn.js';
import {streetLimit,countyNorth,countySouth} from './highway.js';
import {prepOps} from './prep.js';
import {fieldOps,plantOps} from './farm.js';
import {action,createSave,tick} from './life.js';
import {idName,one,has} from './catalog.js';
import {hotSides,isDrink,sideOps,sideRequests} from './sides.js';
import {releaseHerd,trailWords} from './pasture.js';
import {validSave,scalarTree} from './save.js';

// Shared rules for the independent WebSocket server and the VibeHub host.
// A room owns one farm. Player records contain no personal save or credential.
export const seats=4;
export const assignments={grill:'主煎台',fry:'炸炉',drink:'饮料',plate:'装配'};
export const calls=['我去巡栏','我带队放牧','我来补给','我负责绞肉','我来煎肉','我来炸配餐','我接饮料','我来装盘','可以出餐了','等我一下','准备开店','收到'];
export const spots={field:'围场',town:'七号街',farm:'农场',garden:'菜园',tractor:'割草',trail:'放牧',grill:'煎台',fry:'炸炉',drink:'饮料机',plate:'装配',office:'账房',barn:'牛舍',shed:'牛舍内',
 water:'水井',gas:'车库',road:'集市',prep:'制饼台',cold:'冷库',start:'菜单',sink:'清洁',house:'木屋',wardrobe:'换装',regulars:'看纪念柜',cook:'厨房',herd:'牛群',review:'读评价',report:'日报'};
const roomAlphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const roomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>roomAlphabet[n%roomAlphabet.length]).join('');
export const validCode=v=>typeof v==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(v);
const seatNumber=i=>Number.isInteger(i)&&i>=0&&i<seats;
const hostOnly=new Set(['air','nameTape','staff','recallCamp','invite','open','limit','sleep','closeDay','end','refuse','next','morning','stable','abandonTrail','silo','keep','contract','sellCut','sellFrozen','convoy','repay','restart','advance']);
const ranchOps=new Set(['soundwalk','air','nameTape','staff','recallCamp','visit','wear',...cleaningOps,...yardOps,...barnOps,...prepOps,...fieldOps,...trailWords,'packLunch','unpack','silo','invite','convoy','cow','chore','buy','keep','contract','source','stock','upgrade',
 'thaw','combine','repay','sellFrozen','saveRecipe','aging','sellCut','feature','menu','price','limit','advance','open','sleep']);
const panOps=new Set(['drop','transfer','flip','press','lid','lift','season','discard']);
const kitchenOps=new Set(['useCup',...panOps,...sideOps,'heat','probe','toast','takeToast','binToast','add','close','undo','clear','deliver','refuse','next','end']);
export const continuous=a=>a?.op==='pose'||a?.op==='lead'&&a.move===true;
const tally=()=>({trail:0,care:0,grill:0,sides:0,plated:0});
const crew=m=>m.players.flatMap((p,i)=>p?[i]:[]);
export function newRoom(seed=Date.now()>>>0){
 return {seed:seed>>>0,phase:'lobby',countdown:3,seq:0,revision:0,players:Array(seats).fill(null),
  result:null,game:null,call:null,seconds:0,tap:null};
}
function touch(m){m.seq++;m.revision++}
export function enter(m,i,name){
 if(m.phase!=='lobby'||!seatNumber(i)||m.players[i])return '房间已满或已经开工';
 if(typeof name!=='string')return '请输入昵称';
 const role=Object.keys(assignments).find(role=>!m.players.some(p=>p?.role===role))||'plate';
 m.players[i]={name:idName(name,12)||'牧场主 '+(i+1),ready:false,role,spot:'field',pose:null,work:tally()};
 touch(m);return '';
}
export function leave(m,i){
 if(!seatNumber(i)||!m.players[i])return;
 if(i===0){
  m.phase='closed';m.players.fill(null);m.game=null;touch(m);return;
 }
 m.players[i]=null;
 if(m.phase==='countdown'||m.phase==='lobby'){
  m.phase='lobby';m.countdown=3;
  for(const p of m.players)if(p)p.ready=false;
 }else{
  releaseHerd(m.game,i,0);
  if(m.tap===i){if(m.game.k?.cup)m.game.k.cup.running=false;m.tap=null}
 }
 touch(m);
}
function start(m){
 m.phase='playing';m.countdown=0;m.game=createSave(m.seed);
 for(const p of m.players)if(p)p.ready=false;
 touch(m);
}
function teamOrder(s){
 const t=s.ticket;if(!t||t.surprise&&!t.air)return;
 // Start with a complete combo, so even the first table can use all four stations.
 const choice=(list,offset)=>list.map((_,j)=>list[(offset+j)%list.length]).find(id=>s.stock[id]>0);
 const before=t.sides.length;
 const hot=choice(hotSides,(s.day+t.id-1)%hotSides.length);
 const cold=choice(['cola','lemon','orange','tea'],(s.day+t.id-1)%4);
 for(const [id,present] of [[hot,t.sides.some(x=>hotSides.includes(x))],[cold,t.sides.some(isDrink)]]){
  if(!id||present||t.sides.length>=3)continue;
  t.sides.push(id);Object.assign(t.extras,sideRequests([id],s.seed+291*t.id+s.day,s.day===1&&!t.id));
 }
 t.price+=Math.round((t.sides.length-before)*3.5*s.price);
 t.patience=Math.max(240,t.patience);
}
function dayEnd(m){
 const s=m.game,r=s.summary;
 if(!r||m.result?.day===r.day&&m.result?.run===(s.run||0))return;
 const score=r.scores.length?Math.round(r.scores.reduce((a,b)=>a+b,0)/r.scores.length):0;
 m.result={run:s.run||0,day:r.day,orders:r.scores.length,good:r.good,income:r.income,balance:r.balance,score,seconds:one(m.seconds),
  members:crew(m).map(i=>({seat:i,name:m.players[i].name,work:{...m.players[i].work}}))};
}
// The scope changes on every order and phase. Guards protect the actual
// object being edited, allowing a pour, a flip and a garnish to run concurrently.
function scope(s){
 return !s?'lobby':[s.run||0,s.day,s.state,s.outing?'trail':s.review?'review':'active',s.today.scores.length].join('/');
}
function guard(s,a){
 const k=s?.k,op=a.op;
 if(op==='soundwalk'){
  const m=s.today.mics?.[a.seat];
  return a.task==='mix'?s.today.recording?.source||'':[m?.serial,m?.closed].join('/');
 }
 if(op==='nameTape')return s.tapes?.[a.id]?.title||'';
 if(op==='air')return [s.today.radio?.id,s.today.radio?.rerun,s.today.letter?.id,s.today.group?.n].join('/');
 if(op==='staff'||op==='useCup')return [s.money,s.today.handRev,s.today.hands?.pip?.serial].join('/');
 if(!k){
  if(!s)return '';
  if(op==='muster'||op==='lead'&&a.id==='pressure'){
   const m=s.outing?.muster;
   return [m?.field,m?.at,m?.lead,!!m?.hands[a.seat],op==='muster'&&a.task==='bark'?m?.calls:''].join('/');
  }
  if(op==='escort'){
   const d=s.outing?.drive,e=d?.stops[d.passed];
   return [d?.id,d?.at,a.task==='dog'?e?.at:null,a.task==='dog'?e?.dog:null].join('/');
  }
  if(op==='nightPen'){
   const q=s.outing?.fold,h=q?.hands[a.seat];
   return [q?.id,q?.at,h?.i,h?.at,a.task==='peg'?q?.marks[a.i]:''].join('/');
  }
  if(op==='postNote')return s.today.porch||'';
  if(op==='windmill')return String(s.today.pipes?.[a.id]?.turns||0);
  if(op==='visit')return [s.today.invited,s.today.shared].join('/');
  if(op==='wear')return clothingGuard(s,a.seat);
  if(cleaningOps.has(op))return utilityGuard(s,a);
  if(yardOps.has(op))return yardGuard(s,a);
  if(barnOps.has(op))return barnGuard(s,a);
  if(op==='cow'&&a.task==='gate')return String(s.herd.find(c=>c.id===a.tag)?.field);
  if(op==='cow'&&a.task==='offer'){
   const c=s.herd.find(c=>c.id===a.tag);
   return [c?.fed,c?.field,c?.manger?.bites,!c?.fed&&!!s.farm.hay].join('/');
  }
  if(op==='packLunch'||op==='unpack')return [s.today.lunch?.id,!!s.today.lunch?.eaten].join('/');
  if(op==='picnic'||op==='enjoy'){
   const q=s.outing?.riders[a.seat]?.picnic;
   return [q?.since,q?.kind,!!s.today.lunch?.eaten].join('/');
  }
  if(op==='silo')return String(s.siloOn!==false);
  if(op==='keep')return String(!!s.herd.find(c=>c.id===a.tag)?.keep);
  if(op==='limit')return String(s.today.limit||0);
  if(op==='menu')return s.menu.join(',');
  if(op==='aging')return String(s.cuts.find(c=>c.id===a.id)?.aging);
  if(op==='mow')return [a.i,a.to,s.farm.rows[a.i]?.mask&(1<<a.to)].join('/');
  if(op==='bale')return JSON.stringify(s.farm.rows[a.i]);
  if(plantOps.has(op)){
   const b=s.farm.beds[a.i];
   return [b?.crop,b?.age,b?.wet,b?.rich,a.to,(b?.hands?.mask||0)&(1<<a.to)].join('/');
  }
  if(fieldOps.has(op))return JSON.stringify(s.farm.beds[a.i]);
  if(['slice','crank','loadHopper'].includes(op))return [s.prep?.lot.id,s.prep?.step,s.prep?.knife?.x.length,s.prep?.knife?.z.length,s.prep?.crank?.feeds].join('/');
  if(prepOps.has(op))return [s.serial,s.prep?.lot.id,s.prep?.step,s.prep?.lot.grams,s.prep?.weight?.g,s.prep?.weight?.n].join('/');
  if(op==='convoy'||op==='invite')return [s.today.group?.lot,s.today.group?.n,s.serial,JSON.stringify(s.today.letter)].join('/');
  if(op==='combine')return [s.serial,...s.cuts.map(b=>b.id+Number(b.aging))].join(',');
  if(['thaw','sellFrozen'].includes(op))return [s.serial,s.freezer.find(v=>v.id===a.id)?.grams].join(',');
  if(op==='repay')return [s.money,s.debt].join(',');
  if(['stock','source','buy','chore','upgrade','contract','sellCut'].includes(op))return [s.money,s.serial,s.nextTag,s.stock[a.id],s.feedStock,s.waterTank,s.barn,s.hygiene].join(',');
  if(op==='splitHerd'||op==='roundUp')return s.outing?.herd.map(v=>v.leader).join(',')??'';
  if(op==='stayCow'){
   const v=s.outing?.herd.find(v=>v.id===a.tag);
   return [v?.leader,!!v?.parked].join('/');
  }
  if(['searchCalf','soothe','showDam','reunite'].includes(op)){
   const q=s.outing?.seek;
   return [q?.at,q?.seat,q?.mode,q?.heard].join('/');
  }
  if(op==='greet'||op==='stroke'){
   const h=s.outing?.riders[a.seat]?.hello;
   return [h?.tag,h?.since,h?.n].join('/');
  }
  if(op==='cutCow')return String(s.outing?.riders[a.seat]?.cut?.tag??0);
  if(op==='barrel'){
   const q=s.outing?.riders[a.seat]?.race;
   return [q?.id,q?.at,q?.mode].join('/');
  }
  if(op==='saddle')return s.outing?.riders[a.seat]?.horse?.mode??'stay';
  if(op==='observe')return JSON.stringify(s.sightings?.[a.id]??null);
  if(op==='throwDisc')return String(s.outing?.dog.stats?.throws||0);
  if(op==='roam')return String(s.outing?.riders[a.seat]?.free);
  if(op==='waitHerd')return String(s.outing?.riders[a.seat]?.rest);
  return '';
 }
 const p=k.pans[a.i],f=k.fryer,c=k.cup;
 const plate=k.stack.map(x=>x.serial).join('.'),tray=k.sides.map(x=>x.serial).join('.');
 if(panOps.has(op))return [p?.serial,p?.flips,p?.lid,p?.pressed,p?.salt,p?.pepper,p?.onions,p?.cheese,op==='lift'?plate:''].join('/');
 if(['add','close','undo','takeToast'].includes(op))return plate;
 if(['deliver','clear'].includes(op))return plate+'/'+tray;
 if(['slideCup','ice','binCup','cap','pour'].includes(op))return [c?.serial,c?.type,c?.ice].join('/');
 if(['lower','raise','shake','sprinkle','takeSide','binSide'].includes(op))return [f?.serial,f?.down,f?.turns,f?.salt].join('/');
 if(op==='removeSide')return tray;
 return '';
}
export function intent(v,a){
 const clean={...a,seat:v.seat};
 return {...a,at:scope(v.game),guard:guard(v.game,clean)};
}
function permitted(s,a){
 if(a.op==='nameTape'&&(s.state==='report'||s.review))return true;
 if(s.state==='report')return a.op===(s.failed?'restart':'morning');
 if(s.state==='ranch')return ranchOps.has(a.op)&&!(a.op==='chore'&&a.id==='long');
 return s.state==='open'&&kitchenOps.has(a.op)&&(!s.review||['next','end'].includes(a.op));
}
const coords=(z,spot)=>Array.isArray(z)&&z.every(Number.isFinite)&&
 (z.length===4||spot==='shed'&&validGesture(z))&&Math.abs(z[0])<=streetLimit(z[0])&&z[1]>=countyNorth&&z[1]<=countySouth&&Math.abs(z[2])<7&&z[3]>=0&&z[3]<=2;
function addWork(p,a){
 if(a.op==='cow'||a.op==='chore'||cleaningOps.has(a.op)||yardOps.has(a.op)||barnOps.has(a.op)||fieldOps.has(a.op)||prepOps.has(a.op)&&a.op!=='reshape')p.work.care++;
 if(a.op==='nightPen'&&a.task==='hit'||['observe','reunite'].includes(a.op)||a.op==='windmill'&&a.task==='open')p.work.trail++;
 if(a.op==='lift')p.work.grill++;
 if(a.op==='cap'||a.op==='takeSide'||a.op==='side'&&!hotSides.includes(a.id)&&!isDrink(a.id))p.work.sides++;
 if(a.op==='close')p.work.plated++;
}
export function command(m,i,raw){
 const p=m.players[i];
 if(!seatNumber(i)||!p)return '尚未进入房间';
 if(!raw||typeof raw.op!=='string'||!scalarTree(raw))return '未知操作';
 const op=raw.op,s=m.game;
 if(op==='ready'&&m.phase==='lobby'){
  if(typeof raw.value!=='boolean')return '请选择准备状态';
  p.ready=raw.value;
  if(crew(m).length>=2&&m.players.every(v=>!v||v.ready)){m.phase='countdown';m.countdown=3}
  touch(m);return '';
 }
 if(op==='role'&&['lobby','playing'].includes(m.phase)&&has(assignments,raw.id)){
  p.role=raw.id;touch(m);return '';
 }
 if(m.phase!=='playing'||!s)return '请等待大家准备好';
 if(op==='call'&&Number.isInteger(raw.id)&&calls[raw.id]){
  m.call={seat:i,name:p.name,id:raw.id,seq:m.seq+1};touch(m);return '';
 }
 if(op==='spot'&&has(spots,raw.id)){
  if(p.spot!==raw.id){
   if(raw.id==='shed'||p.spot==='shed')p.pose=null;
   p.spot=raw.id;touch(m);
  }
  return '';
 }
 if(op==='pose'){
  if(s.state==='ranch'&&!s.outing&&(raw.indoor===undefined||raw.indoor===(p.spot==='shed'))&&coords(raw.value,p.spot)){p.pose=raw.value.slice();m.seq++}
  return '';
 }
 if(!permitted(s,raw))return '协作房里暂时不能这样操作';
 if(i!==0&&hostOnly.has(op))return '请让房主确认此步骤';
 if(raw.at!==scope(s)||raw.guard!==guard(s,{...raw,seat:i}))return '队友刚完成了操作，已同步最新状态';
 const a={op};
 if(raw.quick===true)a.quick=true;
 for(const k of ['value','i','to','x','z','serial','tag','grams','run','light','grill','id','task','style','lot','size','cut']){
  const v=raw[k];
  if(v===null||typeof v==='boolean'||Number.isFinite(v)||typeof v==='string'&&v.length<=56)a[k]=v;
 }
 if(op==='soundwalk'&&a.task==='finish'&&typeof raw.value==='string'&&raw.value.length===192)a.value=raw.value;
 if(op==='invite'){
  for(const key of ['title','bun','cheese','veg','sauce'])if(typeof raw[key]==='string'&&raw[key].length<=24)a[key]=raw[key];
  a.rerun=raw.rerun===true;
 }
 if(['trim','saveRecipe'].includes(op)){
  if(typeof raw.recipe?.name!=='string')return '请先填写配方';
  const {name,grind,mix}=raw.recipe;a.recipe={name,grind,mix};
 }
 if(op==='cow'&&a.task==='rename'&&typeof a.value!=='string')return '请填写名字';
 if(op==='lead'&&!s.outing)return '放牧已经结束';
 if(op==='cow'&&a.task==='check'&&a.tag!=='all'&&!Number.isSafeInteger(a.tag))return '请选择要巡检的牛';
 if(op==='deliver'&&s.ticket){
  const waiting=s.ticket.sides.filter(id=>!s.k.sides.some(it=>it.type===id));
  if(waiting.length&&!raw.partial)return '配餐尚未齐全，请等待队友或确认缺餐出餐';
 }
 if(op==='pour'&&s.k?.cup?.running&&m.tap!==i)return '队友正在接这杯饮料';
 if(op==='binCup'&&s.k?.cup?.running)return '先松开手柄';
 const startTime=s.k?.time,prior=s.state,staff=s.today.handRev;
 const escorts=op==='escort'&&s.outing?.drive?.phase==='arrived'&&s.outing.drive.crew;
 const helpers=op==='muster'&&a.task==='close'&&!s.today.penned&&s.outing?.muster?.hands;
 const err=action(s,a,i,crew(m));if(err)return err;
 if(escorts&&s.today.drive)escorts.forEach((h,j)=>{if(h)m.players[j].work.trail+=1+h.saves});
 if(helpers)helpers.forEach((h,j)=>{if(h)m.players[j].work.trail++});
 if(op==='lead'){m.seq++;return ''}
 if(op==='pour')m.tap=a.value?i:null;
 if(op==='turnout')for(const q of m.players)if(q){q.spot='trail';q.pose=null}
 if(['stable','abandonTrail'].includes(op)||op==='nightPen'&&a.task==='finish'){
  for(const q of m.players)if(q){q.spot='herd';q.pose=null}
 }
 if(['open','next'].includes(op)&&s.ticket){
  teamOrder(s);
  for(const q of m.players)if(q){q.spot=q.role;q.pose=null}
 }
 if(s.review||!s.k||s.k.time<startTime)m.tap=null;
 if(op==='morning'||op==='restart'){
  m.result=null;m.call=null;m.seconds=0;
  for(const q of m.players)if(q){q.work=tally();q.spot=s.outing?'trail':'field';q.pose=null}
 }
 addWork(p,a);
 if(s.state==='report'&&prior!=='report')dayEnd(m);
 touch(m);
 if(op==='open'||op==='next'||staff!==s.today.handRev)m.barrier=m.revision;
 return '';
}
export function advance(m,seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return;
 if(m.phase==='countdown'){
  m.countdown-=seconds;m.seq++;
  if(m.countdown>1e-6)return;
  seconds=Math.max(0,-m.countdown);start(m);
 }
 if(m.phase!=='playing'||m.game.review||m.game.state==='report')return;
 const s=m.game,was=scope(s),staff=s.today.handRev;
 // Record a feed and a drink once, for the player leading at that moment.
 // Gathering, trading animals and returning cannot re-earn a completed task.
 const herd=s.outing?.herd,done=v=>Number(v.ate)+Number(v.drank);
 const before=herd?.map(done);
 const resting=()=>s.outing?.riders.reduce((n,r)=>n+Number(!!r?.picnic?.kind),0);
 const hands=resting(),runs=s.today.barrels?.n;
 const finishes=s.outing?.riders.map(r=>r?.race?.mode==='finish');
 m.seconds+=seconds;tick(s,seconds);
 if(herd)for(let j=0;j<herd.length;j++){
  const v=herd[j];
  m.players[v.leader].work.trail+=done(v)-before[j];
 }
 if(!s.k?.cup?.running)m.tap=null;
 // A finished sip/bite is a discrete event including the shared supplies.
 if(herd&&s.today.barrels?.n!==runs)for(const [j,r] of s.outing.riders.entries()){
  if(r?.race?.mode==='finish'&&!finishes[j])m.players[j].work.trail++;
 }
 if(staff!==s.today.handRev){
  // A worker completed an action against shared inventory. Commit its
  // effects together with the pose, XP, and any changes to the ticket.
  touch(m);m.barrier=m.revision;
 }else if(was!==scope(s)||hands!==resting()||s.today.barrels?.n!==runs)touch(m);else m.seq++;
}
export function view(m,i){
 const {seq,revision,phase,players,game,result,call,tap}=m;
 return {seq,revision,phase,players,game,result,call,tap,seat:i,countdown:one(m.countdown)};
}
const count=n=>Number.isSafeInteger(n)&&n>=0;
const displayName=name=>typeof name==='string'&&name.length>0&&name.length<=12;
const worker=p=>displayName(p.name)&&Object.keys(tally()).every(k=>count(p.work?.[k]));
const person=p=>p===null||worker(p)&&typeof p.ready==='boolean'&&has(assignments,p.role)&&has(spots,p.spot)&&(!p.pose||coords(p.pose,p.spot));
function validResult(r,s){
 return r?.day===s.summary.day&&(r.run??0)===(s.run??0)&&Array.isArray(r.members)&&r.members.length>=1&&r.members.length<=seats&&
  r.members.every(p=>worker(p)&&seatNumber(p.seat))&&['orders','good','income','balance','score','seconds'].every(k=>Number.isFinite(r[k]));
}
export function isView(v){
 try{
  if(!seatNumber(v?.seat)||!count(v.seq)||!count(v.revision)||!scalarTree(v)||!Number.isFinite(v.countdown)||
    !Array.isArray(v.players)||v.players.length!==seats||!v.players.every(person)||!v.players[v.seat]||!v.players[0])return false;
  if(v.tap!=null&&!seatNumber(v.tap))return false;
  if(v.call&&(!count(v.call.seq)||!count(v.call.id)||!calls[v.call.id]||!displayName(v.call.name)||!seatNumber(v.call.seat)))return false;
  if(['lobby','countdown'].includes(v.phase))return !v.game&&!v.result;
  const s=v.game;
  return v.phase==='playing'&&validSave(s)&&!s.today.route&&!s.takeaway&&!s.awaitGuest&&s.state!=='tasting'&&
    (!s.outing||v.players.every((p,i)=>!!p===!!s.outing.riders[i]))&&
    (s.state==='report'?validResult(v.result,s):!v.result);
 }catch{return false}
}
