import {newRoom,command,enter,leave,advance,roomId,validCode,view,intent,seats,continuous} from '../core/coop.js';
import {event,sample,applyEvent,applySample} from '../core/sync.js';
import {readSave} from '../core/save.js';
const work='sunset-range',slot='range-v1';
async function loadSdk(){
 if(window.VibeHub)return window.VibeHub;
 const url='https://gamesvibe.app/sdk/v3/vibehub.js';
 let tag=document.querySelector('script[src="'+url+'"]');
 // A script can fail before the entry module ever runs. Such a tag will
 // never emit another event. A slow download, however, can still succeed.
 if(tag&&performance.getEntriesByName?.(url).some(e=>e.initiatorType==='script'&&e.responseEnd>0)){
  await new Promise(resolve=>setTimeout(resolve,20));
  if(window.VibeHub)return window.VibeHub;
  tag.remove();tag=null;
 }
 const fresh=!tag;
 if(fresh){tag=document.createElement('script');tag.async=true;tag.src=url}
 await new Promise((ok,no)=>{
  const finish=()=>{
   tag.removeEventListener('load',finish);tag.removeEventListener('error',finish);clearTimeout(timer);
   if(window.VibeHub){ok();return}
   tag.remove();no(Error('平台暂未连接'));
  };
  const timer=setTimeout(finish,90000);
  tag.addEventListener('load',finish);tag.addEventListener('error',finish);
  if(fresh)document.head.appendChild(tag);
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
   if(info.ready)return;
   info.error=false;
   const slow=setTimeout(()=>{info.label='本机模式 · 正在重连';notify()},12000);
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
    }finally{clearTimeout(slow);connecting=null}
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

// VibeHub host topology. The authority advances one farm at 20 Hz. Commands
// are ordered on the reliable channel. Each guest owns an independent seat,
// retry window and movement stream. No game state is written per tick.
export async function joinTable(vibe,{create,code,name},events){
 if(create)code=roomId();
 if(!validCode(code))throw Error('房间码无效');
 const key='sr-'+code;
 if(!create){
  const meta=await vibe.rooms.get(key);
  if(!meta||meta.open===false)throw Error('房间未开放，请检查房间码');
  if(meta.players>=seats)throw Error('牧场已经满员');
 }
 const room=await vibe.room.join(key,{topology:'host',forwardClientBroadcasts:false});
 const host=!!create,m=host?newRoom():null;
 const peers=new Map();
 const account=(id,seat,key)=>({id,seat,key,heard:Date.now(),recovering:false,lastAct:0,lastMove:0,quota:48,stamp:performance.now(),revision:-1});
 const house=host?null:account(room.hostId,0,roomId()+roomId()+roomId());
 let stopped=false,latest,ticker,timeout,helloTimer,heartbeat,readyIntent,order=0,receipt='';
 let lastWarning=-Infinity,part=0,assembling=null,currentAnnouncement='';
 // First visits can compile entirely new programs on a slower teammate's
 // GPU. A still-open data channel earns one bounded window per scene.
 const openedScenes=new Set();
 let firstRenderUntil=0;
 const warn=message=>{
  if(stopped||performance.now()-lastWarning<8000)return;
  lastWarning=performance.now();events.error(message);
 };
 const announce=()=>{
  if(!host||stopped||!room.isHost)return;
  const open=m.phase==='lobby'&&peers.size<seats-1;
  const sign=String(open);
  if(currentAnnouncement===sign)return;
  currentAnnouncement=sign;
  return room.announce({open,listed:false,max:seats,mode:'牧场协作 · 2–4 人'}).catch(e=>{
   currentAnnouncement='';
   if(!latest)throw e;
  });
 };
 const stop=()=>{
   if(stopped)return;
   stopped=true;clearTimeout(timeout);clearInterval(helloTimer);clearInterval(heartbeat);ticker?.stop();
   try{room.leave()}catch{}
 };
 const lost=reason=>{if(!stopped){stop();events.closed(reason)}};
 function recover(peer){
  if(!peer||stopped||peer.recovering)return;
  peer.recovering=true;
  warn('正在恢复协作连接，短暂保留席位…');
  try{room.reconnect?.(peer.id)}catch{}
 }
 const heard=p=>{p.heard=Date.now();p.recovering=false;p.stalledUntil=0};
 function send(peer,msg){
  if(!peer||stopped)return;
  try{
   // Split large late-game receipts only on the reliable channel.
   if(msg.t==='sync'||msg.t==='station'){
    const str=JSON.stringify(msg);
    if(str.length>6400){
     const id=++part,n=Math.ceil(str.length/6400);
     for(let j=0;j<n;j++)room.send({t:'part',id,j,n,body:str.slice(j*6400,(j+1)*6400)},peer.id);
     return;
    }
   }
   room.send(msg,peer.id);
  }catch{recover(peer)}
 }
 function receive(v){
  if(stopped||!v||latest&&v.seq<=latest.seq)return;
  clearTimeout(timeout);clearInterval(helloTimer);
  if(readyIntent&&(v.phase!=='lobby'||v.players[v.seat]?.ready===readyIntent.action.value))readyIntent=null;
  const s=v.game;
  if(s&&v.phase==='playing'){
   const scene=s.outing?.muster?'yard':s.outing?'pasture':s.k?'grill':s.state==='ranch'?'ranch':'';
   if(scene&&!openedScenes.has(scene)){
    openedScenes.add(scene);firstRenderUntil=Date.now()+30000;
   }
  }
  latest=v;events.frame(v,code);
 }
 function hello(){
  if(stopped||host||room.isHost)return;
  try{room.sendToHost({t:'hello',name,protocol:2,seatKey:house.key})}catch{}
 }
 function full(peer){
  send(peer,{t:'sync',view:view(m,peer.seat)});peer.revision=m.revision;
 }
 function publish(force=false){
  if(stopped||!host||!m.players[0])return;
  if(!force&&latest?.seq===m.seq)return;
  const changed=latest?.revision!==m.revision;
  if(changed)announce();
  // Publish peers first. Rendering callbacks can immediately enqueue a new role or location.
  let snap;
  for(const p of peers.values()){
   if(force||p.revision!==m.revision){
    send(p,event(m,p.seat,force?-1:p.revision));p.revision=m.revision;
   }else{
    snap??={t:'snap',data:sample(m)};
    try{room.sendRealtime(snap,p.id)}catch{recover(p)}
   }
  }
  const key=m.result&&[m.result.run,m.result.day].join('-');
  if(key&&receipt!==key){
   receipt=key;
   const {day,run,good,orders,income,score,members}=m.result;
   room.data.set('last-service',{day,run,good,orders,income,score,crew:members.length},{ttl:1200})
    .catch(()=>events.error('日报未写入房间记录'));
  }
  receive(structuredClone(view(m,0)));
 }
 function remove(p){
  if(!host||!p||!peers.delete(p.id))return;
  leave(m,p.seat);publish(true);
 }
 function processAction(peer,a){
  const error=command(m,peer?.seat||0,a);
  if(error){
   if(!peer)events.error(error);
   else if(!continuous(a))send(peer,{t:'reject',message:error});
   return;
  }
  if(!continuous(a))publish();
 }
 let lastPulse=Date.now();
 function pulse(){
  if(stopped)return;
  const now=Date.now(),blocked=now-lastPulse>3500;
  lastPulse=now;
  for(const p of host?[...peers.values()]:[house]){
   if(!host&&!latest)continue;
   const gap=now-p.heard;
   // The browser may have queued real packets behind a first WebGL
   // frame. Give them three beats to arrive before declaring a loss.
   // Only a received packet can renew this grace. Never forge a ping.
   if(blocked&&gap>3500&&!p.stalledUntil)p.stalledUntil=Math.min(now+4500,p.heard+36000);
   const loading=gap>3700&&now<firstRenderUntil&&gap<30000&&
    room.peers?.().some(link=>link.id===p.id&&link.open&&!link.reconnecting);
   const grace=now<p.stalledUntil||loading;
   if(gap>=12000&&!grace){
    if(host)remove(p);else lost('房主连接超时，已退出协作牧场');
    continue;
   }
   if(gap>3700&&!grace)recover(p);
   if(host&&blocked&&grace)full(p);
   if(!host)try{
    room.sendToHost({t:'ping',seatKey:p.key,seq:latest.seq,revision:latest.revision,sync:grace||p.recovering});
    if(readyIntent)room.sendToHost(readyIntent);
   }catch{recover(p)}
  }
 }
 function fromMember(msg,from){
  let p=peers.get(from);
  if(msg.t==='hello'||msg.t==='ping'){
   if(typeof msg.seatKey!=='string'||!/^[A-HJ-NP-Z2-9]{18}$/.test(msg.seatKey))return;
   if(!p){
    const old=[...peers.values()].find(v=>v.key===msg.seatKey);
    if(old){
     peers.delete(old.id);old.id=from;peers.set(from,old);heard(old);full(old);return;
    }
   }
   if(msg.t==='hello'){
    if(msg.protocol!==2){send({id:from},{t:'denied'});return}
    if(p){if(p.key===msg.seatKey){heard(p);full(p)}return}
    const i=m.players.indexOf(null);
    if(i<1||enter(m,i,msg.name)){send({id:from},{t:'denied'});return}
    peers.set(from,account(from,i,msg.seatKey));publish(true);return;
   }
  }
  if(!p||p.key!==msg.seatKey)return;
  const recovering=p.recovering;
  heard(p);
  if(msg.t==='ping'){
   if(recovering||msg.sync||msg.revision!==m.revision||m.seq-msg.seq>18)full(p);
   else send(p,{t:'pong'});
   return;
  }
  if(msg.t==='bye'){remove(p);return}
  if(msg.t!=='act'||!Number.isSafeInteger(msg.index)||msg.index<=0)return;
  const time=performance.now();p.quota=Math.min(48,p.quota+(time-p.stamp)*.03);p.stamp=time;
  if(--p.quota<0)return;
  const move=continuous(msg.action);
  if(move){
   if(msg.index<=p.lastMove)return;
   p.lastMove=msg.index;
  }else{
   if(msg.index<=p.lastAct)return;
   p.lastAct=msg.index;
   if(msg.action?.op==='lead')p.lastMove=Math.max(p.lastMove,msg.index);
  }
  processAction(p,msg.action);
 }
 function fromHouse(msg,from){
  if(from!==room.hostId&&from!==house.id)return;
  house.id=from;heard(house);
  if(msg.t==='part'){
   if(!Number.isInteger(msg.n)||msg.n<2||msg.n>85||typeof msg.body!=='string'||msg.body.length>6400)return;
   if(msg.j===0)assembling={id:msg.id,n:msg.n,parts:[]};
   if(!assembling||assembling.id!==msg.id||assembling.n!==msg.n||msg.j!==assembling.parts.length)return;
   assembling.parts.push(msg.body);
   if(assembling.parts.length!==msg.n)return;
   const data=assembling.parts.join('');assembling=null;
   try{msg=JSON.parse(data)}catch{return}
   if(!['sync','station'].includes(msg?.t))return;
  }
  if(msg.t==='reject'){readyIntent=null;events.error(String(msg.message).slice(0,84))}
  if(msg.t==='denied')lost('房间已满、已开工或版本不同，请刷新后确认');
  if(msg.t==='bye')lost('房主已解散牧场，个人存档未受影响');
  if(msg.t==='sync'||msg.t==='station')receive(applyEvent(latest,msg));
  if(msg.t==='snap')receive(applySample(latest,msg.data));
 }
 room.onMessage((msg,from)=>{
  if(stopped||typeof msg?.t!=='string')return;
  if(host)fromMember(msg,from);else fromHouse(msg,from);
 });
 // A failing standby relay is not a failure of a healthy direct connection.
 room.onPeer(({type,id})=>{
  if(stopped)return;
  const peer=host?peers.get(id):house.id===id?house:null;
  if(type==='join'){
   if(host&&peer)full(peer);
   if(!host&&!latest)hello();
  }
  if(type==='leave'||type==='reconnecting')recover(peer);
  if(type==='error'){
   const targets=peer?[peer]:id!=null?[]:host?[...peers.values()]:latest?[house]:[];
   for(const destination of targets){
    const path=room.networkStats?.().targets?.[destination.id]?.path;
    const open=room.peers?.().some(p=>p.id===destination.id&&p.open&&!p.reconnecting);
    if(!open&&path!=='direct'&&path!=='relay')warn('暂时无法连接队友，正在检查房间');
   }
  }
 });
 room.onHostChange(({previousHostId,hostId,isHost})=>{
  if(stopped)return;
  if(previousHostId&&hostId!==previousHostId)lost('房主已离线，协作牧场关闭');
  else if(!host&&!isHost){house.id=hostId;hello()}
 });
 try{
  heartbeat=setInterval(pulse,1500);
  if(host){
   if(!room.isHost)throw Error('房间码正被使用，请重试建房');
   enter(m,0,name);
   await announce();publish(true);
   ticker=room.createTicker(20,dtMs=>{
    if(stopped||!room.isHost||m.phase==='lobby')return;
    if(m.phase==='countdown'&&[...peers.values()].some(p=>p.recovering))return;
    advance(m,Math.min(5,dtMs/1000));publish();
   });
  }else{
   if(room.isHost)throw Error('原房间已关闭，请重新核对房间码');
   helloTimer=setInterval(hello,1100);
   timeout=setTimeout(()=>{if(!latest)lost('连接超时，请确认房主在线')},20000);
   hello();
  }
 }catch(e){stop();throw e}
 return {
  send(action){
   if(stopped||!latest)return;
   const a=intent(latest,action);
   if(host){processAction(null,a);return}
   const msg={t:'act',seatKey:house.key,index:++order,action:a};
   if(action.op==='ready')readyIntent=msg;
   try{
    if(continuous(a))room.sendRealtimeToHost(msg);
    else room.sendToHost(msg);
   }catch{recover(house)}
  },
  leave(){
   if(stopped)return;
   try{
    if(host){for(const peer of peers.values())send(peer,{t:'bye'})}
    else room.sendToHost({t:'bye',seatKey:house.key});
   }catch{}
   stop();
  },
  expire(){lost('登录状态已变更，请重新进入房间')}
 };
}
