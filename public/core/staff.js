import {has,labels} from './catalog.js';
import {flow} from './accounts.js';
import {allowed} from './range.js';
import {barnReport,barnWork,barnTargets,workSpot,fixtures,barnBounds,barnOps,inReach} from './barn.js';
import {tend} from './herd.js';
import {taskAt,utilityWork} from './utility.js';
import {homeHerd} from './nightpen.js';
import {cupLevel,isDrink} from './sides.js';
import {operate} from './kitchen.js';

export const applicants={
 luz:{name:'露西',job:'牛舍护理员',place:'牛舍',icon:'Shovel',wage:14,color:'#9c5133',model:5,
  modes:{care:'护理全班',beds:'只换垫草',nursery:'饮水和喂奶'},
  bio:'我先照看留栏的小家伙，再推车换草。成牛的日粮留给你，免得它们没胃口出牧。',
  terms:'代乳料每犊 1 份，饮水每头 1 份。水不够就去打井水。换草可以积肥。'},
 cole:{name:'科尔',job:'随队牧工',place:'山谷牧道',icon:'Footprints',wage:12,color:'#31635a',model:2,
  modes:{patrol:'巡群与收尾',rear:'专守队尾'},
  bio:'我跟在牛群后面。掉队的我去接，麦粒就能空出鼻子找小牛了。你叫停的牛，我不会动。',
  terms:'出门后跟队。巡群时靠近并安抚每头牛一次，心情 +6、信任 +2。守队尾时专门跟着慢牛。'},
 pip:{name:'佩姬',job:'餐厅帮工',place:'餐厅水槽和饮料机',icon:'CupSoda',wage:18,color:'#785273',model:7,
  modes:{service:'洗碗和饮料',wash:'只洗餐具',drinks:'只接饮料'},
  bio:'你守好铁板。我来刷盘子，客人点的饮料就按小票接。你先拿的杯子我绝不抢。',
  terms:'开饮料台会向普通首桌推荐一杯。接单 4 秒后动手，按杯耗库存。有她上岗可省 $8 外包费，每桌再省 $2。'}
};
export const ids=Object.keys(applicants);
export const worked={milk:'喂奶',fillTrough:'饮足',pumpWell:'打水',fork:'铲垫料',tipCart:'倒肥',takeStraw:'取草',bedStall:'铺草',calm:'安抚',bring:'追回',wash:'洗盘',board:'洗台面',drink:'封杯'};
const kinds={luz:['milk','fillTrough','pumpWell','fork','tipCart','takeStraw','bedStall'],cole:['calm','bring'],pip:['wash','board','drink']};
export const staffAt=(s,id)=>s.today?.hands?.[id];
export const recordOf=(s,id)=>s.staff?.find(v=>v.id===id);
export const skill=(s,id)=>{
 const pts=recordOf(s,id)?.xp||0;
 return pts>=24?3:pts>=8?2:1;
};
const active=v=>v&&!v.paused;
const speed=(s,id)=>1+.135*(skill(s,id)-1);
export function tallyLine(v){
 return Object.entries(v.work).filter(([,n])=>n).map(([k,n])=>worked[k]+' × '+n).join('　')||'还没完工';
}
export const handChange=s=>{s.today.handRev=(s.today.handRev||0)+1};
export function credit(s,id,kind,amount=1,points=1){
 const v=staffAt(s,id),card=recordOf(s,id);
 v.work[kind]=(v.work[kind]||0)+amount;
 card.xp=Math.min(999999,card.xp+points);
 handChange(s);
}
export function manage(s,a,seat){
 if(seat!==0)return '请房主确认雇工和分工';
 const {id,task,value}=a;
 if(!has(applicants,id))return '这位帮手不在名单里';
 if(s.state!=='ranch'||s.today.route||s.minute>=1440)return '请在白天安排工作';
 const profile=applicants[id],v=staffAt(s,id);
 if(task==='hire'){
  if(v)return '今天已经签过这份工，不会重复扣款';
  if(s.outing)return '先带牛群回到牧场，再面试新帮手';
  if(s.minute>=1230)return '20:30 后停止招工，明早再来';
  const mode=value??Object.keys(profile.modes)[0];
  if(!has(profile.modes,mode))return '请选择有效分工';
  if(s.money<profile.wage)return '现金不够付今天的工钱';
  flow(s,'wages',-profile.wage);
  s.staff??=[];
  let card=recordOf(s,id);
  if(!card){card={id,days:0,xp:0};s.staff.push(card)}
  card.days++;
  const entry={wage:profile.wage,mode,joined:s.minute,paused:false,work:{}};
  if(id==='luz')Object.assign(entry,{x:-1.35,z:3.36,angle:Math.PI});
  if(id==='cole')entry.seen=[];
  if(id==='pip')Object.assign(entry,{wash:0,order:-1,serial:0,manual:false,poured:[]});
  (s.today.hands??={})[id]=entry;
 }else{
  if(!v)return '先签下今天的班次';
  if(task==='mode'&&has(profile.modes,value)){
   if(v.mode===value)return '已经是这项分工';
   v.mode=value;
   if(id==='luz')delete v.goal;
   if(id==='cole'&&s.outing?.helper)s.outing.helper.delay=0;
  }else if(task==='rest'||task==='resume'){
   if(v.paused===(task==='rest'))return '排班没有变化';
   v.paused=task==='rest';
  }else return '没有这项排班操作';
 }
 handChange(s);
 return '';
}

