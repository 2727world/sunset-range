import {newContest,command,enter,leave,advance,roomId,validCode,view,isView} from '../core/duel.js';
import {readSave} from '../core/save.js';
const work='sunset-range',slot='range-v1';
async function loadSdk(){
 if(window.VibeHub)return window.VibeHub;
 const url='https://gamesvibe.app/sdk/v3/vibehub.js';
 let tag=document.querySelector('script[src="'+url+'"]');
 if(!tag){tag=document.createElement('script');tag.async=true;tag.src=url;document.head.appendChild(tag)}
 await new Promise((ok,no)=>{
  const fail=()=>{clearTimeout(timer);tag.remove();no(Error('平台暂未连接'))};
  const timer=setTimeout(fail,12000);
  tag.addEventListener('load',()=>{clearTimeout(timer);ok()},{once:true});
  tag.addEventListener('error',fail,{once:true});
 });
 return window.VibeHub;
}
export function platform(){
 let vibe=null,connecting,stop,session;
 const info={kind:'vibe',label:'本机模式',ready:false,error:false,user:null};
 return {
  info,
  async connect(notify){
   if(connecting)return connecting;
   const setUser=u=>{
    info.user=u;info.label=u?(u.isGuest?'游客':u.name):'未登录';
    if(!u&&session){session.expire();session=null}
    notify();
   };
   connecting=(async()=>{
    try{
     const sdk=await loadSdk();
     vibe=await sdk.init({work,guest:'auto'});
     info.ready=true;info.error=false;stop?.();stop=vibe.onAuthChange(setUser);setUser(vibe.user);
    }catch{
     info.ready=false;info.error=true;info.label='本机模式';notify();
    }finally{connecting=null}
   })();
   return connecting;
  },
  login:()=>vibe.login(),
  logout:()=>vibe.logout(),
  async get(){
    if(!info.user||info.user.isGuest)throw Error('请先登录 VibeHub');
    const result=await vibe.save.blob.get(slot);
    return result?{save:readSave(new TextDecoder().decode(result.data))}:null;
  },
  async put(s,auto=false){
    if(auto)return false;
    if(!info.user||info.user.isGuest)throw Error('请先登录 VibeHub');
    await vibe.save.blob.put(slot,new TextEncoder().encode(JSON.stringify(s)),{contentType:'application/json'});return true;
  },
  async join(opts,events){
   if(!vibe)throw Error('VibeHub 连接中，请稍后再试');
   if(!vibe.user)await vibe.loginGuest({name:opts.name});
   session?.leave();session=await joinTable(vibe,opts,events);
   return session;
  }
 };
}

