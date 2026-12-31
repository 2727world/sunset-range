import {announce} from './broadcast.js';
import {gesture} from '../core/barn.js';
import {calls} from '../core/coop.js';
import {notifyLand} from './farm.js';
import {hotSides,isDrink} from '../core/sides.js';
import {kitchenState,firstStation} from './counter.js';
import {ranchState} from './ranch.js';
import {teamStrip} from './session.js';
import {colors} from './pasture.js';
import {write} from '../core/save.js';
import {set} from './kit.js';

export const sceneOf=v=>{
 if(!v)return '';
 if(v.phase!=='playing')return v.phase;
 const s=v.game;
 return [s.day,s.state,s.outing?'pasture':s.review?'guest':s.k?'counter':'field',s.today.scores.length].join('/');
};
function stationSignature(k,u){
 const tray=k.sides.map(v=>v.serial);
 const fry=k.fryer,drink=k.cup;
 const active=[!!k.pans[0],!!k.pans[1],!!k.pans[2],!!k.toast,!!fry?.down,!!drink];
 if(u.bay==='fry')return JSON.stringify([active,tray,k.oil.set,fry?.serial,fry?.turns,fry?.salt]);
 if(u.bay==='drink')return JSON.stringify([active,tray,drink?.serial,drink?.type,drink?.ice,drink?.running,drink?.slow]);
 return JSON.stringify([active,tray,k.stack.map(v=>v.serial),k.pans.map(v=>v&&
  [v.serial,v.flips,v.lid,v.salt,v.pepper,v.pressed,v.cheese,v.onions]),k.heat,k.coal,
  k.toast?.type,fry?.serial,drink?.serial,drink?.type,k.waste,k.sequence]);
}
function prepareStation(app,s,role){
 const u=app.station=kitchenState(),t=s.ticket;
 if(!t)return;
 firstStation(s,u);
 u.lot=t.lot;u.style=t.style;
 const side=t.sides.find(id=>role==='fry'?hotSides.includes(id):role==='drink'?isDrink(id):false);
 if(side){
  u.bay=role;
  if(role==='drink')u.flavour=side;else u.fryType=side;
 }
 if(role==='plate'){u.tab='order';u.cheese='cold'}
}
function showCrew(v){
 const bar=document.getElementById('crewBar');
 if(bar&&!document.querySelector('.counter.zoomed'))bar.innerHTML=teamStrip(v);
 set('crewLabel',v.players.filter(Boolean).length+' 人协作');
}
export function crewNames(world,net){
 const box=document.getElementById('partnerTags');if(!box)return;
 for(let i=0;i<4;i++){
  let label=document.getElementById('peer'+i);
  const p=world.partners.get(i),person=net.players[i],at=p&&world.label(p.x,p.y+2.06,p.z);
  if(!person||!at||at.y<.15||at.y>.81||at.x<.05||at.x>.95){label?.remove();continue}
  if(!label){
   label=document.createElement('span');label.id='peer'+i;label.className='peer-tag';box.append(label);
   label.style.color=colors[i];label.textContent=person.name;
  }
  label.style.left=at.x*100+'%';label.style.top=at.y*100+'%';
 }
}
// Pose is cosmetic. Navigation and the camera stay local, while inventory,
// time, cooking and the pasture are always owned by the room authority.
export function sendPose(app,move,now){
 const v=app.net,w=app.world;
 if(!v||v.phase!=='playing'||!app.connection)return;
 const p=v.players[v.seat];
 const spot=app.scene==='utility'?'sink':app.scene==='yard'?'gas':app.scene==='shed'?'shed':app.scene==='field'?(app.overlay==='ranch'?app.ranch.page:app.ranch.land?.kind||'field'):
  app.scene==='feed'||app.scene==='brush'?'herd':app.scene==='pasture'||app.scene==='muster'?'trail':app.scene==='counter'?app.station.bay||(app.station.tab==='items'||app.station.tab==='plate'?'plate':'grill'):null;
 if(spot&&p.spot!==spot&&(!app.lastSpot||app.lastSpot.key!==spot||now-app.lastSpot.sent>2100)){
  app.lastSpot={key:spot,sent:now};app.connection.send({op:'spot',id:spot});
 }else if(spot===p.spot)app.lastSpot=null;
 if(!['field','shed'].includes(app.scene)||now<(app.nextPose||0))return;
 const shed=app.scene==='shed'?app.shed:null,who=shed||w.person;
 const r=shed?shed.angle:w.player.root.rotation.y;
 const values=[who.x,who.z,Math.atan2(Math.sin(r),Math.cos(r)),shed?shed.speed/2.9:spot==='tractor'?Math.abs(app.ranch.land.speed)/2.3:w.walk||0].map(x=>Math.round(x*1000)/1000);
 if(shed?.action&&shed.aligned&&!shed.speed)values.push(...gesture(shed.action,shed.progress));
 app.nextPose=now+(shed?.action?65:90);
 if(!p.pose||p.pose.length!==values.length||p.pose.some((x,i)=>x!==values[i])||now-(app.sentPose||0)>1500){
  app.sentPose=now;app.connection.send({op:'pose',value:values,indoor:!!shed});
 }
}
function startField(app,v){
 const w=app.world;
 w.team(v,0,false);w.travel('herd');
 const [x,z]=[[-14.4,2.52],[-15.98,.8],[-14.3,-.61],[-17.27,2.34]][v.seat];
 w.person.x=x;w.person.z=z;w.positionCamera(0);
 app.hintUntil=performance.now()+7100;app.ranch=ranchState();
}
function history(app,v){
 const r=v.result;
 const key=r&&[r.run,r.day].join('-');
 if(!r||app.lastResult===key)return;
 app.lastResult=key;
 if(app.platform.info.kind!=='vibe')return;
 const {day,orders,good,income,balance,score,seconds}=r;
 app.history=[{time:Date.now(),day,orders,good,income,balance,score,seconds,crew:r.members.length},...app.history].slice(0,15);
 write('crewHistory',app.history);
}
function farmChanged(a,b){
 return !a||a.money!==b.money||a.minute!==b.minute||a.feature!==b.feature||
  ['herd','stock','lots','cuts','menu','recipes','owns','shipments','freezer','prep','today','debt','farm','outfits'].some(k=>JSON.stringify(a[k])!==JSON.stringify(b[k]));
}
function refreshPanel(app){
 // Preserve the name field, sliders and selection while a teammate changes inventory.
 const input=document.activeElement;
 const keep=input?.closest('#overlay')&&input.id&&['INPUT','SELECT'].includes(input.tagName)?
  {id:input.id,value:input.value,from:input.selectionStart,to:input.selectionEnd}:null;
 app.redraw(true);
 if(keep){
  const el=document.getElementById(keep.id);
  if(!el)return;
  el.focus({preventScroll:true});
  if(keep.id==='cowName'||keep.id==='recipeName')el.value=keep.value;
  if(keep.from!=null&&el.setSelectionRange)el.setSelectionRange(keep.from,keep.to);
 }
}
export function receiveTeam(app,v,code){
 if(!v||v.seq<=(app.net?.seq??-1))return;
 const prev=app.net,s=v.game,edge=sceneOf(prev)!==sceneOf(v);
 const change=prev?.revision!==v.revision;
 app.net=v;app.code=code;
 if(v.phase!=='playing'){
  if(edge||change||Math.ceil(prev.countdown)!==Math.ceil(v.countdown))app.draw();
  return;
 }
 if(v.call&&prev?.call?.seq!==v.call.seq){
  app.toast(v.call.name+'　·　'+calls[v.call.id]);app.audio.fx('bell');
 }
 if(change&&prev?.phase==='playing'){
  for(const [i,p] of prev.players.entries())if(p&&!v.players[i])app.toast(p.name+' 离开了，其他人可继续经营');
 }
 if(edge){
  app.clearModal();app.resetKeys();app.world.care.close();app.ranch.land=null;app.shed=null;app.yard=null;app.utility=null;
  app.closeTrail=true;app.lens=null;app.track=null;app.lastSpot=null;app.hurry=false;app.pasturePrimary=null;app.nextPose=0;
  if(s.state==='ranch'&&!s.outing){
   startField(app,v);
   if(prev?.game?.outing&&s.today.pasture){
    app.audio.fx('stable');app.toast(s.log[0]?.text||'已归栏');
   }
  }else if(s.ticket){
   app.stage.bench.reset();prepareStation(app,s,v.players[v.seat].role);app.audio.fx('bell');
  }else if(s.outing)app.audio.fx('turnout');
  else if(s.k)app.releasePour?.();
  history(app,v);app.draw();
  if(prev?.game?.outing&&!s.outing)app.go('herd');
  return;
 }
 if(change&&s.outing){
  const a=prev.game.outing?.muster,b=s.outing.muster;
  const q=s.outing.fold,old=prev.game.outing?.fold;
  const driving=!!s.outing.drive!==!!prev.game.outing?.drive;
  if(driving||!!q!==!!old){app.clearModal();app.lens=null;app.holding=false;app.windup=null}
  if(q&&old&&q.marks.some((v,i)=>v!==old.marks[i]))app.audio.fx(q.marks.some((v,i)=>v===2&&!old.marks[i])?'firmPeg':'peg');
  if(driving||!!q!==!!old||!!a?.hands[v.seat]!==!!b?.hands[v.seat]||b?.hands[v.seat]&&a?.lead!==b.lead){
   app.resetKeys();app.track=null;app.hurry=false;app.pasturePrimary=null;
   app.draw();
  }
  if(s.today.drive&&!prev.game.today.drive){app.audio.fx('chime');app.toast(s.log[0].text)}
  if(s.today.penned&&!prev.game.today.penned){app.audio.fx('chime');app.toast(s.log[0].text)}
 }
 if(change){
  const tapes=JSON.stringify(prev.game.tapes)!==JSON.stringify(s.tapes);
  const booking=JSON.stringify(prev.game.today.radio)!==JSON.stringify(s.today.radio);
  if(booking&&app.scene==='field'&&!app.ranch.land||tapes&&['guest','report'].includes(app.scene))app.draw();
  const mix=JSON.stringify(prev.game.today.recording)!==JSON.stringify(s.today.recording);
  if(app.overlay==='airMap'&&(mix||JSON.stringify(prev.game.today.samples)!==JSON.stringify(s.today.samples)))app.redraw(true);
  if((mix||tapes||booking||s.today.letter?.id!==prev.game.today.letter?.id||s.today.group?.n!==prev.game.today.group?.n)&&app.overlay==='night')app.redraw(true);
  if(['team','orders','contacts','talk','staff'].includes(app.overlay))app.redraw(true);
  if(app.scene==='counter'&&s.today.hands?.pip?.work.drink!==prev.game.today.hands?.pip?.work.drink)announce(app,'pip','done');
  else if(app.scene==='counter'&&s.today.hands?.pip?.manual&&!prev.game.today.hands?.pip?.manual&&prev.game.today.hands?.pip?.serial)announce(app,'pip','handoff');
 }
 if(change)showCrew(v);
 if(app.scene==='counter'){
  const u=app.station;
  if(stationSignature(prev.game.k,u)!==stationSignature(s.k,u)||
   prev.game.today.hands?.pip?.manual!==s.today.hands?.pip?.manual)app.drawCounter();
 }else if(app.scene==='field'&&change&&farmChanged(prev.game,s)){
  if(!s.herd.some(c=>c.id===app.ranch.cow))app.ranch.cow=s.herd[0].id;
  if(app.ranch.land)notifyLand(app,prev.game.farm,s.farm);
  if(app.overlay==='ranch'){
   // A rejected recipe must stay editable. Only announce confirmed, newly made lots.
   if(app.ranch.page==='prep'&&s.lots.length>prev.game.lots.length){
    if(!s.prep){
     app.ranch.page='start';app.ranch.groupTray=s.lots.at(-1)?.id;
    }
    const lot=s.lots.at(-1);
    if(lot)app.toast('已上架 '+lot.id+' · '+lot.name+' '+lot.grams+' g，可到菜单查看');
   }
   if(s.prep?.step!==prev.game.prep?.step)app.redraw();
   else refreshPanel(app);
  }
 }else if(app.scene==='brush'&&change&&!s.herd.some(c=>c.id===app.ranch.cow&&!c.brushed)){
  app.world.care.close();app.draw();app.toast('队友已照料这头牛');
 }else if(app.scene==='pasture'&&change){
  if(app.overlay==='atlas')app.redraw(true);
  if(app.overlay==='pump'){
   if(s.today.waterworks?.includes(app.pumping))app.back();else app.redraw(true);
  }
  if(prev.game.today.waterworks?.length!==s.today.waterworks?.length||prev.game.today.reunited!==s.today.reunited)
   app.toast(s.log[0]?.text||'牧场委托已完成');
  if(s.today.finds?.length>(prev.game.today.finds?.length||0)){
   if(app.overlay==='journal')app.redraw(true);
   app.toast(s.log[0]?.text||'队友记录了新的印记');
  }
  if(prev.game.outing.opened==null&&s.outing.opened!=null)app.audio.fx('unlatch');
  if(!prev.game.today.picture&&s.today.picture)app.toast('报社选中「'+s.today.picture.title+'」 · +$'+s.today.picture.pay);
  if(prev.game.outing.called!==s.outing.called){
   const leaders=new Set(s.outing.herd.map(v=>v.leader));
   const changed=s.outing.herd.some((v,i)=>v.leader!==prev.game.outing.herd[i]?.leader);
   if(changed)app.toast(leaders.size===1?v.players[s.outing.herd[0].leader].name+' 正在带领全群':'已分好队，跟随你的是同色标记的牛');
   app.audio.fx(changed?'roundUp':'whistle');
  }
 }
}