// A helper takes the same physical trip and submits the same guarded
// barn action as a human. Re-resolve targets before spending any material.
const milkCalf=s=>homeHerd(s).find(c=>c.age<3&&!c.fed&&!c.manger&&!s.outing?.herd.some(v=>v.id===c.id));
// Use the same assignment for the reminder on the HUD and for the work.
// A bottle already in the player's hands stays their responsibility.
export function coverage(s){
 const luz=staffAt(s,'luz'),pip=staffAt(s,'pip');
 const water=!!active(luz)&&luz.mode!=='beds';
 const milk=water?homeHerd(s).filter(c=>c.age<3&&!c.fed&&!c.manger).slice(0,s.feedStock):[];
 return {milk,water,beds:!!active(luz)&&luz.mode!=='nursery',wash:!!active(pip)&&pip.mode!=='drinks'};
}
// Opening before 17:00 advances the ranch clock. Preview the same
// actions without spending the real milk or changing the saved shift.
export function beforeService(s){
 if(s.minute>=1020||!active(staffAt(s,'luz')))return s;
 const preview=structuredClone(s);
 chores(preview,preview.today.hands.luz,1020-s.minute);
 return preview;
}
function nextBarn(s,v){
 const nurse=v.mode!=='beds',beds=v.mode!=='nursery';
 if(nurse){
  const calf=s.feedStock>=1&&milkCalf(s);
  if(calf)return {op:'milk',tag:calf.id,x:-4.91,z:1.46};
 }
 const r=barnReport(s);
 if(nurse&&r.thirst)return s.waterTank?fixtures.fillTrough:fixtures.pumpWell;
 if(!beds||r.next==='done')return null;
 const distance=t=>(v.x-t.x)**2+(v.z-t.z)**2;
 return barnTargets(s).filter(t=>t.op===r.next).sort((a,b)=>distance(a)-distance(b))[0];
}
function barnGoal(t,v){
 const dest=t.op==='milk'?{x:-4.08,z:1.46}:workSpot(t,v);
 const total=({fork:3.6,tipCart:3.4,takeStraw:2.4,bedStall:2.93,milk:5.8,fillTrough:3.55,pumpWell:2.84})[t.op];
 const angle=t.op==='milk'?-Math.PI/2:t.i==null?Math.PI:Math.atan2(t.x-dest.x,t.z-dest.z);
 const g={op:t.op,...dest,angle,total,left:total};
 if(t.i!=null)g.i=t.i;
 if(t.tag!=null)g.tag=t.tag;
 return g;
}
function finishBarn(s,v,g){
 if(g.op==='milk'){
  const c=milkCalf(s);
  if(c?.id!==g.tag||tend(s,c,'feed','hay'))return;
  s.today.fed++;credit(s,'luz','milk',1,2);
  return;
 }
 const p=barnTargets(s).find(t=>t.op===g.op&&t.i===g.i);
 if(!p||!inReach(p,v))return;
 const n=g.op==='fillTrough'?Math.min(4,s.waterTank,barnReport(s).thirst):1;
 const result=barnWork(s,{op:g.op,i:g.i,x:v.x,z:v.z});
 if(typeof result!=='string')credit(s,'luz',g.op,n);
}
function chores(s,v,minutes){
 let dt=minutes*speed(s,'luz');
 while(dt>1e-6){
  if(!v.goal){
   const t=nextBarn(s,v);if(!t)break;
   v.goal=barnGoal(t,v);
  }
  // If the player finished this exact chore first, put away the old
  // tool immediately. Never treat another stall as the same job.
  const goal=v.goal;
  if(goal.op==='milk'?milkCalf(s)?.id!==goal.tag||s.feedStock<1:
     !barnTargets(s).some(q=>q.op===goal.op&&q.i===goal.i)){
   delete v.goal;continue;
  }
  const g=v.goal,dx=g.x-v.x,dz=g.z-v.z,d=Math.hypot(dx,dz);
  if(d>.001){
   const inc=Math.min(dt,d/1.87),k=Math.min(1,inc*1.87/d);
   v.x+=k*dx;v.z+=k*dz;v.angle=Math.atan2(dx,dz);dt-=inc;
   if(dt<=1e-6)break;
  }
  v.x=g.x;v.z=g.z;v.angle=g.angle;
  const use=Math.min(g.left,dt);
  dt-=use;g.left-=use;
  if(g.left<=1e-6){delete v.goal;finishBarn(s,v,g)}
 }
}
function washDishes(s,v,minutes){
 if(v.mode==='drinks')return;
 let dt=minutes*speed(s,'pip');
 while(dt>1e-6){
  const q=taskAt(s,'wash');
  if(q.done){v.wash=0;break}
  const rinse=q.op==='rinseRack',time=rinse?2.4:1.96;
  const use=Math.min(dt,Math.max(0,time-v.wash));
  dt-=use;v.wash+=use;
  if(v.wash<time-1e-6)break;
  v.wash=0;
  const i=q.marks.findIndex((_,i)=>!(q.bits&1<<i));
  const result=utilityWork(s,{op:q.op,to:q.serial,i});
  if(typeof result==='string')break;
  if(rinse)credit(s,'pip',q.units?'wash':'board',q.units||1,2);
  else handChange(s);
 }
}
export function staffClock(s,minutes,serving=0){
 const h=s.today?.hands;
 if(!h||minutes<=0)return;
 if(active(h.luz)&&s.state==='ranch')chores(s,h.luz,minutes);
 if(active(h.pip)&&(s.state==='ranch'||s.state==='open'))washDishes(s,h.pip,minutes-serving);
}

