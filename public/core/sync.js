import {originOf} from './stock.js';
import {view,isView} from './coop.js';
import {scalarTree} from './save.js';

// Reliable events advance revision. Each disposable sample is self-contained
// relative to its revision and can be applied without earlier samples.
const motionKeys=['minute','hunger','fatigue'];
const panKeys=['seconds','contact','brown','skin','marks','core','peak','oil','melt','smoke','water'];
const cowKeys=['food','water','calm','fed','feed','checked','trust','basis'];
const oxKeys=['x','z','speed','angle','graze','sip','walk','waiting','missed','munch','drinking','ate','drank','field','plot','visited','look','rested','bond','parked','relaxUntil','forageX','forageZ','next'];
const faunaKeys=['x','z','tx','tz','speed','angle','flight','phase','next'];
const riderKeys=['x','z','tx','tz','speed','angle','pace','rest','heading','free','horse','cut','race','drove','hay','camp','spaceUntil'];
const access=(o,keys)=>o?keys.map(k=>o[k]??null):null;
function merge(o,keys,values){
 if(!o||!values||!Array.isArray(values)||values.length!==keys.length)throw Error('incomplete snapshot');
 const copy={...o};
 keys.forEach((k,i)=>{
  // Optional rider attachments disappear in a single tick. JSON uses null
  // for the empty slot, while the save validator expects absence.
  if(keys===riderKeys&&(k==='horse'||k==='cut'||k==='race'||k==='drove'||k==='hay'||k==='camp'||k==='spaceUntil')&&values[i]===null)delete copy[k];
  else copy[k]=values[i];
 });
 return copy;
}
const zip=(list,keys,vals)=>list.map((v,i)=>v?merge(v,keys,vals[i]):null);
export function sample(m){
 const {seq,revision,game:s,tap}=m;
 const msg={seq,revision,countdown:m.countdown,tap};
 if(!s)return msg;
 msg.time=access(s,motionKeys);
 if(s.today.hands)msg.hands=s.today.hands;
 const k=s.k,p=s.outing;
 if(k){
  msg.cook={time:k.time,grease:k.grease,plates:k.plates,oil:k.oil,fryer:k.fryer,cup:k.cup,toast:k.toast,probe:k.probe??null};
  msg.hobs=k.pans.map(v=>access(v,panKeys));
  msg.plate=k.stack.map(v=>v.type==='meat'?access(v,panKeys):v.melt??null);
 }else if(p){
  msg.trip={trail:m.players.map(p=>p?.work.trail??null),time:p.time,dog:p.dog,used:p.used,fed:s.today.fed,grass:s.grass,herd:p.herd.map(v=>access(v,oxKeys)),
   farm:s.herd.map(c=>access(c,cowKeys)),riders:p.riders.map(v=>access(v,riderKeys))};
  if(p.helper)msg.trip.helper=p.helper;
  if(p.muster)msg.trip.muster=p.muster;
  if(p.fold)msg.trip.fold=p.fold;
  if(p.drive)msg.trip.drive=p.drive;
  if(p.seek)msg.trip.seek=p.seek;
  msg.trip.range=s.range;
  if(p.cropped)msg.trip.cropped=p.cropped;
  if(p.hayFed){msg.trip.hay=[p.hayFed,s.feedStock,s.farm.hay,s.today.hayUsed??0]}
  if(p.fauna)msg.trip.fauna=p.fauna.map(v=>access(v,faunaKeys));
  if(s.today.herded)msg.trip.herded=s.today.herded;
  if(s.totals.herded!=null)msg.trip.drives=s.totals.herded;
 }else if(s.state==='ranch')msg.poses=m.players.map(p=>p?.pose??null);
 return msg;
}
export function applySample(prev,msg){
 try{
  if(!prev||!msg||msg.seq<=prev.seq||prev.revision!==msg.revision||!scalarTree(msg))return;
  const v={...prev,seq:msg.seq,countdown:msg.countdown,tap:msg.tap};
  if(v.game){
   const s=v.game=merge(v.game,motionKeys,msg.time);
   const k=s.k,p=s.outing,d=msg.trip;
   if(msg.hands)s.today={...s.today,hands:msg.hands};
   if(k){
    const {time,grease,plates,oil,fryer,cup,toast,probe}=msg.cook;
    s.k={...k,time,grease,plates,oil,fryer,cup,toast,probe,
     pans:zip(k.pans,panKeys,msg.hobs),
     stack:k.stack.map((v,i)=>v.type==='meat'?merge(v,panKeys,msg.plate[i]):Number.isFinite(msg.plate[i])?{...v,melt:msg.plate[i]}:v)};
   }else if(p){
    v.players=v.players.map((q,i)=>q?{...q,work:{...q.work,trail:d.trail[i]}}:null);
    s.range=d.range;s.grass=d.grass;s.today={...s.today,fed:d.fed};
    if(d.herded!==undefined)s.today.herded=d.herded;
    if(d.drives!==undefined)s.totals={...s.totals,herded:d.drives};
    s.herd=zip(s.herd,cowKeys,d.farm);
    s.outing={...p,time:d.time,dog:d.dog,used:d.used,herd:zip(p.herd,oxKeys,d.herd),riders:zip(p.riders,riderKeys,d.riders)};
    if(p.helper)s.outing.helper=d.helper;
    if(p.muster)s.outing.muster=d.muster;
    if(p.fold)s.outing.fold=d.fold;
    if(p.drive)s.outing.drive=d.drive;
    if(p.seek)s.outing.seek=d.seek;
    if(d.cropped)s.outing.cropped=d.cropped;
    if(d.hay){
     const [n,stock,hay,used]=d.hay;
     s.feedStock=stock;s.farm={...s.farm,hay};s.outing.hayFed=n;
     if(used)s.today.hayUsed=used;
    }
    if(p.fauna)s.outing.fauna=zip(p.fauna,faunaKeys,d.fauna);
   }else if(s.state==='ranch')v.players=v.players.map((p,i)=>p?{...p,pose:msg.poses[i]}:null);
  }
  if(isView(v))return v;
 }catch{}
}
// Station changes normally need just the new kitchen and ingredient counts.
// A gap or a changed order requires a full reliable sync from the authority.
export function event(m,i,lastRevision){
 const v=view(m,i),s=m.game;
 if(lastRevision!==m.revision-1||m.barrier===m.revision||!s?.ticket||s.review)return {t:'sync',view:v};
 const {seq,revision,players,call,tap}=v;
 // Cooking a patty changes its original contract's draw as well as the
 // labelled tray. Send only active counters, not the whole historic book.
 const live=new Set(s.lots.map(originOf));
 const drawn=s.meatBook?.filter(e=>e.draw&&live.has(e.id)).map(e=>[e.id,e.draw])||[];
 return {t:'station',seq,revision,players,call,tap,day:s.day,ticket:s.ticket.id,
  changed:{drawn,k:s.k,stock:s.stock,produce:s.farm.produce,lots:s.lots,minute:s.minute,hunger:s.hunger,fatigue:s.fatigue}};
}
export function applyEvent(prev,msg){
 try{
  if(msg?.t==='sync'){
   const v=msg.view;
   if((!prev||v.seq>prev.seq&&prev.seat===v.seat)&&isView(v))return v;
  }else if(msg?.t==='station'&&prev&&msg.revision===prev.revision+1&&msg.seq>prev.seq&&
   prev.game?.day===msg.day&&prev.game?.ticket?.id===msg.ticket&&Number.isInteger(msg.ticket)){
   const {seq,revision,players,call,tap}=msg;
   const {k,stock,produce,lots,minute,hunger,fatigue}=msg.changed;
   const farm={...prev.game.farm,produce};
   const draw=new Map(msg.changed.drawn||[]);
   const meatBook=prev.game.meatBook?.map(e=>draw.has(e.id)?{...e,draw:draw.get(e.id)}:e);
   const v={...prev,seq,revision,players,call,tap,game:{...prev.game,k,stock,farm,lots,meatBook,minute,hunger,fatigue}};
   if(isView(v))return v;
  }
 }catch{}
}
