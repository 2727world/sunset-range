import {scalarTree,validDuelKitchen} from './save.js';
import {action,createSave,tick} from './life.js';
import {newTicket} from './kitchen.js';
import {idName,one,clamp} from './catalog.js';

// The same rules run inside the independent server and in the VibeHub room host.
export const ROUND_SECONDS=240,ORDERS=2;
const kitchenOps=new Set(['heat','drop','transfer','flip','press','lid','probe','lift','season','discard','toast','takeToast',
 'binToast','add','close','undo','clear','side','takeSide','binSide','deliver','refuse','next']);
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const roomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),n=>alphabet[n%alphabet.length]).join('');
export const validCode=v=>typeof v==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(v);
export function newContest(seed=Date.now()>>>0){
 return {seed:seed>>>0,phase:'lobby',countdown:3,left:ROUND_SECONDS,round:1,seq:0,players:[null,null],result:null,tickets:[]};
}
export function enter(m,seat,name){
 if(m.phase!=='lobby'||![0,1].includes(seat)||m.players[seat])return '房间已满或已开赛';
 m.players[seat]={name:idName(name,12)||'厨师 '+(seat+1),ready:false,done:false,score:0,results:[],s:null};
 m.seq++;return '';
}
function begin(m){
 m.phase='countdown';m.countdown=3;m.left=ROUND_SECONDS;
 m.result=null;
 const seed=(m.seed+m.round*13919)>>>0;
 for(const p of m.players){
  const s=createSave(seed);action(s,{op:'open'});
  s.today.orders=ORDERS;
  // The ticket list is fixed before either player can use an ingredient.
  for(const lot of s.lots)lot.grams=2600;
  Object.assign(p,{s,ready:false,score:0,done:false,results:[]});
 }
 const source=m.players[0].s;
 m.tickets=[source.ticket,newTicket({...source,day:2},1,true)];
 m.tickets[1].surprise=false;
 for(const p of m.players)p.s.ticket=structuredClone(m.tickets[0]);
}
function end(m,cause,leaver=-1){
 if(m.phase==='finished')return;
 m.phase='finished';
 const points=m.players.map(p=>p?.score??0);
 const winner=leaver>=0?1-leaver:points[0]===points[1]?-1:Number(points[1]>points[0]);
 m.result={cause,winner,points,seconds:one(ROUND_SECONDS-m.left),round:m.round,
  names:m.players.map(p=>p?.name??''),completed:m.players.map(p=>p?.results.length??0)};
 for(const p of m.players)if(p)p.ready=false;
 m.seq++;
}
export function leave(m,seat){
 if(!m.players[seat])return;
 if(m.phase==='playing'||m.phase==='countdown')end(m,'leave',seat);
 m.players[seat]=null;
 if(m.phase==='lobby'&&m.players[1-seat])m.players[1-seat].ready=false;
 m.seq++;
}
function score(m,p){
 const r=p.s.review;
 if(!r||p.results.length>=p.s.today.scores.length)return;
 const points=r.accepted?Math.round(r.score+clamp((90-r.seconds)/9,0,10)):0;
 p.score+=points;p.results.push({score:r.score,points,accepted:r.accepted,seconds:r.seconds,stars:r.stars});
 p.done=p.results.length===ORDERS;
 if(m.players.every(p=>p.done))end(m,'served');
}
// Explicitly allow only kitchen verbs and primitive command fields. No client
// positions, tickets, clocks, cooking results, scores or inventory are accepted.
export function command(m,seat,raw){
 if(![0,1].includes(seat)||!m.players[seat])return '尚未进入房间';
 if(!raw||typeof raw.op!=='string')return '未知操作';
 const p=m.players[seat];
 if(raw.op==='ready'&&['lobby','finished'].includes(m.phase)){
   if(m.phase==='finished'&&!m.players.every(Boolean))return '对手已离开，请返回大厅';
   p.ready=!!raw.value;
   if(m.players.every(q=>q?.ready)){
    if(m.phase==='finished')m.round++;
    begin(m);
   }
   m.seq++;return '';
 }
 if(m.phase!=='playing'||p.done)return '请等待下一场比赛';
 if(!kitchenOps.has(raw.op))return '比赛只允许厨房操作';
 if(raw.op==='next'){
  if(!p.s.review)return '正在处理当前订单';
  p.s.review=null;p.s.served=null;
  p.s.ticket=structuredClone(m.tickets[p.results.length]);
  p.s.ticket.time=p.s.k.time;
 }else{
  const a={op:raw.op,i:raw.i,to:raw.to,grill:raw.grill===true,light:raw.light===true,value:raw.value};
  for(const k of ['id','style','lot'])if(typeof raw[k]==='string'&&raw[k].length<=40)a[k]=raw[k];
  const error=action(p.s,a);if(error)return error;
  score(m,p);
 }
 m.seq++;return '';
}
export function advance(m,seconds){
 if(!Number.isFinite(seconds)||seconds<=0)return;
 if(m.phase==='countdown'){
  m.countdown-=seconds;m.seq++;
  if(m.countdown>1e-6)return;
  seconds=Math.max(0,-m.countdown);m.countdown=0;m.phase='playing';
 }
 if(m.phase!=='playing')return;
 const dt=Math.min(m.left,seconds);m.left=Math.max(0,m.left-dt);m.seq++;
 for(const p of m.players)if(!p.done){tick(p.s,dt);score(m,p)}
 if(m.left<=.00001)end(m,'time');
}
function displayPlayer(p){
 if(!p)return null;
 const {name,ready,score,results,done}=p;
 const k=p.s?.k;
 return {name,ready,score,results,done,pans:k?.pans.filter(Boolean).length||0,layers:k?.stack.length||0};
}
export function view(m,seat){
 const s=m.players[seat]?.s;
 return {seq:m.seq,phase:m.phase,round:m.round,countdown:one(m.countdown),left:one(m.left),seat,result:m.result,
   players:m.players.map(displayPlayer),game:s?{day:s.day,state:s.state,minute:s.minute,stock:s.stock,
    lots:s.lots,feature:s.feature,k:s.k,review:s.review,ticket:s.ticket,today:{scores:s.today.scores,orders:ORDERS}}:null};
}
// Peer messages are not save files, but every value used by the HUD and
// renderer still has to be of the expected type before the frame is installed.
const pair=(arr,predicate)=>Array.isArray(arr)&&arr.length===2&&arr.every(predicate);
const player=p=>p===null||typeof p?.name==='string'&&Number.isFinite(p.score)&&Number.isInteger(p.pans)&&Number.isInteger(p.layers)&&
 typeof p.ready==='boolean'&&typeof p.done==='boolean'&&Array.isArray(p.results)&&p.results.length<=ORDERS&&
 p.results.every(r=>Number.isFinite(r?.points)&&Number.isFinite(r.seconds));
const outcome=r=>['served','time','leave'].includes(r?.cause)&&[-1,0,1].includes(r.winner)&&
 pair(r.names,x=>typeof x==='string')&&pair(r.points,Number.isFinite)&&pair(r.completed,Number.isInteger)&&Number.isFinite(r.seconds);
export function isView(v){
 try{
  return !!v&&[0,1].includes(v.seat)&&Number.isSafeInteger(v.seq)&&['lobby','countdown','playing','finished'].includes(v.phase)&&
   pair(v.players,player)&&!!v.players[v.seat]&&Number.isFinite(v.left)&&Number.isFinite(v.countdown)&&Number.isInteger(v.round)&&
   (v.phase!=='finished'||outcome(v.result))&&(v.phase==='lobby'||validDuelKitchen(v.game))&&scalarTree(v);
 }catch{return false}
}