export const handlesDrinks=s=>{
 const v=staffAt(s,'pip');
 return !!(s.state==='open'&&active(v)&&v.mode!=='wash'&&s.ticket&&!s.review);
};
export const heldCup=s=>{
 const v=staffAt(s,'pip');
 return v?.serial&&v.serial===s.k?.cup?.serial;
};
// One ticket can ask for several different drinks. A manual handover
// lasts through the whole table, even when the player bins the cup.
export function pendingDrink(s){
 if(!handlesDrinks(s))return;
 const v=staffAt(s,'pip'),current=v.order===s.ticket.id;
 if(current&&v.manual)return;
 if(heldCup(s))return s.k.cup.type;
 return s.ticket.sides.find(id=>isDrink(id)&&(!current||!v.poured.includes(id))&&!s.k.sides.some(it=>it.type===id));
}
export function releaseCup(s){
 const v=staffAt(s,'pip');
 if(!pendingDrink(s))return '这桌饮料已经由你负责，或已经做好';
 if(heldCup(s)&&s.k.cup.running)operate(s,{op:'pour',value:false});
 v.serial=0;v.order=s.ticket.id;v.manual=true;v.poured=[];
 handChange(s);
 return '';
}
export function endCup(s){
 const v=staffAt(s,'pip');
 if(!v?.serial)return;
 // An unfinished drink is the old order's waste, never the next one's.
 if(heldCup(s))operate(s,{op:'binCup',serial:v.serial});
 v.serial=0;
 handChange(s);
}
export function drinkWork(s){
 if(!handlesDrinks(s))return;
 const t=s.ticket,k=s.k,v=staffAt(s,'pip'),id=pendingDrink(s);
 if(!id||k.time-t.time<4)return;
 if(!heldCup(s)){
  if(k.cup){manualCup(s,{op:'side',id});return}
  if(v.order===t.id&&k.time<v.ready)return;
  if(k.sides.length>=5||!s.stock[id])return;
  if(operate(s,{op:'side',id,size:t.extras?.[id]?.size||'regular'}))return;
  const c=k.cup;
  if(v.order!==t.id)v.poured=[];
  v.order=t.id;v.manual=false;v.serial=c.serial;v.ready=k.time+.78/speed(s,'pip');
  operate(s,{op:'ice',value:t.extras?.[id]?.ice??1});
  handChange(s);return;
 }
 if(k.time<v.ready)return;
 const c=k.cup,level=cupLevel(c);
 if(c.running){
  if(level>=.903||level+c.foam>.969){
   operate(s,{op:'pour',value:false});v.ready=k.time+.67/speed(s,'pip');handChange(s);
  }
  return;
 }
 if(level>=.902){
  if(c.foam>.094||k.sides.length>=5)return;
  if(!operate(s,{op:'cap',serial:v.serial})){
   v.serial=0;v.poured.push(id);v.ready=k.time+1;
   credit(s,'pip','drink',1,3);
  }
 }else if(level+c.foam<.96){
  operate(s,{op:'pour',value:true,light:level>.69});handChange(s);
 }
}
export function manualCup(s,a){
 if(!handlesDrinks(s))return;
 const v=staffAt(s,'pip');
 if(a.op==='side'&&isDrink(a.id)&&(!v.manual||v.order!==s.ticket.id)){
  v.order=s.ticket.id;v.manual=true;v.poured=[];handChange(s);
 }
}
export function staffLine(s,id){
 const v=staffAt(s,id);
 if(!v)return '今天未排班';
 if(v.paused)return '已暂停 · 随时可以复工';
 if(id==='luz'){
  const next=v.goal||nextBarn(s,v);
  if(next){
   const label={milk:'喂奶',fillTrough:'给牛放水',pumpWell:'压井泵',fork:'铲垫料',tipCart:'倒堆肥',takeStraw:'抱草',bedStall:'铺草'};
   return (v.goal&&v.goal.left===v.goal.total?'去':'正在')+label[next.op];
  }
  return v.mode!=='beds'&&milkCalf(s)&&!s.feedStock?'代乳料不足 · 先补货':'留栏工作完成';
 }
 if(id==='cole'){
  const q=s.outing?.helper;
  if(!q)return '在木门等你出牧';
  const c=s.herd.find(c=>c.id===q.tag);
  return q.task==='bring'?'接掉队的 '+(c?.name||'牛'):q.task==='calm'?'巡看 '+(c?.name||'牛'):'守在队尾';
 }
 if(heldCup(s))return '在接'+labels[s.k.cup.type]+' · '+Math.round(cupLevel(s.k.cup)*100)+'%';
 if(handlesDrinks(s)&&s.ticket.sides.some(isDrink)){
  if(v.order===s.ticket.id&&v.manual)return '这桌由你接饮料';
  const wanted=pendingDrink(s);
  if(!wanted)return '饮料已上托盘';
  if(!s.stock[wanted])return labels[wanted]+'售罄';
  return s.k.sides.length>=5?'配餐托盘已满':'准备接'+labels[wanted];
 }
 if(v.mode!=='drinks'&&(s.dishes||s.hygiene<100))return s.dishes?'正在刷洗餐具':'正在擦拭台面';
 return v.mode==='wash'?'台面和餐具都干净了':'等候饮料单';
}

