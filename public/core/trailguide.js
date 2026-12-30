// A read-only guide. Every stop uses the same geometry and eligibility as
// the underlying action. No second quest log or client-side reward state.
import {people} from './catalog.js';
import {highland,highlands,grassAt,nextGrazing} from './country.js';
import {grazingNote,progressAt} from './lease.js';
import {inviteReady,station,nearPorch,porchPoint} from './outposts.js';
import {near,grounds,dist,mouth} from './range.js';
import {availableCow,herdReport} from './pasture.js';
import {yardAt,wages} from './muster.js';
import {canFold} from './nightpen.js';
import {lostNotice,calmState,rescuePay} from './stray.js';
import {pumpReach,running} from './irrigation.js';
import {stockCount} from './droving.js';

const distance=v=>Math.max(0,Math.round(v))+' 米';
export function seekAction(s,r,q){
 const p=s.outing,note=lostNotice(s),d=dist(r,q.calf);
 if(q.mode==='trail'){
  const gap=dist(p.dog,r);
  return {
   line:(gap>14?'麦粒停下等你了，靠近它':'循着草里的蹄印，别跑过麦粒')+' · '+q.step+' / 7',
   op:'trailTarget',title:'按住跟麦粒',symbol:'Dog',v:p.dog,
   who:'麦粒 · '+distance(gap)
  };
 }
 if(q.mode==='calm'){
  const {ready,scared,slow}=calmState(p);
  const line=scared?note.name+'吓了一跳，先站住，别追':d>8.5?'慢慢靠近，别冲到小牛面前':!slow?'站稳再唤，让它看看你':!ready?'等它的耳朵动一下，再轻唤一声':q.heard?'它听见你了，再叫一声':'距离刚好，叫它的名字';
  const far=d>8.5;
  return {op:far?'trailTarget':'soothe',title:far?'放慢靠近':'轻唤'+note.name+' '+q.heard+'/2',
   symbol:far?'Footprints':'Volume2',lock:!far&&!ready,line,v:q.calf,who:note.name+' · '+distance(d)};
 }
 const home=dist(q.dam,q.calf)<4.85&&dist(r,q.dam)<10.5,wait=d>14&&!home;
 return {line:home?'母牛过来闻它了，可以把小牛交回去了':wait?'小牛落在后面，先回头接它':'慢慢带路，离开 17 米小牛就会停下来等你',
  op:home?'reunite':wait?'trailTarget':'showDam',title:home?'交还 · $'+rescuePay:wait?'回头接它':'带往母牛身边',symbol:home?'HeartPulse':'Footprints',
  v:wait?q.calf:q.dam,who:(wait?note.name:'母牛')+' · '+distance(wait?d:dist(r,q.dam))};
}

