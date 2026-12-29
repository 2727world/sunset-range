import {near,grounds,dist} from '../core/range.js';
import {station,whichPorch,inviteReady} from '../core/outposts.js';
import {canEscort,incident} from '../core/escort.js';
import {canFold,penField} from '../core/nightpen.js';
import {yardAt,wages} from '../core/muster.js';
import {grazingNote,progressAt} from '../core/lease.js';
import {grassAt,highland,highlands,farFromHome,nextGrazing} from '../core/country.js';
import {stockCount} from '../core/droving.js';
import {lostNotice,searchGuide,calmState,rescuePay} from '../core/stray.js';
import {running,pumpReach,manifold} from '../core/irrigation.js';
import {herdReport} from '../core/pasture.js';
import {people} from '../core/catalog.js';
import {tourDefault} from './atlas.js';
import {centerTrail} from './lens.js';
import {button as b,ico,set} from './kit.js';

const el=id=>document.getElementById(id);
const routeLeft=r=>Math.hypot(r.x-(r.horse?.route?.x??r.tx),r.z-(r.horse?.route?.z??r.tz));
const distance=v=>Math.max(0,Math.round(v))+' 米';
const job=s=>grazingNote(s);
export function gateOptions(s){
 const f=highland(lostNotice(s).field);
 return b('unlatch','就近放养 <kbd>E</kbd>','Fence','glass')+
  b('routeTo/'+f.id,'开门去'+f.title,'Route','hot')+b('atlas','选牧地 <kbd>M</kbd>','MapPinned','glass');
}
export function countryKit(){
 return `<div id="leadLabel" class="glass" hidden></div>
  <button type="button" data-c="trailTarget" id="trailTarget" class="glass" hidden>${ico('MapPin',16)}<span id="trTo"></span></button>`;
}
export function canHurry(app){
 const p=app.game?.outing,r=p?.riders[0];
 return !app.net&&!app.lens&&!!r?.drove&&routeLeft(r)>4&&!r.rest&&!r.picnic&&!r.hello&&!r.race&&!r.cut&&
  !p.drive&&!p.fold&&!['call','up','down'].includes(r.horse?.mode)&&!p.dog.disc&&!app.windup&&(!p.seek||p.seek.mode==='home');
}
export function travelRate(app){
 const d=app.game?.outing?.drive;
 if(d&&!app.net){
  const e=incident(d);
  // Long gaps can be trotted briskly. Return to real time within sight
  // of an incident to leave room for a deliberate change of flank.
  if(d.phase==='gather')return 2.2;
  if(d.phase==='trail'&&d.pace==='jog'&&(!e||e.atDistance-d.along>13))return 1.92;
 }
 if(!app.hurry||!canHurry(app)){app.hurry=false;return 1}
 return routeLeft(app.game.outing.riders[0])>15?6:2.7;
}
function showMap(p,r,v){
 const map=document.querySelector('.trail-atlas>svg');
 const far=farFromHome(r.x,r.z)||r.drove&&r.z<11||v;
 const span=far?94:70;
 const x=far?r.x-span/2:-39,z=far?r.z-span/2:-34;
 map.setAttribute('viewBox',x.toFixed(1)+' '+z.toFixed(1)+' '+span+' '+span);
 const q=p.seek;
 const target=v||(r.drove?{x:r.tx,z:r.tz}:null);
 const a=el('routePath');
 a.setAttribute('d',target?'M'+r.x+' '+r.z+'L'+target.x+' '+target.z:'');
 const o=el('calfDots');
 o.innerHTML=q?['dam','calf'].map((id,i)=>'<circle r="'+(i?1.87:2.23)+'" stroke="#fff4c6" stroke-width=".67" cx="'+q[id].x+'" cy="'+q[id].z+'"/>').join(''):'';
}
function seekAction(s,r,q){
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
function highlight(stage,v,title){
 const pin=el('trailTarget');
 pin.hidden=true;
 if(!v)return;
 const pt=stage.project(v.x,1.79,v.z);
 if(!pt||pt.x<.13||pt.x>.87||pt.y<.165||pt.y>.72)return;
 pin.hidden=false;
 pin.style.left=pt.x*100+'%';pin.style.top=pt.y*100+'%';set('trTo',title);
}
function outsideActions(app,r,m,out,fast,at,drive,net){
 const s=app.game,p=s.outing,seat=net?.seat||0;
 const buttons=[],g=job(s),memo=lostNotice(s);
 const f=highland(memo.field),q=p.seek?.seat===seat?p.seek:null;
 const here=at||drive,home=r.drove==='home';
 const away=r.drove&&routeLeft(r)>4;
 let text='',way,primary;
 const push=(op,title,symbol,cls='clear',lock=false)=>{
  if(!primary&&!lock&&cls==='hot')primary=op;
  buttons.push(b(op,title,symbol,cls,lock));
 };
 if(q&&q.mode!=='home'){
  way=seekAction(s,r,q);
  push(way.op,way.title,way.symbol,'hot',!!way.lock);
  push('searchCalf','结束搜寻','X');
  return {text:way.line,buttons,way,primary};
 }
 if(away){
  const at=r.horse?.route||{x:r.tx,z:r.tz};
  const dest=home?'木门':drive.title+(dist(at,station(drive))<12?' · '+station(drive).name:dist(at,drive.wind)<6?' · 风车':dist(at,drive.pool)<6?' · 水塘':'');
  text='正在前往'+dest+' · 还有 '+distance(routeLeft(r));
  if(fast)push('hurry',app.hurry?'恢复常速':'快行 ×6',app.hurry?'Pause':'Play','hot');
  if(!fast&&r.horse?.mode==='call')text='牧马正在过来，坐上马就出发';
  if(!seat&&drive&&!canEscort(s,drive))push('guardTo/'+drive.id,'亲自赶场','Footprints');
  push('atlas','换牧地','MapPinned');
  if(!home)push('returnGate','回木门','Fence');
  return {text,buttons,primary};
 }
 const post=whichPorch(r);
 if(post){
  const owner=people[post.owner].name,ok=inviteReady(s,highland(post.id)),got=s.today.porch===post.id;
  if(got)text=owner+' · 今晚到餐厅打开「食客来信」，愿意的话给我留个座。';
  else if(s.today.porch)text=owner+' · 你今晚已经有约了，明天再来吧。';
  else if(ok){
   text=owner+' · '+post.line;
   push('postNote/'+post.id,'收下便签','Send','hot');
  }else text=owner+' · 带牛来这儿吃草，或帮我收牛、修风车。我有道菜想请你做。';
  push('routeTo/'+post.id,'回到牛群','Footprints',primary?'clear':'hot');
  push('atlas','牧区图','MapPinned');
  push('returnGate','回木门','Fence');
  return {text,buttons,primary};
 }
 const mill=highlands.find(u=>dist(u.wind,r)<=pumpReach);
 if(mill){
  if(!running(s,mill)){
   push('pumpBox/'+mill.id,'检修分水箱','Wind','hot');
   text=mill.title+' · 接通两路喷头，三晚额外长草';
  }else text=mill.title+' · 灌溉中，今夜多长 12 份草，长满为止';
  push('routeTo/'+mill.id,'回到牛群','Footprints');
 }
 const helping=p.muster?.field===at?.id&&!!p.muster;
 const seek=!p.seek&&!s.today.reunited&&!p.muster&&dist(f,r)<=f.r+3;
 const yard=at&&!mill&&(helping||!p.muster&&!s.today.penned)&&(!p.seek||p.seek.mode==='home');
 const leadDog=yard&&(!seek||s.day%2===0);
 if(seek&&!leadDog)push('searchCalf','找'+memo.name+' · $'+rescuePay,'Dog','hot');
 if(yard){
  const u=yardAt(s,at);
  push('penStart/'+at.id,helping?'合围帮手':'帮忙收牛','Fence',leadDog?'hot':'clear');
  if(!text&&leadDog)text=helping?'伙伴在收牛栏，你可以从侧翼帮忙':u.name+'家有 '+u.n+' 头散牛，和麦粒轻赶进栏，最多 $'+wages(u.n,u.n);
 }
 if(seek&&leadDog)push('searchCalf','找'+memo.name,'Dog');
 if(seek&&!text)text=memo.owner+'的小牛走散了，让麦粒带你找。牛群会自己吃草喝水。';
 if(!text&&q?.mode==='home'&&p.time-q.at<8)text=memo.name+'和妈妈团聚了 · '+memo.owner+'送来 $'+rescuePay;
 if(here&&!mill&&!running(s,here)&&(!yard||!seek||innerWidth>752))push('rideMill/'+here.id,'去风车','Wind');
 const grass=here?s.range[here.field-2].left:0;
 const dry=!p.walk&&m.need>0&&here&&grass<m.need;
 const netOut=!!r.hay&&stockCount(s)>0;
 if(dry&&!netOut){
  const alt=nextGrazing(s,r,m,here);
  text='鲜草剩 '+grass+' 份，牛群还要 '+m.need+' 份。'+(alt?'可直接转场':'可在牧区图查看补给');
  if(alt)push('routeTo/'+alt.id,'转场去'+alt.title,'Route',!primary&&grass<m.smallest?'hot':'clear');
 }
 if(m.ate===m.total&&m.drank<m.total&&out&&!r.drove&&!r.free){
  const site=here||highlands.reduce((a,b)=>dist(a.pool,r)<dist(b.pool,r)?a:b);
  if(dist(r,site.pool)>6){
   push('ridePool/'+site.id,'去水塘 · '+distance(dist(r,site.pool)),'Droplets',!primary?'hot':'clear');
   if(!text)text='牛都吃饱了，还有 '+(m.total-m.drank)+' 头没喝足，带去最近的水塘';
  }
 }
 if(!p.walk&&m.ate<m.total&&stockCount(s)&&r.z<15&&(dry||!here||r.hay)){
  push('hayNet',r.hay?'正在补草':'铺草网 · '+stockCount(s),'Wheat',dry?'hot':'clear',!!r.hay);
 }
 if(!text&&netOut&&m.need)text='牛会围着草网吃，每头只消耗 1 份干草';
 if(!text&&here){
  const ready=m.ate===m.total&&m.drank===m.total;
  const paid=g?.id===here.id&&!p.walk&&!g.done&&progressAt(s)>=g.min;
  text=here.title+' · '+(ready?paid?'控草达标，归栏或驻牧收 $'+g.pay:'已吃饱喝足，留一片地轮休':p.walk?'在水边陪它们慢走':'牛群在这里采食，吃饱后会去水塘');
 }
 if(!text)text=out?'点牧区图选一片地，也能自己骑马穿过山谷':'就近放养，或带队去大草场';
 const site=penField(r);
 if(!seat&&!p.walk&&site&&m.ate===m.total&&m.drank===m.total){
  const reason=canFold(s,site);
  if(!reason)push('campAt/'+site.id,'搭夜栏','Hammer');
  else if(reason.includes('临产')||reason.includes('队员'))text=reason;
 }
 if(at&&!mill&&!s.today.porch&&inviteReady(s,at)&&buttons.length<(innerWidth<650?3:4))
  push('porch/'+at.id,'找'+people[at.neighbor].name,'MapPin');
 if(!mill)push('atlas','牧区图','MapPinned');
 push('returnGate','回木门','Fence',!primary&&m.ate===m.total&&m.drank===m.total?'hot':'clear');
 return {text,buttons,primary};
}
export function countryFrame(app,s,stage,seat,net,closed,me){
 const p=s.outing,m=herdReport(s,seat),q=p.seek?.seat===seat?p.seek:null;
 const seeking=q&&q.mode!=='home',remote=farFromHome(me.x,me.z);
 const far=!closed&&!me.cut&&!!(seeking||remote||me.drove&&(!near(me,grounds.gate)||me.drove!=='home')||me.hay);
 const screen=el('tripBar').closest('.trail-screen');
 screen.classList.toggle('travelling',far);screen.classList.toggle('seeking',!!seeking);
 const bar=el('tripBar');bar.hidden=!far;
 const active=grassAt(me),drive=highland(me.drove);
 const kit=far?outsideActions(app,me,m,remote,canHurry(app),active,drive,net):null;
 const barHtml=kit?.buttons.join('')||'';
 if(bar.markup!==barHtml){bar.innerHTML=barHtml;bar.markup=barHtml}
 highlight(stage,kit?.way?.v,kit?.way?.who);showMap(p,me,kit?.way?.v);
 const info=el('leadLabel');
 const g=job(s),f=highland(g?.id);
 let label='';
 const cottage=far&&!seeking&&whichPorch(me);
 if(cottage)label=cottage.name+' · '+people[cottage.owner].job+' '+people[cottage.owner].name;
 else if(closed&&g&&!p.walk&&!g.done){
  label=people[g.who].name+' · '+f.title+'控草，至少 '+g.min+' 头吃草，饮足归栏或驻牧 +$'+g.pay;
 }else if(far&&!seeking&&active&&!p.walk){
  label=active.title+' · '+Math.floor(s.range[active.field-2].left)+' 份草';
  if(g?.id===active.id&&!g?.done)label+='　控草 '+Math.min(g.min,progressAt(s))+'/'+g.min;
 }else if(far&&me.drove&&!seeking)label=me.drove==='home'?'原路归栏':drive.title+' · '+drive.grass;
 else if(far&&seeking)label=lostNotice(s).name+' · '+lostNotice(s).hint;
 info.hidden=!label;set('leadLabel',label);
 app.pasturePrimary=kit?(kit.primary??''):null;
 if(closed){
  if(p.walk)return '散步不耗草。开门后慢走一段，再长按牛名摸摸它。';
  if(!m.need&&m.total)return '这队牛吃过了，出去喝水、散步或帮邻居找牛吧。';
  if(!seat&&f&&!canEscort(s,f)){
   if(['up','call'].includes(me.horse?.mode))return '等栗风停稳，选牧地 → 亲自赶场。';
   if(me.horse?.mode==='ride')return '选牧地 → 亲自赶场。留心跑偏的牛和惊鸟。';
   return '想亲自赶牛？先唤马，再点「选牧地 → 亲自赶场」。';
  }
  return '选牧地看草量、水塘和邻居的委托。也可以就近放养。';
 }
 if(seeking||far&&!me.rest&&!m.lost&&!p.herd.some(v=>v.leader===seat&&v.parked))return kit.text;
 if(!far&&!p.walk&&m.ate<m.total&&Math.max(...s.grass)<m.smallest){
  const other=nextGrazing(s,me,m);
  if(!other)return '选牧区图，随身带的干草可以就地展开';
  return '两坡缺草，点牧区图带队去'+other.title+'。自由放养的牛也会自己去找草。';
 }
}
const ops=new Set(['postNote','porch','guardTo','campAt','penStart','atlas','parcel','routeTo','returnGate','rideMill','ridePool','pumpBox','hurry','searchCalf','trailTarget','soothe','showDam','reunite','hayNet','pipe','openPump','hintPipe']);
export const expeditionOp=op=>ops.has(op);
export function expeditionClick(app,op,id){
 const s=app.game,p=s.outing,r=p.riders[app.net?.seat||0];
 if(!r||r.hello||r.picnic)return;
 if(op==='atlas'){app.parcel=tourDefault(s,app.net?.seat||0).id;return app.open('atlas')}
 if(op==='parcel'&&highland(id)){app.parcel=id;return app.redraw(true)}
 if(op==='hurry'){if(canHurry(app))app.hurry=!app.hurry;return}
 if(op==='hintPipe'){app.pointJoint=!app.pointJoint;app.redraw(true);return}
 if(op==='pipe'||op==='openPump'){
  const f=highland(app.pumping);if(!f)return;
  const value=manifold(s,f).turns;
  app.pointJoint=false;
  app.do({op:'windmill',task:op==='pipe'?'turn':'open',id:f.id,i:Number(id||0),value});return;
 }
 if(app.overlay==='atlas')app.back();
 if(op==='postNote')return app.do({op,id});
 if(op==='guardTo'){
  app.hurry=false;app.windup=null;app.holding=false;app.track=null;
  return app.do({op:'escort',task:'start',id});
 }
 if(op==='campAt'){
  app.hurry=false;app.windup=null;app.holding=false;app.track=null;
  return app.do({op:'nightPen',task:'start',id});
 }
 if(op==='penStart'){
  app.hurry=false;app.windup=null;app.holding=false;
  return app.do({op:'muster',task:'start',id});
 }
 if(op==='pumpBox'){
  if(!highland(id)||dist(r,highland(id).wind)>pumpReach)return app.toast('先走到风车底下');
  if(['call','up','down'].includes(r.horse?.mode))return app.toast('等马站稳再检修');
  app.hurry=false;app.holding=false;
  app.do({op:'windmill',id,task:'stop'});
  app.pointJoint=false;app.pumping=id;return app.open('pump');
 }
 app.holding=false;app.windup=null;app.track=null;app.trailAim=null;app.hurry=false;centerTrail(app);
 if(op==='porch'||op==='routeTo'||op==='rideMill'||op==='ridePool'||op==='returnGate'){
  if(op==='returnGate')id='home';
  if(p.opened==null&&id==='home')return;
  return app.do({op:p.opened==null?'unlatch':'droving',id,task:op==='porch'?'porch':op==='rideMill'?'pump':op==='ridePool'?'pool':'grass'});
 }
 if(op==='trailTarget'){
  if(!p.seek||p.seek.mode==='home')return;
  if(p.seek.mode==='follow'&&dist(r,p.seek.calf)<=14)return app.do({op:'showDam'});
  const {x,z}=searchGuide(p);return app.do({op:'lead',x,z});
 }
 if(op==='soothe')return app.do({op,i:p.seek?.heard});
 return app.do({op});
}

// A tap follows one visible print. Hold E or the same button to follow
// successive prints. Release to halt before the calf, or steer at any time.
export function startFollow(app,key){
 const q=app.game?.outing?.seek;
 if(app.followPrint||!q||q.seat!==(app.net?.seat||0)||
  q.mode!=='trail'&&(q.mode!=='calm'||calmState(app.game.outing).gap<=8.5))return;
 app.followPrint={key,began:performance.now(),next:0};
}
export function endFollow(app,key,abort=false){
 const hold=app.followPrint;
 if(!hold||hold.key!==key)return;
 app.followPrint=null;
 if(!hold.moved)return;
 if(typeof key==='number')app.ignoreTrailTap=performance.now()+289;
 if(!abort){
  const r=app.game.outing?.riders[app.net?.seat||0];
  if(r)app.do({op:'lead',x:r.x,z:r.z});
 }
}
export function stayOnPrints(app,move,now){
 const hold=app.followPrint;if(!hold)return;
 const p=app.game.outing;
 const following=p.seek?.mode==='trail'||p.seek?.mode==='calm'&&calmState(p).gap>7.25;
 const manual=!!(move.right||move.forward);
 if(!following||manual||app.lens||p.seek.seat!==(app.net?.seat||0)){
  endFollow(app,hold.key,manual);return;
 }
 if(now<hold.began+226||hold.next>now)return;
 hold.next=now+172;hold.moved=true;
 const {x,z}=searchGuide(p),r=p.riders[p.seek.seat];
 if(Math.hypot(x-r.tx,z-r.tz)<.46)return;
 app.do({op:'lead',x,z});
}