const int=(n,max=1e6)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const finite=(v,keys)=>keys.every(k=>Number.isFinite(v[k]));
function validShift(v,id){
 const spec=applicants[id];
 if(!v||!has(spec.modes,v.mode)||v.wage!==spec.wage||!Number.isFinite(v.joined)||v.joined<0||v.joined>=1230||
  typeof v.paused!=='boolean'||!v.work||typeof v.work!=='object'||Array.isArray(v.work)||
  Object.entries(v.work).some(([k,n])=>!kinds[id].includes(k)||!int(n)))return false;
 if(id==='cole')return Array.isArray(v.seen)&&v.seen.length<=32&&v.seen.every(n=>int(n,1e9))&&new Set(v.seen).size===v.seen.length;
 if(id==='pip')return typeof v.manual==='boolean'&&(!v.manual||!v.serial)&&
   Array.isArray(v.poured)&&v.poured.every(isDrink)&&new Set(v.poured).size===v.poured.length&&
   finite(v,['wash','order'])&&v.wash>=0&&v.wash<=2.41&&int(v.order+1,1025)&&int(v.serial,1e9)&&
   (v.ready===undefined||Number.isFinite(v.ready)&&v.ready>=0)&&(v.serial===0||Number.isFinite(v.ready));
 const ok=p=>finite(p,['x','z','angle'])&&Math.hypot(p.x-barnBounds(p.x,p.z).x,p.z-barnBounds(p.x,p.z).z)<.01;
 const g=v.goal;
 return ok(v)&&(g===undefined||!!g&&ok(g)&&finite(g,['left','total'])&&g.left>=0&&g.left<=g.total&&g.total>=1&&g.total<=7&&
  (g.op==='milk'?int(g.tag,1e9):barnOps.has(g.op)&&(['fork','bedStall'].includes(g.op)?int(g.i,5):g.i===undefined)));
}
function validRoster(d){
 if(!d?.hands)return d?.hands===undefined&&d?.handRev===undefined&&d?.flows?.wages===undefined;
 const h=d.hands;
 if(typeof h!=='object'||Array.isArray(h)||!Object.keys(h).length||!int(d.handRev,1e9)||!d.handRev)return false;
 let wages=0;
 for(const [id,v] of Object.entries(h)){
  if(!has(applicants,id)||!validShift(v,id))return false;
  wages+=v.wage;
 }
 return d.flows?.wages===-wages;
}
export function validStaff(s){
 const list=s.staff===undefined?[]:s.staff,p=s.outing?.helper,v=s.today.hands;
 if(!Array.isArray(list)||list.length>ids.length||!list.every(q=>q&&has(applicants,q.id)&&int(q.days,1e9)&&q.days>0&&int(q.xp))||
   new Set(list.map(q=>q.id)).size!==list.length||!validRoster(s.today)||s.summary&&!validRoster(s.summary))return false;
 for(const roster of [v,s.summary?.hands]){
  if(roster&&Object.keys(roster).some(id=>!recordOf(s,id)))return false;
 }
 if(s.summary?.hands?.pip?.serial||s.outing&&v?.cole&&!p)return false;
 if(v?.pip?.serial&&(!heldCup(s)||s.state!=='open'||s.ticket?.id!==v.pip.order||!s.ticket?.sides.includes(s.k.cup.type)||v.pip.poured.includes(s.k.cup.type)||v.pip.mode==='wash'||v.pip.paused))return false;
 return p===undefined||!!v?.cole&&!!p&&finite(p,['x','z','angle','speed','delay','tag','call'])&&
  allowed(p.x,p.z)&&p.speed>=0&&p.speed<=7&&int(p.tag,1e9)&&
  p.delay>=0&&p.delay<=1.69&&p.call>=-8&&p.call<=s.outing.time+.001&&
  (p.brought===undefined&&p.until===undefined||int(p.brought,1e9)&&Number.isFinite(p.until)&&p.until<=s.outing.time+12.001)&&
  ['bring','calm','rear'].includes(p.task);
}