export const guideKinds=['lease','calf','pen','wind','letter','camp','home'];
export const localJobs=['pen','wind','letter','camp'];
export function firstField(s,seat=0){
 const p=s.outing,r=p?.riders[seat];
 return highland(p?.muster?.field)||highland(r?.drove)||(r&&grassAt(r))||highland(lostNotice(s).field)||highlands[0];
}
export function departure(s){
 const ready=s.herd.filter(availableCow),past=s.today.pasture;
 const resume=past&&!past.full&&ready.some(c=>!c.fed||c.water<90);
 const walk=!resume&&(!!past||ready.every(c=>c.fed));
 const block=s.today.camp?'今晚已驻牧，天亮再去。':s.minute>1230?'已过 20:30，明天再出发。':
  !ready.length?'幼犊、就诊或体弱的牛今天要留栏。':s.today.route?'先完成这趟送货。':'';
 return {walk,block,op:resume?'turnout/resume':walk?'turnout/walk':'turnout',label:resume?'继续出牧':walk?'带牛散步':'带队出牧'};
}
export function suggestedJob(s,seat=0){
 const p=s.outing,r=p?.riders[seat],g=grazingNote(s);
 if(p?.seek?.seat===seat&&p.seek.mode!=='home')return 'calf';
 if(p?.muster)return 'pen';
 if(r?.drove==='home')return 'home';
 if(r&&highlands.some(f=>nearPorch(station(f),r)))return 'letter';
 if(g&&!g.done&&!(p?p.walk:departure(s).walk)&&leasePossible(s,g))return 'lease';
 if(!s.today.reunited)return 'calf';
 return !s.today.penned?'pen':!s.today.porch?'letter':'home';
}
function leasePossible(s,g){
 const left=s.outing?s.outing.herd.filter(v=>!v.ate):s.herd.filter(c=>availableCow(c)&&!c.fed);
 return left.length+progressAt(s)>=g.min;
}
const stop=(i,detail,target,tag,act,label)=>({i,detail,target,tag,act,label});
const done=(detail,label='已完成')=>({done:true,detail,label});
const locked=(detail,i=0)=>({i,detail,blocked:true,label:'暂不可做'});
function base(key,icon,title,who,field,reward,steps){
 return {key,icon,title,who,field:field?.id,where:field?.title||'木门',reward,steps};
}
export function jobInfo(s,key,field,seat=0){
 const p=s.outing,r=p?.riders[seat],day=s.today;
 const g=grazingNote(s),n=lostNotice(s),q=p?.seek;
 const f=highland(key==='lease'?g?.id:key==='calf'?n.field:key==='pen'&&p?.muster?p.muster.field:field)||firstField(s,seat);
 const host=f.neighbor,t=station(f),nearby=r&&grassAt(r)===f,open=p?.opened!=null;
 const meal=p&&herdReport(s),ready=meal&&meal.drank===meal.total&&(meal.ate===meal.total||p.walk);
 const depart=!p&&departure(s),walk=p?p.walk:depart.walk;
 const go=(i=0,line='跟着金色路标到草场，途中可随时自己转向。')=>stop(i,line,f,f.title,'routeTo/'+f.id,(open?'带路去':'开门去')+f.title);
 const hike=(i=1)=>stop(i,'吃饱的牛会自己去喝水。队伍散开了就带到水塘边。',f.pool,'水塘','ridePool/'+f.id,'带去水塘');
 const house=(i=0)=>stop(i,'沿路标到'+t.name+'门廊，和'+people[host].name+'说话。',porchPoint(t,seat),t.name,'porch/'+f.id,'去找'+people[host].name);
 const waitDog=!!(p?.dog.disc||p?.dog.tag);
 let info,step;
 switch(key){
  case 'lease':{
   info=base(key,'Wheat','带牛控草',g?.who,f,g?'$'+g.pay:'今日休牧',[
    '进'+f.title+'，让至少 '+(g?.min||0)+' 头在这里吃饱',
    '让全群吃饱并喝足水','清点归栏或搭好夜栏，自动收款']);
   const count=progressAt(s);
   info.tally=g?Math.min(count,g.min)+' / '+g.min+' 头':'';
   if(!g)step=locked('今天没有足够的草，明天再问问。');
   else if(g.done)step=done('今天已收到 $'+g.pay+'，不用再去牧站交差。');
   else if(walk||!leasePossible(s,g))step=locked('剩下能吃鲜草的牛不够。明早先去指定牧地，别提前喂饱。');
   else if(count<g.min){
    step=go(0,'不用先找'+people[g.who].name+'。直接把牛带到'+f.title+'，等它们在这里吃饱。');
    if(nearby&&r.drove===f.id&&dist(r,f)<f.r-.5)step=stop(0,'在这儿等牛低头吃草。已吃够 '+count+' 头，另有 '+(g.min-count)+' 头要吃。',f,f.title,'','等牛吃草');
   }else if(!ready){
    if(meal?.need){
     const next=nextGrazing(s,r,meal);
     step=next&&s.range[f.field-2].left<meal.smallest?stop(1,'控草头数已够，还要让其余牛吃饱。',next,next.title,'routeTo/'+next.id,'去'+next.title):
      stockCount(s)&&r.z<15&&s.range[f.field-2].left<meal.smallest?stop(1,'草量不足，先用随身干草补足。',null,'','hayNet','铺草网'):
       nearby&&r.drove===f.id?stop(1,'留在草地上，等另外 '+(meal.total-meal.ate)+' 头吃饱。',f,f.title,'','等全群吃饱'):go(1,'头数够了。还有牛没吃饱，先带到草地。');
    }else step=hike();
   }else step=homeStep(s,seat,2,'达标了。归栏收 $'+g.pay+'，也可选「搭夜栏」留在外面。');
   break;
  }
  case 'calf':{
   info=base(key,'Dog','寻找'+n.name,n.who,f,'$'+rescuePay,[
    '到'+f.title+'，在草场上让麦粒找牛','按住跟随，沿七处蹄印前进','缓步靠近，停稳后轻唤两次','领到母牛身边，交还并收款']);
   if(day.reunited)step=done(n.owner+'已收到消息。小牛回到妈妈身边，已收 $'+rescuePay+'。');
   else if(q&&q.seat!==seat)step=locked('队友正带麦粒搜寻，去帮忙照看大群吧。');
   else if(q){
    const a=seekAction(s,r,q);
    info.tally=q.mode==='trail'?q.step+' / 7 处':q.mode==='calm'?q.heard+' / 2 声':'护送中';
    step=stop(q.mode==='trail'?1:q.mode==='calm'?2:3,a.line,a.v,a.who.split(' · ')[0],a.lock?'':a.op,a.title);
   }else if(p?.muster||waitDog)step=locked('麦粒还在干活，等它回来再搜寻。');
   else if(r&&dist(f,r)<=f.r+3)step=stop(0,n.hint+'。在这里叫麦粒闻一闻，牛群会继续吃草。',null,'','searchCalf','开始找牛');
   else step=go(0,n.owner+'的小牛在'+f.title+'走散了。先去草地找蹄印，最后交给母牛。');
   break;
  }
  case 'pen':{
   const u=yardAt(s,f);
   info=base(key,'Fence','帮忙收牛',host,f,'最高 $'+wages(u.n,u.n),[
    '先到'+f.title+'草场，进收牛栏','让麦粒绕到牛群后方，留出栏门','等牛站稳再关门，越安静报酬越高']);
   step=day.penned?done('今天在'+highland(day.penned.field).title+'收了 '+day.penned.count+' 头，已收 $'+day.penned.pay+'。再去可练习。'):
    waitDog||q&&q.mode!=='home'?locked('等麦粒做完手里的活。'):
    nearby?stop(0,'这里有 '+u.n+' 头。点进收牛栏，先观察它们和栏门的位置。',null,'','penStart/'+f.id,p.muster?'帮队友合围':'进收牛栏'):
    go(0,'到'+f.title+'的草地即可进收牛栏，不用找房主。');
   break;
  }
  case 'wind':{
   info=base(key,'Wind','修风车',host,f,'长草 +12 / 晚',[
    '走到'+f.title+'的风车底下','转动管件，接通两路且不漏水','开阀灌溉，持续三晚']);
   const watered=s.range[f.field-2].watered;
   step=running(s,f)?done('已经供水，含今晚还能浇 '+(watered-s.day+1)+' 晚，草满后停止生长。','供水中'):
    open&&dist(r,f.wind)<=pumpReach?stop(1,'打开分水箱，沿蓝色水路把管件接到两个出口。',f.wind,'风车','pumpBox/'+f.id,'检修水箱'):
    stop(0,'去'+f.title+'的风车，靠近至 6 米内即可检修。',f.wind,'风车','rideMill/'+f.id,'带路去风车');
   break;
  }
  case 'letter':{
   const name=people[host].name;
   info=base(key,'Send','晚餐便签',host,f,'盖章多 $6',[
    '在当地放牧或帮一次忙','到'+t.name+'门前，当面收便签','回店看「食客来信」，选这道招牌']);
   if(day.porch)step=done('今天已收下'+people[highland(day.porch).neighbor].name+'的便签。回餐厅，在「食客来信」里安排招牌。','已收便签');
   else if(s.minute>=1380)step=locked('太晚了，今天不能再收便签。');
   else if(!inviteReady(s,f)){
    step=walk?stop(0,'散步不消耗草量。先给'+name+'修风车或帮忙收牛。',null,'','selectJob/pen','看收牛任务'):
     go(0,'让牛在这里吃草，再去见'+name+'。也可以先修风车或收牛。');
   }else step=r&&nearPorch(t,r)?stop(1,'人就在眼前。聊聊晚餐，按「收下便签」。',t,name,'talk/'+host,'和'+name+'交谈'):house(1);
   break;
  }
  case 'camp':{
   info=base(key,'Hammer','搭夜栏',host,f,'就地过夜',[
    '在外牧地吃饱、喝足水','全员到场，围着牛群打好六根桩','拉绳关门，明早可从牧地出发']);
   if(day.camp)step=done(day.camp.tags.length+' 头在'+highland(day.camp.id).title+'过夜，天亮可以再接着走。');
   else if(walk)step=locked('散步不能驻牧，明早带牛出牧时再来。');
   else if(seat)step=locked('等全队到齐后，由房主开始搭夜栏。');
   else if(!nearby)step=go();
   else if(!ready)step=meal.ate===meal.total?hike(0):go(0,'留在草地等全群吃饱喝足，再搭夜栏。');
   else {
    const reason=canFold(s,f);
    step=reason?locked(reason,1):stop(1,'先选桩位，再在黄区内敲紧。松动的桩需要付费加固。',null,'','campAt/'+f.id,'开始搭夜栏');
   }
   break;
  }
  default:{
   info=base('home','Fence','清点归栏',null,null,'带队回家',['让每头牛出过门','带全群进木门','在门内清点，房主结算']);
   info.tally=meal?meal.inside+' / '+meal.total+' 头':'';
   step=!p?locked('带队出门后，随时可在这里带路回家。'):
    !open||meal.out<meal.total?stop(0,'等每一头牛都走出木门后，再带队回来。',null,'',open?'':'unlatch',open?'等牛出门':'打开木门'):
     homeStep(s,seat,1,ready?'都吃喝好了，带队回家。':'还有牛没吃饱或喝足。想拿控草报酬，先吃饱喝足再清点。');
  }
 }
 if(!step.done&&!step.blocked){
  if(!p)step=depart.block?locked(depart.block):{...step,act:depart.op,label:depart.label};
  else if(r.cut||r.picnic||r.hello||r.race)step=locked('先结束当前互动，再跟路标走。',step.i);
  else if(q?.seat===seat&&q.mode!=='home'&&key!=='calf')step=locked('先交还小牛，或点「结束搜寻」。',step.i);
  else if(r.horse&&['call','down','up'].includes(r.horse.mode)&&!step.act?.startsWith('routeTo/'))step=locked('等马站稳，再继续这一步。',step.i);
  else if(step.act&&r.drove&&step.target&&/^(routeTo|ridePool|rideMill|porch|returnGate)/.test(step.act)){
   const end=r.horse?.route||{x:r.tx,z:r.tz};
   if(dist(r,end)>4&&(dist(end,step.target)<8||step.act.startsWith('routeTo/')&&r.drove===f.id&&dist(end,f)<f.r-.5))
    step={...step,routing:true,act:'hurry',label:'正在带路'};
  }
 }
 return {...info,...step};
}

function homeStep(s,seat,i,detail){
 const p=s.outing,r=p.riders[seat],m=herdReport(s);
 if(p.muster)return locked('等伙伴和麦粒收完牛，再回家。',i);
 if(!near(r,grounds.gate))return stop(i,detail,grounds.gate,'木门','returnGate','带队回家');
 if(m.inside<m.total){
  const far=p.herd.find(v=>v.z<=mouth+.54);
  const name=far&&s.herd.find(c=>c.id===far.id)?.name;
  const msg=(name?name+'还在外面。':'')+'已进门 '+m.inside+' / '+m.total+' 头。';
  return stop(i,msg+(far?.leader!==seat?'请队友带回自己的牛。':'吹一声短哨，让它们跟上。'),far,name,far?.leader!==seat?'':'whistle',far?.leader!==seat?'等队友':'吹哨召回');
 }
 if(m.out<m.total)return locked('要让每头牛都先出过门。',i);
 return seat?locked('全群到齐，等房主清点。',i):stop(2,'牛群到齐了。'+detail,null,'','stable','清点归栏');
}