// House authority only. Reliable channel carries commands, confirmations and
// transitions. Lossy snapshots replace old ones without replaying actions.
export async function joinTable(vibe,{create,code,name},events){
 if(create)code=roomId();
 if(!validCode(code))throw Error('房间码无效');
 const key='sr-'+code;
 if(!create){
  const meta=await vibe.rooms.get(key);
  if(!meta||meta.open===false)throw Error('房间未开放，请检查房间码');
  if(meta.players>=2)throw Error('对局已满');
 }
 const room=await vibe.room.join(key,{topology:'host',forwardClientBroadcasts:false});
 let stopped=false,remote=null,ticker,timeout,helloTimer,order=0,lastReceived=0,confirmed=false,seen=-1;
 let lastTime=performance.now(),quota=35,finalRound=-1;
 const host=create,m=host?newContest():null;
 // Keep the guest's seat across brief transport outages. An explicit bye
 // remains final. Never replay a delayed flip or sale on a different order.
 const seatKey=host?null:roomId()+roomId()+roomId();
 let guestKey=null,heartbeat,lastHeard=Date.now(),recovering=false,readyIntent=null;
 const send=(msg,to=remote)=>{
  if(!to||stopped)return;
  try{room.send(msg,to)}catch{if(to===remote)recover()}
 };
 const heard=()=>{lastHeard=Date.now();recovering=false};
 function recover(){
  if(!remote||stopped||recovering)return;
  recovering=true;
  warnRoute('正在恢复对战连接，暂时保留席位…');
  try{room.reconnect?.(remote)}catch{}
 }
 function pulse(){
  if(stopped||!remote)return;
  const gap=Date.now()-lastHeard;
  if(gap>=12000){
   if(host)guestLeft();else lost('无法恢复房主连接，本次对决结束');
   return;
  }
  if(gap>3700)recover();
  if(host)return;
  try{
   room.sendToHost({t:'ping',seatKey,seq:seen,sync:recovering});
   // Duplicate ready requests use the same sequence number. A delayed
   // packet is harmless, even when both clients clicked at the same time.
   if(readyIntent)room.sendToHost(readyIntent);
  }catch{recover()}
 }
 const stop=()=>{
   if(stopped)return;
   stopped=true;clearTimeout(timeout);clearInterval(helloTimer);clearInterval(heartbeat);ticker?.stop();
   try{room.leave()}catch{}
 };
 const lost=reason=>{if(!stopped){stop();events.closed(reason)}};
 const receive=v=>{
  if(stopped||!isView(v)||v.seq<=seen)return;
  clearInterval(helloTimer);clearTimeout(timeout);confirmed=true;
  if(readyIntent&&(!['lobby','finished'].includes(v.phase)||v.players[1]?.ready===readyIntent.action.value))readyIntent=null;
  seen=v.seq;events.frame(v,code);
 };
 const hello=()=>{
   if(stopped||host||room.isHost)return;
   try{room.sendToHost({t:'hello',name,protocol:1,seatKey})}catch{}
 };
 function publish(force=false){
  if(!host||stopped||!m.players[0])return;
  receive(structuredClone(view(m,0)));
  if(remote&&m.players[1]){
   const v=view(m,1);
   if(force)send({t:'sync',view:v});
   else try{room.sendRealtime({t:'snap',view:v},remote)}catch{recover()}
  }
  if(m.result&&finalRound!==m.round){
   finalRound=m.round;
   room.data.set('last-result',m.result,{ttl:1200}).catch(()=>events.error('本场结果未写入房间记录'));
  }
 }
 function processAction(seat,action){
  const error=command(m,seat,action);
  if(error){if(seat===0)events.error(error);else send({t:'reject',message:error});return}
  if(remote)send({t:'confirmed',seat,op:action.op,seq:m.seq});
  publish(true);
 }
 function guestLeft(){
  if(!remote||!host||stopped)return;
  leave(m,1);remote=null;lastReceived=0;guestKey=null;recovering=false;
  if(m.phase==='lobby')room.announce({open:true,listed:false,max:2}).catch(()=>{});
  publish(true);
 }
 room.onMessage((msg,from)=>{
  if(stopped||!msg||typeof msg.t!=='string')return;
  if(host){
   if((msg.t==='hello'||msg.t==='ping')&&remote&&guestKey&&msg.seatKey===guestKey&&from!==remote){
    remote=from;heard();publish(true);return;
   }
   if(msg.t==='hello'&&msg.protocol===1){
    if(remote===from){heard();publish(true);return}
    if(remote||m.phase!=='lobby'){send({t:'denied',message:'房间已满'},from);return}
    if(enter(m,1,msg.name))return;
    guestKey=typeof msg.seatKey==='string'&&msg.seatKey.length===18?msg.seatKey:null;
    remote=from;lastReceived=0;heard();publish(true);return;
   }
   if(!remote||from!==remote)return;
   const recoveringNow=recovering;heard();
   if(msg.t==='ping'){
    if(recoveringNow||msg.sync||m.seq-msg.seq>18||(msg.seq!==m.seq&&!['countdown','playing'].includes(m.phase)))publish(true);
    else send({t:'pong'});
    return;
   }
   if(msg.t==='bye'){guestLeft();return}
   if(msg.t!=='act'||!Number.isSafeInteger(msg.index)||msg.index<=lastReceived)return;
   const t=performance.now();quota=Math.min(35,quota+(t-lastTime)*.022);lastTime=t;
   if(--quota<0)return;
   lastReceived=msg.index;
   processAction(1,msg.action);
  }else{
   if(from!==room.hostId&&from!==remote)return;
   remote=from;heard();
   if(msg.t==='reject'){readyIntent=null;events.error(String(msg.message).slice(0,84))}
   if(msg.t==='denied')lost('房间已满或已解散');
   if(msg.t==='bye')lost('房主已离开');
   if(msg.t==='sync'||msg.t==='snap')receive(msg.view);
  }
 });
 // The SDK probes standby relays even during a healthy peer connection.
 // Diagnose the route to the actual player before interrupting a timed order.
 let lastWarning=-Infinity;
 const warnRoute=message=>{
  if(!remote||performance.now()-lastWarning<8000)return;
  lastWarning=performance.now();events.error(message);
 };
 room.onPeer(({type,id})=>{
  if(stopped)return;
  if(type==='join'){if(!host)hello();else if(remote===id)publish(true)}
  if(type==='reconnecting'&&id===remote)warnRoute('正在恢复对战连接…');
  if(type==='error'&&remote){
   const path=room.networkStats?.().targets?.[remote]?.path;
   const open=room.peers?.().some(p=>p.id===remote&&p.open&&!p.reconnecting);
   if(!open&&path!=='direct'&&path!=='relay')warnRoute('暂时无法连接对手，正在检查房间');
  }
  if(type==='leave'&&id===remote)recover();
 });
 room.onHostChange(({previousHostId,hostId,isHost})=>{
  if(stopped)return;
  if(previousHostId&&hostId!==previousHostId&&isHost!==host)lost('房主已离线，对战结束');
  else if(!host&&!isHost)hello();
 });
 try{
  heartbeat=setInterval(pulse,1500);
  if(host){
   if(!room.isHost)throw Error('房间码正被使用，请重试建房');
   enter(m,0,name);
   await room.announce({open:true,listed:false,max:2,mode:'双人煎台'});
   publish(true);
   ticker=room.createTicker(20,dtMs=>{
    if(stopped||!room.isHost||!['playing','countdown'].includes(m.phase))return;
    if(m.phase==='countdown'&&recovering)return;
    const phase=m.phase,progress=m.players.map(p=>p.results.length).join();
    advance(m,Math.min(5,dtMs/1000));
    const edge=phase!==m.phase||progress!==m.players.map(p=>p.results.length).join();
    publish(edge);
   });
  }else{
   if(room.isHost)throw Error('原房间已关闭，请重新核对房间码');
   helloTimer=setInterval(hello,1100);
   timeout=setTimeout(()=>{if(!confirmed)lost('连接超时，请确认房主在线')},20000);
   hello();
  }
 }catch(e){stop();throw e}
 return {
  send(action){
   if(stopped)return;
   if(host){processAction(0,action);return}
   const msg={t:'act',index:++order,action};
   if(action.op==='ready')readyIntent=msg;
   try{room.sendToHost(msg)}catch{recover()}
  },
  leave(){
   if(stopped)return;
   try{if(host)send({t:'bye'});else room.sendToHost({t:'bye'})}catch{}
   stop();
  },
  expire(){lost('登录状态已变更，请重新进入房间')}
 };
}
